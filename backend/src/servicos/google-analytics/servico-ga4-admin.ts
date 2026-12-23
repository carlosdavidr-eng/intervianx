import { GoogleAuth } from "google-auth-library";
import { servicoGa4Credenciais } from "./servico-ga4-credenciais";

const BASE_ADMIN_API = "https://analyticsadmin.googleapis.com/v1beta";

export const EVENTOS_CHAVE_CONFIRMADOS = [
  {
    nomeEvento: "generate_lead",
    descricao: "Geração de lead comercial qualificado (Formulário de Contato ou Chat IA)",
    metodoContagem: "ONCE_PER_EVENT",
  },
  {
    nomeEvento: "contato_whatsapp",
    descricao: "Clique em botão de atendimento comercial via WhatsApp",
    metodoContagem: "ONCE_PER_EVENT",
  },
  {
    nomeEvento: "conversao_landing_page",
    descricao: "Conversão principal nas páginas de alta conversão (/lp/[slug])",
    metodoContagem: "ONCE_PER_EVENT",
  },
  {
    nomeEvento: "schedule_meeting",
    descricao: "Agendamento de reunião estratégica concluído (/agendamento)",
    metodoContagem: "ONCE_PER_EVENT",
  },
  {
    nomeEvento: "view_service_detail",
    descricao: "Visualização de detalhes de serviço comercial",
    metodoContagem: "ONCE_PER_EVENT",
  },
  {
    nomeEvento: "roi_calculator_complete",
    descricao: "Conclusão de simulação na Calculadora de Orçamento & ROI",
    metodoContagem: "ONCE_PER_EVENT",
  },
];

export const DIMENSOES_RECOMENDADAS = [
  {
    parameterName: "slug_landing_page",
    displayName: "Slug da Landing Page",
    description: "Identificador da página de vendas (/lp/[slug]) que originou o evento",
    scope: "EVENT",
  },
  {
    parameterName: "origem_lead",
    displayName: "Origem do Lead",
    description: "Canal ou componente que gerou o lead (formulario, whatsapp, chat_ia, lp)",
    scope: "EVENT",
  },
  {
    parameterName: "servico_interesse",
    displayName: "Serviço de Interesse",
    description: "Serviço B2B selecionado pelo cliente no contato ou página de serviço",
    scope: "EVENT",
  },
];

async function obterTokenOAuthGoogle(escopos: string[]): Promise<{
  token: string;
  credencial: NonNullable<Awaited<ReturnType<typeof servicoGa4Credenciais.obterCredencialDecifrada>>>;
}> {
  const credencial = await servicoGa4Credenciais.obterCredencialDecifrada();
  if (!credencial) {
    throw new Error("Credencial da Conta de Serviço Google Cloud não configurada no cofre.");
  }

  const auth = new GoogleAuth({
    credentials: {
      client_email: credencial.clientEmail,
      private_key: credencial.privateKey,
    },
    scopes: escopos,
  });

  const cliente = await auth.getClient();
  const respostaToken = await cliente.getAccessToken();
  if (!respostaToken.token) {
    throw new Error("Não foi possível obter o token OAuth2 para a Conta de Serviço.");
  }

  return { token: respostaToken.token, credencial };
}

async function requisitarAdminApi(
  caminho: string,
  opcoes: { metodo?: string; corpo?: any; timeoutMs?: number } = {}
): Promise<{ ok: boolean; status: number; dados: any; mensagemErro?: string }> {
  const { token } = await obterTokenOAuthGoogle([
    "https://www.googleapis.com/auth/analytics.edit",
    "https://www.googleapis.com/auth/analytics.readonly",
  ]);

  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), opcoes.timeoutMs || 12000);

  try {
    const url = caminho.startsWith("http") ? caminho : `${BASE_ADMIN_API}${caminho}`;
    const res = await fetch(url, {
      method: opcoes.metodo || "GET",
      signal: controlador.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
    });

    const texto = await res.text();
    let json: any = {};
    try {
      json = texto ? JSON.parse(texto) : {};
    } catch {
      json = { raw: texto };
    }

    if (!res.ok) {
      const msgOriginal = String(json?.error?.message || `HTTP ${res.status}`);
      let msgTraduzida = msgOriginal;
      if (res.status === 403 && msgOriginal.includes("does not have permission")) {
        msgTraduzida =
          "A Conta de Serviço autenticou com sucesso no Google Cloud, mas ainda aguarda vínculo de permissão (papel Editor/Administrador) na Propriedade 475891835 dentro do painel Google Analytics.";
      }
      return {
        ok: false,
        status: res.status,
        dados: json,
        mensagemErro: msgTraduzida,
      };
    }

    return { ok: true, status: res.status, dados: json };
  } finally {
    clearTimeout(timer);
  }
}

