import { z } from "zod";

export const validacaoProjeto = z.object({
  nome: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  titulo: z.string().min(2).max(200),
  descricao: z.string().min(10).max(5000),
  imagemPrincipal: z.string().url().optional().or(z.literal("")),
  cliente: z.string().max(100).optional().or(z.literal("")),
  url: z.string().url().optional().or(z.literal("")),
  tecnologias: z.array(z.string()).optional(),
  resultado: z.string().max(2000).optional().or(z.literal("")),
  ativo: z.boolean().optional(),
  ordem: z.number().int().min(0).optional(),
});

export const validacaoArtigo = z.object({
  titulo: z.string().min(5).max(200),
  slug: z.string().min(5).max(200).optional(),
  resumo: z.string().max(500).optional().or(z.literal("")),
  conteudo: z.string().min(50).max(100000),
  imagemPrincipal: z.string().url().optional().or(z.literal("")),
  autorId: z.number().int().positive(),
  categoriaId: z.number().int().positive().optional().or(z.null()),
  seoTitulo: z.string().max(200).optional().or(z.literal("")),
  seoDescricao: z.string().max(300).optional().or(z.literal("")),
  publicado: z.boolean().optional(),
});

export const validacaoCategoria = z.object({
  nome: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  descricao: z.string().max(1000).optional().or(z.literal("")),
  ativo: z.boolean().optional(),
});

export const validacaoUsuario = z.object({
  nome: z.string().min(2).max(100),
  email: z.string().email().max(255),
  senha: z.string().min(6).max(100).optional(),
  avatar: z.string().url().optional().or(z.literal("")),
  cargo: z.string().max(100).optional().or(z.literal("")),
  bio: z.string().max(2000).optional().or(z.literal("")),
  perfil: z.enum(["admin", "editor", "usuario"]).optional(),
  ativo: z.boolean().optional(),
});

export const validacaoDepoimento = z.object({
  nome: z.string().min(2, "O nome deve ter pelo menos 2 caracteres.").max(100),
  cargo: z.string().max(100).optional().or(z.literal("")),
  empresa: z.string().max(100).optional().or(z.literal("")),
  foto: z.string().max(255).optional().or(z.literal("")),
  texto: z.string().min(10, "O depoimento deve ter pelo menos 10 caracteres.").max(2000),
  avaliacao: z.number().int().min(1).max(5).optional(),
  destaque: z.boolean().optional(),
  ativo: z.boolean().optional(),
});

export const validacaoFormularioContato = z.object({
  nome: z.string().min(2).max(100),
  email: z.string().email().max(255),
  telefone: z.string().max(20).optional().or(z.literal("")),
  empresa: z.string().max(100).optional().or(z.literal("")),
  servicoInteresse: z.string().max(100).optional().or(z.literal("")),
  mensagem: z.string().min(10).max(5000),
});

export const validacaoConfiguracao = z.object({
  valor: z.string().max(10000),
  descricao: z.string().max(255).optional().or(z.literal("")),
});

export const validacaoConfiguracaoLote = z.object({
  itens: z.array(
    z.object({
      chave: z.string().min(2).max(100),
      valor: z.string().max(10000),
      descricao: z.string().max(255).optional().or(z.literal("")),
    })
  ),
});

export const validacaoPagina = z.object({
  titulo: z.string().min(2).max(200),
  slug: z.string().min(2).max(100).optional(),
  descricao: z.string().max(5000).optional().or(z.literal("")),
  conteudo: z.string().min(10).max(100000),
  imagemPrincipal: z.string().max(255).optional().or(z.literal("")),
  seoTitulo: z.string().max(200).optional().or(z.literal("")),
  seoDescricao: z.string().max(300).optional().or(z.literal("")),
  seoCanonical: z.string().max(255).optional().or(z.literal("")),
  ativo: z.boolean().optional(),
  ordem: z.number().int().min(0).optional(),
});

