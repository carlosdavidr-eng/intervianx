import crypto from "crypto";
import bcrypt from "bcryptjs";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoCofreSegredos } from "../seguranca/servico-cofre-segredos";
import { totpVerifier } from "../../dominio/identidade/totp/TotpVerifier";
import { qrCodeLocalGenerator } from "../../dominio/identidade/totp/QrCodeLocalGenerator";
import { gerarHashSha256, gerarTokenAleatorioHex } from "../../utilitarios/seguranca-acesso";
import { servicoAuditoria } from "../servico-auditoria";

export interface DesafioMfaPendente {
  token: string;
  usuarioId: number;
  metodoAuth: "SENHA" | "GOOGLE" | "FACEBOOK";
  tipo: "VERIFICAR_2FA" | "CONFIGURAR_2FA_OBRIGATORIO";
  tentativas: number;
  expiraEmMs: number;
}

const DESAFIOS_MFA = new Map<string, DesafioMfaPendente>();
const MAX_TENTATIVAS_MFA = 3;
const TTL_DESAFIO_MFA_MS = Number(process.env.MFA_CHALLENGE_TTL_SECONDS || 300) * 1000;
const TTL_TRUSTED_DEVICE_DIAS = Number(process.env.TRUSTED_DEVICE_TTL_DAYS || 30);

export class TwoFactorAuthService {
  private limparDesafiosExpirados() {
    const agora = Date.now();
    for (const [k, v] of DESAFIOS_MFA.entries()) {
      if (v.expiraEmMs <= agora) DESAFIOS_MFA.delete(k);
    }
  }

  public criarDesafioMfa(
    usuarioId: number,
    metodoAuth: "SENHA" | "GOOGLE" | "FACEBOOK",
    tipo: "VERIFICAR_2FA" | "CONFIGURAR_2FA_OBRIGATORIO"
  ): string {
    this.limparDesafiosExpirados();
    const token = gerarTokenAleatorioHex(32);
    DESAFIOS_MFA.set(token, {
      token,
      usuarioId,
      metodoAuth,
      tipo,
      tentativas: 0,
      expiraEmMs: Date.now() + TTL_DESAFIO_MFA_MS,
    });
    return token;
  }

  public obterDesafioMfa(token: string): DesafioMfaPendente | null {
    this.limparDesafiosExpirados();
    const d = DESAFIOS_MFA.get(token);
    if (!d || d.expiraEmMs <= Date.now()) {
      DESAFIOS_MFA.delete(token);
      return null;
    }
    return d;
  }

  public consumirDesafioMfa(token: string): void {
    DESAFIOS_MFA.delete(token);
  }

  public registrarTentativaFalhaDesafio(token: string): { bloqueado: boolean; restantes: number } {
    const d = DESAFIOS_MFA.get(token);
    if (!d) return { bloqueado: true, restantes: 0 };
    d.tentativas += 1;
    if (d.tentativas >= MAX_TENTATIVAS_MFA) {
      DESAFIOS_MFA.delete(token);
      return { bloqueado: true, restantes: 0 };
    }
    return { bloqueado: false, restantes: MAX_TENTATIVAS_MFA - d.tentativas };
  }

  /**
   * Inicia Enrollment Wizard 2FA: gera segredo Base32 (160 bits), cifra com AES-256-GCM,
   * salva inativo até confirmação do 1º código e retorna QR Code gerado 100% localmente.
   */
  public async iniciarAtivacao(usuarioId: number, email: string): Promise<{
    qrCodeDataUrl: string;
    segredoManual: string;
    otpAuthUri: string;
  }> {
    const issuer = (process.env.TOTP_ISSUER || "intervia").trim();
    const segredoBase32 = totpVerifier.gerarSegredoBase32(20);
    const cifrado = servicoCofreSegredos.cifrarTexto(segredoBase32);

    await bancoDeDados.adminUserMfa.upsert({
      where: { usuarioId },
      update: {
        segredoCifradoB64: cifrado.cifradoBase64,
        segredoIvHex: cifrado.ivHex,
        segredoAuthTagHex: cifrado.authTagHex,
        ativo: false,
        ultimoPassoUsado: null,
      },
      create: {
        usuarioId,
        segredoCifradoB64: cifrado.cifradoBase64,
        segredoIvHex: cifrado.ivHex,
        segredoAuthTagHex: cifrado.authTagHex,
        ativo: false,
      },
    });

    const otpAuthUri = totpVerifier.gerarOtpAuthUri(email, segredoBase32, issuer);
    const qrCodeDataUrl = await qrCodeLocalGenerator.gerarDataUrlPng(otpAuthUri);

    return {
      qrCodeDataUrl,
      segredoManual: segredoBase32,
      otpAuthUri,
    };
  }

