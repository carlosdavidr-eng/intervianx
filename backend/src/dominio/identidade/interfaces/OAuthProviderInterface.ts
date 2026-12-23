export type ProvedorOAuth = "google" | "facebook";

export interface ParametrosAutorizacaoOAuth {
  state: string;
  codeChallenge?: string;
}

export interface PerfilFederadoOAuth {
  provedor: ProvedorOAuth;
  providerUserId: string;
  email: string;
  emailVerificado: boolean;
  nome?: string;
  avatarUrl?: string;
  accessToken?: string;
}

/**
 * Strategy Pattern para provedores de Login Social OAuth 2.0 no /admin.
 */
export interface OAuthProviderInterface {
  readonly provedor: ProvedorOAuth;
  estaConfigurado(): boolean;
  gerarUrlAutorizacao(params: ParametrosAutorizacaoOAuth): string;
  trocarCodigoEObterPerfil(code: string, codeVerifier?: string): Promise<PerfilFederadoOAuth>;
}
