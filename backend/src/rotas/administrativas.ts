import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { taxaLoginPorMinuto } from "../configuracoes/ambiente";
import { envolverAssincrono } from "../utilitarios/envolver-assincrono";
import { autenticar } from "../intermediarios/autenticacao";
import { autorizar, exigirPermissao } from "../intermediarios/autorizacao";
import { controladorAuth } from "../controladores/controlador-auth";
import { controladorIdentidadeAdmin } from "../controladores/controlador-identidade-admin";
import { auditarOperacoesAdmin } from "../servicos/identidade/AuditRetentionService";
import { controladorAuditoria } from "../controladores/controlador-auditoria";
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
import { controladorDepoimentos } from "../controladores/controlador-depoimentos";
import { controladorLandingPages } from "../controladores/controlador-landing-pages";
import { controladorNfse } from "../controladores/controlador-nfse";
import { controladorFormularioContato } from "../controladores/controlador-formulario-contato";
import { controladorConfiguracoes } from "../controladores/controlador-configuracoes";
import { controladorUsuarios } from "../controladores/controlador-usuarios";
import { controladorArquivos } from "../controladores/controlador-arquivos";
import { controladorAnalytics } from "../controladores/controlador-analytics";
import { controladorCanais } from "../controladores/controlador-canais";
import { controladorSistema } from "../controladores/controlador-sistema";
import { controladorPoliticas } from "../controladores/controlador-politicas";
import { controladorFaqs } from "../controladores/controlador-faqs";
import { controladorSeo } from "../controladores/controlador-seo";
import { controladorSeoAutonomo } from "../controladores/controlador-seo-autonomo";
import { controladorGoogleBusiness } from "../controladores/controlador-google-business";
import { controladorMetaSocial } from "../controladores/controlador-meta-social";
import { controladorSocialStudio } from "../controladores/controlador-social-studio";
import { controladorConsentimento } from "../controladores/controlador-consentimento";
import { controladorSolicitacoesLGPD } from "../controladores/controlador-solicitacoes-lgpd";
import { ControladorLeadsChatAdmin } from "../controladores/controlador-leads-chat-admin";
import { controladorGoogleAnalytics } from "../controladores/controlador-google-analytics";
import { controladorClientesAdmin } from "../controladores/controlador-clientes-admin";
import { controladorAgendamentos } from "../controladores/controlador-agendamentos";

export const rotasAdministrativas = Router();

