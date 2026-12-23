import crypto from "crypto";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoCofreSegredos } from "../../servicos/seguranca/servico-cofre-segredos";
import { segredoJWT, urlBackend } from "../../configuracoes/ambiente";

export const PROVEDOR_META_GRAPH = "META_GRAPH_INSTAGRAM_FACEBOOK";
export const VERSAO_META_GRAPH_API = "v27.0";
export const META_APP_ID_OFICIAL = "29710683891905962";
export const META_FB_PAGE_ID_OFICIAL = "100118545834234";
export const META_IG_BUSINESS_ID_OFICIAL = "17841450234507551";
export const META_BUSINESS_PORTFOLIO_ID = "100120289167393";

export const SCOPES_META_OAUTH = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_read_user_content",
  "pages_manage_posts",
  "pages_manage_engagement",
  "read_insights",
  "instagram_basic",
  "instagram_manage_insights",
  "instagram_content_publish",
  "instagram_manage_comments",
  "business_management",
  "ads_read",
].join(",");

export interface CredencialMetaDecifrada {
  appId: string;
  appSecret: string;
  userAccessToken: string;
  accessToken: string;
  adsAccessToken?: string;
  fbPageId: string;
  fbPageName: string;
  igBusinessAccountId: string;
  igUsername: string;
  verifyToken: string;
  atualizadoEm: string;
}

export interface ResumoConexaoMeta {
  conectado: boolean;
  possuiAppConfigurado: boolean;
  provedor: string;
  versaoGraphApi: string;
  appId: string;
  fbPageId: string;
  fbPageName: string;
  igBusinessAccountId: string;
  igUsername: string;
  redirectUriCallback: string;
  urlExclusaoDadosLgpd: string;
  criptografiaCofre: string;
  ultimoStatus: string;
  ultimaMensagem: string;
  ultimoTesteEm: Date | null;
}

/**
 * Classe POO: MetaAuthService
 * Gerencia OAuth 2.0 da Meta for Developers, troca de Short-Lived Token por
 * Long-Lived User Token (60 dias) e descoberta automática de Page Access Token permanente
 * + IG_BUSINESS_ACCOUNT_ID, cifrando tudo em repouso com AES-256-GCM no MySQL.
 */
export class MetaAuthService {
  public obterRedirectUri(): string {
    return (
      process.env.META_REDIRECT_URI ||
      `${urlBackend.replace(/\/+$/, "")}/api/admin/meta-social/oauth/callback`
    ).trim();
  }

  public obterUrlExclusaoDadosLgpd(): string {
    return `${urlBackend.replace(/\/+$/, "")}/api/meta-social/exclusao-dados`;
  }

  public gerarStateAssinadoHmac(usuarioId: number): string {
    const exp = Date.now() + 10 * 60 * 1000;
    const nonce = crypto.randomBytes(8).toString("hex");
    const payload = Buffer.from(
      JSON.stringify({ uid: usuarioId, exp, nonce, escopo: "meta_graph" }),
      "utf8"
    ).toString("base64url");
    const hmac = crypto
      .createHmac("sha256", segredoJWT)
      .update(payload)
      .digest("base64url");
    return `${payload}.${hmac}`;
  }

  public validarStateAssinadoHmac(state: string): { valido: boolean; usuarioId?: number } {
    if (!state || !state.includes(".")) return { valido: false };
    const [payload, assinatura] = state.split(".");
    if (!payload || !assinatura) return { valido: false };

    const esperado = crypto
      .createHmac("sha256", segredoJWT)
      .update(payload)
      .digest("base64url");

    const bufAssinatura = Buffer.from(assinatura);
    const bufEsperado = Buffer.from(esperado);
    if (
      bufAssinatura.length !== bufEsperado.length ||
      !crypto.timingSafeEqual(bufAssinatura, bufEsperado)
    ) {
      return { valido: false };
    }

    try {
      const dados = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      if (!dados.exp || Date.now() > Number(dados.exp)) return { valido: false };
      return { valido: true, usuarioId: Number(dados.uid || 1) };
    } catch {
      return { valido: false };
    }
  }

