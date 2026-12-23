import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { taxaLoginPorMinuto, taxaFormularioPorMinuto, ambiente } from "../configuracoes/ambiente";
import { envolverAssincrono } from "../utilitarios/envolver-assincrono";
import { controladorAuth } from "../controladores/controlador-auth";
import { controladorPaginas } from "../controladores/controlador-paginas";
import { controladorServicos } from "../controladores/controlador-servicos";
import { controladorPlanosServicos } from "../controladores/controlador-planos-servicos";
import { controladorQuemSomos } from "../controladores/controlador-quem-somos";
import { controladorScmAnatel } from "../controladores/controlador-scm-anatel";
import { controladorSpeedtest } from "../controladores/controlador-speedtest";
import { controladorPosVenda } from "../controladores/controlador-pos-venda";
import { controladorFaqRico } from "../controladores/controlador-faq-rico";
import { controladorInterviaVoce } from "../controladores/controlador-intervia-voce";
import { controladorCobertura } from "../controladores/controlador-cobertura";
import { controladorBanners } from "../controladores/controlador-banners";
import { controladorAssinante } from "../controladores/controlador-assinante";
import { controladorDepoimentos } from "../controladores/controlador-depoimentos";
import { controladorLandingPages } from "../controladores/controlador-landing-pages";
import { controladorFormularioContato } from "../controladores/controlador-formulario-contato";
import { controladorConfiguracoes } from "../controladores/controlador-configuracoes";
import { controladorAnalytics } from "../controladores/controlador-analytics";
import { controladorCanais } from "../controladores/controlador-canais";
import { controladorPoliticas } from "../controladores/controlador-politicas";
import { controladorConsentimento } from "../controladores/controlador-consentimento";
import { ControladorSolicitacoesLGPD, controladorSolicitacoesLGPD } from "../controladores/controlador-solicitacoes-lgpd";
import { ControladorChatIA } from "../controladores/controlador-chat-ia";
import { controladorFaqs } from "../controladores/controlador-faqs";
import { controladorAgendamentos } from "../controladores/controlador-agendamentos";
import { controladorSeoAutonomo } from "../controladores/controlador-seo-autonomo";
import { controladorGoogleBusiness } from "../controladores/controlador-google-business";
import { controladorMetaSocial } from "../controladores/controlador-meta-social";
import { controladorFerramentasGrowth } from "../controladores/controlador-ferramentas-growth";

export const rotasPublicas = Router();

// Rate limiting específico para tentativas de login (CWE-307)
const limitadorLoginPublico = rateLimit({
  windowMs: 60 * 1000,
  max: taxaLoginPorMinuto,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
  },
  message: {
    sucesso: false,
    erro: {
      codigo: "MUITAS_TENTATIVAS",
      mensagem: "Muitas tentativas de login a partir deste IP. Aguarde um minuto e tente novamente.",
    },
  },
});

// Rate limiting específico para envio de formulário de contato (CWE-799 / Proteção contra Spam & DoS)
const limitadorFormulario = rateLimit({
  windowMs: 60 * 1000,
  max: taxaFormularioPorMinuto,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
  },
  message: {
    sucesso: false,
    erro: {
      codigo: "MUITOS_FORMULARIOS",
      mensagem: "Muitas mensagens enviadas recentemente a partir deste IP. Aguarde um minuto e tente novamente.",
    },
  },
});

// Autenticação direta (/api/auth/login e /api/auth/refresh)
rotasPublicas.post("/auth/login", limitadorLoginPublico, envolverAssincrono(controladorAuth.login));
rotasPublicas.post("/auth/refresh", envolverAssincrono(controladorAuth.atualizarToken));

// Recuperação de Senha via Hostinger Mail API SDK
rotasPublicas.post("/auth/esqueci-minha-senha", limitadorLoginPublico, envolverAssincrono(controladorAuth.esqueciMinhaSenha));
rotasPublicas.post("/auth/validar-token-recuperacao", envolverAssincrono(controladorAuth.validarTokenRecuperacao));
rotasPublicas.post("/auth/redefinir-senha-com-token", limitadorLoginPublico, envolverAssincrono(controladorAuth.redefinirSenhaComToken));

