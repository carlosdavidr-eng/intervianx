import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

async function testarEnvioSmtp() {
  const host = process.env.SMTP_HOST || "smtp.hostinger.com";
  const port = Number(process.env.SMTP_PORT) || 465;
  const user = process.env.SMTP_USER || "adm@intervia.net.br";
  const pass = process.env.SMTP_PASS || "";
  if (!pass) {
    throw new Error("Defina SMTP_PASS no arquivo .env antes de executar o teste SMTP.");
  }

  console.log(`[TESTE SMTP] Conectando a ${host}:${port} com usuário ${user}...`);

  const transportador = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  try {
    // 1. Verifica conexão
    await transportador.verify();
    console.log("✅ Conexão e autenticação SMTP estabelecidas com sucesso na Hostinger!");

    // 2. Envia e-mail de teste
    const info = await transportador.sendMail({
      from: `"Intervia" <${user}>`,
      to: user,
      subject: "🧪 Teste de Conexão SMTP - Intervia",
      text: "Este é um teste de validação de envio de e-mail via SMTP da Hostinger.",
      html: "<h3>✅ Conexão SMTP Operacional!</h3><p>O servidor de e-mail da Hostinger está autenticado e enviando mensagens com sucesso.</p>",
    });

    console.log(`✅ E-mail de teste enviado com sucesso! Message ID: ${info.messageId}`);
  } catch (erro: any) {
    console.error("❌ Falha na autenticação ou envio SMTP:", erro.message);
  }
}

testarEnvioSmtp();