// Rate limiting específico para tentativas de login (Prevenção de Força Bruta - CWE-307)
const limitadorLogin = rateLimit({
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

// Autenticação (login não precisa de token, protegido por rate limiting)
rotasAdministrativas.post("/auth/login", limitadorLogin, envolverAssincrono(controladorAuth.login));
rotasAdministrativas.post("/auth/refresh", envolverAssincrono(controladorAuth.atualizarToken));
rotasAdministrativas.get("/auth/provedores", envolverAssincrono(controladorIdentidadeAdmin.statusProvedores));
rotasAdministrativas.post("/auth/verificar-2fa", limitadorLogin, envolverAssincrono(controladorIdentidadeAdmin.verificarMfaLogin));
rotasAdministrativas.post("/auth/2fa/verificar", limitadorLogin, envolverAssincrono(controladorIdentidadeAdmin.verificarMfaLogin));
rotasAdministrativas.post("/auth/recuperacao/iniciar", limitadorLogin, envolverAssincrono(controladorIdentidadeAdmin.iniciarRecuperacaoMascarada));
rotasAdministrativas.post("/auth/recuperacao/confirmar", limitadorLogin, envolverAssincrono(controladorIdentidadeAdmin.confirmarRecuperacaoMascarada));

// Login Social OAuth 2.0 (Google PKCE & Facebook) + Troca de código efêmero (CWE-598)
rotasAdministrativas.get("/auth/:provedor/iniciar", limitadorLogin, envolverAssincrono(controladorIdentidadeAdmin.iniciarOAuthLogin));
rotasAdministrativas.get("/auth/:provedor/callback", envolverAssincrono(controladorIdentidadeAdmin.callbackOAuth));
rotasAdministrativas.post("/auth/oauth/trocar-codigo", limitadorLogin, envolverAssincrono(controladorIdentidadeAdmin.trocarCodigoOAuth));

// Rejeição explícita de GET em rotas de autenticação (CWE-598)
rotasAdministrativas.get(["/auth/login", "/auth/refresh"], (_req, res) => {
  res.status(405).json({
    sucesso: false,
    erro: {
      codigo: "METODO_NAO_PERMITIDO",
      mensagem: "Método GET não permitido para autenticação (CWE-598). Utilize requisições POST com corpo JSON.",
    },
  });
});

// Callback OAuth 2.0 do Google Calendar (validado via HMAC state assinado)
rotasAdministrativas.get("/agendamentos/google/callback", envolverAssincrono(controladorAgendamentos.callbackOAuthGoogle));

// Callback OAuth 2.0 do Google Business Profile (validado via HMAC state assinado) e Cron Job diário
rotasAdministrativas.get("/google-business/oauth/callback", envolverAssincrono(controladorGoogleBusiness.callbackOAuth));
rotasAdministrativas.post("/google-business/cron-sync", limitadorLogin, envolverAssincrono(controladorGoogleBusiness.executarCronDiario));

// Callback OAuth 2.0 da Meta Graph API (Instagram Business & Facebook Page — validado via HMAC state assinado)
rotasAdministrativas.get("/meta-social/oauth/callback", envolverAssincrono(controladorMetaSocial.callbackOAuth));
rotasAdministrativas.post("/meta-social/studio/processar-fila", limitadorLogin, envolverAssincrono(controladorSocialStudio.processarFilaCron));

// ==============================================================================
// ROTAS PROTEGIDAS (Exigem Autenticação e Sessão Ativa)
// ==============================================================================
rotasAdministrativas.use(autenticar);
rotasAdministrativas.use(auditarOperacoesAdmin);

// Perfil Próprio, 2FA (Google Authenticator), Contas Sociais & Sessões
rotasAdministrativas.post("/auth/sair", envolverAssincrono(controladorAuth.sair));
rotasAdministrativas.get("/auth/me", envolverAssincrono(controladorAuth.me));
rotasAdministrativas.post("/auth/alterar-senha", envolverAssincrono(controladorAuth.alterarSenha));
rotasAdministrativas.get("/mfa/seguranca", envolverAssincrono(controladorIdentidadeAdmin.obterSegurancaPerfil));
rotasAdministrativas.get("/auth/2fa/status", envolverAssincrono(controladorIdentidadeAdmin.obterSegurancaPerfil));
rotasAdministrativas.post("/mfa/iniciar", envolverAssincrono(controladorIdentidadeAdmin.iniciarAtivacaoMfa));
rotasAdministrativas.post("/auth/2fa/iniciar-ativacao", envolverAssincrono(controladorIdentidadeAdmin.iniciarAtivacaoMfa));
rotasAdministrativas.post("/mfa/confirmar", envolverAssincrono(controladorIdentidadeAdmin.confirmarAtivacaoMfa));
rotasAdministrativas.post("/auth/2fa/confirmar-ativacao", envolverAssincrono(controladorIdentidadeAdmin.confirmarAtivacaoMfa));
rotasAdministrativas.post("/mfa/backup-codes/regenerar", envolverAssincrono(controladorIdentidadeAdmin.regenerarBackupCodes));
rotasAdministrativas.post("/auth/2fa/backup-codes/regenerar", envolverAssincrono(controladorIdentidadeAdmin.regenerarBackupCodes));
rotasAdministrativas.delete("/mfa", envolverAssincrono(controladorIdentidadeAdmin.desativarMeuMfa));
rotasAdministrativas.post("/auth/2fa/desativar", envolverAssincrono(controladorIdentidadeAdmin.desativarMeuMfa));
rotasAdministrativas.delete("/mfa/dispositivos/:id", envolverAssincrono(controladorIdentidadeAdmin.revogarDispositivoConfiavel));
rotasAdministrativas.delete("/auth/2fa/dispositivos/:id", envolverAssincrono(controladorIdentidadeAdmin.revogarDispositivoConfiavel));
rotasAdministrativas.post("/auth/:provedor/vincular", envolverAssincrono(controladorIdentidadeAdmin.iniciarOAuthVinculo));
rotasAdministrativas.delete("/auth/:provedor/vincular", envolverAssincrono(controladorIdentidadeAdmin.desvincularMeuOAuth));
rotasAdministrativas.delete("/auth/:provedor/desvincular", envolverAssincrono(controladorIdentidadeAdmin.desvincularMeuOAuth));

// Gestão Completa de Acessos, Perfis & Permissões (RBAC + PBAC — CRUD Completo)
rotasAdministrativas.get("/rbac/catalogo", exigirPermissao("perfis-permissoes", "view"), envolverAssincrono(controladorIdentidadeAdmin.listarCatalogoRbac));
rotasAdministrativas.get("/rbac/perfis", exigirPermissao("perfis-permissoes", "view"), envolverAssincrono(controladorIdentidadeAdmin.listarPerfis));
rotasAdministrativas.get("/rbac/perfis/:id/matriz", exigirPermissao("perfis-permissoes", "view"), envolverAssincrono(controladorIdentidadeAdmin.obterMatrizPerfil));
rotasAdministrativas.post("/rbac/perfis", exigirPermissao("perfis-permissoes", "create"), envolverAssincrono(controladorIdentidadeAdmin.criarPerfil));
rotasAdministrativas.put("/rbac/perfis/:id", exigirPermissao("perfis-permissoes", "edit"), envolverAssincrono(controladorIdentidadeAdmin.atualizarPerfil));
rotasAdministrativas.delete("/rbac/perfis/:id", exigirPermissao("perfis-permissoes", "delete"), envolverAssincrono(controladorIdentidadeAdmin.excluirPerfil));
rotasAdministrativas.put("/rbac/perfis/:id/matriz", exigirPermissao("perfis-permissoes", "manage_settings"), envolverAssincrono(controladorIdentidadeAdmin.salvarMatrizPerfil));
rotasAdministrativas.get("/rbac/usuarios", exigirPermissao("perfis-permissoes", "view"), envolverAssincrono(controladorIdentidadeAdmin.listarUsuariosAcessos));
rotasAdministrativas.get("/rbac/usuarios/:id/excecoes", exigirPermissao("perfis-permissoes", "view"), envolverAssincrono(controladorIdentidadeAdmin.listarExcecoesUsuario));
rotasAdministrativas.post("/rbac/usuarios", exigirPermissao("perfis-permissoes", "create"), envolverAssincrono(controladorIdentidadeAdmin.criarUsuarioAcesso));
rotasAdministrativas.put("/rbac/usuarios/:id", exigirPermissao("perfis-permissoes", "edit"), envolverAssincrono(controladorIdentidadeAdmin.atualizarUsuarioAcesso));
rotasAdministrativas.delete("/rbac/usuarios/:id", exigirPermissao("perfis-permissoes", "delete"), envolverAssincrono(controladorIdentidadeAdmin.excluirUsuarioAcesso));
rotasAdministrativas.post("/rbac/usuarios/:id/reset-mfa", exigirPermissao("perfis-permissoes", "manage_settings"), envolverAssincrono(controladorIdentidadeAdmin.resetarMfaUsuarioAdmin));
rotasAdministrativas.post("/rbac/usuarios/:id/resetar-2fa", exigirPermissao("perfis-permissoes", "manage_settings"), envolverAssincrono(controladorIdentidadeAdmin.resetarMfaUsuarioAdmin));
rotasAdministrativas.post("/rbac/usuarios/:id/excecoes", exigirPermissao("perfis-permissoes", "manage_settings"), envolverAssincrono(controladorIdentidadeAdmin.salvarExcecaoUsuario));
rotasAdministrativas.delete("/rbac/excecoes/:excecaoId", exigirPermissao("perfis-permissoes", "manage_settings"), envolverAssincrono(controladorIdentidadeAdmin.removerExcecaoUsuario));
rotasAdministrativas.delete("/rbac/usuarios/:id/excecoes/:excecaoId", exigirPermissao("perfis-permissoes", "manage_settings"), envolverAssincrono(controladorIdentidadeAdmin.removerExcecaoUsuario));

// Auditoria e Gerenciamento de Sessões Ativas
rotasAdministrativas.get("/sessoes", envolverAssincrono(controladorAuth.listarSessoes));
rotasAdministrativas.delete("/sessoes/outras", envolverAssincrono(controladorAuth.revogarOutrasSessoes));
rotasAdministrativas.delete("/sessoes/:id", envolverAssincrono(controladorAuth.revogarSessao));

// Trilha de Auditoria Administrativa (Restrito a Administradores)
rotasAdministrativas.get("/auditoria", autorizar(["admin"]), envolverAssincrono(controladorAuditoria.listar));
rotasAdministrativas.get("/auditoria/exportar/csv", autorizar(["admin"]), envolverAssincrono(controladorAuditoria.exportarCsv));

// Gestão de Políticas Institucionais & LGPD (CMS com versionamento)
rotasAdministrativas.get("/politicas", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPoliticas.listarAdmin.bind(controladorPoliticas)));
rotasAdministrativas.post("/politicas/aplicar-padrao-lgpd", autorizar(["admin"]), envolverAssincrono(controladorPoliticas.aplicarPadraoLgpd.bind(controladorPoliticas)));
rotasAdministrativas.post("/politicas", autorizar(["admin"]), envolverAssincrono(controladorPoliticas.criar.bind(controladorPoliticas)));
rotasAdministrativas.get("/politicas/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPoliticas.buscarPorIdAdmin.bind(controladorPoliticas)));
rotasAdministrativas.put("/politicas/:id", autorizar(["admin"]), envolverAssincrono(controladorPoliticas.atualizar.bind(controladorPoliticas)));
rotasAdministrativas.delete("/politicas/:id", autorizar(["admin"]), envolverAssincrono(controladorPoliticas.excluir.bind(controladorPoliticas)));
rotasAdministrativas.get("/politicas/:id/historico", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPoliticas.listarHistorico.bind(controladorPoliticas)));

// Gestão de FAQs Estratégicas (SEO Local / GEO / Home)
rotasAdministrativas.get("/faqs", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqs.listarAdmin.bind(controladorFaqs)));
rotasAdministrativas.post("/faqs/aplicar-padrao", autorizar(["admin"]), envolverAssincrono(controladorFaqs.aplicarPadrao.bind(controladorFaqs)));
rotasAdministrativas.post("/faqs", autorizar(["admin"]), envolverAssincrono(controladorFaqs.criar.bind(controladorFaqs)));
rotasAdministrativas.get("/faqs/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqs.buscarPorIdAdmin.bind(controladorFaqs)));
rotasAdministrativas.put("/faqs/:id", autorizar(["admin"]), envolverAssincrono(controladorFaqs.atualizar.bind(controladorFaqs)));
rotasAdministrativas.delete("/faqs/:id", autorizar(["admin"]), envolverAssincrono(controladorFaqs.excluir.bind(controladorFaqs)));

// Auditoria SEO, GEO (ChatGPT/Gemini) & Rank Google Local
rotasAdministrativas.get("/seo/analise", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSeo.analisarPortal.bind(controladorSeo)));
rotasAdministrativas.get("/seo/search-console", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSeo.obterSearchConsole.bind(controladorSeo)));
rotasAdministrativas.post("/seo/palavras-chave", autorizar(["admin"]), envolverAssincrono(controladorSeo.criarPalavraChave.bind(controladorSeo)));
rotasAdministrativas.put("/seo/palavras-chave/:id", autorizar(["admin"]), envolverAssincrono(controladorSeo.atualizarPalavraChave.bind(controladorSeo)));
rotasAdministrativas.delete("/seo/palavras-chave/:id", autorizar(["admin"]), envolverAssincrono(controladorSeo.excluirPalavraChave.bind(controladorSeo)));