export const validacaoLandingPage = z.object({
  titulo: z.string().min(5, "O título deve ter pelo menos 5 caracteres.").max(255),
  slug: z
    .string()
    .min(3, "O slug deve ter pelo menos 3 caracteres.")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "O slug deve conter apenas letras minúsculas, números e hífens.")
    .optional()
    .or(z.literal("")),
  subtitulo: z.string().max(2000).optional().or(z.literal("")),
  badgeTopo: z.string().max(100).optional().or(z.literal("")),
  corSelo: z.string().max(24).optional().or(z.literal("")),
  midiaTipo: z.enum(["banner", "youtube", "instagram_reels", "x", "nenhuma"]).optional(),
  midiaUrl: z.string().max(500).nullable().optional().or(z.literal("")),
  bannerPath: z.string().max(500).nullable().optional().or(z.literal("")),
  bannerLink: z.string().max(500).nullable().optional().or(z.literal("")),
  bannerAlt: z.string().max(255).nullable().optional().or(z.literal("")),
  categoriaPlanosId: z.coerce.number().int().positive().nullable().optional(),
  conteudoRicoHtml: z.string().min(10, "O conteúdo da oferta é obrigatório.").max(150000),
  imagemDestaque: z.string().max(255).optional().or(z.literal("")),
  videoUrl: z.string().max(255).optional().or(z.literal("")),
  textoCta: z.string().min(2).max(100).optional(),
  linkCta: z.string().max(255).optional().or(z.literal("")),
  whatsappMensagem: z.string().max(255).optional().or(z.literal("")),
  textoUrgencia: z.string().max(255).optional().or(z.literal("")),
  mostrarUrgencia: z.boolean().optional(),
  mostrarProvaSocial: z.boolean().optional(),
  mostrarFaq: z.boolean().optional(),
  mostrarStickyCtaMobile: z.boolean().optional(),
  faqJson: z.string().max(50000).optional().or(z.literal("")),
  diferenciaisJson: z.string().max(50000).optional().or(z.literal("")),
  tagPixelHead: z.string().max(10000).optional().or(z.literal("")),
  utmSourcePadrao: z.string().max(100).optional().or(z.literal("")),
  utmCampaignPadrao: z.string().max(100).optional().or(z.literal("")),
  metaTitulo: z.string().max(255).optional().or(z.literal("")),
  metaDescricao: z.string().max(1000).optional().or(z.literal("")),
  ativo: z.boolean().optional(),
  dataInicio: z.string().nullable().optional().or(z.literal("")),
  dataFim: z.string().nullable().optional().or(z.literal("")),
});

export const validacaoServico = z.object({
  nome: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  titulo: z.string().min(2).max(200),
  descricaoCurta: z.string().max(500).optional().or(z.literal("")),
  descricao: z.string().min(10).max(10000),
  icone: z.string().max(100).optional().or(z.literal("")),
  imagem: z.string().url().optional().or(z.literal("")),
  ativo: z.boolean().optional(),
  ordem: z.number().int().min(0).optional(),
});

export const validacaoCanal = z.object({
  nome: z.string().min(2).max(100),
  tipo: z.string().min(2).max(50),
  linkOuNumero: z.string().min(2).max(255),
  mensagemBoasVindas: z.string().max(2000).optional().or(z.literal("")).or(z.null()),
  icone: z.string().max(100).optional().or(z.literal("")).or(z.null()),
  ativo: z.boolean().optional(),
  ordem: z.number().int().min(0).optional(),
});

export const validacaoLogin = z.object({
  email: z.string().email("E-mail com formato inválido.").max(255),
  senha: z.string().min(1, "A senha é obrigatória.").max(100),
});

