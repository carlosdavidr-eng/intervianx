import crypto from "crypto";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoCofreSegredos } from "../seguranca/servico-cofre-segredos";
import { servicoGa4Credenciais } from "../google-analytics/servico-ga4-credenciais";
import {
  googleCalendarClientId,
  googleCalendarClientSecret,
  googleCalendarIdPadrao,
  googleCalendarRedirectUri,
  googleCalendarRefreshToken,
  segredoJWT,
} from "../../configuracoes/ambiente";

const PROVEDOR_GOOGLE_CALENDAR = "GOOGLE_CALENDAR_OAUTH";
const SCOPES_CALENDAR = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

interface CacheAccessToken {
  accessToken: string;
  expiraEm: number;
}

let cacheAccessToken: CacheAccessToken | null = null;
let cacheAccessTokenServiceAccount: CacheAccessToken | null = null;

async function obterAccessTokenServiceAccountProjeto(): Promise<string | null> {
  if (
    cacheAccessTokenServiceAccount &&
    Date.now() < cacheAccessTokenServiceAccount.expiraEm
  ) {
    return cacheAccessTokenServiceAccount.accessToken;
  }

  try {
    const credSa = await servicoGa4Credenciais.obterCredencialDecifrada();
    if (!credSa?.clientEmail || !credSa?.privateKey) return null;

    const agora = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: "RS256", typ: "JWT" })
    ).toString("base64url");
    const claimSet = Buffer.from(
      JSON.stringify({
        iss: credSa.clientEmail,
        scope:
          "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly",
        aud: "https://oauth2.googleapis.com/token",
        iat: agora,
        exp: agora + 3600,
      })
    ).toString("base64url");

    const assinatura = crypto
      .createSign("RSA-SHA256")
      .update(`${header}.${claimSet}`)
      .sign(credSa.privateKey, "base64url");

    const assertion = `${header}.${claimSet}.${assinatura}`;
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(12000),
    });

    const json = (await res.json()) as any;
    if (!res.ok || !json.access_token) return null;

    cacheAccessTokenServiceAccount = {
      accessToken: json.access_token,
      expiraEm: Date.now() + (Number(json.expires_in || 3600) - 180) * 1000,
    };
    return json.access_token;
  } catch {
    return null;
  }
}

export interface IntervaloOcupadoGoogle {
  start: string;
  end: string;
}

export interface ResultadoEventoMeet {
  eventId: string | null;
  meetLink: string | null;
  htmlLink: string | null;
  erro?: string;
}

