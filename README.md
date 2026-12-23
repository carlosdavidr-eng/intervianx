# Intervia Fibra Óptica — Plataforma Digital ISP / SCM

> **INTERVIA SOLUCOES DE INFORMATICA LTDA** · CNPJ `10.388.952/0001-88` · CNAE Principal `61.10-8-03` (SCM)
> **Slogan:** *"A internet do seu jeito."*
> **Sede:** Rua C, Quadra 32, Lote 14, Jardim Ouro Fino, Barra do Garças - MT, CEP 78.600-584
> **Contato:** `(66) 3402-4100` · `adm@intervia.net.br`

Plataforma Full Stack que integra o portal público do provedor, a jornada de contratação e instalação da fibra, o autoatendimento do assinante e um painel administrativo completo (comercial, operações, fiscal, conteúdo, marketing e governança LGPD).

## Stack Tecnológica

- **Front-end (`frontend/`):** Next.js 16 (App Router), React 18, TypeScript e Tailwind CSS, com Tema Claro oficial Intervia (`Exo`, `#283583`, `#E40521`). Renderização híbrida SSR/ISR/SSG.
- **Back-end (`backend/`):** Express 4, TypeScript, Prisma ORM 5.22 e MySQL 8 (InnoDB).
- **Segurança:** Helmet, CORS restritivo, proteção contra prototype pollution, JWT stateful com sessões revogáveis, 2FA TOTP, OAuth 2.0, RBAC + PBAC, cofre de segredos AES-256-GCM, auditoria e *fail-fast* na inicialização.
- **Integrações:** Google Gemini, Google Calendar/Meet, Google Analytics 4, Google Business Profile, Search Console, Meta Graph API (Instagram/Facebook/Ads), Sefin Nacional/ADN (NFS-e), BrasilAPI/IBGE e SMTP/Hostinger Mail.

## Funcionalidades

### 1. Portal Público e Presença Digital

- **Home institucional** com destaques de planos, cobertura, depoimentos e chamadas de conversão.
- **Quem Somos:** história, dados corporativos, outorga SCM e diferenciais do provedor.
- **Catálogo de planos residenciais:** 400 Mega, 600 Mega e 1 Giga, com Wi-Fi 6/Mesh e opcionais.
- **Página de serviços e detalhe por plano:** velocidades, benefícios, preços, condições e contratação.
- **Planos empresariais (B2B):** banda larga dedicada, link dedicado, IP fixo, SLA e telefonia VoIP.
- **Soluções por segmento:** residencial, gamer, home office, corporativo e agronegócio.
- **Zona rural:** planos e condições específicas para fazendas, sítios e chácaras.
- **Programa "Indique um Amigo":** indicação de novos clientes com registro de participação.
- **Depoimentos de clientes** e avaliações verificadas do Google Business Profile.
- **Banners promocionais** responsivos (desktop, tablet e mobile) com métricas de exibição e clique.
- **Landing pages de campanha:** páginas de alta conversão com rastreamento de acessos e conversões.
- **Páginas institucionais editáveis** e conteúdo dinâmico gerenciado pelo CMS.
- **Canais de atendimento:** telefone, WhatsApp, e-mail, endereço e horários, com gestão administrativa.
- **FAQ estratégico** com perguntas e respostas otimizadas para busca local e assistentes de IA.
- **Hub editorial "Intervia e Você":** notícias, eventos, novidades de expansão, mural social e mídia kit.

### 2. Cobertura, Contratação e Instalação

- **Verificador de cobertura** por CEP, bairro ou localização (GPS), com consulta a bases externas e retorno de disponibilidade (`disponível`, `em expansão`, `sob consulta B2B`).
- **Captura de interesse** quando o endereço ainda não é atendido, gerando lead para aviso de expansão.
- **Checkout de contratação em etapas:** validação do endereço → escolha do plano PF/PJ e opcionais → cadastro do titular → escolha de data e turno da instalação.
- **Agendamento de instalação técnica** com verificação de disponibilidade, bloqueios de agenda e prevenção de conflitos.
- **Protocolo público de acompanhamento:** consulta, remarcação e cancelamento pelo cliente.
- **Agendamento de reuniões comerciais B2B** (30 min) com geração automática de evento no Google Calendar e link do Google Meet.
- **Lembretes transacionais** por e-mail (confirmação, 24h e 1h antes da visita).
- **Proposta comercial B2B em PDF** gerada a partir da calculadora de planos e enviada por e-mail.
- **Catálogo configurável de serviços de instalação** (tipos de visita, duração, turnos e disponibilidade).

