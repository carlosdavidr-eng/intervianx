import crypto from "crypto";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { segredoJWT } from "../../configuracoes/ambiente";
import {
  OAuthProviderInterface,
  PerfilFederadoOAuth,
  ProvedorOAuth,
} from "../../dominio/identidade/interfaces/OAuthProviderInterface";
import { googleOAuthProvider } from "../../dominio/identidade/oauth/GoogleOAuthProvider";
import { facebookOAuthProvider } from "../../dominio/identidade/oauth/FacebookOAuthProvider";
import { servicoCofreSegredos } from "../seguranca/servico-cofre-segredos";
import { gerarTokenAleatorioHex } from "../../utilitarios/seguranca-acesso";

interface EstadoOAuthPendente {
  provedor: ProvedorOAuth;
  modo: "LOGIN" | "VINCULAR";
  usuarioIdVinculo?: number;
  codeVerifier?: string;
  expiraEmMs: number;
}

export interface CodigoTrocaOAuthPendente {
  usuarioId: number;
  provedor: ProvedorOAuth;
  expiraEmMs: number;
}

const ESTADOS_OAUTH = new Map<string, EstadoOAuthPendente>();
const CODIGOS_TROCA = new Map<string, CodigoTrocaOAuthPendente>();

/**
 * Serviço de Login Social (Google & Facebook) com governança Zero Open Registration:
 * - Nunca cria usuários administrativos automaticamente para desconhecidos.
 * - Usa state HMAC-SHA256 + PKCE S256 (Google) + appsecret_proof (Facebook).
 * - Troca cross-subdomain via oauth_code efêmero de uso único (30s) — CWE-598.
 */
export class SocialAuthService {
  private obterProvedor(provedor: ProvedorOAuth): OAuthProviderInterface {
    return provedor === "google" ? googleOAuthProvider : facebookOAuthProvider;
  }

  public statusProvedores() {
    return {
      google: googleOAuthProvider.estaConfigurado(),
      facebook: facebookOAuthProvider.estaConfigurado(),
    };
  }

  private limparExpirados() {
    const agora = Date.now();
    for (const [k, v] of ESTADOS_OAUTH.entries()) {
      if (v.expiraEmMs <= agora) ESTADOS_OAUTH.delete(k);
    }
    for (const [k, v] of CODIGOS_TROCA.entries()) {
      if (v.expiraEmMs <= agora) CODIGOS_TROCA.delete(k);
    }
  }

  private assinarState(nonce: string): string {
    const sig = crypto.createHmac("sha256", segredoJWT).update(nonce).digest("hex").slice(0, 24);
    return `${nonce}.${sig}`;
  }