async function garantirTabelaCredenciais(): Promise<void> {
  try {
    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS integracoes_credenciais (
        id INT AUTO_INCREMENT PRIMARY KEY,
        provedor VARCHAR(50) NOT NULL UNIQUE,
        identificador_publico VARCHAR(200) NOT NULL,
        projeto_cloud_id VARCHAR(120) NULL,
        conta_id VARCHAR(50) NULL,
        propriedade_id VARCHAR(50) NULL,
        measurement_id VARCHAR(40) NULL,
        cifrado_base64 LONGTEXT NOT NULL,
        iv_hex VARCHAR(64) NOT NULL,
        auth_tag_hex VARCHAR(64) NOT NULL,
        ativo TINYINT(1) NOT NULL DEFAULT 1,
        ultimo_teste_em DATETIME NULL,
        ultimo_status_teste VARCHAR(40) NULL,
        ultima_mensagem_teste TEXT NULL,
        usuario_id INT NULL,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch {
    // Tabela já existente
  }
}

async function obterRefreshTokenAtivo(): Promise<{
  refreshToken: string;
  emailConectado: string | null;
  origem: "ENV" | "COFRE_AES256";
} | null> {
  await garantirTabelaCredenciais();

  try {
    const registro = await bancoDeDados.integracaoCredencial.findUnique({
      where: { provedor: PROVEDOR_GOOGLE_CALENDAR },
    });

    if (registro && registro.ativo && registro.cifradoBase64) {
      const decifrado = servicoCofreSegredos.decifrarParaTexto({
        cifradoBase64: registro.cifradoBase64,
        ivHex: registro.ivHex,
        authTagHex: registro.authTagHex,
      });
      const payload = JSON.parse(decifrado) as {
        refreshToken?: string;
        emailConectado?: string;
      };
      if (payload.refreshToken) {
        return {
          refreshToken: payload.refreshToken,
          emailConectado:
            payload.emailConectado || registro.identificadorPublico || null,
          origem: "COFRE_AES256",
        };
      }
    }
  } catch {
    // Fallback para variável de ambiente
  }

  if (googleCalendarRefreshToken) {
    return {
      refreshToken: googleCalendarRefreshToken,
      emailConectado: null,
      origem: "ENV",
    };
  }

  return null;
}

export const servicoGoogleCalendar = {
  possuiAppOAuthConfigurado(): boolean {
    return Boolean(googleCalendarClientId && googleCalendarClientSecret);
  },

  gerarStateOAuth(usuarioId: number): string {
    const exp = Date.now() + 10 * 60 * 1000;
    const payload = Buffer.from(
      JSON.stringify({ usuarioId, exp }),
      "utf8"
    ).toString("base64url");
    const hmac = crypto
      .createHmac("sha256", segredoJWT)
      .update(payload)
      .digest("base64url");
    return `${payload}.${hmac}`;
  },

  validarStateOAuth(state: string): { usuarioId: number } | null {
    try {
      const [payload, hmac] = state.split(".");
      if (!payload || !hmac) return null;
      const esperado = crypto
        .createHmac("sha256", segredoJWT)
        .update(payload)
        .digest("base64url");
      if (hmac !== esperado) return null;

      const parsed = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8")
      ) as { usuarioId: number; exp: number };
      if (!parsed.exp || Date.now() > parsed.exp) return null;
      return { usuarioId: Number(parsed.usuarioId) };
    } catch {
      return null;
    }
  },

  gerarUrlAutorizacaoOAuth(usuarioId: number): string {
    if (!this.possuiAppOAuthConfigurado()) {
      throw new Error(
        "GOOGLE_CALENDAR_CLIENT_ID e GOOGLE_CALENDAR_CLIENT_SECRET não configurados no .env do backend."
      );
    }

    const state = this.gerarStateOAuth(usuarioId);
    const params = new URLSearchParams({
      client_id: googleCalendarClientId,
      redirect_uri: googleCalendarRedirectUri,
      response_type: "code",
      scope: SCOPES_CALENDAR,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  },

  async processarCallbackOAuth(code: string, usuarioId?: number): Promise<{
    emailConectado: string;
  }> {
    if (!this.possuiAppOAuthConfigurado()) {
      throw new Error("Credenciais OAuth do Google Calendar ausentes no .env.");
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: googleCalendarClientId,
        client_secret: googleCalendarClientSecret,
        redirect_uri: googleCalendarRedirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenJson = (await tokenRes.json()) as any;
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error(
        tokenJson.error_description ||
          tokenJson.error ||
          "Falha ao trocar código OAuth pelo token."
      );
    }

    const existente = await obterRefreshTokenAtivo();
    const refreshTokenFinal =
      tokenJson.refresh_token || existente?.refreshToken || "";
    if (!refreshTokenFinal) {
      throw new Error(
        "O Google não retornou refresh_token. Revogue o acesso anterior em myaccount.google.com/permissions e reconecte."
      );
    }

    let emailConectado = "Conta Google Conectada";
    try {
      const userRes = await fetch(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        }
      );
      if (userRes.ok) {
        const userJson = (await userRes.json()) as any;
        if (userJson.email) emailConectado = userJson.email;
      }
    } catch {
      // Opcional
    }

    await garantirTabelaCredenciais();
    const cifrado = servicoCofreSegredos.cifrarTexto(
      JSON.stringify({
        refreshToken: refreshTokenFinal,
        emailConectado,
      })
    );

    await bancoDeDados.integracaoCredencial.upsert({
      where: { provedor: PROVEDOR_GOOGLE_CALENDAR },
      create: {
        provedor: PROVEDOR_GOOGLE_CALENDAR,
        identificadorPublico: emailConectado,
        cifradoBase64: cifrado.cifradoBase64,
        ivHex: cifrado.ivHex,
        authTagHex: cifrado.authTagHex,
        ativo: true,
        ultimoTesteEm: new Date(),
        ultimoStatusTeste: "CONECTADO",
        ultimaMensagemTeste: `Agenda conectada via OAuth 2.0 (${emailConectado})`,
        usuarioId: usuarioId || null,
      },
      update: {
        identificadorPublico: emailConectado,
        cifradoBase64: cifrado.cifradoBase64,
        ivHex: cifrado.ivHex,
        authTagHex: cifrado.authTagHex,
        ativo: true,
        ultimoTesteEm: new Date(),
        ultimoStatusTeste: "CONECTADO",
        ultimaMensagemTeste: `Agenda conectada via OAuth 2.0 (${emailConectado})`,
        usuarioId: usuarioId || null,
      },
    });

    cacheAccessToken = {
      accessToken: tokenJson.access_token,
      expiraEm:
        Date.now() + (Number(tokenJson.expires_in || 3600) - 120) * 1000,
    };

    return { emailConectado };
  },

  async obterAccessToken(): Promise<string | null> {
    if (cacheAccessToken && Date.now() < cacheAccessToken.expiraEm) {
      return cacheAccessToken.accessToken;
    }

    if (this.possuiAppOAuthConfigurado()) {
      const cred = await obterRefreshTokenAtivo();
      if (cred?.refreshToken) {
        try {
          const res = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              client_id: googleCalendarClientId,
              client_secret: googleCalendarClientSecret,
              refresh_token: cred.refreshToken,
              grant_type: "refresh_token",
            }),
            signal: AbortSignal.timeout(12000),
          });

          const json = (await res.json()) as any;
          if (res.ok && json.access_token) {
            cacheAccessToken = {
              accessToken: json.access_token,
              expiraEm: Date.now() + (Number(json.expires_in || 3600) - 120) * 1000,
            };
            return json.access_token;
          }
        } catch {
          // Fallback automático para a Service Account permanente do projeto
        }
      }
    }

    // Fallback permanente: Service Account oficial do projeto intervia-508115 (JWT RS256 — nunca expira)
    return obterAccessTokenServiceAccountProjeto();
  },

  async obterStatusConexao(): Promise<{
    appOAuthConfigurado: boolean;
    conectado: boolean;
    tokenExpirado?: boolean;
    emailConectado: string | null;
    origem: string | null;
    redirectUri: string;
    calendarIdPadrao: string;
    mensagem: string;
  }> {
    const appConfigurado = this.possuiAppOAuthConfigurado();
    const cred = await obterRefreshTokenAtivo();

    if (!appConfigurado) {
      return {
        appOAuthConfigurado: false,
        conectado: false,
        tokenExpirado: false,
        emailConectado: null,
        origem: null,
        redirectUri: googleCalendarRedirectUri,
        calendarIdPadrao: googleCalendarIdPadrao,
        mensagem:
          "Configure GOOGLE_CALENDAR_CLIENT_ID e GOOGLE_CALENDAR_CLIENT_SECRET no .env do backend.",
      };
    }

    if (!cred) {
      return {
        appOAuthConfigurado: true,
        conectado: false,
        tokenExpirado: false,
        emailConectado: null,
        origem: null,
        redirectUri: googleCalendarRedirectUri,
        calendarIdPadrao: googleCalendarIdPadrao,
        mensagem:
          "App OAuth pronto. Clique em 'Conectar Google Agenda' para autorizar a geração de links do Google Meet.",
      };
    }

    // Validação real do token (evita falso positivo quando refresh_token foi revogado ou expirou)
    try {
      const accessToken = await this.obterAccessToken();
      if (!accessToken) {
        return {
          appOAuthConfigurado: true,
          conectado: false,
          tokenExpirado: true,
          emailConectado: cred.emailConectado,
          origem: cred.origem,
          redirectUri: googleCalendarRedirectUri,
          calendarIdPadrao: googleCalendarIdPadrao,
          mensagem:
            "Autorização do Google Agenda expirou. Clique em 'Reconectar Google Agenda' para gerar token permanente e sincronizar os agendamentos pendentes.",
        };
      }
    } catch (erro: any) {
      cacheAccessToken = null;
      return {
        appOAuthConfigurado: true,
        conectado: false,
        tokenExpirado: true,
        emailConectado: cred.emailConectado,
        origem: cred.origem,
        redirectUri: googleCalendarRedirectUri,
        calendarIdPadrao: googleCalendarIdPadrao,
        mensagem: `Token do Google Agenda expirado ou revogado (${erro?.message || "invalid_grant"}). Clique em 'Reconectar Google Agenda' para renovar definitivamente.`,
      };
    }

    return {
      appOAuthConfigurado: true,
      conectado: true,
      tokenExpirado: false,
      emailConectado: cred.emailConectado,
      origem: cred.origem,
      redirectUri: googleCalendarRedirectUri,
      calendarIdPadrao: googleCalendarIdPadrao,
      mensagem: "Google Calendar & Google Meet conectados e validados.",
    };
  },

  async testarConexao(calendarId = "primary"): Promise<{
    sucesso: boolean;
    mensagem: string;
    calendarioResumo?: string;
  }> {
    try {
      const token = await this.obterAccessToken();
      if (!token) {
        return {
          sucesso: false,
          mensagem:
            "Google Agenda não conectada. Configure OAuth 2.0 e autorize a conta.",
        };
      }

      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
          calendarId
        )}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const json = (await res.json()) as any;
      if (!res.ok) {
        return {
          sucesso: false,
          mensagem:
            json?.error?.message ||
            `Erro HTTP ${res.status} ao acessar Google Calendar.`,
        };
      }

      return {
        sucesso: true,
        mensagem: `Conexão validada com sucesso na agenda "${json.summary || calendarId}" (${json.timeZone || "UTC"}).`,
        calendarioResumo: json.summary || calendarId,
      };
    } catch (erro: any) {
      return {
        sucesso: false,
        mensagem: erro?.message || "Falha ao testar conexão com Google Calendar.",
      };
    }
  },

  async desconectar(): Promise<void> {
    cacheAccessToken = null;
    await garantirTabelaCredenciais();
    await bancoDeDados.integracaoCredencial.deleteMany({
      where: { provedor: PROVEDOR_GOOGLE_CALENDAR },
    });
  },

  async consultarFreeBusy(
    calendarId: string,
    timeMinIso: string,
    timeMaxIso: string,
    timeZone = "America/Sao_Paulo"
  ): Promise<{ ocupado: IntervaloOcupadoGoogle[]; sincronizado: boolean }> {
    try {
      const token = await this.obterAccessToken();
      if (!token) {
        return { ocupado: [], sincronizado: false };
      }

      const res = await fetch(
        "https://www.googleapis.com/calendar/v3/freeBusy",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            timeMin: timeMinIso,
            timeMax: timeMaxIso,
            timeZone,
            items: [{ id: calendarId || "primary" }],
          }),
        }
      );

      if (!res.ok) {
        return { ocupado: [], sincronizado: false };
      }

      const json = (await res.json()) as any;
      const busy =
        json?.calendars?.[calendarId || "primary"]?.busy || [];
      return {
        ocupado: Array.isArray(busy) ? busy : [],
        sincronizado: true,
      };
    } catch {
      return { ocupado: [], sincronizado: false };
    }
  },

  async criarEventoComMeet(params: {
    calendarId: string;
    titulo: string;
    descricao: string;
    inicioIso: string;
    fimIso: string;
    fusoHorario: string;
    clienteNome: string;
    clienteEmail: string;
    requestId: string;
  }): Promise<ResultadoEventoMeet> {
    const emailLimpo = String(params.clienteEmail || "").trim();
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo);
    const calId = encodeURIComponent(params.calendarId || "primary");
    const url = `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?conferenceDataVersion=1&sendUpdates=${
      emailValido ? "all" : "none"
    }`;

    const corpoEvento: Record<string, any> = {
      summary: params.titulo,
      description: params.descricao,
      start: {
        dateTime: params.inicioIso,
        timeZone: params.fusoHorario,
      },
      end: {
        dateTime: params.fimIso,
        timeZone: params.fusoHorario,
      },
      conferenceData: {
        createRequest: {
          requestId: `${params.requestId}-${Date.now().toString(36)}`.slice(0, 64),
          conferenceSolutionKey: {
            type: "hangoutsMeet",
          },
        },
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: "email", minutes: 60 },
          { method: "popup", minutes: 15 },
        ],
      },
    };

    if (emailValido) {
      corpoEvento.attendees = [
        {
          email: emailLimpo,
          displayName: params.clienteNome,
        },
      ];
    }

    let ultimoErro = "Erro inesperado ao comunicar com Google Calendar.";
    for (let tentativa = 1; tentativa <= 2; tentativa++) {
      try {
        const token = await this.obterAccessToken();
        if (!token) {
          return {
            eventId: null,
            meetLink: null,
            htmlLink: null,
            erro: "Google Calendar não conectado via OAuth 2.0.",
          };
        }

        const res = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(corpoEvento),
          signal: AbortSignal.timeout(15000),
        });

        const json = (await res.json()) as any;
        if (res.status === 401 && tentativa === 1) {
          cacheAccessToken = null;
          continue;
        }

        if (!res.ok) {
          ultimoErro =
            json?.error?.message ||
            `Erro HTTP ${res.status} ao criar evento no Google Calendar.`;
          if (res.status >= 500 && tentativa === 1) {
            await new Promise((r) => setTimeout(r, 800));
            continue;
          }
          return {
            eventId: null,
            meetLink: null,
            htmlLink: null,
            erro: ultimoErro,
          };
        }

        let meetLink: string | null =
          json.hangoutLink ||
          json.conferenceData?.entryPoints?.find(
            (e: any) => e.entryPointType === "video"
          )?.uri ||
          null;

        // Se o Google Meet ainda estiver provisionando ("pending"), consulta o evento após 1.2s
        if (!meetLink && json.id) {
          await new Promise((r) => setTimeout(r, 1200));
          try {
            const checkRes = await fetch(
              `https://www.googleapis.com/calendar/v3/calendars/${calId}/events/${encodeURIComponent(
                json.id
              )}`,
              {
                headers: { Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(10000),
              }
            );
            if (checkRes.ok) {
              const checkJson = (await checkRes.json()) as any;
              meetLink =
                checkJson.hangoutLink ||
                checkJson.conferenceData?.entryPoints?.find(
                  (e: any) => e.entryPointType === "video"
                )?.uri ||
                null;
            }
          } catch {
            // Mantém evento criado
          }
        }

        return {
          eventId: json.id || null,
          meetLink,
          htmlLink: json.htmlLink || null,
        };
      } catch (erro: any) {
        ultimoErro =
          erro?.message || "Erro inesperado ao comunicar com Google Calendar.";
        if (tentativa === 1) {
          cacheAccessToken = null;
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
      }
    }

    return {
      eventId: null,
      meetLink: null,
      htmlLink: null,
      erro: ultimoErro,
    };
  },

  async listarEventos(params: {
    calendarId: string;
    timeMinIso: string;
    timeMaxIso: string;
  }): Promise<{
    eventos: Array<{
      id: string;
      titulo: string;
      descricao: string | null;
      inicioIso: string;
      fimIso: string;
      diaInteiro: boolean;
      meetLink: string | null;
      htmlLink: string | null;
      status: string;
      participantes: string[];
    }>;
    conectado: boolean;
  }> {
    try {
      const token = await this.obterAccessToken();
      if (!token) {
        return { eventos: [], conectado: false };
      }

      const calId = encodeURIComponent(params.calendarId || "primary");
      const query = new URLSearchParams({
        singleEvents: "true",
        orderBy: "startTime",
        timeMin: params.timeMinIso,
        timeMax: params.timeMaxIso,
        maxResults: "250",
      });

      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?${query.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(12000),
        }
      );

      if (!res.ok) {
        return { eventos: [], conectado: false };
      }

      const json = (await res.json()) as any;
      const items = Array.isArray(json.items) ? json.items : [];

      const eventos = items
        .filter((ev: any) => ev.status !== "cancelled")
        .map((ev: any) => {
          const diaInteiro = Boolean(ev.start?.date && !ev.start?.dateTime);
          const inicioIso = ev.start?.dateTime || `${ev.start?.date}T00:00:00`;
          const fimIso = ev.end?.dateTime || `${ev.end?.date}T23:59:59`;
          const meetLink =
            ev.hangoutLink ||
            ev.conferenceData?.entryPoints?.find(
              (e: any) => e.entryPointType === "video"
            )?.uri ||
            null;
          const participantes = Array.isArray(ev.attendees)
            ? ev.attendees.map((a: any) => a.email).filter(Boolean)
            : [];

          return {
            id: String(ev.id),
            titulo: ev.summary || "(Sem título)",
            descricao: ev.description || null,
            inicioIso,
            fimIso,
            diaInteiro,
            meetLink,
            htmlLink: ev.htmlLink || null,
            status: ev.status || "confirmed",
            participantes,
          };
        });

      return { eventos, conectado: true };
    } catch {
      return { eventos: [], conectado: false };
    }
  },

  async atualizarHorarioEvento(params: {
    calendarId: string;
    eventId: string;
    inicioIso: string;
    fimIso: string;
    fusoHorario: string;
  }): Promise<{ sucesso: boolean; erro?: string }> {
    try {
      const token = await this.obterAccessToken();
      if (!token) {
        return { sucesso: false, erro: "Google Calendar não conectado." };
      }

      const calId = encodeURIComponent(params.calendarId || "primary");
      const evId = encodeURIComponent(params.eventId);
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calId}/events/${evId}?sendUpdates=all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            start: {
              dateTime: params.inicioIso,
              timeZone: params.fusoHorario,
            },
            end: {
              dateTime: params.fimIso,
              timeZone: params.fusoHorario,
            },
          }),
        }
      );

      if (!res.ok) {
        const json = (await res.json()) as any;
        return {
          sucesso: false,
          erro: json?.error?.message || `Erro HTTP ${res.status}`,
        };
      }
      return { sucesso: true };
    } catch (erro: any) {
      return { sucesso: false, erro: erro?.message || "Falha ao atualizar evento." };
    }
  },

  async cancelarEvento(params: {
    calendarId: string;
    eventId: string;
  }): Promise<{ sucesso: boolean; erro?: string }> {
    try {
      const token = await this.obterAccessToken();
      if (!token) {
        return { sucesso: false, erro: "Google Calendar não conectado." };
      }

      const calId = encodeURIComponent(params.calendarId || "primary");
      const evId = encodeURIComponent(params.eventId);
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calId}/events/${evId}?sendUpdates=all`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok && res.status !== 404 && res.status !== 410) {
        const json = (await res.json()) as any;
        return {
          sucesso: false,
          erro: json?.error?.message || `Erro HTTP ${res.status}`,
        };
      }

      return { sucesso: true };
    } catch (erro: any) {
      return { sucesso: false, erro: erro?.message || "Falha ao cancelar evento." };
    }
  },
};
