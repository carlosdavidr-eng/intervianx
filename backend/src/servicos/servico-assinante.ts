import crypto from "crypto";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";

export interface DadosAberturaChamado {
  cpfCnpj: string;
  nomeAssinante: string;
  contatoWhatsapp?: string;
  tipo: "reparo" | "ouvidoria" | "desbloqueio" | "financeiro";
  categoria: string;
  descricao: string;
  prioridade?: "normal" | "alta" | "urgente";
  ipOrigem?: string;
  userAgent?: string;
}

export class ServicoAssinante {
  public normalizarDocumento(doc: string): string {
    return String(doc || "").replace(/\D/g, "").slice(0, 14);
  }

  public formatarDocumento(docLimpo: string): string {
    if (docLimpo.length === 11) {
      return docLimpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }
    if (docLimpo.length === 14) {
      return docLimpo.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
    }
    return docLimpo;
  }

  private mascararNome(nome: string): string {
    const partes = nome.trim().split(/\s+/);
    if (partes.length <= 1) return nome;
    return `${partes[0]} ${partes.slice(1).map((p) => (p.length > 2 ? `${p[0]}***` : p)).join(" ")}`;
  }

  public gerarProtocolo(tipo: string): string {
    const ano = new Date().getFullYear();
    const prefixo = tipo === "ouvidoria" ? "OUV" : tipo === "reparo" ? "REP" : tipo === "desbloqueio" ? "DSB" : "INF";
    const sufixo = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `${prefixo}-${ano}-${sufixo}`;
  }

  public async consultarPainelPorDocumento(docBruto: string, modoPublico = false) {
    const doc = this.normalizarDocumento(docBruto);
    if (doc.length !== 11 && doc.length !== 14) {
      throw new Error("DOCUMENTO_INVALIDO");
    }

    const [faturas, chamados, cliente] = await Promise.all([
      bancoDeDados.faturaAssinante.findMany({
        where: { cpfCnpj: doc },
        orderBy: { mesRef: "asc" },
      }),
      bancoDeDados.chamadoAssinante.findMany({
        where: { cpfCnpj: doc },
        orderBy: { criadoEm: "desc" },
        take: 30,
      }),
      bancoDeDados.cliente.findFirst({
        where: { documento: doc },
      }),
    ]);

    if (faturas.length === 0 && !cliente) {
      return null;
    }

    const faturaMaisRecente = faturas[faturas.length - 1] || null;
    const nomeCompleto = faturaMaisRecente?.nomeAssinante || cliente?.razaoSocial || "Assinante Intervia";

    const faturasComQr = await Promise.all(
      faturas.map(async (f) => {
        let qrCodeDataUrl = "";
        try {
          qrCodeDataUrl = await QRCode.toDataURL(f.codigoPixCopiaCola, {
            width: 240,
            margin: 1,
            color: { dark: "#283583", light: "#FFFFFF" },
          });
        } catch {
          qrCodeDataUrl = "";
        }

        return {
          id: f.id,
          competencia: f.competencia,
          mesRef: f.mesRef,
          codigoFatura: f.codigoFatura,
          valor: Number(f.valor),
          vencimento: f.vencimento.toISOString(),
          dataPagamento: f.dataPagamento ? f.dataPagamento.toISOString() : null,
          status: f.status,
          linhaDigitavel: f.linhaDigitavel,
          codigoPixCopiaCola: f.codigoPixCopiaCola,
          qrCodeDataUrl,
          planoNome: f.planoNome,
          velocidadeMbps: f.velocidadeMbps,
          enderecoInstalacao: f.enderecoInstalacao,
        };
      })
    );

    return {
      assinante: {
        documento: doc,
        documentoFormatado: this.formatarDocumento(doc),
        nome: modoPublico ? this.mascararNome(nomeCompleto) : nomeCompleto,
        planoNome: faturaMaisRecente?.planoNome || "Intervia Fibra 600 Mega + Wi-Fi 6",
        velocidadeMbps: faturaMaisRecente?.velocidadeMbps || 600,
        enderecoInstalacao:
          faturaMaisRecente?.enderecoInstalacao ||
          (cliente?.logradouro ? `${cliente.logradouro}, ${cliente.bairro || ""} - Barra do Garças - MT` : "Barra do Garças - MT"),
        statusConexao: "Online • Sinal Óptico Ideal (-18.4 dBm)",
        email: cliente?.email || "assinante@intervia.net.br",
        telefone: cliente?.celularWhatsapp || cliente?.telefone || "(66) 9 8413-0316",
      },
      faturas: faturasComQr,
      chamados: modoPublico ? [] : chamados,
    };
  }