// Motor Autônomo de Inteligência e Otimização Contínua de SEO & Conteúdo
rotasAdministrativas.get("/seo-autonomo/painel", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSeoAutonomo.obterPainel));
rotasAdministrativas.post("/seo-autonomo/executar", autorizar(["admin"]), envolverAssincrono(controladorSeoAutonomo.executarAnalise));
rotasAdministrativas.post("/seo-autonomo/decisoes/:id/aprovar", autorizar(["admin"]), envolverAssincrono(controladorSeoAutonomo.aprovarDecisao));
rotasAdministrativas.post("/seo-autonomo/decisoes/:id/rejeitar", autorizar(["admin"]), envolverAssincrono(controladorSeoAutonomo.rejeitarDecisao));
rotasAdministrativas.post("/seo-autonomo/decisoes/:id/reverter", autorizar(["admin"]), envolverAssincrono(controladorSeoAutonomo.reverterDecisao));

// Google Business Profile (GBP — Location #10891585428540635675 • Vale do Araguaia)
rotasAdministrativas.get("/google-business/dashboard", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.obterDashboard));
rotasAdministrativas.get("/google-business/relatorio/csv", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.exportarRelatorioCsv));
rotasAdministrativas.post("/google-business/oauth/iniciar", autorizar(["admin"]), envolverAssincrono(controladorGoogleBusiness.iniciarOAuth));
rotasAdministrativas.post("/google-business/cofre/token", autorizar(["admin"]), envolverAssincrono(controladorGoogleBusiness.salvarTokenManualCofre));
rotasAdministrativas.post("/google-business/sincronizar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.sincronizarAgora));
rotasAdministrativas.post("/google-business/postagens", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.criarPostagem));
rotasAdministrativas.post("/google-business/postagens/publicar-ultimo-artigo", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.publicarUltimoArtigo));
rotasAdministrativas.delete("/google-business/postagens/:id", autorizar(["admin"]), envolverAssincrono(controladorGoogleBusiness.excluirPostagem));
rotasAdministrativas.post("/google-business/avaliacoes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.cadastrarAvaliacao));
rotasAdministrativas.post("/google-business/avaliacoes/sugerir-resposta", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.sugerirRespostaAvaliacao));
rotasAdministrativas.post("/google-business/avaliacoes/:id/responder", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.responderAvaliacao));
rotasAdministrativas.post("/google-business/avaliacoes/:id/visibilidade", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.alternarVisibilidadeAvaliacao));
rotasAdministrativas.post("/google-business/servicos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.salvarServicoCatalogo));
rotasAdministrativas.post("/google-business/enviar-oportunidade-seo", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleBusiness.enviarOportunidadeParaMotorSeo));