  private validarAssinaturaState(state: string): string | null {
    const [nonce, sig] = String(state || "").split(".");
    if (!nonce || !sig) return null;
    const esperado = crypto.createHmac("sha256", segredoJWT).update(nonce).digest("hex").slice(0, 24);
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(esperado, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return nonce;
  }

  public iniciarFluxo(
    provedor: ProvedorOAuth,
    modo: "LOGIN" | "VINCULAR",
    usuarioIdVinculo?: number
  ): { urlAutorizacao: string } {
    this.limparExpirados();
    const provider = this.obterProvedor(provedor);
    if (!provider.estaConfigurado()) {
      throw new Error(`Provedor ${provedor.toUpperCase()} ainda não configurado no servidor.`);
    }

    const nonce = gerarTokenAleatorioHex(20);
    const state = this.assinarState(nonce);

    let codeVerifier: string | undefined;
    let codeChallenge: string | undefined;

    if (provedor === "google") {
      codeVerifier = crypto.randomBytes(32).toString("base64url");
      codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
    }

    ESTADOS_OAUTH.set(nonce, {
      provedor,
      modo,
      usuarioIdVinculo,
      codeVerifier,
      expiraEmMs: Date.now() + 10 * 60 * 1000, // 10 min
    });

    const urlAutorizacao = provider.gerarUrlAutorizacao({ state, codeChallenge });
    return { urlAutorizacao };
  }

  public async processarCallback(
    provedor: ProvedorOAuth,
    code: string,
    state: string
  ): Promise<{
    modo: "LOGIN" | "VINCULAR";
    oauthCode?: string;
    usuarioId: number;
    perfilFederado: PerfilFederadoOAuth;
  }> {
    this.limparExpirados();
    const nonce = this.validarAssinaturaState(state);
    if (!nonce) {
      throw new Error("Parâmetro state OAuth inválido ou adulterado (CSRF bloqueado).");
    }

    const estado = ESTADOS_OAUTH.get(nonce);
    ESTADOS_OAUTH.delete(nonce);

    if (!estado || estado.provedor !== provedor || estado.expiraEmMs <= Date.now()) {
      throw new Error("Sessão OAuth expirada. Inicie o login novamente.");
    }

    const provider = this.obterProvedor(provedor);
    const perfilFederado = await provider.trocarCodigoEObterPerfil(code, estado.codeVerifier);

    if (!perfilFederado.emailVerificado || !perfilFederado.email) {
      throw new Error("Apenas contas com e-mail verificado são permitidas no painel administrativo.");
    }

    const tokenCifrado = perfilFederado.accessToken
      ? servicoCofreSegredos.cifrarTexto(perfilFederado.accessToken)
      : null;

    // MODO VINCULAR (usuário já autenticado no /admin/perfil)
    if (estado.modo === "VINCULAR" && estado.usuarioIdVinculo) {
      const existenteOutro = await bancoDeDados.adminOAuthIdentity.findUnique({
        where: {
          provedor_providerUserId: {
            provedor,
            providerUserId: perfilFederado.providerUserId,
          },
        },
      });
      if (existenteOutro && existenteOutro.usuarioId !== estado.usuarioIdVinculo) {
        throw new Error("Esta conta social já está vinculada a outro administrador.");
      }

      await bancoDeDados.adminOAuthIdentity.upsert({
        where: {
          usuarioId_provedor: {
            usuarioId: estado.usuarioIdVinculo,
            provedor,
          },
        },
        update: {
          providerUserId: perfilFederado.providerUserId,
          emailProvedor: perfilFederado.email,
          emailVerificado: true,
          nomeProvedor: perfilFederado.nome || null,
          avatarUrl: perfilFederado.avatarUrl || null,
          accessTokenCifradoB64: tokenCifrado?.cifradoBase64 || null,
          accessTokenIvHex: tokenCifrado?.ivHex || null,
          accessTokenAuthTagHex: tokenCifrado?.authTagHex || null,
          ultimoUsoEm: new Date(),
        },
        create: {
          usuarioId: estado.usuarioIdVinculo,
          provedor,
          providerUserId: perfilFederado.providerUserId,
          emailProvedor: perfilFederado.email,
          emailVerificado: true,
          nomeProvedor: perfilFederado.nome || null,
          avatarUrl: perfilFederado.avatarUrl || null,
          accessTokenCifradoB64: tokenCifrado?.cifradoBase64 || null,
          accessTokenIvHex: tokenCifrado?.ivHex || null,
          accessTokenAuthTagHex: tokenCifrado?.authTagHex || null,
          ultimoUsoEm: new Date(),
        },
      });

      return { modo: "VINCULAR", usuarioId: estado.usuarioIdVinculo, perfilFederado };
    }

    // MODO LOGIN — Zero Open Registration: exige identidade já vinculada OU e-mail pré-autorizado na tabela usuarios
    const identidadeVinculada = await bancoDeDados.adminOAuthIdentity.findUnique({
      where: {
        provedor_providerUserId: {
          provedor,
          providerUserId: perfilFederado.providerUserId,
        },
      },
      include: { usuario: true },
    });

    let usuarioAutorizado = identidadeVinculada?.usuario || null;

    if (!usuarioAutorizado) {
      usuarioAutorizado = await bancoDeDados.usuario.findUnique({
        where: { email: perfilFederado.email },
      });

      if (!usuarioAutorizado) {
        throw new Error(
          "Acesso negado: esta conta social não está pré-autorizada como administradora. Solicite cadastro ao Super Admin."
        );
      }

      // Auto-vincula a identidade social ao usuário pré-autorizado com o mesmo e-mail verificado
      await bancoDeDados.adminOAuthIdentity.upsert({
        where: {
          usuarioId_provedor: {
            usuarioId: usuarioAutorizado.id,
            provedor,
          },
        },
        update: {
          providerUserId: perfilFederado.providerUserId,
          emailProvedor: perfilFederado.email,
          emailVerificado: true,
          nomeProvedor: perfilFederado.nome || null,
          avatarUrl: perfilFederado.avatarUrl || null,
          ultimoUsoEm: new Date(),
        },
        create: {
          usuarioId: usuarioAutorizado.id,
          provedor,
          providerUserId: perfilFederado.providerUserId,
          emailProvedor: perfilFederado.email,
          emailVerificado: true,
          nomeProvedor: perfilFederado.nome || null,
          avatarUrl: perfilFederado.avatarUrl || null,
          ultimoUsoEm: new Date(),
        },
      });
    } else {
      await bancoDeDados.adminOAuthIdentity.update({
        where: { id: identidadeVinculada!.id },
        data: { ultimoUsoEm: new Date() },
      });
    }

    if (!usuarioAutorizado.ativo) {
      throw new Error("Conta administrativa desativada. Entre em contato com o Super Admin.");
    }

    // Gera código efêmero de troca de uso único (30s) — nunca trafega JWT na URL (CWE-598)
    const oauthCode = gerarTokenAleatorioHex(24);
    CODIGOS_TROCA.set(oauthCode, {
      usuarioId: usuarioAutorizado.id,
      provedor,
      expiraEmMs: Date.now() + 30 * 1000,
    });

    return {
      modo: "LOGIN",
      oauthCode,
      usuarioId: usuarioAutorizado.id,
      perfilFederado,
    };
  }

  public consumirCodigoTroca(oauthCode: string): CodigoTrocaOAuthPendente | null {
    this.limparExpirados();
    const dados = CODIGOS_TROCA.get(oauthCode);
    CODIGOS_TROCA.delete(oauthCode);
    if (!dados || dados.expiraEmMs <= Date.now()) return null;
    return dados;
  }

  public async listarVinculosUsuario(usuarioId: number) {
    return bancoDeDados.adminOAuthIdentity.findMany({
      where: { usuarioId },
      select: {
        id: true,
        provedor: true,
        emailProvedor: true,
        nomeProvedor: true,
        avatarUrl: true,
        vinculadoEm: true,
        ultimoUsoEm: true,
      },
    });
  }

  public async desvincularProvedor(usuarioId: number, provedor: ProvedorOAuth): Promise<void> {
    const usuario = await bancoDeDados.usuario.findUnique({
      where: { id: usuarioId },
      select: { senha: true },
    });
    const vinculos = await bancoDeDados.adminOAuthIdentity.count({ where: { usuarioId } });
    if (!usuario?.senha && vinculos <= 1) {
      throw new Error("Defina uma senha local antes de desvincular sua única conta social.");
    }

    await bancoDeDados.adminOAuthIdentity.deleteMany({
      where: { usuarioId, provedor },
    });
  }
}

export const socialAuthService = new SocialAuthService();
