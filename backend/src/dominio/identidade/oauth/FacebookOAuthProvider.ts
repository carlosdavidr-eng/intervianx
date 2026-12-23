import crypto from "crypto";
import {
  OAuthProviderInterface,
  ParametrosAutorizacaoOAuth,
  PerfilFederadoOAuth,
} from "../interfaces/OAuthProviderInterface";

const GRAPH_VERSION = "v22.0";

/**
 * Provedor Facebook Login OAuth 2.0 dedicado ao /admin com state HMAC anti-CSRF
 * e appsecret_proof (HMAC-SHA256) obrigatório em chamadas à Graph API.
 */
export class FacebookOAuthProvider implements OAuthProviderInterface {
  public readonly provedor = "facebook" as const;

  private obterCredenciais() {
    const appId = (process.env.FACEBOOK_APP_ID || "").trim();
    const appSecret = (process.env.FACEBOOK_APP_SECRET || "").trim();
    const redirectUri = (
      process.env.FACEBOOK_ADMIN_CALLBACK_URL ||
      "https://api.intervia.net.br/api/admin/auth/facebook/callback"
    ).trim();
    return { appId, appSecret, redirectUri };
  }

  public estaConfigurado(): boolean {
    const { appId, appSecret } = this.obterCredenciais();
    return Boolean(appId && appSecret);
  }

  public gerarUrlAutorizacao(params: ParametrosAutorizacaoOAuth): string {
    const { appId, redirectUri } = this.obterCredenciais();
    if (!appId) {
      throw new Error("FACEBOOK_APP_ID não configurado no ambiente.");
    }

    const query = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state: params.state,
      scope: "email,public_profile",
      response_type: "code",
    });

    return `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth?${query.toString()}`;
  }

  public async trocarCodigoEObterPerfil(code: string): Promise<PerfilFederadoOAuth> {
    const { appId, appSecret, redirectUri } = this.obterCredenciais();
    if (!appId || !appSecret) {
      throw new Error("Credenciais Facebook Login não configuradas.");
    }

    const tokenUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("redirect_uri", redirectUri);
    tokenUrl.searchParams.set("code", code);

    const respToken = await fetch(tokenUrl.toString());
    const dadosToken: any = await respToken.json();
    if (!respToken.ok || !dadosToken.access_token) {
      throw new Error(dadosToken?.error?.message || "Falha ao trocar código OAuth com o Facebook.");
    }

    const accessToken = String(dadosToken.access_token);
    const appsecretProof = crypto
      .createHmac("sha256", appSecret)
      .update(accessToken)
      .digest("hex");

    const meUrl = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/me`);
    meUrl.searchParams.set("fields", "id,name,email,picture.type(large)");
    meUrl.searchParams.set("access_token", accessToken);
    meUrl.searchParams.set("appsecret_proof", appsecretProof);

    const respMe = await fetch(meUrl.toString());
    const perfil: any = await respMe.json();

    if (!respMe.ok || !perfil.id) {
      throw new Error(perfil?.error?.message || "Falha ao obter dados do usuário no Facebook.");
    }

    if (!perfil.email) {
      throw new Error("A conta do Facebook não retornou um e-mail verificado. Verifique as permissões de e-mail.");
    }

    return {
      provedor: "facebook",
      providerUserId: String(perfil.id),
      email: String(perfil.email).toLowerCase().trim(),
      emailVerificado: true,
      nome: perfil.name || undefined,
      avatarUrl: perfil.picture?.data?.url || undefined,
      accessToken,
    };
  }
}

export const facebookOAuthProvider = new FacebookOAuthProvider();