### 3. Autoatendimento do Assinante

- **Central do Assinante ("Minha Intervia")** com acesso por login ou acesso rápido.
- **Consulta e download de faturas em PDF**, incluindo código Pix para pagamento.
- **Desbloqueio de confiança** e consulta de situação financeira.
- **Abertura e acompanhamento de chamados técnicos** por protocolo.
- **Ouvidoria auditada** integrada ao fluxo de pós-venda.
- **Teste de velocidade oficial** (Ookla Custom + engine local): download, upload, ping, jitter e diagnóstico Wi-Fi × cabo.
- **Histórico de medições** e configuração do teste pelo painel.
- **Status da rede:** disponibilidade da API, backbone, serviços e manutenções programadas.
- **SAC digital:** dúvidas, reclamações, elogios e sugestões, com anexos validados, protocolo e SLA em dias úteis.
- **FAQ rico do SAC** com texto, imagens e conteúdos de redes sociais.

### 4. Assistente Virtual com IA

- **Chat flutuante** para atendimento comercial e suporte N1, com sugestões de perguntas.
- **Base de conhecimento local (RAG)** sobre planos, cobertura, ONU/roteador, luz LOS, Wi-Fi e procedimentos de primeiro nível.
- **Qualificação automática de leads** (B2C/B2B) e encaminhamento ao time comercial.
- **Sessões de conversa persistidas** e gestão dos leads gerados pelo chat no CRM.
- **Geração de textos** para redes sociais e sugestões de respostas no Google Business Profile.

### 5. Painel Administrativo

- **Dashboard** com indicadores de leads, contratações, agendamentos, atendimentos e desempenho digital.
- **CRM Kanban de leads** do chat e formulários, com etapas, responsáveis e histórico.
- **Gestão de contatos e formulários** recebidos pelo site.
- **Clientes/assinantes PF, PJ e estrangeiros:** cadastro, edição, consulta e vínculo com planos e faturas.
- **Agenda de instalações:** visão de compromissos, configurações de horários, bloqueios, feriados e catálogo de serviços.
- **Planos e serviços:** CRUD completo, opcionais, preços, categorias e upload de imagens.
- **Áreas de cobertura:** gestão de CEPs, bairros, status de atendimento e expansão.
- **Conteúdo institucional:** Quem Somos, SCM/Anatel, documentos, políticas e páginas.
- **Banners, depoimentos, FAQs, canais, landing pages e páginas dinâmicas:** criação, edição, ordenação, publicação e clonagem.
- **Hub editorial "Intervia e Você":** notícias, eventos, carrossel social, mídia kit e uploads.
- **Pós-venda e ouvidoria:** painel de SLA, triagem, tratamento e resposta de manifestações, com calendário de feriados.
- **Usuários, perfis e permissões:** RBAC + PBAC com perfis (super admin, admin, gestor, editor), permissões por tela e exceções individuais.
- **Sessões ativas:** visualização e revogação de acessos.
- **Perfil próprio:** dados pessoais, troca de senha, 2FA (Google Authenticator) e contas sociais vinculadas.
- **Auditoria administrativa:** trilha de operações e tentativas de acesso negadas, com política de retenção.
- **Configurações globais:** parâmetros do site, integrações, identidade visual e preferências operacionais.
- **Uploads e arquivos:** validação de tipo real (magic bytes), limites e organização.
- **Sistema e manutenção:** verificações de saúde, tarefas internas e rotinas de limpeza.

### 6. Fiscal — NFS-e Padrão Nacional