// Meta Social Insights (Instagram Graph API v27.0 + Facebook Pages Insights • Multi-Conta • Cofre AES-256-GCM)
rotasAdministrativas.get("/meta-social/dashboard", autorizar(["admin", "gestor"]), envolverAssincrono(controladorMetaSocial.obterDashboard));
rotasAdministrativas.get("/meta-social/relatorio/csv", autorizar(["admin", "gestor"]), envolverAssincrono(controladorMetaSocial.exportarRelatorioCsv));
rotasAdministrativas.get("/meta-social/ads/dashboard", autorizar(["admin", "gestor"]), envolverAssincrono(controladorMetaSocial.obterDashboardAds));
rotasAdministrativas.get("/meta-social/suite/conteudo", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorMetaSocial.obterCentralConteudoSuite));
rotasAdministrativas.get("/meta-social/suite/comentarios", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorMetaSocial.listarComentariosSuite));
rotasAdministrativas.post("/meta-social/suite/comentarios/responder", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorMetaSocial.responderComentarioSuite));
rotasAdministrativas.post("/meta-social/contas/descobrir", autorizar(["admin", "gestor"]), envolverAssincrono(controladorMetaSocial.descobrirContas));
rotasAdministrativas.post("/meta-social/oauth/iniciar", autorizar(["admin"]), envolverAssincrono(controladorMetaSocial.iniciarOAuth));
rotasAdministrativas.post("/meta-social/cofre/credenciais", autorizar(["admin"]), envolverAssincrono(controladorMetaSocial.salvarCredenciaisCofre));
rotasAdministrativas.post("/meta-social/sincronizar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorMetaSocial.sincronizarAgora));
rotasAdministrativas.post("/meta-social/enviar-oportunidade-seo", autorizar(["admin", "gestor"]), envolverAssincrono(controladorMetaSocial.enviarTopicoParaMotorSeo));

// Intervia Social Studio (Estilo mLabs — Compositor Multi-Rede, Calendário Editorial, IA Copy & Comentários)
rotasAdministrativas.get("/meta-social/studio/agendamentos", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSocialStudio.listarAgendamentos));
rotasAdministrativas.post("/meta-social/studio/agendamentos", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSocialStudio.criarAgendamento));
rotasAdministrativas.post("/meta-social/studio/agendamentos/:id/publicar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSocialStudio.publicarAgora));
rotasAdministrativas.post("/meta-social/studio/agendamentos/:id/duplicar", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSocialStudio.duplicarAgendamento));
rotasAdministrativas.delete("/meta-social/studio/agendamentos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSocialStudio.excluirAgendamento));
rotasAdministrativas.post("/meta-social/studio/ia/gerar-copy", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSocialStudio.gerarCopyIa));
rotasAdministrativas.get("/meta-social/studio/comentarios", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSocialStudio.listarComentarios));
rotasAdministrativas.post("/meta-social/studio/comentarios/responder", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSocialStudio.responderComentario));