  /**
   * Confirma o 1º código TOTP de 6 dígitos, ativa o 2FA e gera 10 Backup Codes de uso único.
   */
  public async confirmarAtivacao(
    usuarioId: number,
    codigo6Digitos: string,
    ip?: string,
    userAgent?: string
  ): Promise<{ backupCodes: string[] }> {
    const mfa = await bancoDeDados.adminUserMfa.findUnique({ where: { usuarioId } });
    if (!mfa) {
      throw new Error("Inicie a configuração do 2FA antes de confirmar o código.");
    }

    const segredo = servicoCofreSegredos.decifrarParaTexto({
      cifradoBase64: mfa.segredoCifradoB64,
      ivHex: mfa.segredoIvHex,
      authTagHex: mfa.segredoAuthTagHex,
    });

    const verificacao = totpVerifier.verificar(segredo, codigo6Digitos, mfa.ultimoPassoUsado);
    if (!verificacao.valido) {
      throw new Error(
        verificacao.motivo === "CODIGO_JA_UTILIZADO_REPLAY"
          ? "Este código já foi utilizado. Aguarde o próximo código de 30 segundos."
          : "Código de 6 dígitos inválido. Verifique o horário do celular e tente novamente."
      );
    }

    const backupCodes = await this.gerarESalvarBackupCodes(usuarioId);

    await bancoDeDados.adminUserMfa.update({
      where: { usuarioId },
      data: {
        ativo: true,
        ativadoEm: new Date(),
        ultimoPassoUsado: verificacao.passoUsado ? BigInt(verificacao.passoUsado) : null,
      },
    });

    await servicoAuditoria.registrar({
      usuarioId,
      acao: "MFA_ATIVADO",
      modulo: "MFA",
      descricao: "Autenticação em Dois Fatores (Google Authenticator TOTP) ativada com sucesso.",
      ip,
      userAgent,
    });

    return { backupCodes };
  }

  public async gerarESalvarBackupCodes(usuarioId: number, quantidade = 10): Promise<string[]> {
    await bancoDeDados.adminMfaBackupCode.deleteMany({ where: { usuarioId } });

    const codigosPuros: string[] = [];
    const registros = [];

    for (let i = 0; i < quantidade; i++) {
      const p1 = crypto.randomBytes(2).toString("hex").toUpperCase();
      const p2 = crypto.randomBytes(2).toString("hex").toUpperCase();
      const codigo = `${p1}-${p2}`;
      codigosPuros.push(codigo);
      const hash = await bcrypt.hash(codigo, 10);
      registros.push({
        usuarioId,
        codigoHash: hash,
        usado: false,
      });
    }

    await bancoDeDados.adminMfaBackupCode.createMany({ data: registros });
    return codigosPuros;
  }

  /**
   * Valida código TOTP de 6 dígitos OU Backup Code de uso único (formato XXXX-XXXX).
   */
  public async validarCodigoLogin(
    usuarioId: number,
    codigoInformado: string
  ): Promise<{ valido: boolean; tipoUsado?: "TOTP" | "BACKUP_CODE"; motivo?: string }> {
    const limpo = String(codigoInformado || "").trim().toUpperCase();
    const mfa = await bancoDeDados.adminUserMfa.findUnique({ where: { usuarioId } });
    if (!mfa || !mfa.ativo) {
      return { valido: false, motivo: "MFA_NAO_ATIVO" };
    }

    // 1. Tenta como TOTP de 6 dígitos
    const apenasDigitos = limpo.replace(/\D/g, "");
    if (apenasDigitos.length === 6 && !limpo.includes("-")) {
      const segredo = servicoCofreSegredos.decifrarParaTexto({
        cifradoBase64: mfa.segredoCifradoB64,
        ivHex: mfa.segredoIvHex,
        authTagHex: mfa.segredoAuthTagHex,
      });
      const res = totpVerifier.verificar(segredo, apenasDigitos, mfa.ultimoPassoUsado);
      if (res.valido) {
        await bancoDeDados.adminUserMfa.update({
          where: { usuarioId },
          data: { ultimoPassoUsado: res.passoUsado ? BigInt(res.passoUsado) : null },
        });
        return { valido: true, tipoUsado: "TOTP" };
      }
      if (res.motivo === "CODIGO_JA_UTILIZADO_REPLAY") {
        return { valido: false, motivo: "CODIGO_JA_UTILIZADO_REPLAY" };
      }
    }

    // 2. Tenta como Backup Code de uso único
    const codigosDisponiveis = await bancoDeDados.adminMfaBackupCode.findMany({
      where: { usuarioId, usado: false },
    });

    for (const item of codigosDisponiveis) {
      const bate = await bcrypt.compare(limpo, item.codigoHash);
      if (bate) {
        await bancoDeDados.adminMfaBackupCode.update({
          where: { id: item.id },
          data: { usado: true, usadoEm: new Date() },
        });
        return { valido: true, tipoUsado: "BACKUP_CODE" };
      }
    }

    return { valido: false, motivo: "CODIGO_INVALIDO" };
  }

