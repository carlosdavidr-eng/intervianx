import dotenv from "dotenv";
import path from "path";
import fs from "fs";

export function carregarVariaveisAmbiente(): void {
  const backendDir = path.resolve(__dirname, "../..");
  const rootDir = path.resolve(backendDir, "..");

  const nodeEnv = process.env.NODE_ENV || process.env.AMBIENTE || "";
  const isProd =
    nodeEnv.toLowerCase() === "production" ||
    nodeEnv.toLowerCase() === "producao" ||
    process.env.AMBIENTE === "producao";

  // Lista de arquivos .env candidatos em ordem de prioridade
  const arquivosCandidatos = isProd
    ? [
        path.join(backendDir, ".env.producao"),
        path.join(backendDir, ".env.production"),
        path.join(rootDir, ".env.producao"),
        path.join(rootDir, ".env.production"),
        path.join(backendDir, ".env"),
        path.join(rootDir, ".env"),
      ]
    : [
        path.join(backendDir, ".env.local"),
        path.join(backendDir, ".env"),
        path.join(rootDir, ".env"),
        path.join(backendDir, ".env.producao"),
        path.join(backendDir, ".env.production"),
      ];

  let carregouAlgum = false;
  for (const arq of arquivosCandidatos) {
    if (fs.existsSync(arq)) {
      dotenv.config({ path: arq, override: false });
      carregouAlgum = true;
    }
  }

  // Fallback padrão se nenhum foi encontrado explicitamente
  if (!carregouAlgum) {
    dotenv.config();
  }
}

// Executa imediatamente no carregamento do módulo
carregarVariaveisAmbiente();

export const ambiente =
  process.env.AMBIENTE ||
  (process.env.NODE_ENV === "production" ? "producao" : "desenvolvimento");
export const porta: number | string =
  process.env.PORT || process.env.PORTA || 3333;
export const urlFrontend =
  process.env.URL_FRONTEND || (ambiente === "producao" ? "https://intervia.net.br" : "http://localhost:3000");
export const urlBackend =
  process.env.URL_BACKEND || (ambiente === "producao" ? "https://api.intervia.net.br" : "http://localhost:3333");

// Domínio e Identidade Corporativa
export const dominioEmpresa =
  process.env.DOMINIO_EMPRESA || "intervia.net.br";

// Autenticação e Criptografia (Fail-Fast — VULN-04 Remediada)
const rawSegredoJwt = process.env.SEGREDO_JWT?.trim() || "";
if (!rawSegredoJwt || rawSegredoJwt.length < 32 || rawSegredoJwt.includes("padrao")) {
  throw new Error(
    "[SEGURANÇA CRÍTICA — VULN-04] SEGREDO_JWT é obrigatório e deve possuir no mínimo 32 caracteres seguros."
  );
}
export const segredoJWT = rawSegredoJwt;
export const duracaoToken = process.env.DURACAO_TOKEN || "24h";
export const duracaoTokenAtualizacao =
  process.env.DURACAO_TOKEN_ATUALIZACAO || "7d";
export const chaveCriptografia = process.env.CHAVE_CRIPTOGRAFIA || "";
export const cofreChaveAes256 = process.env.COFRE_CHAVE_AES256?.trim() || "";
if (!cofreChaveAes256 || cofreChaveAes256.length < 32) {
  throw new Error(
    "[SEGURANÇA CRÍTICA — VULN-04] COFRE_CHAVE_AES256 é obrigatório (mínimo 32 caracteres)."
  );
}

// Integrações de Inteligência Artificial
export const chaveApiGemini =
  process.env.GEMINI_API_KEY || process.env.CHAVE_API_GEMINI || "";
export const geminiApiName = process.env.GEMINI_API_NAME || "";
export const geminiProjectName = process.env.GEMINI_PROJECT_NAME || "";
export const geminiProjectNumber = process.env.GEMINI_PROJECT_NUMBER || "";
export const geminiModel = process.env.GEMINI_MODEL || "gemini-1.5-flash";

// Armazenamento de Arquivos
export const caminhoImagens = process.env.CAMINHO_IMAGENS || "./uploads";

// Políticas de Segurança e Rate Limiting
export const taxaRequisicoesPorMinuto =
  Number(process.env.TAXA_REQUISICOES_POR_MINUTO) || 300;
export const taxaLoginPorMinuto =
  Number(process.env.TAXA_LOGIN_POR_MINUTO) || 15;
export const taxaFormularioPorMinuto =
  Number(process.env.TAXA_FORMULARIO_POR_MINUTO) || 10;

// Integração Google Calendar & Google Meet (OAuth 2.0)
export const googleCalendarClientId =
  process.env.GOOGLE_CALENDAR_CLIENT_ID || "";
export const googleCalendarClientSecret =
  process.env.GOOGLE_CALENDAR_CLIENT_SECRET || "";
export const googleCalendarRedirectUri =
  process.env.GOOGLE_CALENDAR_REDIRECT_URI ||
  `${urlBackend}/api/admin/agendamentos/google/callback`;
export const googleCalendarRefreshToken =
  process.env.GOOGLE_CALENDAR_REFRESH_TOKEN || "";
export const googleCalendarIdPadrao =
  process.env.GOOGLE_CALENDAR_ID || "primary";

// Revalidação de Cache e Scripts Administrativos
export const cacheSecret = process.env.CACHE_SECRET || "";
export const adminPadraoEmail =
  process.env.ADMIN_PADRAO_EMAIL || "adm@intervia.net.br";
export const adminPadraoSenha = process.env.ADMIN_PADRAO_SENHA || "";
export const adminSenhaInicial = process.env.ADMIN_SENHA_INICIAL || "";

// Conexão SSH
export const sshHost = process.env.SSH_HOST || "";
export const sshPort = Number(process.env.SSH_PORT) || 22;
export const sshUser = process.env.SSH_USER || "";
export const sshPass = process.env.SSH_PASS || "";

// Validação Fail-Fast de DATABASE_URL
if (!process.env.DATABASE_URL?.trim()) {
  throw new Error("[SEGURANÇA CRÍTICA — VULN-01] DATABASE_URL não definida no ambiente.");
}