// Rejeição explícita de GET em /auth/login (CWE-598)
rotasPublicas.get(["/auth/login", "/auth/refresh"], (_req, res) => {
  res.status(405).json({
    sucesso: false,
    erro: {
      codigo: "METODO_NAO_PERMITIDO",
      mensagem: "Método GET não permitido para autenticação (CWE-598). Utilize requisições POST com corpo JSON.",
    },
  });
});

// Políticas Institucionais & LGPD
rotasPublicas.get("/politicas", envolverAssincrono(controladorPoliticas.listarPublicas.bind(controladorPoliticas)));
rotasPublicas.get("/politicas/:slug", envolverAssincrono(controladorPoliticas.buscarPorSlug.bind(controladorPoliticas)));

// Registro de Logs de Consentimento (Cookies, Termos e Formulários)
rotasPublicas.post("/consentimento/registrar", envolverAssincrono(controladorConsentimento.registrar.bind(controladorConsentimento)));

// Canal de Atendimento aos Direitos do Titular (Art. 18 LGPD)
rotasPublicas.post("/direitos-titular/solicitar", limitadorFormulario, envolverAssincrono(controladorSolicitacoesLGPD.criar.bind(controladorSolicitacoesLGPD)));
rotasPublicas.get("/direitos-titular/consultar/:protocolo", envolverAssincrono(controladorSolicitacoesLGPD.consultarPorProtocolo.bind(controladorSolicitacoesLGPD)));

// Canais de atendimento
rotasPublicas.get(
  "/canais",
  envolverAssincrono(controladorCanais.listarPublico.bind(controladorCanais))
);

// Analytics (tracking público - sem autenticação)
rotasPublicas.post("/analytics/eventos", envolverAssincrono(controladorAnalytics.registrarEventos));

// Páginas
rotasPublicas.get("/paginas", envolverAssincrono(controladorPaginas.listar));
rotasPublicas.get("/paginas/:slug", envolverAssincrono(controladorPaginas.buscarPorSlug));

// Serviços
rotasPublicas.get("/servicos", envolverAssincrono(controladorServicos.listar.bind(controladorServicos)));
rotasPublicas.get("/servicos/:slug", envolverAssincrono(controladorServicos.buscarPorSlug.bind(controladorServicos)));
rotasPublicas.post("/servicos/:id/track", envolverAssincrono(controladorServicos.registrarTelemetria.bind(controladorServicos)));

// Planos e Serviços de Internet (Fibra Óptica, Ultra, Empresarial, Rural e Rádio)
rotasPublicas.get("/planos-servicos", envolverAssincrono(controladorPlanosServicos.listarPublicos.bind(controladorPlanosServicos)));
rotasPublicas.get("/planos-servicos/categorias", envolverAssincrono(controladorPlanosServicos.listarCategoriasPublicas.bind(controladorPlanosServicos)));
rotasPublicas.get("/planos-servicos/:slug", envolverAssincrono(controladorPlanosServicos.buscarPorSlug.bind(controladorPlanosServicos)));

// Institucional — Quem Somos & SCM/Anatel
rotasPublicas.get("/institucional/quem-somos", envolverAssincrono(controladorQuemSomos.obterPublico.bind(controladorQuemSomos)));
rotasPublicas.get("/institucional/scm-anatel", envolverAssincrono(controladorScmAnatel.obterPublico.bind(controladorScmAnatel)));

// Teste de Velocidade (Speedtest Ookla + Engine Local + Diagnóstico Wi-Fi vs LAN)
rotasPublicas.get("/speedtest/config", envolverAssincrono(controladorSpeedtest.obterConfigPublica.bind(controladorSpeedtest)));
rotasPublicas.post("/speedtest/resultados", limitadorFormulario, envolverAssincrono(controladorSpeedtest.salvarResultadoPublico.bind(controladorSpeedtest)));

