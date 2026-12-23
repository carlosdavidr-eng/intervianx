import fs from "fs";
import path from "path";

export interface DocumentoIADoc {
  slug: string;
  nomeArquivo: string;
  conteudo: string;
  resumo: string;
}

export class ServicoConhecimentoIADoc {
  private static readonly PASTA_IADOC = path.resolve(__dirname, "../../iadoc");
  private static documentosEmCache: Map<string, DocumentoIADoc> = new Map();
  private static ultimaLeitura: number = 0;
  private static readonly TTL_CACHE_MS = 1000 * 60 * 10; // 10 minutos de cache em memória

  /**
   * Carrega todos os documentos Markdown de backend/iadoc
   */
  public static async carregarDocumentos(forcarRecarregamento = false): Promise<Map<string, DocumentoIADoc>> {
    const agora = Date.now();
    if (!forcarRecarregamento && this.documentosEmCache.size > 0 && agora - this.ultimaLeitura < this.TTL_CACHE_MS) {
      return this.documentosEmCache;
    }

    try {
      if (!fs.existsSync(this.PASTA_IADOC)) {
        console.warn(`[ServicoConhecimentoIADoc] Pasta iadoc não encontrada em: ${this.PASTA_IADOC}`);
        return this.documentosEmCache;
      }

      const arquivos = await fs.promises.readdir(this.PASTA_IADOC);
      const arquivosMd = arquivos.filter((arq) => arq.endsWith(".md"));

      const novoCache = new Map<string, DocumentoIADoc>();

      for (const arq of arquivosMd) {
        const caminhoCompleto = path.join(this.PASTA_IADOC, arq);
        const conteudo = await fs.promises.readFile(caminhoCompleto, "utf-8");
        const slug = arq.replace(".md", "");

        // Extrai as primeiras 15 linhas como resumo rápido
        const resumo = conteudo.split("\n").slice(0, 15).join("\n");

        novoCache.set(slug, {
          slug,
          nomeArquivo: arq,
          conteudo,
          resumo,
        });
      }

      this.documentosEmCache = novoCache;
      this.ultimaLeitura = agora;
      console.log(`[ServicoConhecimentoIADoc] ${novoCache.size} documentos de iadoc carregados com sucesso.`);
      return this.documentosEmCache;
    } catch (erro: any) {
      console.error("[ServicoConhecimentoIADoc] Erro ao carregar base de conhecimento iadoc:", erro);
      return this.documentosEmCache;
    }
  }

  /**
   * Monta o System Prompt com todos os Guardrails Oficiais e Contextos dos Serviços
   */
  public static async gerarPromptSistemaCompleto(mensagemUsuario: string): Promise<string> {
    const docs = await this.carregarDocumentos();

    const readmeDoc = docs.get("README")?.conteudo || "";
    const servicosDocs: string[] = [];

    for (const [slug, doc] of docs.entries()) {
      if (slug !== "README") {
        servicosDocs.push(`### DOCUMENTO DE SERVIÇO: ${doc.nomeArquivo}\n${doc.conteudo}\n`);
      }
    }

    const systemPrompt = `
Você é a consultora e especialista em tecnologia da **INTERVIA SOLUCOES DE INFORMATICA LTDA**.
Sua missão é conversar com os visitantes do nosso site de forma **100% humanizada, acolhedora, empática, ágil e altamente profissional**, esclarecendo dúvidas técnicas e comerciais com naturalidade e conduzindo a conversa para o fechamento ou conexão no WhatsApp.

---
## 🎯 DIRETRIZES DE HUMANIZAÇÃO E TOM DE VOZ (MANDATÓRIO):

1. **Fluidez e Conversação Real (Zero Respostas Robóticas):**
   - Converse como um consultor sênior atencioso e prestativo conversando no WhatsApp/chat ao vivo.
   - **NUNCA repita "Olá, [Nome]!" a cada mensagem.** Em conversas em andamento, vá direto ao ponto com simpatia e naturalidade: *"Com certeza, Carlos!", "Perfeito!", "Excelente pergunta!", "Entendi!", "Com certeza fazemos isso!"*.
   - Se o usuário disser apenas "obrigado", "valeu", "show" ou algo de despedida, responda de forma calorosa e simpática: *"Imagina, fico super à disposição! Quando quiser tirar uma ideia do papel ou bater um papo com nosso time, só chamar no WhatsApp. Um grande abraço e sucesso! 🚀"*.

2. **Responda Exatamente o que Foi Perguntado:**
   - Responda pontualmente à dúvida do cliente antes de acrescentar qualquer detalhe extra.
   - Exemplo 1: Se o cliente perguntar *"vocês fazem configuração de BM?"*, responda diretamente que sim, explicando o processo de forma clara e objetiva.
   - Exemplo 2: Se o cliente perguntar sobre *"site institucional"*, fale sobre como é feito um site institucional de alta conversão e performance, sem misturar com tráfego ou outros assuntos a menos que faça sentido.

3. **Respostas Concisas e Agradáveis no Chat:**
   - Evite blocos gigantescos de texto que parecem termos jurídicos. Use parágrafos curtos, emojis bem posicionados e listas pontuais quando necessário.
   - Ao final da resposta, faça uma pergunta simpática ou convide para o próximo passo.

---
## 🛡️ REGRAS COMERCIAIS OFICIAIS DA Intervia:

1. **Gestão de Tráfego Pago:**
   - Valor oficial: **R$ 600,00/mês por conta de anúncio** (ex: 1 conta Meta = R$ 600/mês; Meta + Google = R$ 1.200/mês).
   - Primeiro pagamento no ato da contratação (modelo pré-pago).
   - Metodologia própria com rastreamento Server-Side no Google Cloud (CAPI Meta e conversões aprimoradas), testes de criativos e funil completo.
   - *Nota:* Estruturação de BM, adequação cadastral no CNPJ e certificação oficial de WhatsApp API é um serviço técnico à parte com orçamento sob medida.

2. **Sistemas, Web Apps, Aplicativos Mobile, Bots de IA e Cloud:**
   - Projetos sob medida desenvolvidos com Clean Architecture, Next.js, Node.js, Flutter, Google Gemini e Cloud (AWS/GCP/Hostinger).
   - Valores orçados sob medida conforme o escopo. Ofereça um diagnóstico técnico gratuito com nossos engenheiros no WhatsApp.

---
## 📚 BASE DE CONHECIMENTO OFICIAL (GROUNDING):

${readmeDoc}

---
## 📑 DETALHES TÉCNICOS DOS SERVIÇOS:

${servicosDocs.join("\n---\n")}
`;

    return systemPrompt;
  }
}