// Atendimento e Triagem de Demandas LGPD (Art. 18)
rotasAdministrativas.get("/solicitacoes-lgpd", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSolicitacoesLGPD.listarAdmin.bind(controladorSolicitacoesLGPD)));
rotasAdministrativas.get("/solicitacoes-lgpd/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSolicitacoesLGPD.buscarPorIdAdmin.bind(controladorSolicitacoesLGPD)));
rotasAdministrativas.patch("/solicitacoes-lgpd/:id/status", autorizar(["admin"]), envolverAssincrono(controladorSolicitacoesLGPD.atualizarStatus.bind(controladorSolicitacoesLGPD)));

// Relatório Probatório de Logs de Consentimento (ANPD Compliance)
rotasAdministrativas.get("/logs-consentimento", autorizar(["admin"]), envolverAssincrono(controladorConsentimento.listarAdmin.bind(controladorConsentimento)));

// Canais de atendimento
rotasAdministrativas.get("/canais", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorCanais.listarAdmin));
rotasAdministrativas.get("/canais/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorCanais.buscarPorId));
rotasAdministrativas.post("/canais", autorizar(["admin"]), envolverAssincrono(controladorCanais.criar));
rotasAdministrativas.put("/canais/:id", autorizar(["admin"]), envolverAssincrono(controladorCanais.atualizar));
rotasAdministrativas.delete("/canais/:id", autorizar(["admin"]), envolverAssincrono(controladorCanais.excluir));

// Páginas
rotasAdministrativas.get("/paginas", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPaginas.listarAdmin));
rotasAdministrativas.get("/paginas/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPaginas.buscarPorId));
rotasAdministrativas.post("/paginas", autorizar(["admin", "editor"]), envolverAssincrono(controladorPaginas.criar));
rotasAdministrativas.put("/paginas/:id", autorizar(["admin", "editor"]), envolverAssincrono(controladorPaginas.atualizar));
rotasAdministrativas.delete("/paginas/:id", autorizar(["admin"]), envolverAssincrono(controladorPaginas.excluir));

// Serviços & Analytics
rotasAdministrativas.get("/servicos/analytics", autorizar(["admin", "gestor"]), envolverAssincrono(controladorServicos.obterAnalytics.bind(controladorServicos)));
rotasAdministrativas.get("/servicos", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorServicos.listarAdmin.bind(controladorServicos)));
rotasAdministrativas.get("/servicos/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorServicos.buscarPorId.bind(controladorServicos)));
rotasAdministrativas.post("/servicos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorServicos.criar.bind(controladorServicos)));
rotasAdministrativas.put("/servicos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorServicos.atualizar.bind(controladorServicos)));
rotasAdministrativas.delete("/servicos/:id", autorizar(["admin"]), envolverAssincrono(controladorServicos.excluir.bind(controladorServicos)));

// Produtos e Serviços — Planos de Internet (CRUD Completo + Upload Magic Bytes)
rotasAdministrativas.get("/planos-servicos/categorias", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPlanosServicos.listarCategoriasAdmin.bind(controladorPlanosServicos)));
rotasAdministrativas.post("/planos-servicos/upload-imagem", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPlanosServicos.uploadImagem.bind(controladorPlanosServicos)));
rotasAdministrativas.get("/planos-servicos", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPlanosServicos.listarAdmin.bind(controladorPlanosServicos)));
rotasAdministrativas.get("/planos-servicos/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPlanosServicos.buscarPorId.bind(controladorPlanosServicos)));
rotasAdministrativas.post("/planos-servicos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.criar.bind(controladorPlanosServicos)));
rotasAdministrativas.put("/planos-servicos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.atualizar.bind(controladorPlanosServicos)));
rotasAdministrativas.patch("/planos-servicos/exibir-preco-massa", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.definirExibirPrecoEmMassa.bind(controladorPlanosServicos)));
rotasAdministrativas.patch("/planos-servicos/:id/status", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.alternarStatus.bind(controladorPlanosServicos)));
rotasAdministrativas.patch("/planos-servicos/:id/destaque", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.alternarDestaque.bind(controladorPlanosServicos)));
rotasAdministrativas.patch("/planos-servicos/:id/exibir-preco", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.alternarExibirPreco.bind(controladorPlanosServicos)));
rotasAdministrativas.delete("/planos-servicos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPlanosServicos.excluir.bind(controladorPlanosServicos)));

// Institucional — Quem Somos (CRUD Completo + Upload Banner Magic Bytes)
rotasAdministrativas.get("/institucional/quem-somos", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorQuemSomos.obterAdmin.bind(controladorQuemSomos)));
rotasAdministrativas.put("/institucional/quem-somos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorQuemSomos.salvar.bind(controladorQuemSomos)));
rotasAdministrativas.patch("/institucional/quem-somos/status", autorizar(["admin", "gestor"]), envolverAssincrono(controladorQuemSomos.alternarStatus.bind(controladorQuemSomos)));
rotasAdministrativas.post("/institucional/quem-somos/upload-banner", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorQuemSomos.uploadBanner.bind(controladorQuemSomos)));

// Institucional — SCM / Anatel & Documentos PDF (Magic Bytes)
rotasAdministrativas.get("/institucional/scm-anatel", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorScmAnatel.obterAdmin.bind(controladorScmAnatel)));
rotasAdministrativas.put("/institucional/scm-anatel", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.salvar.bind(controladorScmAnatel)));
rotasAdministrativas.patch("/institucional/scm-anatel/status", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.alternarStatus.bind(controladorScmAnatel)));
rotasAdministrativas.post("/institucional/scm-anatel/documentos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.criarDocumento.bind(controladorScmAnatel)));
rotasAdministrativas.put("/institucional/scm-anatel/documentos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.atualizarDocumento.bind(controladorScmAnatel)));
rotasAdministrativas.patch("/institucional/scm-anatel/documentos/:id/status", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.alternarStatusDocumento.bind(controladorScmAnatel)));
rotasAdministrativas.delete("/institucional/scm-anatel/documentos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.excluirDocumento.bind(controladorScmAnatel)));
rotasAdministrativas.post("/institucional/scm-anatel/upload-pdf", autorizar(["admin", "gestor"]), envolverAssincrono(controladorScmAnatel.uploadPdf.bind(controladorScmAnatel)));

// Teste de Velocidade (Configuração Ookla/Local + Histórico de Medições)
rotasAdministrativas.get("/speedtest/config", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSpeedtest.obterConfigAdmin.bind(controladorSpeedtest)));
rotasAdministrativas.put("/speedtest/config", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSpeedtest.atualizarConfigAdmin.bind(controladorSpeedtest)));
rotasAdministrativas.get("/speedtest/resultados", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorSpeedtest.listarResultadosAdmin.bind(controladorSpeedtest)));
rotasAdministrativas.delete("/speedtest/resultados/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorSpeedtest.excluirResultadoAdmin.bind(controladorSpeedtest)));

// Central de Pós-Venda & Ouvidoria (Dashboard SLA + CRUD Manifestações + Feriados)
rotasAdministrativas.get("/pos-venda/dashboard", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPosVenda.dashboardAdmin.bind(controladorPosVenda)));
rotasAdministrativas.get("/pos-venda/manifestacoes", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPosVenda.listarAdmin.bind(controladorPosVenda)));
rotasAdministrativas.patch("/pos-venda/manifestacoes/:id/status", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPosVenda.atualizarStatusAdmin.bind(controladorPosVenda)));
rotasAdministrativas.post("/pos-venda/manifestacoes/:id/responder", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPosVenda.responderAdmin.bind(controladorPosVenda)));
rotasAdministrativas.delete("/pos-venda/manifestacoes/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPosVenda.excluirAdmin.bind(controladorPosVenda)));
rotasAdministrativas.get("/pos-venda/feriados", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorPosVenda.listarFeriadosAdmin.bind(controladorPosVenda)));
rotasAdministrativas.post("/pos-venda/feriados", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPosVenda.criarFeriadoAdmin.bind(controladorPosVenda)));
rotasAdministrativas.delete("/pos-venda/feriados/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorPosVenda.excluirFeriadoAdmin.bind(controladorPosVenda)));

// CRUD Separado: FAQ Rico do SAC (Texto + Imagem + YouTube/Reels/X)
rotasAdministrativas.get("/faq-sac", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqRico.listarAdmin.bind(controladorFaqRico)));
rotasAdministrativas.post("/faq-sac", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqRico.criarAdmin.bind(controladorFaqRico)));
rotasAdministrativas.put("/faq-sac/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqRico.atualizarAdmin.bind(controladorFaqRico)));
rotasAdministrativas.patch("/faq-sac/:id/ativo", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqRico.alternarAtivoAdmin.bind(controladorFaqRico)));
rotasAdministrativas.delete("/faq-sac/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorFaqRico.excluirAdmin.bind(controladorFaqRico)));
rotasAdministrativas.post("/faq-sac/upload-imagem", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorFaqRico.uploadImagemAdmin.bind(controladorFaqRico)));