// SAC — Pós-Venda (Manifestações + SLA 24h úteis + Upload Magic Bytes + FAQ Rico)
rotasPublicas.post("/sac/manifestacoes", limitadorFormulario, envolverAssincrono(controladorPosVenda.criarManifestacaoPublica.bind(controladorPosVenda)));
rotasPublicas.post("/sac/anexo", limitadorFormulario, envolverAssincrono(controladorPosVenda.uploadAnexoPublico.bind(controladorPosVenda)));
rotasPublicas.get("/sac/protocolo/:protocolo", envolverAssincrono(controladorPosVenda.consultarProtocoloPublico.bind(controladorPosVenda)));
rotasPublicas.get("/sac/faq", envolverAssincrono(controladorFaqRico.listarPublico.bind(controladorFaqRico)));

// Hub Editorial & Social — "Intervia e Você" (Notícias/Eventos, Mural Social, Mídia Kit)
rotasPublicas.get("/intervia-e-voce/noticias", envolverAssincrono(controladorInterviaVoce.listarNoticiasPublicas.bind(controladorInterviaVoce)));
rotasPublicas.get("/intervia-e-voce/noticias/:slug", envolverAssincrono(controladorInterviaVoce.buscarNoticiaPublica.bind(controladorInterviaVoce)));
rotasPublicas.get("/intervia-e-voce/social", envolverAssincrono(controladorInterviaVoce.listarSocialPublico.bind(controladorInterviaVoce)));
rotasPublicas.get("/intervia-e-voce/midia-kit", envolverAssincrono(controladorInterviaVoce.listarMidiaKitPublico.bind(controladorInterviaVoce)));

// Cobertura e Viabilidade Fibra Óptica (CEP / Bairros / Status da Rede / Speedtest)
rotasPublicas.get("/cobertura/consultar-cep", limitadorFormulario, envolverAssincrono(controladorCobertura.consultarCep.bind(controladorCobertura)));
rotasPublicas.get("/cobertura/bairros", envolverAssincrono(controladorCobertura.listarBairros.bind(controladorCobertura)));
rotasPublicas.post("/cobertura/registrar-interesse", limitadorFormulario, envolverAssincrono(controladorCobertura.registrarInteresse.bind(controladorCobertura)));
rotasPublicas.get("/cobertura/status-rede", envolverAssincrono(controladorCobertura.statusRede.bind(controladorCobertura)));
rotasPublicas.get("/cobertura/speedtest/download", envolverAssincrono(controladorCobertura.speedtestDownload.bind(controladorCobertura)));
rotasPublicas.post("/cobertura/speedtest/upload", envolverAssincrono(controladorCobertura.speedtestUpload.bind(controladorCobertura)));

// Central do Assinante ("Minha Intervia") — Faturas, Pix, Reparos & Ouvidoria Auditada
rotasPublicas.post("/assinante/acesso-rapido", limitadorFormulario, envolverAssincrono(controladorAssinante.acessoRapido.bind(controladorAssinante)));
rotasPublicas.post("/assinante/login", limitadorFormulario, envolverAssincrono(controladorAssinante.loginAssinante.bind(controladorAssinante)));
rotasPublicas.post("/assinante/chamados", limitadorFormulario, envolverAssincrono(controladorAssinante.abrirChamado.bind(controladorAssinante)));
rotasPublicas.get("/assinante/protocolo/:protocolo", envolverAssincrono(controladorAssinante.consultarProtocolo.bind(controladorAssinante)));
rotasPublicas.get("/assinante/faturas/:codigoFatura/pdf", envolverAssincrono(controladorAssinante.baixarPdfFatura.bind(controladorAssinante)));

// Banners Promocionais Multi-Dispositivo (Desktop, Tablet, Mobile)
rotasPublicas.get("/banners-promocionais", envolverAssincrono(controladorBanners.listarPublicos.bind(controladorBanners)));
rotasPublicas.post("/banners-promocionais/:id/track", limitadorFormulario, envolverAssincrono(controladorBanners.track.bind(controladorBanners)));

// Depoimentos
rotasPublicas.get("/depoimentos", envolverAssincrono(controladorDepoimentos.listar));

// Landing Pages de Alta Conversão (Campanhas e Ads)
rotasPublicas.get("/landing-pages", envolverAssincrono(controladorLandingPages.listar));
rotasPublicas.get("/landing-pages/:slug", envolverAssincrono(controladorLandingPages.buscarPorSlug));
rotasPublicas.post("/landing-pages/:id/track", envolverAssincrono(controladorLandingPages.registrarConversao));

