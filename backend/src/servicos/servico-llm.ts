import { chaveApiGemini, geminiModel } from "../configuracoes/ambiente";
import { ServicoConhecimentoIADoc } from "./servico-conhecimento-iadoc";

export interface MensagemChat {
  autor: "usuario" | "ia" | "sistema";
  texto: string;
  dataHora?: string;
}

export class ServicoLLM {
  private static readonly ENDPOINT_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

  /**
   * Envia o diálogo para o Google Gemini com Grounding dos documentos de backend/iadoc
   */
  public static async gerarResposta(
    mensagemUsuario: string,
    historicoAnterior: MensagemChat[] = [],
    nomeCliente?: string,
    empresaCliente?: string
  ): Promise<string> {
    try {
      const systemPrompt = await ServicoConhecimentoIADoc.gerarPromptSistemaCompleto(mensagemUsuario);

      // Contexto personalizado do lead atual
      let contextoLead = "";
      if (nomeCliente) {
        contextoLead = `\n[CONTEXTO DO LEAD]: Usuário: "${nomeCliente}"${
          empresaCliente ? ` | Empresa: "${empresaCliente}"` : ""
        }. Converse de forma natural e acolhedora, sem ficar repetindo saudações formais ("Olá, ${nomeCliente}!") a cada mensagem.\n`;
      }

      // Prepara os conteúdos para o formato Gemini
      const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

      // Histórico recente (máximo 8 mensagens para manter fluidez conversacional)
      const historicoRecente = historicoAnterior.slice(-8);

      for (const msg of historicoRecente) {
        contents.push({
          role: msg.autor === "usuario" ? "user" : "model",
          parts: [{ text: msg.texto }],
        });
      }

      // Mensagem atual do usuário
      contents.push({
        role: "user",
        parts: [{ text: `${contextoLead}${mensagemUsuario}` }],
      });

      // Se a chave estiver configurada no .env, faz a requisição oficial para o Google Gemini
      if (chaveApiGemini && chaveApiGemini.length > 5) {
        const modeloPrincipal = geminiModel || "gemini-3.6-flash";
        const modelosParaTentar = [
          modeloPrincipal,
          "gemini-3.6-flash",
          "gemini-2.5-flash",
        ];

        for (const modelo of modelosParaTentar) {
          try {
            const urlRequisicao = `${this.ENDPOINT_BASE}/${modelo}:generateContent?key=${chaveApiGemini}`;

            const corpoRequisicao = {
              systemInstruction: {
                parts: [{ text: systemPrompt }],
              },
              contents,
              generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 4096, // Suficiente para tokens de reasoning (pensamento) + resposta completa
              },
            };

            const respostaHttp = await fetch(urlRequisicao, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(corpoRequisicao),
              signal: AbortSignal.timeout(20000), // 20 segundos de timeout
            });

            if (respostaHttp.ok) {
              const jsonResposta: any = await respostaHttp.json();
              const textoGerado = jsonResposta?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (textoGerado && typeof textoGerado === "string" && textoGerado.trim().length > 0) {
                return textoGerado.trim();
              }
            } else {
              const erroTexto = await respostaHttp.text();
              console.warn(`[ServicoLLM] Modelo ${modelo} retornou erro (${respostaHttp.status}): ${erroTexto.slice(0, 150)}`);
            }
          } catch (erroTentativa: any) {
            console.warn(`[ServicoLLM] Falha ao tentar modelo ${modelo}:`, erroTentativa.message);
          }
        }
      }

