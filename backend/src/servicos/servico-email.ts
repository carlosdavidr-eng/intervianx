import nodemailer from "nodemailer";

const HOSTINGER_KEY = process.env.HOSTINGER_MAIL_API_KEY || "";
const SMTP_HOST = process.env.SMTP_HOST || "smtp.hostinger.com";
const SMTP_PORT = Number(process.env.SMTP_PORT) || 465;
const SMTP_USER = process.env.SMTP_USER || process.env.EMAIL_REMETENTE_PADRAO || "adm@intervia.net.br";
const SMTP_PASS = process.env.SMTP_PASS || process.env.SMTP_SENHA || "";
const SMTP_SECURE = process.env.SMTP_SECURE !== "false"; // SSL/TLS 465 por padrão

let mailboxIdEmCache: string | null = null;

/**
 * Consulta o mailboxResourceId autenticado na API de E-mail da Hostinger
 */
async function obterMailboxId(): Promise<string | null> {
  if (mailboxIdEmCache) return mailboxIdEmCache;
  if (!HOSTINGER_KEY) return null;

  try {
    const resp = await fetch("https://api.mail.hostinger.com/api/v1/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${HOSTINGER_KEY}`,
        Accept: "application/json",
      },
    });

    if (!resp.ok) {
      const errTexto = await resp.text();
      console.error("[servicoEmail.obterMailboxId] Erro ao consultar /api/v1/me na Hostinger:", resp.status, errTexto);
      return null;
    }

    const data: any = await resp.json();
    const mailboxes = data?.data?.mailboxes || data?.mailboxes;

    if (Array.isArray(mailboxes) && mailboxes.length > 0) {
      mailboxIdEmCache = mailboxes[0].resourceId || mailboxes[0].id || mailboxes[0].mailbox_id || String(mailboxes[0]);
      console.log(`[servicoEmail] Mailbox Hostinger identificada: ${mailboxIdEmCache} (${mailboxes[0].address || ""})`);
      return mailboxIdEmCache;
    }
    return null;
  } catch (erro: any) {
    console.error("[servicoEmail.obterMailboxId] Exceção ao consultar mailbox da Hostinger:", erro.message);
    return null;
  }
}