export const validacaoConfiguracaoFiscalNfse = z.object({
  cnpjPrestador: z.string().regex(/^\d{14}$/, "CNPJ do prestador deve conter 14 dígitos numéricos."),
  inscricaoMunicipal: z.string().max(30).optional().or(z.literal("")),
  razaoSocial: z.string().min(3).max(200),
  nomeFantasia: z.string().max(150).optional().or(z.literal("")),
  codigoMunicipioIbge: z.string().regex(/^\d{7}$/, "Código IBGE do município deve conter 7 dígitos."),
  uf: z.string().length(2),
  cep: z.string().regex(/^\d{8}$/, "CEP deve conter 8 dígitos numéricos."),
  logradouro: z.string().min(2).max(200),
  numero: z.string().min(1).max(30),
  complemento: z.string().max(100).optional().or(z.literal("")),
  bairro: z.string().min(2).max(100),
  telefone: z.string().max(20).optional().or(z.literal("")),
  emailFiscal: z.string().email().max(150).optional().or(z.literal("")),
  opSimpNac: z.number().int().min(1).max(3),
  regApTribSn: z.number().int().min(1).max(3).nullable().optional(),
  regEspTrib: z.number().int().min(0).max(6).optional(),
  ambienteSefin: z.enum(["homologacao_sandbox", "homologacao_sefin", "producao"]),
  serieDpsPadrao: z.string().regex(/^\d{1,5}$/, "Série da DPS deve conter de 1 a 5 dígitos."),
  proximoNumeroDps: z.number().int().min(1).optional(),
  aliquotaIssPadrao: z.number().min(0).max(5),
  aliquotaCbs2026: z.number().min(0).max(20).optional(),
  aliquotaIbs2026: z.number().min(0).max(20).optional(),
  destacarIbsCbs2026: z.boolean().optional(),
  prazoMaximoCancelamentoDias: z.number().int().min(1).max(365).optional(),
  cnaePrincipal: z.string().regex(/^\d{7}$/, "CNAE principal deve conter 7 dígitos."),
  cnaesSecundariosJson: z.string().max(5000).optional().or(z.literal("")),
});

export const validacaoCertificadoNfse = z.object({
  apelido: z.string().min(2, "Informe um apelido para o certificado.").max(120),
  pfxBase64: z.string().min(50, "O arquivo PFX/P12 em Base64 é obrigatório."),
  senhaPfx: z.string().min(1, "A senha do certificado digital é obrigatória.").max(200),
});

export const validacaoTomadorNfse = z.object({
  tipoDocumento: z.enum(["CNPJ", "CPF", "NIF"]),
  documento: z.string().min(8).max(20),
  razaoSocial: z.string().min(2, "Razão social ou nome completo é obrigatório.").max(200),
  nomeFantasia: z.string().max(150).optional().or(z.literal("")),
  inscricaoMunicipal: z.string().max(30).optional().or(z.literal("")),
  inscricaoEstadual: z.string().max(30).optional().or(z.literal("")),
  email: z.string().email("E-mail inválido.").max(150).optional().or(z.literal("")),
  telefone: z.string().max(20).optional().or(z.literal("")),
  cep: z.string().max(8).optional().or(z.literal("")),
  logradouro: z.string().max(200).optional().or(z.literal("")),
  numero: z.string().max(30).optional().or(z.literal("")),
  complemento: z.string().max(100).optional().or(z.literal("")),
  bairro: z.string().max(100).optional().or(z.literal("")),
  codigoMunicipioIbge: z.string().max(7).optional().or(z.literal("")),
  nomeMunicipio: z.string().max(120).optional().or(z.literal("")),
  uf: z.string().max(2).optional().or(z.literal("")),
  ativo: z.boolean().optional(),
});