  public async abrirChamadoAuditado(dados: DadosAberturaChamado) {
    const doc = this.normalizarDocumento(dados.cpfCnpj);
    if (doc.length !== 11 && doc.length !== 14) {
      throw new Error("DOCUMENTO_INVALIDO");
    }

    const protocolo = this.gerarProtocolo(dados.tipo);
    const chamado = await bancoDeDados.chamadoAssinante.create({
      data: {
        protocolo,
        cpfCnpj: doc,
        nomeAssinante: dados.nomeAssinante.trim(),
        contatoWhatsapp: dados.contatoWhatsapp?.trim() || null,
        tipo: dados.tipo,
        categoria: dados.categoria.trim(),
        descricao: dados.descricao.trim(),
        prioridade: dados.prioridade || (dados.tipo === "ouvidoria" ? "alta" : "normal"),
        status: "aberto",
        auditado: true,
        ipOrigem: dados.ipOrigem?.slice(0, 64) || null,
        userAgent: dados.userAgent?.slice(0, 255) || null,
      },
    });

    // Registra na trilha oficial de auditoria (LogAuditoriaAdmin) para governança e ouvidoria
    try {
      await bancoDeDados.logAuditoriaAdmin.create({
        data: {
          acao: `ASSINANTE_${dados.tipo.toUpperCase()}_ABERTO`,
          modulo: "central_assinante",
          telaSlug: "central-do-assinante",
          recursoId: String(chamado.id),
          descricao: `[${protocolo}] ${dados.tipo.toUpperCase()} — ${dados.categoria}`,
          metodoHttp: "POST",
          rotaApi: "/api/assinante/chamados",
          statusHttp: 201,
          detalhesJson: JSON.stringify({
            protocolo,
            tipo: dados.tipo,
            categoria: dados.categoria,
            documentoMascarado: `${doc.slice(0, 3)}***${doc.slice(-2)}`,
            prioridade: chamado.prioridade,
            ipOrigem: dados.ipOrigem || "0.0.0.0",
          }),
        },
      });
    } catch {
      // não interrompe o atendimento caso a tabela de log tenha restrição
    }

    return chamado;
  }

  public async consultarChamadoPorProtocolo(protocolo: string) {
    return bancoDeDados.chamadoAssinante.findUnique({
      where: { protocolo: protocolo.trim().toUpperCase() },
    });
  }