// Hub Editorial & Social — "Intervia e Você" (Notícias/Eventos, Carrossel Social, Mídia Kit, Upload)
rotasAdministrativas.get("/noticias", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.listarNoticiasAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.post("/noticias", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.criarNoticiaAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.put("/noticias/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.atualizarNoticiaAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.delete("/noticias/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorInterviaVoce.excluirNoticiaAdmin.bind(controladorInterviaVoce)));

rotasAdministrativas.get("/social", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.listarSocialAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.post("/social", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.criarSocialAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.put("/social/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.atualizarSocialAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.delete("/social/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorInterviaVoce.excluirSocialAdmin.bind(controladorInterviaVoce)));

rotasAdministrativas.get("/midia-kit", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.listarMidiaKitAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.post("/midia-kit", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.criarMidiaKitAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.put("/midia-kit/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.atualizarMidiaKitAdmin.bind(controladorInterviaVoce)));
rotasAdministrativas.delete("/midia-kit/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorInterviaVoce.excluirMidiaKitAdmin.bind(controladorInterviaVoce)));

rotasAdministrativas.post("/upload", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorInterviaVoce.uploadArquivoAdmin.bind(controladorInterviaVoce)));

// Áreas de Cobertura CEP / Bairros (ISP Fibra Óptica)
rotasAdministrativas.get("/cobertura", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorCobertura.listarAdmin.bind(controladorCobertura)));
rotasAdministrativas.post("/cobertura", autorizar(["admin", "gestor"]), envolverAssincrono(controladorCobertura.criar.bind(controladorCobertura)));
rotasAdministrativas.put("/cobertura/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorCobertura.atualizar.bind(controladorCobertura)));
rotasAdministrativas.delete("/cobertura/:id", autorizar(["admin"]), envolverAssincrono(controladorCobertura.excluir.bind(controladorCobertura)));

// Banners Promocionais Multi-Dispositivo (CRUD + Reordenação)
rotasAdministrativas.get("/banners-promocionais", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorBanners.listarAdmin.bind(controladorBanners)));
rotasAdministrativas.post("/banners-promocionais", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorBanners.criar.bind(controladorBanners)));
rotasAdministrativas.patch("/banners-promocionais/reordenar", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorBanners.reordenar.bind(controladorBanners)));
rotasAdministrativas.put("/banners-promocionais/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorBanners.atualizar.bind(controladorBanners)));
rotasAdministrativas.delete("/banners-promocionais/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorBanners.excluir.bind(controladorBanners)));

// Depoimentos
rotasAdministrativas.get("/depoimentos", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorDepoimentos.listarAdmin));
rotasAdministrativas.get("/depoimentos/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorDepoimentos.buscarPorId));
rotasAdministrativas.post("/depoimentos", autorizar(["admin", "editor"]), envolverAssincrono(controladorDepoimentos.criar));
rotasAdministrativas.put("/depoimentos/:id", autorizar(["admin", "editor"]), envolverAssincrono(controladorDepoimentos.atualizar));
rotasAdministrativas.delete("/depoimentos/:id", autorizar(["admin"]), envolverAssincrono(controladorDepoimentos.excluir));

// Landing Pages & Campanhas de Alta Conversão (CRUD + Clonagem + Status)
rotasAdministrativas.get("/landing-pages", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorLandingPages.listarAdmin));
rotasAdministrativas.get("/landing-pages/:id", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorLandingPages.buscarPorId));
rotasAdministrativas.post("/landing-pages", autorizar(["admin", "editor", "gestor"]), envolverAssincrono(controladorLandingPages.criar));
rotasAdministrativas.put("/landing-pages/:id", autorizar(["admin", "editor", "gestor"]), envolverAssincrono(controladorLandingPages.atualizar));
rotasAdministrativas.post("/landing-pages/:id/clonar", autorizar(["admin", "editor", "gestor"]), envolverAssincrono(controladorLandingPages.clonar));
rotasAdministrativas.patch("/landing-pages/:id/status", autorizar(["admin", "editor", "gestor"]), envolverAssincrono(controladorLandingPages.alternarStatus));
rotasAdministrativas.delete("/landing-pages/:id", autorizar(["admin"]), envolverAssincrono(controladorLandingPages.excluir));

// Formulários de contato (leads)
rotasAdministrativas.get("/formularios/contato", autorizar(["admin", "gestor"]), envolverAssincrono(controladorFormularioContato.listar));
rotasAdministrativas.get("/formularios/contato/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorFormularioContato.buscarPorId));
rotasAdministrativas.put("/formularios/contato/:id/status", autorizar(["admin", "gestor"]), envolverAssincrono(controladorFormularioContato.atualizarStatus));

// Usuários (Restrito a Administradores - CWE-285 / CWE-862)
rotasAdministrativas.get("/usuarios", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.listarAdmin));
rotasAdministrativas.get("/usuarios/:id", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.buscarPorId));
rotasAdministrativas.post("/usuarios", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.criar));
rotasAdministrativas.put("/usuarios/:id", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.atualizar));
rotasAdministrativas.patch("/usuarios/:id/status", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.alternarStatus));
rotasAdministrativas.post("/usuarios/:id/resetar-senha", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.resetarSenha));
rotasAdministrativas.delete("/usuarios/:id", autorizar(["admin"]), envolverAssincrono(controladorUsuarios.excluir));