export const validacaoEmissaoDpsNfse = z.object({
  tomadorId: z.number().int().positive().nullable().optional(),
  tomador: validacaoTomadorNfse,
  dataCompetencia: z.string().min(10, "Data de competência é obrigatória."),
  codigoCnae: z.string().regex(/^\d{7}$/, "O código CNAE deve conter 7 dígitos numéricos."),
  codigoTributacaoNacional: z.string().regex(/^\d{6}$/, "O código cTribNac (LC 116) deve conter 6 dígitos."),
  codigoNbs: z.string().regex(/^\d{9}$/, "O código NBS deve conter 9 dígitos."),
  discriminacaoServico: z
    .string()
    .min(10, "A discriminação do serviço deve ter pelo menos 10 caracteres.")
    .max(5000),
  informacoesComplementares: z.string().max(2000).optional().or(z.literal("")),
  codigoMunicipioPrestacao: z
    .string()
    .regex(/^\d{7}$/, "O código IBGE do município de prestação deve conter 7 dígitos."),
  nomeMunicipioPrestacao: z.string().max(120).optional().or(z.literal("")),
  possuiMateriaisConjugados: z.boolean().optional(),
  materiaisConjugadosJson: z.string().max(20000).optional().or(z.literal("")),
  valorMateriaisConjugados: z.number().min(0).optional(),
  valorServicoBruto: z.number().positive("O valor bruto do serviço deve ser maior que zero."),
  valorDescontoIncondicionado: z.number().min(0).optional(),
  valorDescontoCondicionado: z.number().min(0).optional(),
  valorDeducoes: z.number().min(0).optional(),
  issRetido: z.boolean().optional(),
  aliquotaIss: z.number().min(0).max(5),
  valorRetencaoPis: z.number().min(0).optional(),
  valorRetencaoCofins: z.number().min(0).optional(),
  valorRetencaoInss: z.number().min(0).optional(),
  valorRetencaoIrrf: z.number().min(0).optional(),
  valorRetencaoCsll: z.number().min(0).optional(),
  emitirAgora: z.boolean().optional(),
});

export const validacaoCancelamentoNfse = z.object({
  codigoMotivo: z.enum(["1", "2", "9"], {
    message:
      "Código de motivo inválido. Use 1 (Erro na emissão), 2 (Serviço não prestado) ou 9 (Outros).",
  }),
  motivoCancelamento: z
    .string()
    .min(15, "A justificativa fiscal de cancelamento deve ter no mínimo 15 caracteres.")
    .max(255, "A justificativa fiscal de cancelamento deve ter no máximo 255 caracteres."),
});

export const validacaoCredencialGa4 = z.object({
  serviceAccountJson: z.string().min(20).max(50000).optional(),
  contaId: z.string().regex(/^\d{5,20}$/, "ID da Conta GA4 deve ser numérico.").optional(),
  propriedadeId: z
    .string()
    .regex(/^\d{5,20}$/, "ID da Propriedade GA4 deve ser numérico.")
    .optional(),
  measurementId: z.string().max(40).optional().or(z.literal("")),
});

export const validacaoEventoChaveGa4 = z.object({
  nomeEvento: z
    .string()
    .min(2, "O nome do evento-chave deve ter pelo menos 2 caracteres.")
    .max(40)
    .regex(
      /^[a-zA-Z][a-zA-Z0-9_]*$/,
      "O nome do evento GA4 deve começar com letra e conter apenas letras, números e sublinhados (_)."
    ),
  metodoContagem: z.enum(["ONCE_PER_EVENT", "ONCE_PER_SESSION"]).optional(),
});

export const validacaoDimensaoGa4 = z.object({
  parametroEvento: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "Parâmetro do evento inválido."),
  nomeExibicao: z.string().min(2).max(80),
  descricao: z.string().max(150).optional().or(z.literal("")),
  escopo: z.enum(["EVENT", "USER"]).optional(),
});

export const validacaoRetencaoGa4 = z.object({
  periodoRetencao: z.enum(["FOURTEEN_MONTHS", "TWO_MONTHS"]),
  resetarEmNovaAtividade: z.boolean().optional(),
});