      // Resposta contextual humanizada de fallback caso todos os endpoints oscilem
      return this.gerarRespostaFallback(mensagemUsuario, nomeCliente, historicoAnterior);
    } catch (erro: any) {
      console.error("[ServicoLLM] Exceção geral durante chamada LLM:", erro);
      return this.gerarRespostaFallback(mensagemUsuario, nomeCliente, historicoAnterior);
    }
  }

  /**
   * Fallback inteligente, dinâmico e 100% humanizado
   */
  private static gerarRespostaFallback(
    mensagem: string,
    nomeCliente?: string,
    historicoAnterior: MensagemChat[] = []
  ): string {
    const primeiroNome = nomeCliente ? nomeCliente.split(" ")[0] : "";
    const jaConversou = historicoAnterior.length > 0;
    const lower = mensagem.toLowerCase().trim();

    // 1. Agradecimento e despedida
    if (lower === "obrigado" || lower === "obrigada" || lower === "valeu" || lower === "show" || lower === "perfeito" || lower === "ok" || lower === "obg") {
      return `Imagina${primeiroNome ? `, ${primeiroNome}` : ""}! Fico super à disposição. Se quiser tirar mais dúvidas ou dar o próximo passo no seu projeto, nosso time técnico está pronto no WhatsApp. Um grande abraço e sucesso! 🚀`;
    }

    // 2. Configuração de BM (Business Manager)
    if (lower.includes("bm") || lower.includes("business manager") || lower.includes("verificação") || lower.includes("verificacao")) {
      return `Sim${primeiroNome ? `, ${primeiroNome}` : ""}! Nós fazemos todo o trabalho de estruturação, adequação cadastral com o CNPJ da sua empresa e a certificação oficial da Business Manager (BM), inclusive para liberação da API oficial do WhatsApp Business.\n\nComo esse é um serviço técnico pontual, nós fazemos um orçamento sob medida para a sua necessidade. Gostaria que eu te conectasse com nossos especialistas no WhatsApp para avaliarmos a sua BM?`;
    }

    // 3. Site Institucional / Criação de Sites
    if (lower.includes("institucional") || (lower.includes("site") && !lower.includes("tráfego"))) {
      const prefixo = jaConversou ? `Com certeza${primeiroNome ? `, ${primeiroNome}` : ""}! ` : `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! `;
      return `${prefixo}Desenvolvemos sites institucionais modernos, ultra-rápidos e totalmente focados em converter visitantes em clientes. Nossos sites contam com:\n\n- ⚡ **Alta Performance & SEO:** Carregamento instantâneo e otimização para o topo do Google.\n- 📱 **Design 100% Responsivo:** Perfeito em smartphones, tablets e computadores.\n- 🔒 **Segurança & LGPD:** Certificados SSL e conformidade de dados.\n- 💬 **Integração com WhatsApp:** Botões estratégicos e captação de leads.\n\nVocê já possui uma identidade visual ou gostaria de planejar o projeto do zero conosco?`;
    }

    // 4. Tráfego Pago & Anúncios
    if (lower.includes("tráfego") || lower.includes("trafego") || lower.includes("anúncio") || lower.includes("anuncio") || lower.includes("meta ads") || lower.includes("google ads")) {
      const prefixo = jaConversou ? `Perfeito${primeiroNome ? `, ${primeiroNome}` : ""}! ` : `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! `;
      return `${prefixo}Na nossa **Gestão de Tráfego Pago de Alta Performance**, cuidamos de toda a estratégia para atrair clientes qualificados para o seu negócio:\n\n- 🎯 **Criação e Gestão de Campanhas:** No Meta Ads (Instagram/Facebook) e Google Ads.\n- 🔬 **Metodologia Científica:** Testes contínuos de criativos, públicos e ofertas.\n- 📊 **Rastreamento Server-Side:** Máxima precisão de conversões no Google Cloud.\n- 💰 **Valor Transparente:** Apenas **R$ 600,00/mês por conta de anúncio** (modelo pré-pago no ato da contratação).\n\nQual é o nicho da sua empresa para que possamos traçar a melhor estratégia?`;
    }

    // 5. Aplicativos Mobile
    if (lower.includes("app") || lower.includes("mobile") || lower.includes("celular") || lower.includes("offline")) {
      const prefixo = jaConversou ? `Ótima ideia${primeiroNome ? `, ${primeiroNome}` : ""}! ` : `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! `;
      return `${prefixo}Criamos aplicativos mobile nativos e híbridos (iOS e Android) com foco em velocidade, usabilidade e alta estabilidade. Inclusive com arquitetura **Offline-First** para equipes que trabalham em campo sem internet contínua.\n\nO app que você tem em mente seria para os seus clientes finais ou para uso interno da sua equipe?`;
    }

    // 6. Bots, Agentes de IA e Automação
    if (lower.includes("bot") || lower.includes("ia") || lower.includes("inteligencia") || lower.includes("automação") || lower.includes("automacao")) {
      const prefixo = jaConversou ? `Com certeza${primeiroNome ? `, ${primeiroNome}` : ""}! ` : `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! `;
      return `${prefixo}Desenvolvemos **Agentes e Bots de IA Personalizados** treinados com o conteúdo da sua empresa para atender seus clientes no WhatsApp 24 horas por dia, tirando dúvidas com precisão e qualificando leads para o seu time comercial.\n\nQuantos atendimentos ou mensagens sua empresa costuma receber por dia atualmente?`;
    }

    // 7. Genérico Humanizado
    const saudacao = jaConversou ? `Entendi perfeitamente${primeiroNome ? `, ${primeiroNome}` : ""}!` : `Olá${primeiroNome ? `, ${primeiroNome}` : ""}!`;
    return `${saudacao} Nós da **Intervia** somos especialistas em Engenharia de Software, Criação de Sites & Sistemas Web, Apps Mobile, Tráfego Pago e Inteligência Artificial.\n\nComo posso te ajudar a tirar essa ideia do papel hoje? Se preferir, posso te conectar direto com nossos engenheiros no WhatsApp!`;
  }

  /**
   * Gera um resumo executivo inteligente da conversa para envio ao WhatsApp e CRM
   */
  public static async gerarResumoConversa(
    historico: MensagemChat[] = [],
    nomeCliente?: string,
    empresaCliente?: string
  ): Promise<string> {
    const mensagensUsuario = historico.filter((m) => m.autor === "usuario");
    if (mensagensUsuario.length === 0) {
      return "Interesse geral em soluções de engenharia de software e tecnologia da Intervia.";
    }

    if (chaveApiGemini && chaveApiGemini.length > 5 && historico.length >= 2) {
      try {
        const promptResumo = `Com base no diálogo a seguir entre o cliente "${nomeCliente || "Cliente"}" (${empresaCliente ? `empresa ${empresaCliente}` : "pessoa física"}) e a especialista da INTERVIA SOLUCOES DE INFORMATICA LTDA, elabore um resumo executivo conciso e objetivo em no máximo 3 tópicos com os principais interesses, dúvidas esclarecidas e soluções discutidas. Responda APENAS os tópicos em português de forma clara:
Diálogo:
${historico.map((m) => `${m.autor === "usuario" ? "Cliente" : "Consultora"}: ${m.texto}`).join("\n")}`;

        const url = `${this.ENDPOINT_BASE}/${geminiModel || "gemini-3.6-flash"}:generateContent?key=${chaveApiGemini}`;
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: promptResumo }] }],
            generationConfig: { maxOutputTokens: 1024, temperature: 0.3 },
          }),
          signal: AbortSignal.timeout(15000),
        });

        if (resp.ok) {
          const json: any = await resp.json();
          const texto = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (texto && texto.trim().length > 0) {
            return texto.trim();
          }
        }
      } catch (err: any) {
        console.warn("[ServicoLLM.gerarResumoConversa] Fallback:", err.message);
      }
    }

    return mensagensUsuario
      .map((m) => m.texto)
      .slice(0, 3)
      .map((t) => `• ${t}`)
      .join("\n");
  }
}