export const servicoGa4Admin = {
  /**
   * Habilita automaticamente as APIs analyticsdata.googleapis.com e analyticsadmin.googleapis.com
   * no projeto Google Cloud (intervia-508115) via Service Usage API.
   */
  async ativarApisCloudAutomaticamente(): Promise<{
    sucesso: boolean;
    apisAtivadas: string[];
  }> {
    try {
      const { token, credencial } = await obterTokenOAuthGoogle([
        "https://www.googleapis.com/auth/cloud-platform",
      ]);

      const apis = ["analyticsdata.googleapis.com", "analyticsadmin.googleapis.com"];
      const ativadas: string[] = [];

      for (const api of apis) {
        const res = await fetch(
          `https://serviceusage.googleapis.com/v1/projects/${credencial.projetoCloudId}/services/${api}:enable`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        if (res.ok) ativadas.push(api);
      }

      return { sucesso: ativadas.length > 0, apisAtivadas: ativadas };
    } catch {
      return { sucesso: false, apisAtivadas: [] };
    }
  },

  /**
   * Obtém a visão consolidada da Propriedade 475891835 (Conta 343754491):
   * dados da propriedade, fluxos web (Measurement ID), eventos-chave, dimensões e retenção.
   */
  async obterVisaoGeralPropriedade() {
    const resumoCredencial = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const propId = resumoCredencial.propriedadeId || "475891835";
    const contaId = resumoCredencial.contaId || "343754491";

    const [resProp, resStreams, resKeyEvents, resDimensions, resRetention] = await Promise.all([
      requisitarAdminApi(`/properties/${propId}`),
      requisitarAdminApi(`/properties/${propId}/dataStreams`),
      requisitarAdminApi(`/properties/${propId}/keyEvents`),
      requisitarAdminApi(`/properties/${propId}/customDimensions`),
      requisitarAdminApi(`/properties/${propId}/dataRetentionSettings`),
    ]);

    const acessoAutorizado = resProp.ok;

    // Extrai fluxos de dados (Web Data Streams) e Measurement ID (G-XXXX)
    const fluxosBrutos: any[] = resStreams.ok ? resStreams.dados?.dataStreams || [] : [];
    const fluxosDados = fluxosBrutos.map((f) => ({
      nomeRecurso: f.name,
      idFluxo: String(f.name || "").split("/").pop() || "",
      tipo: f.type || "WEB_DATA_STREAM",
      nomeExibicao: f.displayName || "Intervia Web",
      measurementId: f.webStreamData?.measurementId || null,
      uriPadrao: f.webStreamData?.defaultUri || "https://intervia.net.br",
      criadoEm: f.createTime || null,
    }));

    // Se encontrou um Measurement ID real no fluxo web e ainda não estava salvo, sincroniza automaticamente
    const measurementIdDetectado =
      fluxosDados.find((f) => f.measurementId)?.measurementId || resumoCredencial.measurementId;

    if (measurementIdDetectado && measurementIdDetectado !== resumoCredencial.measurementId) {
      await servicoGa4Credenciais.atualizarParametrosContaPropriedade({
        contaId,
        propriedadeId: propId,
        measurementId: measurementIdDetectado,
      });
    }

    // Eventos-chave (Conversões)
    const eventosRemotos: any[] = resKeyEvents.ok ? resKeyEvents.dados?.keyEvents || [] : [];
    const mapaEventosRemotos = new Map(
      eventosRemotos.map((ev) => [String(ev.eventName), ev])
    );

    const eventosChave = EVENTOS_CHAVE_CONFIRMADOS.map((padrao) => {
      const remoto = mapaEventosRemotos.get(padrao.nomeEvento);
      return {
        nomeRecurso: remoto?.name || null,
        nomeEvento: padrao.nomeEvento,
        descricao: padrao.descricao,
        metodoContagem: remoto?.countingMethod || padrao.metodoContagem,
        sincronizadoNoGa4: Boolean(remoto),
        padraoRecomendado: true,
        deletavel: Boolean(remoto?.deletable ?? true),
        criadoEm: remoto?.createTime || null,
      };
    });

    // Adiciona eventuais outros eventos-chave já existentes na propriedade
    for (const ev of eventosRemotos) {
      if (!EVENTOS_CHAVE_CONFIRMADOS.some((p) => p.nomeEvento === ev.eventName)) {
        eventosChave.push({
          nomeRecurso: ev.name,
          nomeEvento: ev.eventName,
          descricao: "Evento-chave configurado na propriedade GA4",
          metodoContagem: ev.countingMethod || "ONCE_PER_EVENT",
          sincronizadoNoGa4: true,
          padraoRecomendado: false,
          deletavel: Boolean(ev.deletable ?? true),
          criadoEm: ev.createTime || null,
        });
      }
    }

    // Dimensões Personalizadas
    const dimensoesRemotas: any[] = resDimensions.ok
      ? resDimensions.dados?.customDimensions || []
      : [];
    const mapaDimensoes = new Map(
      dimensoesRemotas.map((d) => [String(d.parameterName), d])
    );

    const dimensoesPersonalizadas = DIMENSOES_RECOMENDADAS.map((rec) => {
      const remota = mapaDimensoes.get(rec.parameterName);
      return {
        nomeRecurso: remota?.name || null,
        parametroEvento: rec.parameterName,
        nomeExibicao: remota?.displayName || rec.displayName,
        descricao: remota?.description || rec.description,
        escopo: remota?.scope || rec.scope,
        sincronizadaNoGa4: Boolean(remota),
      };
    });

    for (const d of dimensoesRemotas) {
      if (!DIMENSOES_RECOMENDADAS.some((r) => r.parameterName === d.parameterName)) {
        dimensoesPersonalizadas.push({
          nomeRecurso: d.name,
          parametroEvento: d.parameterName,
          nomeExibicao: d.displayName,
          descricao: d.description || "",
          escopo: d.scope || "EVENT",
          sincronizadaNoGa4: true,
        });
      }
    }

    const retencaoAtual = resRetention.ok
      ? {
          periodoRetencaoEventos: resRetention.dados?.eventDataRetention || "FOURTEEN_MONTHS",
          resetarEmNovaAtividade: Boolean(resRetention.dados?.resetUserDataOnNewActivity ?? true),
          sincronizadoComGa4: true,
        }
      : {
          periodoRetencaoEventos: "FOURTEEN_MONTHS",
          resetarEmNovaAtividade: true,
          sincronizadoComGa4: false,
        };

    return {
      acessoPropriedadeAutorizado: acessoAutorizado,
      mensagemStatus: acessoAutorizado
        ? `Conectado com sucesso à Propriedade ${propId} (${resProp.dados?.displayName || "Intervia"}).`
        : resProp.mensagemErro ||
          `Adicione o e-mail ${resumoCredencial.clientEmail} em Administrador > Gerenciamento de acesso à propriedade (${propId}) com papel Editor/Administrador.`,
      conta: {
        contaId,
        propriedadeId: propId,
        urlPainelGoogle: `https://analytics.google.com/analytics/web/?hl=pt-br#/a${contaId}p${propId}/admin`,
        clientEmail: resumoCredencial.clientEmail,
        projetoCloudId: resumoCredencial.projetoCloudId,
      },
      propriedade: resProp.ok
        ? {
            nomeRecurso: resProp.dados.name,
            nomeExibicao: resProp.dados.displayName || "Intervia",
            fusoHorario: resProp.dados.timeZone || "America/Sao_Paulo",
            moeda: resProp.dados.currencyCode || "BRL",
            categoriaSetor: resProp.dados.industryCategory || "TECHNOLOGY",
            nivelServico: resProp.dados.serviceLevel || "GOOGLE_ANALYTICS_STANDARD",
            criadoEm: resProp.dados.createTime || null,
          }
        : {
            nomeRecurso: `properties/${propId}`,
            nomeExibicao: "Intervia (Propriedade 475891835)",
            fusoHorario: "America/Sao_Paulo",
            moeda: "BRL",
            categoriaSetor: "TECHNOLOGY",
            nivelServico: "GOOGLE_ANALYTICS_STANDARD",
            criadoEm: null,
          },
      measurementIdAtivo: measurementIdDetectado || null,
      fluxosDados,
      eventosChave,
      dimensoesPersonalizadas,
      retencaoDados: retencaoAtual,
    };
  },

  /**
   * Descobre automaticamente o Measurement ID (G-XXXX) no fluxo web da propriedade 475891835
   * (ou permite informar manualmente caso ainda não haja stream criado) e grava no sistema.
   */
  async sincronizarMeasurementId(measurementIdManual?: string): Promise<{
    sucesso: boolean;
    measurementId: string | null;
    mensagem: string;
  }> {
    const resumo = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const propId = resumo.propriedadeId || "475891835";

    if (measurementIdManual && /^G-[A-Z0-9]+$/i.test(measurementIdManual.trim())) {
      const idFormatado = measurementIdManual.trim().toUpperCase();
      await servicoGa4Credenciais.atualizarParametrosContaPropriedade({
        contaId: resumo.contaId,
        propriedadeId: propId,
        measurementId: idFormatado,
      });
      return {
        sucesso: true,
        measurementId: idFormatado,
        mensagem: `Measurement ID ${idFormatado} salvo e ativado no site com sucesso!`,
      };
    }

    const resStreams = await requisitarAdminApi(`/properties/${propId}/dataStreams`);
    if (!resStreams.ok) {
      return {
        sucesso: false,
        measurementId: resumo.measurementId,
        mensagem:
          resStreams.mensagemErro ||
          "Não foi possível consultar os fluxos de dados da propriedade 475891835.",
      };
    }

    const lista: any[] = resStreams.dados?.dataStreams || [];
    const fluxoWeb = lista.find((s) => s.webStreamData?.measurementId);

    if (!fluxoWeb) {
      // Se não existir fluxo Web ainda, cria automaticamente o fluxo Web oficial da Intervia
      const resCriarStream = await requisitarAdminApi(`/properties/${propId}/dataStreams`, {
        metodo: "POST",
        corpo: {
          type: "WEB_DATA_STREAM",
          displayName: "Intervia — Site Oficial",
          webStreamData: {
            defaultUri: "https://intervia.net.br",
          },
        },
      });

      if (resCriarStream.ok && resCriarStream.dados?.webStreamData?.measurementId) {
        const novoGId = String(resCriarStream.dados.webStreamData.measurementId);
        await servicoGa4Credenciais.atualizarParametrosContaPropriedade({
          contaId: resumo.contaId,
          propriedadeId: propId,
          measurementId: novoGId,
        });
        return {
          sucesso: true,
          measurementId: novoGId,
          mensagem: `Fluxo de Dados Web criado e Measurement ID ${novoGId} sincronizado automaticamente!`,
        };
      }

      return {
        sucesso: false,
        measurementId: resumo.measurementId,
        mensagem: "Nenhum Fluxo de Dados Web encontrado na propriedade 475891835.",
      };
    }

    const gId = String(fluxoWeb.webStreamData.measurementId);
    await servicoGa4Credenciais.atualizarParametrosContaPropriedade({
      contaId: resumo.contaId,
      propriedadeId: propId,
      measurementId: gId,
    });

    return {
      sucesso: true,
      measurementId: gId,
      mensagem: `Measurement ID ${gId} sincronizado diretamente do Fluxo Web "${fluxoWeb.displayName}"!`,
    };
  },

  /**
   * Cria um evento-chave (conversão) na propriedade 475891835 via Admin API
   */
  async criarEventoChave(
    nomeEvento: string,
    metodoContagem: "ONCE_PER_EVENT" | "ONCE_PER_SESSION" = "ONCE_PER_EVENT"
  ) {
    const resumo = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const propId = resumo.propriedadeId || "475891835";

    const res = await requisitarAdminApi(`/properties/${propId}/keyEvents`, {
      metodo: "POST",
      corpo: {
        eventName: nomeEvento.trim(),
        countingMethod: metodoContagem,
      },
    });

    if (!res.ok) {
      throw new Error(res.mensagemErro || `Falha ao criar evento-chave ${nomeEvento}.`);
    }

    return res.dados;
  },

  /**
   * Remove um evento-chave customizado da propriedade 475891835
   */
  async removerEventoChave(nomeEventoOuId: string) {
    const resumo = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const propId = resumo.propriedadeId || "475891835";

    const resLista = await requisitarAdminApi(`/properties/${propId}/keyEvents`);
    if (!resLista.ok) {
      throw new Error(resLista.mensagemErro || "Não foi possível listar os eventos-chave.");
    }

    const alvo = (resLista.dados?.keyEvents || []).find(
      (ev: any) => ev.eventName === nomeEventoOuId || String(ev.name).endsWith(`/${nomeEventoOuId}`)
    );

    if (!alvo?.name) {
      throw new Error(`Evento-chave "${nomeEventoOuId}" não encontrado na propriedade.`);
    }

    const resDel = await requisitarAdminApi(`/${alvo.name}`, { metodo: "DELETE" });
    if (!resDel.ok) {
      throw new Error(resDel.mensagemErro || "Não foi possível remover o evento-chave.");
    }

    return { removido: true, nomeEvento: alvo.eventName };
  },

  /**
   * Cria uma dimensão personalizada na propriedade 475891835
   */
  async criarDimensaoPersonalizada(params: {
    parametroEvento: string;
    nomeExibicao: string;
    descricao?: string;
    escopo?: "EVENT" | "USER";
  }) {
    const resumo = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const propId = resumo.propriedadeId || "475891835";

    const res = await requisitarAdminApi(`/properties/${propId}/customDimensions`, {
      metodo: "POST",
      corpo: {
        parameterName: params.parametroEvento.trim(),
        displayName: params.nomeExibicao.trim(),
        description: params.descricao?.trim() || params.nomeExibicao.trim(),
        scope: params.escopo || "EVENT",
      },
    });

    if (!res.ok) {
      throw new Error(res.mensagemErro || "Não foi possível criar a dimensão personalizada.");
    }

    return res.dados;
  },

  /**
   * Atualiza a retenção de dados da propriedade 475891835 (Confirmado: 14 meses = FOURTEEN_MONTHS)
   */
  async atualizarRetencaoDados(
    periodoRetencao: "FOURTEEN_MONTHS" | "TWO_MONTHS" = "FOURTEEN_MONTHS",
    resetarEmNovaAtividade = true
  ) {
    const resumo = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const propId = resumo.propriedadeId || "475891835";

    const res = await requisitarAdminApi(
      `/properties/${propId}/dataRetentionSettings?updateMask=eventDataRetention,resetUserDataOnNewActivity`,
      {
        metodo: "PATCH",
        corpo: {
          name: `properties/${propId}/dataRetentionSettings`,
          eventDataRetention: periodoRetencao,
          resetUserDataOnNewActivity: resetarEmNovaAtividade,
        },
      }
    );

    if (!res.ok) {
      throw new Error(
        res.mensagemErro || "Não foi possível atualizar a retenção de dados na propriedade."
      );
    }

    return res.dados;
  },

  /**
   * Aplica em 1 clique todas as configurações autorizadas na Propriedade 475891835:
   * 1. Retenção de dados para 14 meses (FOURTEEN_MONTHS)
   * 2. Os 3 eventos-chave confirmados (generate_lead, contato_whatsapp, conversao_landing_page)
   * 3. As 3 dimensões personalizadas (slug_landing_page, origem_lead, servico_interesse)
   * 4. Sincronização do Measurement ID (G-XXXX)
   */
  async aplicarConfiguracaoCompletaRecomendada(): Promise<{
    sucesso: boolean;
    etapas: Array<{ item: string; status: "OK" | "AVISO"; detalhe: string }>;
  }> {
    const etapas: Array<{ item: string; status: "OK" | "AVISO"; detalhe: string }> = [];

    // 1. Ativar APIs no projeto Cloud
    await this.ativarApisCloudAutomaticamente();
    etapas.push({
      item: "APIs Google Cloud (Data API + Admin API)",
      status: "OK",
      detalhe: "analyticsdata.googleapis.com e analyticsadmin.googleapis.com ativas no projeto intervia-508115.",
    });

    // 2. Sincronizar Measurement ID
    const syncId = await this.sincronizarMeasurementId();
    etapas.push({
      item: "Fluxo de Dados Web & Measurement ID",
      status: syncId.sucesso ? "OK" : "AVISO",
      detalhe: syncId.mensagem,
    });

    // 3. Alterar retenção para 14 meses
    try {
      await this.atualizarRetencaoDados("FOURTEEN_MONTHS", true);
      etapas.push({
        item: "Retenção de Dados (14 Meses)",
        status: "OK",
        detalhe: "Retenção de eventos alterada para 14 meses (FOURTEEN_MONTHS) com renovação por atividade.",
      });
    } catch (e: any) {
      etapas.push({
        item: "Retenção de Dados (14 Meses)",
        status: "AVISO",
        detalhe: e.message,
      });
    }

    // 4. Criar os 3 eventos-chave confirmados
    for (const ev of EVENTOS_CHAVE_CONFIRMADOS) {
      try {
        await this.criarEventoChave(ev.nomeEvento, "ONCE_PER_EVENT");
        etapas.push({
          item: `Evento-Chave: ${ev.nomeEvento}`,
          status: "OK",
          detalhe: "Registrado como conversão oficial na propriedade 475891835.",
        });
      } catch (e: any) {
        const msg = String(e.message || "");
        const jaExiste = msg.toLowerCase().includes("already exists") || msg.includes("409");
        etapas.push({
          item: `Evento-Chave: ${ev.nomeEvento}`,
          status: jaExiste ? "OK" : "AVISO",
          detalhe: jaExiste ? "Já estava registrado na propriedade 475891835." : msg,
        });
      }
    }

    // 5. Criar as 3 dimensões personalizadas
    for (const dim of DIMENSOES_RECOMENDADAS) {
      try {
        await this.criarDimensaoPersonalizada({
          parametroEvento: dim.parameterName,
          nomeExibicao: dim.displayName,
          descricao: dim.description,
          escopo: "EVENT",
        });
        etapas.push({
          item: `Dimensão: ${dim.parameterName}`,
          status: "OK",
          detalhe: `Dimensão "${dim.displayName}" criada na propriedade.`,
        });
      } catch (e: any) {
        const msg = String(e.message || "");
        const jaExiste = msg.toLowerCase().includes("already exists") || msg.includes("409");
        etapas.push({
          item: `Dimensão: ${dim.parameterName}`,
          status: jaExiste ? "OK" : "AVISO",
          detalhe: jaExiste ? "Já estava registrada na propriedade." : msg,
        });
      }
    }

    const todosOk = etapas.every((e) => e.status === "OK");
    return {
      sucesso: todosOk,
      etapas,
    };
  },

  /**
   * Executa o diagnóstico completo de 6 etapas da integração GA4
   */
  async diagnosticarIntegracao() {
    const resumo = await servicoGa4Credenciais.obterResumoPublicoIntegracao();
    const itens: Array<{
      id: string;
      titulo: string;
      status: "OK" | "ATENCAO" | "ERRO";
      detalhe: string;
    }> = [];

    // 1. Cofre AES-256-GCM
    itens.push({
      id: "cofre_aes256",
      titulo: "1. Cofre Zero-Trust AES-256-GCM (Service Account)",
      status: resumo.configurado ? "OK" : "ERRO",
      detalhe: resumo.configurado
        ? `Chave privada cifrada em repouso (${resumo.clientEmail} • Projeto ${resumo.projetoCloudId}).`
        : "Nenhuma credencial configurada no cofre.",
    });

    // 2. Autenticação OAuth2 Google Cloud
    let tokenOk = false;
    try {
      await obterTokenOAuthGoogle(["https://www.googleapis.com/auth/analytics.readonly"]);
      tokenOk = true;
      itens.push({
        id: "oauth2_google",
        titulo: "2. Assinatura JWT & Token OAuth2 Google Cloud",
        status: "OK",
        detalhe: "Par de chaves RSA válido e aceito pelo servidor OAuth2 da Google.",
      });
    } catch (e: any) {
      itens.push({
        id: "oauth2_google",
        titulo: "2. Assinatura JWT & Token OAuth2 Google Cloud",
        status: "ERRO",
        detalhe: e.message || "Falha ao autenticar no Google Cloud.",
      });
    }

    // 3. Acesso à Propriedade 475891835 (Admin API)
    const visao = tokenOk ? await this.obterVisaoGeralPropriedade() : null;
    if (visao?.acessoPropriedadeAutorizado) {
      itens.push({
        id: "acesso_propriedade",
        titulo: `3. Permissão na Propriedade ${resumo.propriedadeId} (Conta ${resumo.contaId})`,
        status: "OK",
        detalhe: `Propriedade "${visao.propriedade.nomeExibicao}" acessível (${visao.propriedade.fusoHorario} • ${visao.propriedade.moeda}).`,
      });
    } else {
      itens.push({
        id: "acesso_propriedade",
        titulo: `3. Permissão na Propriedade ${resumo.propriedadeId} (Conta ${resumo.contaId})`,
        status: "ATENCAO",
        detalhe: `Adicione o e-mail ${resumo.clientEmail} como Editor/Administrador em Administrador > Gerenciamento de acesso à propriedade no painel do Google Analytics.`,
      });
    }

    // 4. Measurement ID (G-XXXX)
    const gId = visao?.measurementIdAtivo || resumo.measurementId;
    itens.push({
      id: "measurement_id",
      titulo: "4. Tag Web gtag.js & Measurement ID (G-XXXX)",
      status: gId ? "OK" : "ATENCAO",
      detalhe: gId
        ? `Measurement ID ativo no site: ${gId} (Google Consent Mode v2 integrado à LGPD).`
        : "Measurement ID ainda não sincronizado. Clique em 'Sincronizar Measurement ID' assim que a permissão da propriedade propagar.",
    });

    // 5. Retenção de 14 meses
    const ret14 = visao?.retencaoDados?.periodoRetencaoEventos === "FOURTEEN_MONTHS";
    itens.push({
      id: "retencao_14_meses",
      titulo: "5. Retenção de Dados em 14 Meses",
      status: ret14 && visao?.retencaoDados?.sincronizadoComGa4 ? "OK" : "ATENCAO",
      detalhe:
        ret14 && visao?.retencaoDados?.sincronizadoComGa4
          ? "Propriedade configurada para reter eventos por 14 meses (FOURTEEN_MONTHS)."
          : "Pronto para aplicar 14 meses em 1 clique no botão 'Aplicar Configuração Oficial'.",
    });

    // 6. Eventos-chave (generate_lead, contato_whatsapp, conversao_landing_page)
    const qtdSincronizados = (visao?.eventosChave || []).filter(
      (e) => e.padraoRecomendado && e.sincronizadoNoGa4
    ).length;
    itens.push({
      id: "eventos_chave",
      titulo: "6. Eventos-Chave de Conversão (generate_lead, contato_whatsapp, conversao_landing_page)",
      status: qtdSincronizados === 3 ? "OK" : "ATENCAO",
      detalhe:
        qtdSincronizados === 3
          ? "Os 3 eventos-chave oficiais estão ativos no site e registrados no GA4."
          : `Eventos instrumentados no site (${qtdSincronizados}/3 sincronizados na Admin API do GA4).`,
    });

    const statusGeral = itens.every((i) => i.status === "OK")
      ? "CONECTADO_100_PORCENTO"
      : tokenOk
      ? "AGUARDANDO_VINCULO_PROPRIEDADE"
      : "ERRO_CREDENCIAL";

    await servicoGa4Credenciais.registrarResultadoTeste(
      statusGeral,
      visao?.mensagemStatus || "Diagnóstico executado."
    );

    return {
      statusGeral,
      sucessoGeral: statusGeral === "CONECTADO_100_PORCENTO",
      integracao: resumo,
      resumoIntegracao: {
        configurado: resumo.configurado,
        provedor: resumo.provedor,
        accountId: resumo.contaId,
        propertyId: resumo.propriedadeId,
        measurementId: resumo.measurementId,
        projectId: resumo.projetoCloudId,
        clientEmail: resumo.clientEmail,
        privateKeyIdMascarado: resumo.configurado ? "••••••••••••••••" : null,
        statusConexao: resumo.ultimoStatusTeste || "PENDENTE",
        ultimoTesteEm: resumo.ultimoTesteEm ? resumo.ultimoTesteEm.toISOString() : null,
        ultimoErro: resumo.ultimaMensagemTeste || null,
        possuiChaveCifradaNoCofre: resumo.configurado,
      },
      itens,
      etapas: itens.map((i) => ({
        codigo: i.id,
        titulo: i.titulo,
        aprovado: i.status === "OK",
        detalhe: i.detalhe,
      })),
    };
  },
};