  public async desativarMfa(
    usuarioId: number,
    atorId: number,
    ip?: string,
    userAgent?: string
  ): Promise<void> {
    await bancoDeDados.adminUserMfa.deleteMany({ where: { usuarioId } });
    await bancoDeDados.adminMfaBackupCode.deleteMany({ where: { usuarioId } });
    await bancoDeDados.adminTrustedDevice.updateMany({
      where: { usuarioId, revogado: false },
      data: { revogado: true },
    });

    await servicoAuditoria.registrar({
      usuarioId: atorId,
      acao: "MFA_DESATIVADO",
      modulo: "MFA",
      recursoId: String(usuarioId),
      descricao: `2FA desativado para o usuário #${usuarioId} e dispositivos confiáveis revogados.`,
      ip,
      userAgent,
    });
  }

  public gerarFingerprintNavegador(userAgent: string): string {
    return gerarHashSha256(`trusted-fp-v1:${(userAgent || "unknown").slice(0, 200)}`);
  }

  public async criarDispositivoConfiavel(
    usuarioId: number,
    nomeDispositivo: string,
    userAgent: string,
    ip: string
  ): Promise<{ tokenCookie: string; expiraEm: Date }> {
    const tokenCookie = gerarTokenAleatorioHex(32);
    const tokenHash = gerarHashSha256(tokenCookie);
    const fingerprintHash = this.gerarFingerprintNavegador(userAgent);
    const expiraEm = new Date(Date.now() + TTL_TRUSTED_DEVICE_DIAS * 24 * 60 * 60 * 1000);

    await bancoDeDados.adminTrustedDevice.create({
      data: {
        id: crypto.randomUUID ? crypto.randomUUID() : gerarTokenAleatorioHex(16),
        usuarioId,
        tokenHash,
        fingerprintHash,
        nomeDispositivo: nomeDispositivo.slice(0, 120),
        ipCriacao: ip,
        expiraEm,
        revogado: false,
      },
    });

    return { tokenCookie, expiraEm };
  }

  public async validarDispositivoConfiavel(
    usuarioId: number,
    tokenCookie: string | undefined,
    userAgent: string
  ): Promise<boolean> {
    if (!tokenCookie) return false;
    const tokenHash = gerarHashSha256(tokenCookie);
    const fingerprintHash = this.gerarFingerprintNavegador(userAgent);

    const device = await bancoDeDados.adminTrustedDevice.findUnique({
      where: { tokenHash },
    });

    if (
      !device ||
      device.usuarioId !== usuarioId ||
      device.revogado ||
      device.expiraEm <= new Date() ||
      device.fingerprintHash !== fingerprintHash
    ) {
      return false;
    }

    await bancoDeDados.adminTrustedDevice.update({
      where: { id: device.id },
      data: { ultimoUsoEm: new Date() },
    }).catch(() => {});

    return true;
  }

  public async obterStatusMfaUsuario(usuarioId: number) {
    const [mfa, backupRestantes, dispositivos] = await Promise.all([
      bancoDeDados.adminUserMfa.findUnique({
        where: { usuarioId },
        select: { ativo: true, ativadoEm: true },
      }),
      bancoDeDados.adminMfaBackupCode.count({
        where: { usuarioId, usado: false },
      }),
      bancoDeDados.adminTrustedDevice.findMany({
        where: { usuarioId, revogado: false, expiraEm: { gt: new Date() } },
        orderBy: { ultimoUsoEm: "desc" },
        select: {
          id: true,
          nomeDispositivo: true,
          ipCriacao: true,
          ultimoUsoEm: true,
          expiraEm: true,
          criadoEm: true,
        },
      }),
    ]);

    return {
      ativo: Boolean(mfa?.ativo),
      ativadoEm: mfa?.ativadoEm ?? null,
      backupCodesRestantes: backupRestantes,
      dispositivosConfiaveis: dispositivos,
    };
  }
}

export const twoFactorAuthService = new TwoFactorAuthService();
