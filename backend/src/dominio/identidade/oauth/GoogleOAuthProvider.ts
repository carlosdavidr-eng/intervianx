import {
  OAuthProviderInterface,
  ParametrosAutorizacaoOAuth,
  PerfilFederadoOAuth,
} from "../interfaces/OAuthProviderInterface";

/**
 * Provedor Google OAuth 2.0 com PKCE (S256), state HMAC anti-CSRF
 * e validação de email_verified via Google TokenInfo / UserInfo.
 */
export class GoogleOAuthProvider implements OAuthProviderInterface {
  public readonly provedor = "google" as const;

  private obterCredenciais() {
    const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
    const redirectUri = (
      process.env.GOOGLE_ADMIN_CALLBACK_URL ||
      "https://api.intervia.net.br/api/admin/auth/google/callback"
    ).trim();
    return { clientId, clientSecret, redirectUri };
  }

  public estaConfigurado(): boolean {
    const { clientId, clientSecret } = this.obterCredenciais();
    return Boolean(clientId && clientSecret);
  }

  public gerarUrlAutorizacao(params: ParametrosAutorizacaoOAuth): string {
    const { clientId, redirectUri } = this.obterCredenciais();
    if (!clientId) {
      throw new Error("GOOGLE_CLIENT_ID não configurado no ambiente.");
    }

    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state: params.state,
      prompt: "select_account",
      access_type: "online",
    });

    if (params.codeChallenge) {
      query.set("code_challenge", params.codeChallenge);
      query.set("code_challenge_method", "S256");
    }

    return `https://accounts.google.com/o/oauth2/v2/auth?${query.toString()}`;
  }

  public async trocarCodigoEObterPerfil(
    code: string,
    codeVerifier?: string
  ): Promise<PerfilFederadoOAuth> {
    const { clientId, clientSecret, redirectUri } = this.obterCredenciais();
    if (!clientId || !clientSecret) {
      throw new Error("Credenciais Google OAuth não configuradas.");
    }

    const corpo = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });
    if (codeVerifier) {
      corpo.set("code_verifier", codeVerifier);
    }

    const respToken = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corpo.toString(),
    });

    const dadosToken: any = await respToken.json();
    if (!respToken.ok || !dadosToken.access_token) {
      throw new Error(dadosToken?.error_description || "Falha ao trocar código OAuth com o Google.");
    }

    // Validação oficial do id_token quando presente (aud === clientId)
    if (dadosToken.id_token) {
      const respInfo = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(dadosToken.id_token)}`
      );
      const tokenInfo: any = await respInfo.json();
      if (!respInfo.ok || tokenInfo.aud !== clientId) {
        throw new Error("id_token Google inválido ou audiência incompatível.");
      }
      const emailVerificado = tokenInfo.email_verified === true || tokenInfo.email_verified === "true";
      if (!tokenInfo.email || !emailVerificado) {
        throw new Error("A conta Google precisa possuir e-mail verificado.");
      }

      return {
        provedor: "google",
        providerUserId: String(tokenInfo.sub),
        email: String(tokenInfo.email).toLowerCase().trim(),
        emailVerificado: true,
        nome: tokenInfo.name || undefined,
        avatarUrl: tokenInfo.picture || undefined,
        accessToken: dadosToken.access_token,
      };
    }

    // Fallback via UserInfo OIDC oficial
    const respUser = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${dadosToken.access_token}` },
    });
    const perfil: any = await respUser.json();
    if (!respUser.ok || !perfil.sub || !perfil.email || !perfil.email_verified) {
      throw new Error("Não foi possível validar o perfil verificado no Google.");
    }

    return {
      provedor: "google",
      providerUserId: String(perfil.sub),
      email: String(perfil.email).toLowerCase().trim(),
      emailVerificado: true,
      nome: perfil.name || undefined,
      avatarUrl: perfil.picture || undefined,
      accessToken: dadosToken.access_token,
    };
  }
}

export const googleOAuthProvider = new GoogleOAuthProvider();