- **Emissão de NFS-e** para serviços de SCM e TI, com geração de DPS, assinatura digital e transmissão ao Sefin Nacional/ADN.
- **Cancelamento e substituição** dentro da janela legal, com histórico de eventos XML.
- **Download de DANFSE em PDF** e do XML autorizado.
- **Catálogo governamental dinâmico:** CNAE, LC 116/03 e NBS.
- **Cadastro de tomadores** (B2B/B2C) e consultas de CNPJ/CEP com cache.
- **Configuração fiscal e certificado digital A1** protegidos em cofre criptografado.
- **Ambiente de homologação** para testes de emissão.

### 7. Marketing, SEO e GEO

- **Motor autônomo de SEO:** análise, decisão e otimização contínua de títulos, descrições e metadados, com revalidação de cache e notificação de indexação ao Google.
- **SEO local:** páginas dedicadas às cidades atendidas (Barra do Garças-MT, Pontal do Araguaia-MT e Aragarças-GO), dados estruturados e FAQ local.
- **Agent Readiness / GEO:** conteúdo em Markdown para agentes, `llms.txt`, `robots.txt` e endpoints de descoberta para assistentes de IA.
- **Google Business Profile:** sincronização de avaliações, posts locais, palavras-chave e insights.
- **Google Analytics 4:** tráfego, tempo real, conversões, UTMs e gestão da propriedade.
- **Analytics nativo:** eventos, page views, origens de tráfego e funil de contratação.
- **Intervia Social Studio:** compositor multi-rede, calendário editorial, sugestões de copy por IA, agendamento de publicações e gestão de comentários.
- **Meta Social Insights:** métricas de Instagram Business, Facebook Pages e Meta Ads em múltiplas contas.
- **Search Console:** acompanhamento de indexação, consultas e desempenho de busca.

### 8. LGPD, Privacidade e Transparência

- **Política de Privacidade, Política de Cookies, Termos de Uso e Política de Segurança da Informação** publicadas e versionadas.
- **Banner de consentimento** com registro auditável de aceite (cookies, termos e formulários).
- **Canal dos Direitos do Titular (Art. 18 LGPD):** solicitação, protocolo e acompanhamento.
- **Atendimento e triagem de solicitações LGPD** no painel administrativo.
- **Relatório probatório de consentimentos** para conformidade com a ANPD.
- **Callback oficial de exclusão de dados** exigido pela Meta.
- **Transparência regulatória:** outorga SCM, dados da Anatel, contratos e sumário de planos.
- **Auditoria e retenção controlada** de logs administrativos.

## Perfis de Acesso

| Perfil | Escopo |
| --- | --- |
| **Super Admin / Admin** | Acesso total, configurações críticas, usuários, auditoria e fiscal. |
| **Gestor (Operações/NOC)** | Agenda, instalações, assinantes, pós-venda, cobertura e status da rede. |
| **Editor (Comercial/Conteúdo)** | Conteúdo, planos, landing pages, SEO, social studio e materiais. |
| **Assinante** | Central do Assinante, faturas, chamados e testes de velocidade. |
| **Visitante** | Portal público, cobertura, contratação, agendamento, SAC e assistente virtual. |

## Estrutura do Repositório

```text
intervia/
├── backend/          # API Express + Prisma (regras de negócio, integrações e segurança)
├── frontend/         # Next.js App Router (portal público e painel administrativo)
├── .github/          # Workflows de integração contínua e análise de segurança
├── ecosystem.config.js
└── README.md
```

## Requisitos

- Node.js 20+ e npm
- MySQL 8 (InnoDB)
- Variáveis de ambiente locais configuradas (banco, autenticação e integrações)

> Credenciais, chaves, tokens e demais segredos ficam exclusivamente em arquivos de ambiente não versionados. Este documento não reproduz nenhum valor sensível.

## Execução Local

```bash
# Back-end (porta 3333)
cd backend
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev

# Front-end (porta 3000)
cd frontend
npm install
npm run dev
```

As variáveis de ambiente devem ser configuradas localmente, fora do controle de versão. A documentação técnica interna é mantida separada do repositório.

## Contato

- **Telefone:** (66) 3402-4100
- **E-mail:** adm@intervia.net.br
- **Endereço:** Rua C, Quadra 32, Lote 14, Jardim Ouro Fino, Barra do Garças - MT, CEP 78.600-584