export const servicoEmail = {
  /**
   * Envia o e-mail de recuperação de senha suportando SMTP e Hostinger API
   */
  async enviarEmailRecuperacaoSenha(dados: {
    nomeDestinatario: string;
    emailDestinatario: string;
    tokenRecuperacao: string;
    ipSolicitacao?: string;
  }): Promise<{ enviado: boolean; mensagem: string }> {
    const urlFrontend = process.env.URL_FRONTEND || "https://intervia.net.br";
    const linkRedefinicao = `${urlFrontend}/admin/redefinir-senha?token=${dados.tokenRecuperacao}`;
    const remetentePadrao = process.env.EMAIL_REMETENTE_PADRAO || SMTP_USER || "adm@intervia.net.br";
    const nomeRemetente = process.env.EMAIL_REMETENTE_NOME || "Intervia";

    const assunto = "🔐 Recuperação de Senha - Intervia";
    const corpoHtml = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Recuperação de Senha - Intervia</title>
  <style>
    body { margin: 0; padding: 0; background-color: #030712; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f3f4f6; }
    .container { max-width: 600px; margin: 40px auto; background: #0b0f19; border: 1px solid #1f2937; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6); }
    .header { background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%); padding: 32px 24px; text-align: center; border-bottom: 1px solid #1f2937; }
    .logo { font-size: 24px; font-weight: 800; color: #38bdf8; letter-spacing: -0.5px; }
    .logo span { color: #818cf8; }
    .content { padding: 36px 32px; }
    h1 { font-size: 20px; font-weight: 700; color: #ffffff; margin-top: 0; margin-bottom: 16px; }
    p { font-size: 15px; line-height: 1.6; color: #9ca3af; margin-bottom: 24px; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); color: #ffffff !important; text-decoration: none; font-weight: 600; font-size: 15px; border-radius: 10px; box-shadow: 0 10px 20px rgba(37, 99, 235, 0.3); }
    .alert-box { background: rgba(30, 41, 59, 0.7); border-left: 4px solid #38bdf8; padding: 16px; border-radius: 8px; margin-bottom: 24px; font-size: 13px; color: #cbd5e1; }
    .footer { background: #030712; padding: 24px; text-align: center; font-size: 12px; color: #6b7280; border-top: 1px solid #111827; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Intervia <span>Brazil</span></div>
      <div style="font-size: 13px; color: #94a3b8; margin-top: 4px;">Segurança & Engenharia de Software</div>
    </div>
    <div class="content">
      <h1>Olá, ${dados.nomeDestinatario || "Operador"}!</h1>
      <p>Recebemos uma solicitação de recuperação de senha para acesso ao Painel Administrativo da <strong>Intervia</strong>.</p>
      
      <div class="btn-container">
        <a href="${linkRedefinicao}" class="btn" target="_blank">Criar Nova Senha de Acesso</a>
      </div>

      <div class="alert-box">
        ⏱️ <strong>Atenção:</strong> Este link é de uso único e expira automaticamente em <strong>30 minutos</strong>.<br>
        ${dados.ipSolicitacao ? `🌐 <strong>IP Solicitante:</strong> ${dados.ipSolicitacao}` : ""}
      </div>

      <p style="font-size: 13px; color: #6b7280;">Se você não solicitou a redefinição de senha, nenhuma ação é necessária. Sua conta permanece 100% segura.</p>
      
      <hr style="border: none; border-top: 1px solid #1f2937; margin: 24px 0;">
      <p style="font-size: 12px; color: #6b7280; word-break: break-all;">Caso o botão acima não funcione, copie e cole o link no seu navegador:<br>
      <a href="${linkRedefinicao}" style="color: #38bdf8;">${linkRedefinicao}</a></p>
    </div>
    <div class="footer">
      © ${new Date().getFullYear()} Intervia Ltda. Todos os direitos reservados.<br>
      Este é um e-mail transacional automático. Por favor, não responda diretamente a esta mensagem.
    </div>
  </div>
</body>
</html>
    `;

    const textoPlano = `
Olá, ${dados.nomeDestinatario || "Operador"}!

Recebemos uma solicitação para redefinir a sua senha no Painel Administrativo da Intervia.

Para criar uma nova senha, acesse o link abaixo (válido por 30 minutos):
${linkRedefinicao}

Se você não fez esta solicitação, desconsidere este e-mail.

Intervia - Segurança da Informação
    `.trim();

    // 1. Tentar Envio via SMTP (Nodemailer) se SMTP_PASS estiver configurada
    if (SMTP_PASS) {
      try {
        const transportador = nodemailer.createTransport({
          host: SMTP_HOST,
          port: SMTP_PORT,
          secure: SMTP_SECURE,
          auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
          },
          tls: {
            rejectUnauthorized: false,
          },
        });

        await transportador.sendMail({
          from: `"${nomeRemetente}" <${remetentePadrao}>`,
          to: dados.emailDestinatario,
          subject: assunto,
          text: textoPlano,
          html: corpoHtml,
        });

        console.log(`[servicoEmail.SMTP] E-mail enviado com sucesso via SMTP para ${dados.emailDestinatario}`);
        return { enviado: true, mensagem: "E-mail enviado com sucesso via SMTP." };
      } catch (erroSmtp: any) {
        console.error("[servicoEmail.SMTP] Erro ao enviar via SMTP:", erroSmtp.message);
      }
    }

    // 2. Tentar Envio via Hostinger Mail REST API
    if (HOSTINGER_KEY) {
      try {
        const mailboxId = await obterMailboxId();
        if (mailboxId) {
          const urlEnvio = `https://api.mail.hostinger.com/api/v1/mailboxes/${encodeURIComponent(mailboxId)}/send`;
          const respEnvio = await fetch(urlEnvio, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${HOSTINGER_KEY}`,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              to: [dados.emailDestinatario],
              displayName: nomeRemetente,
              subject: assunto,
              html: corpoHtml,
              text: textoPlano,
            }),
          });

          if (respEnvio.ok) {
            console.log(`[servicoEmail.HostingerAPI] E-mail enviado com sucesso via Hostinger API para ${dados.emailDestinatario}`);
            return { enviado: true, mensagem: "E-mail enviado com sucesso via Hostinger Mail API." };
          }
        }
      } catch (erroApi: any) {
        console.error("[servicoEmail.HostingerAPI] Erro ao enviar via API Hostinger:", erroApi.message);
      }
    }

    console.warn(`[servicoEmail] Nenhum meio de envio SMTP ou API configurado com sucesso. Link: ${linkRedefinicao}`);
    return { enviado: false, mensagem: "Servidor de e-mail não autenticado (defina credenciais SMTP ou HOSTINGER_MAIL_API_KEY no .env)." };
  },

  async dispararEmailTransacional(params: {
    para: string;
    assunto: string;
    corpoHtml: string;
    textoPlano: string;
  }): Promise<{ enviado: boolean; via?: string; erro?: string }> {
    const destinatario = String(params.para || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destinatario)) {
      return { enviado: false, erro: "E-mail destinatário inválido." };
    }

    const remetentePadrao = process.env.EMAIL_REMETENTE_PADRAO || SMTP_USER || "adm@intervia.net.br";
    const nomeRemetente = process.env.EMAIL_REMETENTE_NOME || "Intervia";

    if (SMTP_PASS) {
      try {
        const transportador = nodemailer.createTransport({
          host: SMTP_HOST,
          port: SMTP_PORT,
          secure: SMTP_SECURE,
          auth: { user: SMTP_USER, pass: SMTP_PASS },
          tls: { rejectUnauthorized: false },
        });
        await transportador.sendMail({
          from: `"${nomeRemetente}" <${remetentePadrao}>`,
          to: destinatario,
          subject: params.assunto,
          text: params.textoPlano,
          html: params.corpoHtml,
        });
        console.log(`[servicoEmail.SMTP] E-mail enviado para ${destinatario} (${params.assunto})`);
        return { enviado: true, via: "SMTP" };
      } catch (erroSmtp: any) {
        console.error("[servicoEmail.SMTP] Falha:", erroSmtp?.message);
      }
    }

    if (HOSTINGER_KEY) {
      try {
        const mailboxId = await obterMailboxId();
        if (mailboxId) {
          const urlEnvio = `https://api.mail.hostinger.com/api/v1/mailboxes/${encodeURIComponent(mailboxId)}/send`;
          const respEnvio = await fetch(urlEnvio, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${HOSTINGER_KEY}`,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              to: [destinatario],
              displayName: nomeRemetente,
              subject: params.assunto,
              html: params.corpoHtml,
              text: params.textoPlano,
            }),
          });
          if (respEnvio.ok) {
            console.log(`[servicoEmail.HostingerAPI] E-mail enviado para ${destinatario}`);
            return { enviado: true, via: "HOSTINGER_API" };
          }
        }
      } catch (erroApi: any) {
        console.error("[servicoEmail.HostingerAPI] Falha:", erroApi?.message);
      }
    }

    return { enviado: false, erro: "Nenhum canal SMTP ou Hostinger Mail API disponível." };
  },

  async enviarEmailConfirmacaoAgendamento(dados: {
    codigoProtocolo: string;
    tokenSeguro?: string | null;
    servicoNome: string;
    clienteNome: string;
    clienteEmail: string;
    clienteTelefone?: string | null;
    dataAgendamento: string;
    horaInicio: string;
    horaFim: string;
    meetLink?: string | null;
    observacoes?: string | null;
    emailOrganizador?: string | null;
    tipo?: "CONFIRMACAO" | "REMARCACAO";
  }): Promise<{ clienteEnviado: boolean; adminEnviado: boolean; destinatarios: string[] }> {
    const urlFrontend = (process.env.URL_FRONTEND || "https://intervia.net.br").replace(/\/+$/, "");
    const dataBr = dados.dataAgendamento.split("-").reverse().join("/");
    const ehRemarcacao = dados.tipo === "REMARCACAO";
    const tituloAcao = ehRemarcacao ? "Reunião Remarcada" : "Reunião Confirmada";
    const linkConsulta =
      dados.tokenSeguro
        ? `${urlFrontend}/agendamento/consultar?codigo=${encodeURIComponent(dados.codigoProtocolo)}&token=${encodeURIComponent(dados.tokenSeguro)}`
        : `${urlFrontend}/agendamento/consultar`;

    const blocoMeetHtml = dados.meetLink
      ? `
      <div style="text-align:center;margin:28px 0;">
        <a href="${dados.meetLink}" target="_blank" style="display:inline-block;padding:14px 30px;background:linear-gradient(135deg,#10b981 0%,#2563eb 100%);color:#ffffff !important;text-decoration:none;font-weight:700;font-size:15px;border-radius:12px;">
          Entrar na Reunião Google Meet ↗
        </a>
        <p style="font-size:12px;color:#94a3b8;margin-top:10px;word-break:break-all;">
          Link da sala: <a href="${dados.meetLink}" style="color:#38bdf8;">${dados.meetLink}</a>
        </p>
      </div>`
      : "";

    const corpoHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#030712;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#f3f4f6;">
  <div style="max-width:600px;margin:32px auto;background:#0b0f19;border:1px solid #1f2937;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 100%);padding:28px 24px;text-align:center;border-bottom:1px solid #1f2937;">
      <div style="font-size:22px;font-weight:800;color:#38bdf8;">Intervia <span style="color:#818cf8;">Brazil</span></div>
      <div style="font-size:13px;color:#94a3b8;margin-top:4px;">Agenda &amp; Google Meet Oficial</div>
    </div>
    <div style="padding:32px 28px;">
      <h1 style="font-size:20px;color:#ffffff;margin:0 0 12px;">${tituloAcao}: ${dados.servicoNome}</h1>
      <p style="font-size:14px;color:#cbd5e1;line-height:1.6;margin:0 0 20px;">
        Olá, <strong>${dados.clienteNome}</strong>! Seu agendamento com a <strong>Intervia</strong> está confirmado no <strong>Horário Oficial de Brasília (GMT-03:00)</strong>.
      </p>
      <div style="background:#111827;border:1px solid #1f2937;border-radius:12px;padding:18px;font-size:14px;color:#e5e7eb;line-height:1.8;">
        <div><strong>Protocolo:</strong> ${dados.codigoProtocolo}</div>
        <div><strong>Data:</strong> ${dataBr}</div>
        <div><strong>Horário:</strong> ${dados.horaInicio} às ${dados.horaFim} (Brasília)</div>
        <div><strong>Participante:</strong> ${dados.clienteNome} (${dados.clienteEmail})</div>
        ${dados.clienteTelefone ? `<div><strong>WhatsApp:</strong> ${dados.clienteTelefone}</div>` : ""}
        ${dados.observacoes ? `<div><strong>Observações:</strong> ${dados.observacoes}</div>` : ""}
      </div>
      ${blocoMeetHtml}
      <p style="font-size:12px;color:#94a3b8;text-align:center;margin-top:20px;">
        Precisa consultar ou remarcar? <a href="${linkConsulta}" style="color:#38bdf8;">Gerenciar meu agendamento</a>
      </p>
    </div>
    <div style="background:#030712;padding:18px;text-align:center;font-size:11px;color:#6b7280;border-top:1px solid #111827;">
      © ${new Date().getFullYear()} INTERVIA SOLUCOES DE INFORMATICA LTDA • CNPJ 10.388.952/0001-88
    </div>
  </div>
</body>
</html>`;

    const textoPlano = [
      `${tituloAcao} — ${dados.servicoNome} (Intervia)`,
      `Protocolo: ${dados.codigoProtocolo}`,
      `Cliente: ${dados.clienteNome} (${dados.clienteEmail})`,
      `Data: ${dataBr} | Horário: ${dados.horaInicio} às ${dados.horaFim} (Horário de Brasília)`,
      dados.meetLink ? `Link Google Meet: ${dados.meetLink}` : "",
      `Gerenciar agendamento: ${linkConsulta}`,
    ]
      .filter(Boolean)
      .join("\n");

    const assuntoCliente = `${tituloAcao}: ${dados.servicoNome} (${dataBr} às ${dados.horaInicio}) — Intervia`;
    const assuntoAdmin = `[Agenda] ${tituloAcao}: ${dados.clienteNome} (${dataBr} às ${dados.horaInicio})`;

    const emailAdminAlvo = (
      dados.emailOrganizador ||
      process.env.GOOGLE_CALENDAR_ADMIN_EMAIL ||
      "intervia@gmail.com"
    ).trim();

    const destinatarios: string[] = [];
    const resCliente = await this.dispararEmailTransacional({
      para: dados.clienteEmail,
      assunto: assuntoCliente,
      corpoHtml,
      textoPlano,
    });
    if (resCliente.enviado) destinatarios.push(dados.clienteEmail);

    let adminEnviado = false;
    if (emailAdminAlvo && emailAdminAlvo.toLowerCase() !== dados.clienteEmail.trim().toLowerCase()) {
      const resAdmin = await this.dispararEmailTransacional({
        para: emailAdminAlvo,
        assunto: assuntoAdmin,
        corpoHtml,
        textoPlano,
      });
      adminEnviado = resAdmin.enviado;
      if (resAdmin.enviado) destinatarios.push(emailAdminAlvo);
    }

    return {
      clienteEnviado: resCliente.enviado,
      adminEnviado,
      destinatarios,
    };
  },
};
