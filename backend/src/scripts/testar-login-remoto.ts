import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../../.env") });

async function testarLoginRemoto() {
  const urlApi = process.env.URL_BACKEND || "https://api.intervia.net.br";
  const email = process.env.EMAIL_ADMIN || process.env.ADMIN_PADRAO_EMAIL || "adm@intervia.net.br";
  const senha = process.env.ADMIN_SENHA_INICIAL || process.env.ADMIN_PADRAO_SENHA;

  if (!senha) {
    console.error("❌ ERRO: Defina ADMIN_SENHA_INICIAL ou ADMIN_PADRAO_SENHA no arquivo .env");
    process.exit(1);
  }

  try {
    const res = await fetch(`${urlApi}/api/admin/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        senha,
      }),
    });
    const dados = await res.json();
    console.log("STATUS HTTP:", res.status);
    console.log("RESPOSTA API LOGIN:", JSON.stringify(dados, null, 2));
  } catch (err) {
    console.error("ERRO FETCH:", err);
  }
}

testarLoginRemoto();