  public async obterCredencialDecifrada(): Promise<CredencialMetaDecifrada | null> {
    try {
      const reg = await bancoDeDados.integracaoCredencial.findUnique({
        where: { provedor: PROVEDOR_META_GRAPH },
      });

      if (reg && reg.ativo && reg.cifradoBase64) {
        const decifrado = servicoCofreSegredos.decifrarParaTexto({
          cifradoBase64: reg.cifradoBase64,
          ivHex: reg.ivHex,
          authTagHex: reg.authTagHex,
        });
        const parsed = JSON.parse(decifrado);
        return {
          appId: String(
            parsed.appId || reg.projetoCloudId || process.env.META_APP_ID || META_APP_ID_OFICIAL
          ),
          appSecret: String(parsed.appSecret || process.env.META_APP_SECRET || ""),
          userAccessToken: String(
            parsed.userAccessToken || parsed.accessToken || process.env.META_ACCESS_TOKEN || ""
          ),
          accessToken: String(
            parsed.accessToken || parsed.userAccessToken || process.env.META_ACCESS_TOKEN || ""
          ),
          adsAccessToken: String(parsed.adsAccessToken || process.env.META_ADS_ACCESS_TOKEN || ""),
          fbPageId: String(
            parsed.fbPageId || reg.contaId || process.env.META_FB_PAGE_ID || META_FB_PAGE_ID_OFICIAL
          ),
          fbPageName: String(parsed.fbPageName || "intervia"),
          igBusinessAccountId: String(
            parsed.igBusinessAccountId ||
              reg.propriedadeId ||
              process.env.META_IG_BUSINESS_ID ||
              META_IG_BUSINESS_ID_OFICIAL
          ),
          igUsername: String(parsed.igUsername || reg.identificadorPublico || "@intervia"),
          verifyToken: String(parsed.verifyToken || process.env.META_VERIFY_TOKEN || ""),
          atualizadoEm: String(parsed.atualizadoEm || new Date().toISOString()),
        };
      }
    } catch (err) {
      console.error("[MetaAuthService.obterCredencialDecifrada] Erro ao decifrar:", err);
    }

    const envToken = (process.env.META_ACCESS_TOKEN || "").trim();
    return {
      appId: (process.env.META_APP_ID || META_APP_ID_OFICIAL).trim(),
      appSecret: (process.env.META_APP_SECRET || "").trim(),
      userAccessToken: envToken,
      accessToken: envToken,
      adsAccessToken: (process.env.META_ADS_ACCESS_TOKEN || "").trim(),
      fbPageId: (process.env.META_FB_PAGE_ID || META_FB_PAGE_ID_OFICIAL).trim(),
      fbPageName: "intervia",
      igBusinessAccountId: (
        process.env.META_IG_BUSINESS_ID || META_IG_BUSINESS_ID_OFICIAL
      ).trim(),
      igUsername: "@intervia",
      verifyToken: (process.env.META_VERIFY_TOKEN || "").trim(),
      atualizadoEm: new Date().toISOString(),
    };
  }