// Formulário de contato (Protegido por Rate Limiting específico)
rotasPublicas.post("/formularios/contato", limitadorFormulario, envolverAssincrono(controladorFormularioContato.enviar));

// Configurações
rotasPublicas.get("/configuracoes", envolverAssincrono(controladorConfiguracoes.listar));
rotasPublicas.get("/configuracoes/:chave", envolverAssincrono(controladorConfiguracoes.buscarPorChave));

// Rate Limiting para o Chat de IA Flutuante (CWE-799 / Proteção contra Abuso de LLM e DDoS)
const limitadorChatIA = rateLimit({
  windowMs: 60 * 1000,
  max: 30, // 30 requisições por minuto por IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
  },
  message: {
    sucesso: false,
    erro: {
      codigo: "MUITAS_MENSAGENS_CHAT",
      mensagem: "Muitas interações recentes com o assistente a partir deste IP. Aguarde um minuto e continue.",
    },
  },
});

// Chat de Inteligência Artificial Flutuante & Captação de Leads
rotasPublicas.get("/chat/sugestoes", envolverAssincrono(ControladorChatIA.obterSugestoes));
rotasPublicas.post("/chat/iniciar-sessao", limitadorChatIA, envolverAssincrono(ControladorChatIA.iniciarSessao));
rotasPublicas.post("/chat/mensagem", limitadorChatIA, envolverAssincrono(ControladorChatIA.enviarMensagem));
rotasPublicas.post("/chat/finalizar-sessao", envolverAssincrono(ControladorChatIA.finalizarSessao));

// FAQs Estratégicas (SEO Local / GEO)
rotasPublicas.get("/faqs", envolverAssincrono(controladorFaqs.listarPublicas.bind(controladorFaqs)));

// Meta Overrides publicados pelo Motor Autônomo de SEO (consumido pelo Next.js SSR/ISR)
rotasPublicas.get("/seo/meta-override", envolverAssincrono(controladorSeoAutonomo.obterMetaOverridePublico));

// Avaliações Verificadas do Google Business Profile & AggregateRating para Schema.org SSR/ISR
rotasPublicas.get("/seo/gbp-avaliacoes", envolverAssincrono(controladorGoogleBusiness.obterAvaliacoesPublicas));

// Callback Oficial de Exclusão de Dados do Usuário (Exigência Meta for Developers / LGPD Art. 18)
rotasPublicas.post("/meta-social/exclusao-dados", envolverAssincrono(controladorMetaSocial.callbackExclusaoDadosLgpd));
rotasPublicas.get("/meta-social/exclusao-dados", envolverAssincrono(controladorMetaSocial.callbackExclusaoDadosLgpd));

// Módulo de Agendamento de Serviços + Google Calendar & Google Meet
rotasPublicas.get("/agendamentos/servicos", envolverAssincrono(controladorAgendamentos.listarServicosPublicos));
rotasPublicas.get("/agendamentos/disponibilidade", envolverAssincrono(controladorAgendamentos.consultarDisponibilidadePublica));
rotasPublicas.get("/agendamentos/disponibilidade/mes", envolverAssincrono(controladorAgendamentos.consultarDisponibilidadeMesPublica));
rotasPublicas.get("/agendamentos/protocolo/:codigo", limitadorFormulario, envolverAssincrono(controladorAgendamentos.consultarProtocoloPublico));
rotasPublicas.patch("/agendamentos/protocolo/:codigo/remarcar", limitadorFormulario, envolverAssincrono(controladorAgendamentos.remarcarProtocoloPublico));
rotasPublicas.post("/agendamentos/protocolo/:codigo/cancelar", limitadorFormulario, envolverAssincrono(controladorAgendamentos.cancelarProtocoloPublico));
rotasPublicas.post("/agendamentos", limitadorFormulario, envolverAssincrono(controladorAgendamentos.criarPublico));

// Proposta Comercial B2B
rotasPublicas.post("/ferramentas/proposta-pdf-email", limitadorFormulario, envolverAssincrono(controladorFerramentasGrowth.enviarPropostaCalculadora));