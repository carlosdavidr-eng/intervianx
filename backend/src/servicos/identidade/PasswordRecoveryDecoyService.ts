import crypto from "crypto";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoEmail } from "../servico-email";
import { servicoAuditoria } from "../servico-auditoria";
import { gerarHashSha256, gerarTokenAleatorioHex } from "../../utilitarios/seguranca-acesso";

interface DesafioRecuperacaoMemoria {
  id: string;
  usuarioId: number | null;
  emailReal: string | null;
  opcaoCorretaId: string | null;
  tentativas: number;
  expiraEmMs: number;
  ip: string;
}

export interface OpcaoEmailMascarado {
  id: string;
  mascara: string;
}

const DESAFIOS_ATIVOS = new Map<string, DesafioRecuperacaoMemoria>();
const TTL_DESAFIO_MS = 5 * 60 * 1000; // 5 minutos
const MAX_TENTATIVAS_DESAFIO = 3;

const DOMINIOS_ISCA = [
  "gmail.com",
  "outlook.com",
  "intervia.net.br",
  "icloud.com",
  "uol.com.br",
];

const PREFIXOS_ISCA = ["co", "su", "fi", "ge", "ad", "ti", "di", "op"];

/**
 * Serviço de Recuperação de Senha Anti-Enumeração e Anti-Força Bruta:
 * - Exibe 4 opções de e-mail parcialmente mascarados (apenas 1 real + 3 iscas embaralhadas).
 * - Se o identificador não existir no banco, gera 4 iscas determinísticas para zero enumeração.
 * - Só dispara o e-mail real de redefinição quando a opção exata do usuário é escolhida.
 */
export class PasswordRecoveryDecoyService {
  public mascararEmail(email: string): string {
    const limpo = email.toLowerCase().trim();
    const [local, dominio] = limpo.split("@");
    if (!local || !dominio) return "us***@do***o.com";

    const inicioLocal = local.slice(0, Math.min(2, local.length));
    const partesDominio = dominio.split(".");
    const nomeDom = partesDominio[0] || "mail";
    const tld = partesDominio.slice(1).join(".") || "com";

    const inicioDom = nomeDom.slice(0, Math.min(2, nomeDom.length));
    const fimDom = nomeDom.length > 3 ? nomeDom.slice(-1) : "";

    return `${inicioLocal}***@${inicioDom}***${fimDom}.${tld}`;
  }

  private gerarIscasDeterministicas(semente: string, excluirMascara: string | null, quantidade: number): string[] {
    const hash = crypto.createHash("sha256").update(`decoy-intervia-2027:${semente.toLowerCase().trim()}`).digest();
    const usadas = new Set<string>();
    if (excluirMascara) usadas.add(excluirMascara);

    const resultado: string[] = [];
    let cursor = 0;
    while (resultado.length < quantidade && cursor < 24) {
      const b1 = hash[cursor % hash.length];
      const b2 = hash[(cursor + 7) % hash.length];
      const prefixo = PREFIXOS_ISCA[b1 % PREFIXOS_ISCA.length];
      const dominio = DOMINIOS_ISCA[b2 % DOMINIOS_ISCA.length];
      const mascara = this.mascararEmail(`${prefixo}usuario${b1}@${dominio}`);
      if (!usadas.has(mascara)) {
        usadas.add(mascara);
        resultado.push(mascara);
      }
      cursor++;
    }
    return resultado;
  }