  public async salvarConfiguracaoNoCofre(
    dados: {
      appId?: string;
      appSecret?: string;
      accessToken?: string;
      adsAccessToken?: string;
      fbPageId?: string;
      fbPageName?: string;
      igBusinessAccountId?: string;
      igUsername?: string;
    },
    usuarioId?: number
  ): Promise<ResumoConexaoMeta> {
    const atual = await this.obterCredencialDecifrada();

    const appId = (dados.appId ?? atual?.appId ?? META_APP_ID_OFICIAL).trim();
    const appSecret = (dados.appSecret ?? atual?.appSecret ?? "").trim();
    const tokenRecebido = (dados.accessToken || "").trim();
    const adsTokenRecebido = (dados.adsAccessToken || "").trim();
    const adsAccessToken = (adsTokenRecebido || atual?.adsAccessToken || "").trim();
    let userAccessToken = (tokenRecebido || atual?.userAccessToken || atual?.accessToken || "").trim();
    let accessToken = userAccessToken;
    let fbPageId = (dados.fbPageId ?? atual?.fbPageId ?? META_FB_PAGE_ID_OFICIAL).trim();
    let fbPageName = (dados.fbPageName ?? atual?.fbPageName ?? "intervia").trim();
    let igBusinessAccountId = (
      dados.igBusinessAccountId ??
      atual?.igBusinessAccountId ??
      META_IG_BUSINESS_ID_OFICIAL
    ).trim();
    let igUsername = (dados.igUsername ?? atual?.igUsername ?? "@intervia").trim();

    // Se recebeu User Access Token + AppId + AppSecret, tenta trocar por Long-Lived User Token (60 dias)
    if (userAccessToken && appId && appSecret) {
      try {
        const urlTroca = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/oauth/access_token?${new URLSearchParams(
          {
            grant_type: "fb_exchange_token",
            client_id: appId,
            client_secret: appSecret,
            fb_exchange_token: userAccessToken,
          }
        ).toString()}`;
        const resTroca = await fetch(urlTroca, { signal: AbortSignal.timeout(10000) });
        if (resTroca.ok) {
          const jsonTroca = (await resTroca.json()) as any;
          if (jsonTroca?.access_token) {
            userAccessToken = String(jsonTroca.access_token);
            accessToken = userAccessToken;
          }
        }
      } catch {
        // Mantém o token fornecido
      }
    }

    // Descobre FB_PAGE_ID / IG_BUSINESS_ACCOUNT_ID preservando userAccessToken intacto para descoberta multi-conta!
    if (userAccessToken) {
      try {
        const urlContas = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,name}&access_token=${encodeURIComponent(
          userAccessToken
        )}`;
        const resContas = await fetch(urlContas, { signal: AbortSignal.timeout(10000) });
        if (resContas.ok) {
          const jsonContas = (await resContas.json()) as any;
          const paginas = Array.isArray(jsonContas?.data) ? jsonContas.data : [];
          const paginaAlvo =
            paginas.find((p: any) => /app\s*soft/i.test(String(p?.name || ""))) || paginas[0];

          if (paginaAlvo) {
            fbPageId = String(paginaAlvo.id || fbPageId);
            fbPageName = String(paginaAlvo.name || fbPageName);
            if (paginaAlvo.access_token) {
              accessToken = String(paginaAlvo.access_token); // Page Access Token permanente da conta principal
            }
            if (paginaAlvo.instagram_business_account?.id) {
              igBusinessAccountId = String(paginaAlvo.instagram_business_account.id);
              if (paginaAlvo.instagram_business_account.username) {
                igUsername = `@${String(paginaAlvo.instagram_business_account.username).replace(/^@/, "")}`;
              }
            }
          }
        }
      } catch {
        // Mantém IDs informados manualmente
      }
    }

    const payloadCofre: CredencialMetaDecifrada = {
      appId,
      appSecret,
      userAccessToken,
      accessToken,
      adsAccessToken,
      fbPageId,
      fbPageName,
      igBusinessAccountId,
      igUsername,
      verifyToken: (process.env.META_VERIFY_TOKEN || atual?.verifyToken || "").trim(),
      atualizadoEm: new Date().toISOString(),
    };

    const cifrado = servicoCofreSegredos.cifrarTexto(JSON.stringify(payloadCofre));

    await bancoDeDados.integracaoCredencial.upsert({
      where: { provedor: PROVEDOR_META_GRAPH },
      create: {
        provedor: PROVEDOR_META_GRAPH,
        identificadorPublico: igUsername || "@intervia",
        projetoCloudId: appId || "META_APP_INTERVIA",
        contaId: fbPageId || null,
        propriedadeId: igBusinessAccountId || null,
        measurementId: VERSAO_META_GRAPH_API,
        cifradoBase64: cifrado.cifradoBase64,
        ivHex: cifrado.ivHex,
        authTagHex: cifrado.authTagHex,
        ativo: true,
        ultimoTesteEm: new Date(),
        ultimoStatusTeste: accessToken ? "CONECTADO_GRAPH_API" : "APP_CONFIGURADO_AGUARDANDO_TOKEN",
        ultimaMensagemTeste: `Credenciais Meta Graph API (${VERSAO_META_GRAPH_API}) cifradas com AES-256-GCM.`,
        usuarioId: usuarioId || null,
      },
      update: {
        identificadorPublico: igUsername || "@intervia",
        projetoCloudId: appId || "META_APP_INTERVIA",
        contaId: fbPageId || null,
        propriedadeId: igBusinessAccountId || null,
        measurementId: VERSAO_META_GRAPH_API,
        cifradoBase64: cifrado.cifradoBase64,
        ivHex: cifrado.ivHex,
        authTagHex: cifrado.authTagHex,
        ativo: true,
        ultimoTesteEm: new Date(),
        ultimoStatusTeste: accessToken ? "CONECTADO_GRAPH_API" : "APP_CONFIGURADO_AGUARDANDO_TOKEN",
        ultimaMensagemTeste: `Credenciais Meta Graph API (${VERSAO_META_GRAPH_API}) atualizadas no Cofre AES-256-GCM.`,
        usuarioId: usuarioId || null,
      },
    });

    return this.obterStatusConexao();
  }