  public async gerarPdfFatura(codigoFatura: string): Promise<{ buffer: Buffer; nomeArquivo: string } | null> {
    const fatura = await bancoDeDados.faturaAssinante.findUnique({
      where: { codigoFatura: codigoFatura.trim() },
    });
    if (!fatura) return null;

    const qrPng = await QRCode.toBuffer(fatura.codigoPixCopiaCola, {
      width: 180,
      margin: 1,
      color: { dark: "#283583", light: "#FFFFFF" },
    });

    const valorFmt = Number(fatura.valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    const vencFmt = fatura.vencimento.toLocaleDateString("pt-BR", { timeZone: "UTC" });
    const docFmt = this.formatarDocumento(fatura.cpfCnpj);
    const statusLabel =
      fatura.status === "paga" ? "PAGA" : fatura.status === "em_atraso" ? "EM ATRASO" : "EM ABERTO";

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: "A4", margin: 40 });
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Faixa de Cabeçalho Intervia (#283583 + detalhe #E40521)
      doc.rect(0, 0, doc.page.width, 84).fill("#283583");
      doc.rect(0, 84, doc.page.width, 4).fill("#E40521");

      doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(22).text("INTERVIA", 40, 22);
      doc.fillColor("#88D1F5").font("Helvetica").fontSize(9.5).text("A internet do seu jeito. • Fibra Óptica SCM", 40, 50);

      doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(12).text("2ª VIA DE FATURA", 360, 24, { width: 195, align: "right" });
      doc.fillColor("#88D1F5").font("Helvetica").fontSize(9).text(`Fatura: ${fatura.codigoFatura}`, 360, 42, { width: 195, align: "right" });
      doc.text(`Competência: ${fatura.competencia}`, 360, 55, { width: 195, align: "right" });

      // Bloco Dados do Assinante (Esquerda) e Resumo da Cobrança (Direita)
      const yTop = 108;
      doc.roundedRect(40, yTop, 305, 108, 8).strokeColor("#BDBCBC").lineWidth(1).stroke();
      doc.fillColor("#0086CD").font("Helvetica-Bold").fontSize(8.5).text("DADOS DO ASSINANTE", 54, yTop + 12);
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(11).text(fatura.nomeAssinante.toUpperCase(), 54, yTop + 28, { width: 280 });
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(9.5).text(`CPF/CNPJ: ${docFmt}`, 54, yTop + 48);
      doc.text(fatura.enderecoInstalacao || "Barra do Garças - MT", 54, yTop + 63, { width: 280 });
      doc.text(`Plano: ${fatura.planoNome}`, 54, yTop + 88, { width: 280 });

      doc.roundedRect(358, yTop, 197, 108, 8).fillAndStroke("#F8FAFC", "#283583");
      doc.fillColor("#0086CD").font("Helvetica-Bold").fontSize(8.5).text("RESUMO DA FATURA", 372, yTop + 12);
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(9).text("Vencimento:", 372, yTop + 29);
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(11).text(vencFmt, 440, yTop + 28, { width: 102, align: "right" });
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(9).text("Situação:", 372, yTop + 48);
      doc.fillColor(fatura.status === "paga" ? "#059669" : "#E40521").font("Helvetica-Bold").fontSize(10).text(statusLabel, 440, yTop + 47, { width: 102, align: "right" });
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(9).text("Total a pagar:", 372, yTop + 72);
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(18).text(valorFmt, 372, yTop + 84, { width: 170, align: "right" });

      // Tabela de Discriminação dos Serviços
      const yTab = 236;
      doc.rect(40, yTab, 515, 24).fill("#283583");
      doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(9.5).text("DISCRIMINAÇÃO DOS SERVIÇOS (SCM — ANATEL ATO Nº 2.104/2012)", 52, yTab + 7);
      doc.text("VALOR", 460, yTab + 7, { width: 85, align: "right" });

      doc.rect(40, yTab + 24, 515, 34).strokeColor("#BDBCBC").stroke();
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(10).text(`1. ${fatura.planoNome}`, 52, yTab + 33);
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(8.5).text(`Referência: ${fatura.competencia} · Velocidade contratada: ${fatura.velocidadeMbps} Mega`, 52, yTab + 46);
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(10.5).text(valorFmt, 460, yTab + 36, { width: 85, align: "right" });

      doc.rect(40, yTab + 58, 515, 28).fillAndStroke("#F8FAFC", "#BDBCBC");
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(10).text("TOTAL DA FATURA", 52, yTab + 67);
      doc.fillColor("#E40521").font("Helvetica-Bold").fontSize(12).text(valorFmt, 460, yTab + 66, { width: 85, align: "right" });

      // Bloco PIX com QR Code Real
      const yPix = 346;
      doc.roundedRect(40, yPix, 515, 168, 8).fillAndStroke("#FFFFFF", "#283583");
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(12).text("PAGAMENTO INSTANTÂNEO VIA PIX", 56, yPix + 14);
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(9).text(
        "Aponte a câmera do aplicativo do seu banco para o QR Code ao lado ou utilize o código PIX Copia e Cola abaixo. Compensação automática.",
        56,
        yPix + 32,
        { width: 325 }
      );
      doc.fillColor("#0086CD").font("Helvetica-Bold").fontSize(8.5).text("PIX COPIA E COLA:", 56, yPix + 72);
      doc.roundedRect(56, yPix + 85, 325, 62, 5).fillAndStroke("#F8FAFC", "#BDBCBC");
      doc.fillColor("#283583").font("Courier").fontSize(7.5).text(fatura.codigoPixCopiaCola, 64, yPix + 93, { width: 310 });

      doc.image(qrPng, 405, yPix + 16, { width: 132, height: 132 });

      // Bloco Ficha de Compensação / Linha Digitável
      const yBol = 536;
      doc.moveTo(40, yBol - 8).lineTo(555, yBol - 8).dash(4, { space: 4 }).strokeColor("#94A3B8").stroke();
      doc.undash();
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(10).text("BOLETO BANCÁRIO — LINHA DIGITÁVEL", 40, yBol);
      doc.roundedRect(40, yBol + 16, 515, 34, 5).fillAndStroke("#F8FAFC", "#BDBCBC");
      doc.fillColor("#283583").font("Courier-Bold").fontSize(11).text(fatura.linhaDigitavel, 40, yBol + 28, {
        width: 515,
        align: "center",
      });

      // Avisos Regulatórios e Rodapé Institucional
      const yFoot = 610;
      doc.roundedRect(40, yFoot, 515, 92, 6).fillAndStroke("#F8FAFC", "#E2E8F0");
      doc.fillColor("#283583").font("Helvetica-Bold").fontSize(8.5).text("INFORMAÇÕES IMPORTANTES E CANAIS DE ATENDIMENTO", 52, yFoot + 10);
      doc.fillColor("#4A4A49").font("Helvetica").fontSize(8).text(
        "• Em caso de dúvidas, 2ª via, desbloqueio em confiança ou suporte técnico, acesse https://intervia.net.br/central-do-assinante.\n" +
        "• WhatsApp Oficial: (66) 9 8413-0316 | Ligação: (66) 9 9680-8161 | E-mail / DPO: adm@intervia.net.br\n" +
        "• Central de Atendimento Anatel: 1331 | Outorga SCM: Ato nº 2.104, de 16/04/2012 (Processo nº 53500.001316/2012).\n" +
        "• INTERVIA SOLUCOES DE INFORMATICA LTDA — CNPJ: 10.388.952/0001-88 — Rua C, Qd. 32, Lt. 14, Jardim Ouro Fino, Barra do Garças - MT.",
        52,
        yFoot + 26,
        { width: 492, lineGap: 3 }
      );

      doc.end();
    });

    return {
      buffer,
      nomeArquivo: `Fatura-Intervia-${fatura.codigoFatura}.pdf`,
    };
  }
}

export const servicoAssinante = new ServicoAssinante();