// Configurações Globais do Sistema (Restrito a Administradores)
rotasAdministrativas.get("/configuracoes", autorizar(["admin"]), envolverAssincrono(controladorConfiguracoes.listarAdmin));
rotasAdministrativas.put("/configuracoes", autorizar(["admin"]), envolverAssincrono(controladorConfiguracoes.atualizarLote));
rotasAdministrativas.put("/configuracoes/:chave", autorizar(["admin"]), envolverAssincrono(controladorConfiguracoes.atualizar));

// Arquivos (uploads)
rotasAdministrativas.post("/arquivos/upload", autorizar(["admin", "gestor", "editor"]), envolverAssincrono(controladorArquivos.upload));
rotasAdministrativas.delete("/arquivos/:nome", autorizar(["admin"]), controladorArquivos.excluir);

// Analytics Nativo
rotasAdministrativas.get("/analytics/resumo", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAnalytics.resumo));

// Google Analytics 4 (GA4 — Data API + Admin API + Cofre Zero-Trust AES-256-GCM)
rotasAdministrativas.get("/analytics/google", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleAnalytics.obterMetricas));
rotasAdministrativas.get("/analytics/google/tempo-real", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleAnalytics.obterTempoReal));
rotasAdministrativas.get("/analytics/google/conversoes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleAnalytics.obterConversoes));
rotasAdministrativas.get("/analytics/google/landing-pages", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleAnalytics.obterLandingPages));
rotasAdministrativas.get("/analytics/google/aquisicao", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleAnalytics.obterAquisicao));
rotasAdministrativas.get("/analytics/google/utms", autorizar(["admin", "gestor"]), envolverAssincrono(controladorGoogleAnalytics.obterAquisicao));
rotasAdministrativas.post("/analytics/google/testar", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.testarConexao));

rotasAdministrativas.get("/analytics/integracao", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.obterIntegracaoEDiagnostico));
rotasAdministrativas.post("/analytics/integracao/credencial", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.salvarCredencialIntegracao));

rotasAdministrativas.get("/analytics/propriedade", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.obterPropriedadeAdmin));
rotasAdministrativas.post("/analytics/propriedade/sincronizar-measurement-id", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.sincronizarMeasurementId));
rotasAdministrativas.post("/analytics/propriedade/aplicar-recomendacoes", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.aplicarConfiguracaoRecomendada));
rotasAdministrativas.post("/analytics/propriedade/eventos-chave", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.criarEventoChave));
rotasAdministrativas.delete("/analytics/propriedade/eventos-chave/:nomeEvento", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.removerEventoChave));
rotasAdministrativas.post("/analytics/propriedade/dimensoes", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.criarDimensaoPersonalizada));
rotasAdministrativas.put("/analytics/propriedade/retencao", autorizar(["admin"]), envolverAssincrono(controladorGoogleAnalytics.atualizarRetencaoDados));

// Leads do Chat de IA (CRM Kanban & Gestão Comercial)
rotasAdministrativas.get("/leads-chat", autorizar(["admin", "gestor"]), envolverAssincrono(ControladorLeadsChatAdmin.listarLeads));
rotasAdministrativas.get("/leads-chat/:id", autorizar(["admin", "gestor"]), envolverAssincrono(ControladorLeadsChatAdmin.buscarPorId));
rotasAdministrativas.patch("/leads-chat/:id/status", autorizar(["admin", "gestor"]), envolverAssincrono(ControladorLeadsChatAdmin.atualizarStatusKanban));
rotasAdministrativas.patch("/leads-chat/:id/observacoes", autorizar(["admin", "gestor"]), envolverAssincrono(ControladorLeadsChatAdmin.atualizarObservacoes));
rotasAdministrativas.delete("/leads-chat/:id", autorizar(["admin"]), envolverAssincrono(ControladorLeadsChatAdmin.excluirLead));

// Sistema & Manutenção (Restrito a Administradores)
rotasAdministrativas.post("/sistema/limpar-cache", autorizar(["admin"]), envolverAssincrono(controladorSistema.limparCache));