  private embaralharSeguro<T>(itens: T[]): T[] {
    const copia = [...itens];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  private limparExpirados() {
    const agora = Date.now();
    for (const [id, d] of DESAFIOS_ATIVOS.entries()) {
      if (d.expiraEmMs <= agora) {
        DESAFIOS_ATIVOS.delete(id);
      }
    }
  }

  /**
   * Etapa 1: Recebe identificador (e-mail ou nome) e retorna 4 opções mascaradas embaralhadas.
   */
  public async iniciarDesafio(
    identificador: string,
    ip: string
  ): Promise<{ challengeId: string; opcoes: OpcaoEmailMascarado[] }> {
    this.limparExpirados();
    const termo = identificador.toLowerCase().trim();

    const usuario = await bancoDeDados.usuario.findFirst({
      where: {
        ativo: true,
        OR: [{ email: termo }, { nome: { equals: identificador.trim() } }],
      },
      select: { id: true, email: true, nome: true },
    });

    const challengeId = gerarTokenAleatorioHex(24);
    const opcoesBrutas: Array<{ id: string; mascara: string; correta: boolean }> = [];

    if (usuario) {
      const mascaraReal = this.mascararEmail(usuario.email);
      opcoesBrutas.push({ id: gerarTokenAleatorioHex(8), mascara: mascaraReal, correta: true });
      const iscas = this.gerarIscasDeterministicas(termo, mascaraReal, 3);
      for (const isca of iscas) {
        opcoesBrutas.push({ id: gerarTokenAleatorioHex(8), mascara: isca, correta: false });
      }
    } else {
      const iscas = this.gerarIscasDeterministicas(termo, null, 4);
      for (const isca of iscas) {
        opcoesBrutas.push({ id: gerarTokenAleatorioHex(8), mascara: isca, correta: false });
      }
    }

    const embaralhadas = this.embaralharSeguro(opcoesBrutas);
    const correta = embaralhadas.find((o) => o.correta);

    DESAFIOS_ATIVOS.set(challengeId, {
      id: challengeId,
      usuarioId: usuario?.id ?? null,
      emailReal: usuario?.email ?? null,
      opcaoCorretaId: correta?.id ?? null,
      tentativas: 0,
      expiraEmMs: Date.now() + TTL_DESAFIO_MS,
      ip,
    });

    return {
      challengeId,
      opcoes: embaralhadas.map((o) => ({ id: o.id, mascara: o.mascara })),
    };
  }

  /**
   * Etapa 2: Valida a opção escolhida. Só envia o e-mail se o usuário existir E a opção for a correta.
   * Sempre retorna mensagem neutra para evitar enumeração.
   */
  public async confirmarOpcaoEEnviar(
    challengeId: string,
    opcaoId: string,
    ip: string,
    userAgent?: string
  ): Promise<{ mensagem: string }> {
    this.limparExpirados();
    const mensagemNeutra =
      "Se a opção selecionada corresponder ao seu cadastro verificado, enviaremos o link de redefinição de senha em instantes.";

    const desafio = DESAFIOS_ATIVOS.get(challengeId);
    if (!desafio || desafio.expiraEmMs <= Date.now()) {
      DESAFIOS_ATIVOS.delete(challengeId);
      throw new Error("Desafio expirado ou inválido. Inicie a recuperação novamente.");
    }

    desafio.tentativas += 1;
    if (desafio.tentativas > MAX_TENTATIVAS_DESAFIO) {
      DESAFIOS_ATIVOS.delete(challengeId);
      throw new Error("Limite de tentativas excedido para este desafio. Aguarde alguns minutos e tente novamente.");
    }

    // Se conta inexistente ou opção isca selecionada: registra tentativa e devolve resposta neutra
    if (!desafio.usuarioId || !desafio.emailReal || !desafio.opcaoCorretaId || desafio.opcaoCorretaId !== opcaoId) {
      await servicoAuditoria.registrar({
        usuarioId: desafio.usuarioId || undefined,
        usuarioEmail: desafio.emailReal || undefined,
        acao: "RECUPERACAO_OPCAO_INCORRETA",
        modulo: "AUTH",
        descricao: "Seleção de alternativa incorreta (isca) no fluxo de recuperação de senha.",
        ip,
        userAgent,
      });
      DESAFIOS_ATIVOS.delete(challengeId);
      return { mensagem: mensagemNeutra };
    }

    // Opção correta confirmada: invalida desafio, gera token 256-bit (15 min) e envia e-mail real
    DESAFIOS_ATIVOS.delete(challengeId);

    const usuario = await bancoDeDados.usuario.findUnique({
      where: { id: desafio.usuarioId },
      select: { id: true, nome: true, email: true, ativo: true },
    });

    if (!usuario || !usuario.ativo) {
      return { mensagem: mensagemNeutra };
    }

    // Invalida tokens anteriores não usados
    await bancoDeDados.tokenRecuperacaoSenha.updateMany({
      where: { usuarioId: usuario.id, usado: false },
      data: { usado: true },
    });

    const tokenPuro = gerarTokenAleatorioHex(32);
    const tokenHash = gerarHashSha256(tokenPuro);
    const expiraEm = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

    await bancoDeDados.tokenRecuperacaoSenha.create({
      data: {
        usuarioId: usuario.id,
        tokenHash,
        expiraEm,
        usado: false,
        ipSolicitacao: ip,
      },
    });

    await servicoEmail
      .enviarEmailRecuperacaoSenha({
        nomeDestinatario: usuario.nome,
        emailDestinatario: usuario.email,
        tokenRecuperacao: tokenPuro,
        ipSolicitacao: ip,
      })
      .catch((err: any) => {
        console.error("[ERRO EMAIL RECUPERACAO]", err?.message);
      });

    await servicoAuditoria.registrar({
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      usuarioEmail: usuario.email,
      acao: "RECUPERACAO_SENHA_ENVIADA",
      modulo: "AUTH",
      descricao: "Link de redefinição de senha enviado após confirmação do e-mail mascarado.",
      ip,
      userAgent,
    });

    return { mensagem: mensagemNeutra };
  }
}

export const passwordRecoveryDecoyService = new PasswordRecoveryDecoyService();