export const validacaoClienteAdmin = z.object({
  tipoPessoa: z.enum(["PJ", "PF", "ESTRANGEIRO"]).default("PJ"),
  documento: z
    .string()
    .trim()
    .min(3, "Documento inválido")
    .max(30, "Documento não pode ultrapassar 30 caracteres"),
  razaoSocial: z
    .string()
    .trim()
    .min(3, "Razão Social ou Nome deve ter no mínimo 3 caracteres")
    .max(200, "Razão Social não pode ultrapassar 200 caracteres"),
  nomeFantasia: z.string().trim().max(150).optional().nullable(),
  email: z.string().trim().email("E-mail corporativo inválido").optional().nullable().or(z.literal("")),
  emailFiscal: z.string().trim().email("E-mail fiscal para XML/DANFSE inválido").optional().nullable().or(z.literal("")),
  telefone: z.string().trim().max(30).optional().nullable(),
  celularWhatsapp: z.string().trim().max(30).optional().nullable(),
  contatoResponsavel: z.string().trim().max(120).optional().nullable(),
  
  // Endereço
  cep: z.string().trim().max(8).optional().nullable(),
  logradouro: z.string().trim().max(200).optional().nullable(),
  numero: z.string().trim().max(30).optional().nullable(),
  complemento: z.string().trim().max(100).optional().nullable(),
  bairro: z.string().trim().max(100).optional().nullable(),
  codigoMunicipioIbge: z
    .string()
    .trim()
    .regex(/^[0-9]{7}$/, "O código do município deve possuir exatamente 7 dígitos do IBGE")
    .optional()
    .nullable()
    .or(z.literal("")),
  nomeMunicipio: z.string().trim().max(120).optional().nullable(),
  uf: z.string().trim().max(2).optional().nullable(),
  
  // Parâmetros Fiscais
  optanteSimplesNacional: z.boolean().optional().nullable(),
  optanteMei: z.boolean().optional().nullable(),
  inscricaoMunicipal: z.string().trim().max(30).optional().nullable(),
  indicadorIm: z.enum(["CONTRIBUINTE", "ISENTO", "NAO_CONTRIBUINTE"]).default("CONTRIBUINTE"),
  inscricaoEstadual: z.string().trim().max(30).optional().nullable(),
  indicadorIe: z.enum(["CONTRIBUINTE", "ISENTO", "NAO_CONTRIBUINTE"]).default("NAO_CONTRIBUINTE"),
  substitutoTributario: z.boolean().default(false),
  exigeRetencaoIss: z.boolean().default(false),
  aliquotaIssRetido: z.number().min(0).max(100).optional().nullable(),
  exigeRetencaoIrrf: z.boolean().default(false),
  aliquotaIrrf: z.number().min(0).max(100).optional().nullable(),
  exigeRetencaoCsrf: z.boolean().default(false),
  aliquotaCsrf: z.number().min(0).max(100).optional().nullable(),
  exigeRetencaoInss: z.boolean().default(false),
  aliquotaInss: z.number().min(0).max(100).optional().nullable(),
  
  // Internacional
  codigoPaisBacen: z.string().trim().max(4).default("1058"),
  nomePais: z.string().trim().max(100).default("Brasil"),
  codigoPaisIso2: z.string().trim().max(2).default("BR"),
  nifExterior: z.string().trim().max(40).optional().nullable(),
  cidadeExterior: z.string().trim().max(120).optional().nullable(),
  estadoProvinciaExterior: z.string().trim().max(100).optional().nullable(),
  codigoPostalExterior: z.string().trim().max(30).optional().nullable(),
  
  // CNAE
  cnaePrincipalCodigo: z.string().trim().max(10).optional().nullable(),
  cnaePrincipalDescricao: z.string().trim().max(255).optional().nullable(),
  cnaesSecundariosJson: z.string().optional().nullable(),
  observacoes: z.string().max(2000).optional().nullable(),
  ativo: z.boolean().default(true),
});

export const validacaoAgendamentoPublico = z.object({
  servicoId: z.coerce.number().int().positive("Selecione um serviço válido."),
  dataAgendamento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida. Use o formato YYYY-MM-DD."),
  horaInicio: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Horário inválido. Use o formato HH:mm."),
  clienteNome: z
    .string()
    .trim()
    .min(3, "Informe seu nome completo (mínimo 3 caracteres).")
    .max(150),
  clienteEmail: z
    .string()
    .trim()
    .email("Informe um e-mail válido para receber o convite do Google Meet.")
    .max(180),
  clienteTelefone: z
    .string()
    .trim()
    .min(10, "Informe um telefone/WhatsApp válido com DDD.")
    .max(30),
  clienteEmpresa: z.string().trim().max(150).optional().nullable().or(z.literal("")),
  observacoes: z.string().trim().max(1500).optional().nullable().or(z.literal("")),
  consentimentoLgpd: z
    .boolean()
    .refine((v) => v === true, {
      message: "É necessário concordar com a Política de Privacidade (LGPD) para agendar.",
    }),
});