// ==============================================================================
// MÓDULO FISCAL: EMISSÃO DE NFS-e PADRÃO NACIONAL (Sefin Nacional / ADN 2026)
// ==============================================================================
rotasAdministrativas.get("/nfse/resumo", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.obterResumo));
rotasAdministrativas.get("/nfse/configuracoes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.obterConfiguracoes));
rotasAdministrativas.put("/nfse/configuracoes", autorizar(["admin"]), envolverAssincrono(controladorNfse.atualizarConfiguracoes));
rotasAdministrativas.post("/nfse/certificado", autorizar(["admin"]), envolverAssincrono(controladorNfse.salvarCertificado));

// Catálogo Governamental Dinâmico (IBGE CNAE v2 x LC 116/03 x NBS) & Consultas CNPJ/CEP
rotasAdministrativas.get("/nfse/catalogo/servicos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.listarCatalogoServicos));
rotasAdministrativas.post("/nfse/catalogo/sincronizar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.sincronizarCatalogoIbge));
rotasAdministrativas.get("/nfse/consulta-cnpj/:cnpj", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.consultarCnpj));
rotasAdministrativas.get("/nfse/consulta-cep/:cep", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.consultarCep));

// Cadastro de Tomadores (Clientes B2B/B2C)
rotasAdministrativas.get("/nfse/tomadores", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.listarTomadores));
rotasAdministrativas.post("/nfse/tomadores", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.salvarTomador));

// CRUD Completo de Emissões DPS/NFS-e + Cancelamento na Janela Legal (e101101) + Substituição + DANFSE + Homologação
rotasAdministrativas.get("/nfse/emissoes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.listarEmissoes));
rotasAdministrativas.get("/nfse/emissoes/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.buscarEmissaoPorId));
rotasAdministrativas.post("/nfse/emissoes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.criarEmissao));
rotasAdministrativas.put("/nfse/emissoes/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.atualizarEmissao));
rotasAdministrativas.post("/nfse/emissoes/:id/clonar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.clonarEmissao));
rotasAdministrativas.delete("/nfse/emissoes/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.excluirEmissao));
rotasAdministrativas.post("/nfse/emissoes/:id/transmitir", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.transmitirEmissao));
rotasAdministrativas.post("/nfse/emissoes/:id/cancelar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.cancelarEmissao));
rotasAdministrativas.post("/nfse/emissoes/:id/substituir", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.substituirEmissao));
rotasAdministrativas.get("/nfse/emissoes/:id/danfse", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.visualizarDanfse));
rotasAdministrativas.get("/nfse/emissoes/:id/xml", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.baixarXml));
rotasAdministrativas.post("/nfse/homologacao/testar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorNfse.executarTesteHomologacao));

// ==============================================================================
// MÓDULO DE CADASTRO E GESTÃO DE CLIENTES / TOMADORES (PF, PJ E ESTRANGEIROS 2026)
// ==============================================================================
rotasAdministrativas.get("/clientes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.listar));
rotasAdministrativas.get("/clientes/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.buscarPorId));
rotasAdministrativas.post("/clientes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.criar));
rotasAdministrativas.put("/clientes/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.atualizar));
rotasAdministrativas.delete("/clientes/:id", autorizar(["admin"]), envolverAssincrono(controladorClientesAdmin.excluir));
rotasAdministrativas.post("/clientes/consulta-cnpj", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.consultarCnpj));
rotasAdministrativas.post("/clientes/consulta-cep", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.consultarCep));
rotasAdministrativas.post("/clientes/:id/atualizar-receita", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.sincronizarComReceita));
rotasAdministrativas.get("/clientes/:id/dps-payload", autorizar(["admin", "gestor"]), envolverAssincrono(controladorClientesAdmin.obterPayloadDps));

// ==============================================================================
// MÓDULO DE AGENDAMENTO DE SERVIÇOS + GOOGLE CALENDAR & GOOGLE MEET
// ==============================================================================
rotasAdministrativas.get("/agendamentos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.listarAdmin));
rotasAdministrativas.post("/agendamentos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.criarManualAdmin));
rotasAdministrativas.patch("/agendamentos/:id/status", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.atualizarStatusAdmin));
rotasAdministrativas.patch("/agendamentos/:id/remarcar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.remarcarAdmin));
rotasAdministrativas.get("/agendamentos/configuracoes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.obterConfiguracaoAdmin));
rotasAdministrativas.put("/agendamentos/configuracoes", autorizar(["admin"]), envolverAssincrono(controladorAgendamentos.salvarConfiguracaoAdmin));
rotasAdministrativas.post("/agendamentos/bloqueios", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.criarBloqueioAdmin));
rotasAdministrativas.delete("/agendamentos/bloqueios/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.removerBloqueioAdmin));
rotasAdministrativas.post("/agendamentos/google/conectar", autorizar(["admin"]), envolverAssincrono(controladorAgendamentos.iniciarOAuthGoogleAdmin));
rotasAdministrativas.post("/agendamentos/google/testar", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.testarConexaoGoogleAdmin));
rotasAdministrativas.post("/agendamentos/sincronizar-pendentes", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.sincronizarPendentesAdmin));
rotasAdministrativas.post("/agendamentos/:id/sincronizar-google", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.sincronizarIndividualAdmin));
rotasAdministrativas.post("/agendamentos/:id/enviar-email-meet", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.reenviarEmailMeetAdmin));
rotasAdministrativas.get("/agendamentos/google/eventos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.listarEventosGoogleAdmin));
rotasAdministrativas.delete("/agendamentos/google/desconectar", autorizar(["admin"]), envolverAssincrono(controladorAgendamentos.desconectarGoogleAdmin));
rotasAdministrativas.get("/agendamentos/servicos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.listarServicosAdmin));
rotasAdministrativas.post("/agendamentos/servicos", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.criarServicoAdmin));
rotasAdministrativas.put("/agendamentos/servicos/:id", autorizar(["admin", "gestor"]), envolverAssincrono(controladorAgendamentos.atualizarServicoAdmin));
rotasAdministrativas.delete("/agendamentos/servicos/:id", autorizar(["admin"]), envolverAssincrono(controladorAgendamentos.excluirServicoAdmin));

