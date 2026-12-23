import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../../.env") });

async function testarDashboardAutenticado() {
  const urlBase = process.env.URL_BACKEND || "http://localhost:3333";
  const email = process.env.EMAIL_ADMIN || process.env.ADMIN_PADRAO_EMAIL || "adm@intervia.net.br";
  const senha = process.env.ADMIN_SENHA_INICIAL || process.env.ADMIN_PADRAO_SENHA;

  if (!senha) {
    console.error("❌ ERRO: Defina ADMIN_SENHA_INICIAL ou ADMIN_PADRAO_SENHA no arquivo .env");
    process.exit(1);
  }

  try {
    // 1. Faz o login
    const resLogin = await fetch(`${urlBase}/api/admin/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, senha }),
    });
    const dadosLogin: any = await resLogin.json();
    const token = dadosLogin.dados?.token;

    if (!token) {
      console.error("❌ Falha no login:", dadosLogin);
      return;
    }

    // 2. Consulta os dados do usuario logado (/me)
    const resMe = await fetch(`${urlBase}/api/admin/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const dadosMe = await resMe.json();
    console.log("DADOS USUARIO LOGADO (/me):", dadosMe);

    // 3. Consulta as configuracoes do sistema (/configuracoes)
    const resConfig = await fetch(`${urlBase}/api/admin/configuracoes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const dadosConfig = await resConfig.json();
    console.log("CONFIGURACOES DO SITE:", dadosConfig);
  } catch (err) {
    console.error("ERRO TESTE DASHBOARD:", err);
  }
}

testarDashboardAutenticado();