export const validacaoAgendamentoAdmin = validacaoAgendamentoPublico.extend({
  consentimentoLgpd: z.boolean().default(true),
  status: z
    .enum(["PENDENTE", "CONFIRMADO", "CONCLUIDO", "CANCELADO", "REMARCADO"])
    .default("CONFIRMADO"),
  gerarGoogleMeet: z.boolean().default(true),
});

export const validacaoRemarcacaoAdmin = z.object({
  dataAgendamento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida. Use YYYY-MM-DD."),
  horaInicio: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Horário inválido. Use HH:mm."),
  observacoes: z.string().trim().max(1500).optional().nullable(),
});

export const validacaoStatusAgendamento = z.object({
  status: z.enum(["PENDENTE", "CONFIRMADO", "CONCLUIDO", "CANCELADO", "REMARCADO"]),
});

export const validacaoAgendaConfiguracao = z.object({
  diasAtivos: z
    .array(z.number().int().min(1).max(7))
    .min(1, "Selecione pelo menos 1 dia ativo na semana."),
  horaAbertura: z.string().regex(/^\d{2}:\d{2}$/, "Hora de abertura inválida."),
  horaFechamento: z.string().regex(/^\d{2}:\d{2}$/, "Hora de fechamento inválida."),
  intervaloAlmocoInicio: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  intervaloAlmocoFim: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  intervaloSlotMinutos: z.coerce.number().int().min(15).max(120),
  bufferMinutos: z.coerce.number().int().min(0).max(60),
  antecedenciaMinimaMinutos: z.coerce.number().int().min(0).max(1440),
  diasMaximosFuturo: z.coerce.number().int().min(1).max(180),
  bloquearFeriadosNacionais: z.boolean(),
  statusInicialPadrao: z.enum(["PENDENTE", "CONFIRMADO"]),
  fusoHorario: z.string().trim().min(3).max(60).default("America/Cuiaba"),
  googleCalendarId: z.string().trim().min(1).max(255).default("primary"),
});

export const validacaoAgendaBloqueio = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (YYYY-MM-DD)."),
  diaInteiro: z.boolean().default(true),
  horaInicio: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  horaFim: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  motivo: z.string().trim().min(3, "Informe o motivo do bloqueio.").max(200),
});

export const validacaoServicoAgenda = z.object({
  nome: z.string().trim().min(3, "Nome do serviço deve ter no mínimo 3 caracteres.").max(100),
  slug: z.string().trim().max(100).optional().or(z.literal("")),
  titulo: z.string().trim().min(3, "Título deve ter no mínimo 3 caracteres.").max(200).optional().or(z.literal("")),
  descricaoCurta: z.string().trim().max(500).optional().nullable().or(z.literal("")),
  descricao: z.string().trim().optional().or(z.literal("")),
  duracaoMinutos: z.coerce.number().int().min(15).max(480).default(30),
  precoReferencia: z.coerce.number().min(0).optional().nullable(),
  permiteAgendamento: z.boolean().default(true),
  tipoReuniao: z.string().trim().max(120).optional().nullable(),
  faixaInvestimentoTexto: z.string().trim().max(120).optional().nullable(),
  categoriaBadge: z.string().trim().max(80).optional().nullable(),
  destaqueConversao: z.string().trim().max(60).optional().nullable(),
  entregaveisReuniao: z.array(z.string().trim().max(200)).max(10).optional().nullable(),
  perguntasBriefing: z
    .array(
      z.object({
        chave: z.string().trim().min(1).max(60),
        pergunta: z.string().trim().min(2).max(200),
        opcoes: z.array(z.string().trim().min(1).max(100)).max(10),
      })
    )
    .max(10)
    .optional()
    .nullable(),
  ativo: z.boolean().default(true),
  ordem: z.coerce.number().int().min(0).default(0),
});