  public async gerarUrlConsentimentoOAuth(usuarioId: number): Promise<string | null> {
    const cred = await this.obterCredencialDecifrada();
    const appId = cred?.appId || (process.env.META_APP_ID || "").trim();
    if (!appId) return null;

    const state = this.gerarStateAssinadoHmac(usuarioId);
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: this.obterRedirectUri(),
      state,
      scope: SCOPES_META_OAUTH,
      response_type: "code",
    });

    return `https://www.facebook.com/${VERSAO_META_GRAPH_API}/dialog/oauth?${params.toString()}`;
  }

  public async trocarCodePorTokensPermanentes(
    code: string,
    usuarioId?: number
  ): Promise<{ sucesso: boolean; mensagem: string }> {
    const cred = await this.obterCredencialDecifrada();
    if (!cred?.appId || !cred?.appSecret) {
      return {
        sucesso: false,
        mensagem: "META_APP_ID e META_APP_SECRET precisam estar salvos no Cofre antes do callback OAuth.",
      };
    }

    const params = new URLSearchParams({
      client_id: cred.appId,
      client_secret: cred.appSecret,
      redirect_uri: this.obterRedirectUri(),
      code,
    });

    const res = await fetch(
      `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/oauth/access_token?${params.toString()}`
    );
    const json = (await res.json()) as any;
    if (!res.ok || !json?.access_token) {
      return {
        sucesso: false,
        mensagem:
          json?.error?.message || "Falha ao trocar code OAuth por token na Meta Graph API.",
      };
    }

    await this.salvarConfiguracaoNoCofre(
      {
        appId: cred.appId,
        appSecret: cred.appSecret,
        accessToken: String(json.access_token),
      },
      usuarioId
    );

    return {
      sucesso: true,
      mensagem:
        "Conta Meta (Instagram Business & Facebook Page) conectada com Long-Lived Token cifrado em AES-256-GCM!",
    };
  }

  public async obterStatusConexao(): Promise<ResumoConexaoMeta> {
    const cred = await this.obterCredencialDecifrada();
    let reg: any = null;
    try {
      reg = await bancoDeDados.integracaoCredencial.findUnique({
        where: { provedor: PROVEDOR_META_GRAPH },
      });
    } catch {
      // ignora
    }

    return {
      conectado: Boolean(cred?.accessToken),
      possuiAppConfigurado: true,
      provedor: PROVEDOR_META_GRAPH,
      versaoGraphApi: VERSAO_META_GRAPH_API,
      appId: cred?.appId || META_APP_ID_OFICIAL,
      fbPageId: cred?.fbPageId || META_FB_PAGE_ID_OFICIAL,
      fbPageName: cred?.fbPageName || "intervia",
      igBusinessAccountId: cred?.igBusinessAccountId || META_IG_BUSINESS_ID_OFICIAL,
      igUsername: cred?.igUsername || "@intervia",
      redirectUriCallback: this.obterRedirectUri(),
      urlExclusaoDadosLgpd: this.obterUrlExclusaoDadosLgpd(),
      criptografiaCofre: "AES-256-GCM (Zero-Trust Vault)",
      ultimoStatus:
        reg?.ultimoStatusTeste ||
        (cred?.accessToken ? "CONECTADO_GRAPH_API" : "APP_CRIADO_29710683891905962"),
      ultimaMensagem:
        reg?.ultimaMensagemTeste ||
        `App Meta 'Intervia Analytics' (#${META_APP_ID_OFICIAL}) vinculado à Página FB #${META_FB_PAGE_ID_OFICIAL} e Instagram @intervia (#${META_IG_BUSINESS_ID_OFICIAL}).`,
      ultimoTesteEm: reg?.ultimoTesteEm || null,
    };
  }
}

export const metaAuthService = new MetaAuthService();
