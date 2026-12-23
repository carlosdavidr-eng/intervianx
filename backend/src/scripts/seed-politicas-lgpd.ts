import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed de Políticas Institucionais LGPD...");

  const admin = await prisma.usuario.findFirst({
    where: { perfil: "admin" },
  });

  const adminId = admin ? admin.id : null;

  const politicas = [
    {
      slug: "politica-privacidade",
      titulo: "Política de Privacidade e Proteção de Dados",
      categoria: "PRIVACIDADE",
      versao: "1.0",
      obrigatoria: true,
      ativo: true,
      resumo:
        "Estabelece as diretrizes de tratamento, coleta, armazenamento e proteção de dados pessoais na Intervia, em total conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).",
      conteudoHtml: `
<h2>1. Identificação do Controlador e do Encarregado de Dados (DPO)</h2>
<p>A <strong>Intervia</strong>, pessoa jurídica de direito privado com presença digital em <a href="https://intervia.net.br/" target="_blank" rel="noopener noreferrer">https://intervia.net.br/</a>, atua como <strong>Controladora de Dados Pessoais</strong> nas operações realizadas através deste portal.</p>
<p>Para exercer seus direitos ou esclarecer dúvidas sobre o tratamento de seus dados, entre em contato diretamente com o nosso Encarregado de Proteção de Dados (DPO):</p>
<ul>
  <li><strong>E-mail do DPO / Suporte:</strong> <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a></li>
  <li><strong>Canal Oficial de Atendimento:</strong> Portal de Direitos do Titular (<a href="/direitos-do-titular">/direitos-do-titular</a>)</li>
</ul>

<h2>2. Princípios Norteadores do Tratamento de Dados</h2>
<p>Todas as atividades de tratamento de dados pessoais na Intervia observam rigorosamente a boa-fé e os princípios estipulados no Artigo 6º da LGPD:</p>
<ul>
  <li><strong>Finalidade e Adequação:</strong> Coleta com propósitos legítimos, explícitos e compatíveis com as finalidades informadas ao titular.</li>
  <li><strong>Necessidade (Minimização):</strong> Limitação do tratamento ao mínimo indispensável para a realização de suas finalidades.</li>
  <li><strong>Livre Acesso e Transparência:</strong> Garantia aos titulares de consulta facilitada e gratuita sobre a forma e a duração do tratamento.</li>
  <li><strong>Segurança e Prevenção:</strong> Utilização de medidas técnicas e administrativas aptas a proteger os dados pessoais de acessos não autorizados.</li>
  <li><strong>Não Discriminação e Responsabilização:</strong> Impossibilidade de tratamento para fins discriminatórios e demonstração de eficácia das medidas adotadas.</li>
</ul>

<h2>3. Dados Coletados e Hipóteses Legais de Tratamento (Art. 7º da LGPD)</h2>
<p>Coletamos apenas os dados essenciais para o relacionamento comercial e aprimoramento da sua experiência:</p>
<table style="width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 15px;">
  <thead>
    <tr style="border-bottom: 2px solid rgba(255,255,255,0.2); text-align: left;">
      <th style="padding: 10px;">Dado Coletado</th>
      <th style="padding: 10px;">Finalidade</th>
      <th style="padding: 10px;">Base Legal (Art. 7º LGPD)</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
      <td style="padding: 10px;">Nome, E-mail, Telefone/WhatsApp, Empresa</td>
      <td style="padding: 10px;">Atendimento comercial, envio de propostas e orçamento solicitado pelo titular.</td>
      <td style="padding: 10px;">Procedimentos preliminares relacionados a contrato (Inciso V) / Consentimento (Inciso I).</td>
    </tr>
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
      <td style="padding: 10px;">Endereço IP (Anonimizado), Tipo de Navegador e Dispositivo</td>
      <td style="padding: 10px;">Segurança da aplicação, prevenção contra fraudes e métricas agregadas de audiência.</td>
      <td style="padding: 10px;">Legítimo interesse do controlador (Inciso IX) / Cumprimento de obrigação legal - Marco Civil da Internet (Inciso II).</td>
    </tr>
    <tr>
      <td style="padding: 10px;">Preferências de Consentimento de Cookies</td>
      <td style="padding: 10px;">Registro probatório e respeito às escolhas de privacidade do visitante.</td>
      <td style="padding: 10px;">Cumprimento de obrigação regulatória / Responsabilização (Art. 6º, X).</td>
    </tr>
  </tbody>
</table>

<h2>4. Compartilhamento de Dados com Terceiros</h2>
<p>A Intervia <strong>não comercializa, não aluga e não compartilha</strong> dados pessoais com terceiros para fins publicitários não autorizados. O compartilhamento ocorre estritamente com provedores essenciais de infraestrutura (hospedagem em nuvem e servidores de envio de e-mail transacional), sob rigorosos acordos de confidencialidade e cláusulas de segurança da informação.</p>

<h2>5. Retenção e Descarte Seguro dos Dados</h2>
<p>Os dados pessoais serão armazenados pelo período estritamente necessário para cumprir as finalidades para as quais foram coletados, ou para cumprimento de prazos prescricionais legais (como guarda de registros do Marco Civil da Internet por 6 meses e prazos do Código Civil).</p>
<p>Findo o prazo de retenção ou mediante solicitação legítima do titular de eliminação, os dados serão excluídos de forma segura ou anonimizados irreversivelmente.</p>

<h2>6. Seus Direitos como Titular de Dados Pessoais (Art. 18)</h2>
<p>Você tem o direito de solicitar a qualquer momento: confirmação de tratamento, acesso aos dados, correção de dados incompletos ou desatualizados, anonimização, portabilidade, eliminação e revogação de consentimento.</p>
<p>As solicitações podem ser feitas diretamente pelo formulário em <a href="/direitos-do-titular">/direitos-do-titular</a> ou pelo e-mail <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a>.</p>
      `,
    },
    {
      slug: "termos-uso",
      titulo: "Termos e Condições de Uso da Plataforma",
      categoria: "TERMOS",
      versao: "1.0",
      obrigatoria: true,
      ativo: true,
      resumo:
        "Define as regras, condições de navegação, direitos de propriedade intelectual e responsabilidades aplicáveis aos visitantes e usuários do portal Intervia.",
      conteudoHtml: `
<h2>1. Aceitação dos Termos</h2>
<p>Ao acessar e navegar no portal da <strong>Intervia</strong> (<a href="https://intervia.net.br/" target="_blank" rel="noopener noreferrer">https://intervia.net.br/</a>), o usuário declara ter lido, compreendido e concordado integralmente com estes Termos de Uso e com a nossa Política de Privacidade.</p>

<h2>2. Propriedade Intelectual e Direitos Autorais</h2>
<p>Todo o conteúdo disponibilizado nesta plataforma — incluindo, mas não se limitando a: marcas, logotipos, códigos-fonte, arquitetura de software, componentes de interface, design systems (Deep Aurora), ilustrações, artigos técnicos e fotografias — é de titularidade exclusiva da <strong>Intervia</strong> ou licenciado por seus respectivos autores, estando protegido pela legislação brasileira de propriedade intelectual (Lei nº 9.609/1998 e Lei nº 9.610/1998).</p>
<p>É expressamente proibida a cópia, reprodução, engenharia reversa, redistribuição ou exploração comercial não autorizada, total ou parcial, sem autorização prévia por escrito.</p>

<h2>3. Conduta do Usuário e Uso Aceitável</h2>
<p>O usuário compromete-se a utilizar a plataforma de forma lícita, ética e responsável, abstendo-se de:</p>
<ul>
  <li>Fornecer informações falsas, incompletas ou de terceiros sem a devida autorização em formulários de contato;</li>
  <li>Praticar qualquer ato que possa comprometer a segurança, estabilidade ou disponibilidade da plataforma (ex: injeção de scripts maliciosos, ataques de negação de serviço DoS/DDoS, varreduras abusivas);</li>
  <li>Tentar violar mecanismos de autenticação ou acessar áreas administrativas restritas sem autorização expressa.</li>
</ul>

<h2>4. Limitação de Responsabilidade</h2>
<p>A Intervia emprega as melhores práticas técnicas de engenharia de software e segurança da informação para garantir a disponibilidade e a integridade da plataforma. Contudo, não se responsabiliza por indisponibilidades temporárias decorrentes de falhas gerais de conectividade na internet, manutenções emergenciais de infraestrutura ou casos fortuitos e de força maior.</p>

<h2>5. Alterações e Atualizações dos Termos</h2>
<p>Estes Termos de Uso podem ser revisados periodicamente para refletir melhorias no sistema ou adequações legais. Toda atualização será devidamente registrada com o número de versão e data de vigência pública.</p>

<h2>6. Foro de Eleição</h2>
<p>Para dirimir quaisquer controvérsias oriundas da utilização desta plataforma, fica eleito o Foro da Comarca de Barra do Garças - MT, com renúncia expressa a qualquer outro, por mais privilegiado que seja.</p>
      `,
    },
    {
      slug: "politica-cookies",
      titulo: "Política de Cookies e Tecnologias de Rastreamento",
      categoria: "COOKIES",
      versao: "1.0",
      obrigatoria: true,
      ativo: true,
      resumo:
        "Esclarece detalhadamente como a Intervia utiliza cookies e tecnologias similares, as finalidades de cada categoria e como gerenciar suas preferências.",
      conteudoHtml: `
<h2>1. O que são Cookies?</h2>
<p>Cookies são pequenos arquivos de texto armazenados no navegador do seu dispositivo (computador, smartphone ou tablet) quando você visita uma página web. Eles permitem que o site reconheça o seu dispositivo, registre suas preferências e melhore a eficiência da sua navegação.</p>

<h2>2. Categorias de Cookies Utilizadas</h2>
<p>Nosso portal adota o princípio de <strong>Privacidade por Padrão (Privacy by Default)</strong>. Classificamos os cookies utilizados nas seguintes categorias:</p>

<table style="width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 15px;">
  <thead>
    <tr style="border-bottom: 2px solid rgba(255,255,255,0.2); text-align: left;">
      <th style="padding: 10px;">Categoria</th>
      <th style="padding: 10px;">Finalidade</th>
      <th style="padding: 10px;">Obrigatoriedade</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
      <td style="padding: 10px;"><strong>Cookies Necessários / Essenciais</strong></td>
      <td style="padding: 10px;">Indispensáveis para o funcionamento técnico do site, integridade de sessões administrativas, balanceamento de carga e prevenção contra ataques CSRF e injeções.</td>
      <td style="padding: 10px;">Sempre Ativos (Não desativáveis)</td>
    </tr>
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
      <td style="padding: 10px;"><strong>Cookies de Desempenho e Analytics</strong></td>
      <td style="padding: 10px;">Coleta agregada e anônima de estatísticas de tráfego, como páginas mais visitadas e tempo de permanência, visando aprimorar a usabilidade e arquitetura do portal.</td>
      <td style="padding: 10px;">Opcionais (Requer Opt-In)</td>
    </tr>
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
      <td style="padding: 10px;"><strong>Cookies Funcionais</strong></td>
      <td style="padding: 10px;">Memorização de preferências de acessibilidade, idioma e estado de widgets flutuantes.</td>
      <td style="padding: 10px;">Opcionais (Requer Opt-In)</td>
    </tr>
    <tr>
      <td style="padding: 10px;"><strong>Cookies de Marketing</strong></td>
      <td style="padding: 10px;">Medição de conversão e direcionamento de canais de atendimento direto via redes sociais.</td>
      <td style="padding: 10px;">Opcionais (Requer Opt-In)</td>
    </tr>
  </tbody>
</table>

<h2>3. Gestão e Revogação do Consentimento</h2>
<p>Você pode alterar ou revogar seu consentimento a qualquer momento:</p>
<ul>
  <li>Através do botão permanente <strong>"Preferências de Cookies"</strong> disponível no rodapé de todas as páginas da nossa plataforma;</li>
  <li>Configurando diretamente as opções de bloqueio de cookies no seu navegador de internet (Chrome, Firefox, Safari, Edge).</li>
</ul>
      `,
    },
    {
      slug: "seguranca-informacao",
      titulo: "Política de Segurança da Informação (PSI Externa)",
      categoria: "SEGURANCA",
      versao: "1.0",
      obrigatoria: true,
      ativo: true,
      resumo:
        "Apresenta as salvaguardas técnicas, administrativas e de engenharia de software adotadas pela Intervia para garantir confidencialidade, integridade e disponibilidade dos dados.",
      conteudoHtml: `
<h2>1. Compromisso com a Segurança e Defesa em Profundidade</h2>
<p>A <strong>Intervia</strong> desenvolve suas soluções digitais sob as diretrizes de <strong>Security by Design</strong> e <strong>Privacy by Design</strong>, alinhadas aos mais altos padrões da indústria (OWASP Top 10 e Google Security Guidelines).</p>

<h2>2. Medidas Técnicas de Proteção Implementadas</h2>
<ul>
  <li><strong>Criptografia em Trânsito (TLS 1.3):</strong> Todo o tráfego entre seu navegador e nossos servidores é cifrado por conexões HTTPS seguras com certificados de alta graduação.</li>
  <li><strong>Criptografia de Senhas (Bcrypt):</strong> Credenciais administrativas são irreversivelmente protegidas com algoritmo Bcrypt (10 rounds de salt).</li>
  <li><strong>Proteção Contra Injeções e Poluição de Protótipos:</strong> Middleware global de sanitização ativa para mitigação de Prototype Pollution (CWE-1321), SQL Injection e XSS.</li>
  <li><strong>Controle de Acesso Baseado em Funções (RBAC):</strong> Privilégios segregados estritamente para operadores autorizados.</li>
  <li><strong>Rate Limiting Ativo (Proteção Anti-Brute Force e DoS):</strong> Limitadores de taxa por IP dedicados para endpoints de autenticação e formulários públicos.</li>
  <li><strong>Anonimização de Telemetria:</strong> Mascaramento de endereços IP antes de qualquer persistência em registros analíticos.</li>
</ul>

<h2>3. Resposta a Incidentes de Segurança</h2>
<p>Mantemos protocolos técnicos de monitoramento contínuo para identificação precoce de anomalias. Em conformidade com o Art. 48 da LGPD, caso ocorra qualquer incidente de segurança relevante que possa acarretar risco aos direitos e liberdades individuais dos titulares, comunicaremos prontamente à Autoridade Nacional de Proteção de Dados (ANPD) e aos titulares afetados.</p>

<h2>4. Canal de Divulgação Responsável de Vulnerabilidades</h2>
<p>Caso você seja um pesquisador de segurança e identifique qualquer vulnerabilidade potencial em nossa infraestrutura, solicitamos que nos reporte imediatamente através do e-mail de segurança e DPO: <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a>.</p>
      `,
    },
    {
      slug: "direitos-titular",
      titulo: "Canal de Atendimento aos Direitos do Titular (Art. 18 LGPD)",
      categoria: "PRIVACIDADE",
      versao: "1.0",
      obrigatoria: true,
      ativo: true,
      resumo:
        "Portal de autoatendimento para que os titulares de dados pessoais exerçam com transparência, agilidade e gratuidade todos os direitos assegurados pelo Artigo 18 da LGPD.",
      conteudoHtml: `
<h2>Exercício dos seus Direitos como Titular de Dados Pessoais</h2>
<p>Em estrita conformidade com a <strong>Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018)</strong>, a Intervia assegura a você a titularidade de seus dados e disponibiliza este canal oficial para requisições diretas ao nosso Encarregado de Dados (DPO).</p>

<h2>Quais Direitos Você Pode Solicitar?</h2>
<ul>
  <li><strong>I - Confirmação da existência de tratamento:</strong> Saber se a Intervia realiza algum tratamento com seus dados pessoais.</li>
  <li><strong>II - Acesso aos dados:</strong> Obter uma cópia clara e acessível dos dados pessoais tratados.</li>
  <li><strong>III - Correção de dados:</strong> Solicitar a retificação de dados incompletos, inexatos ou desatualizados.</li>
  <li><strong>IV - Anonimização, bloqueio ou eliminação:</strong> Requisição sobre dados considerados desnecessários, excessivos ou tratados em desconformidade com a lei.</li>
  <li><strong>V - Portabilidade dos dados:</strong> Receber seus dados em formato estruturado e interoperável.</li>
  <li><strong>VI - Eliminação dos dados tratados com consentimento:</strong> Exclusão dos dados tratados com base exclusiva no seu consentimento.</li>
  <li><strong>VII - Informações sobre compartilhamento:</strong> Saber com quais fornecedores essenciais seus dados foram eventualmente compartilhados.</li>
  <li><strong>VIII - Revogação do consentimento:</strong> Revogar autorizações concedidas anteriormente de forma facilitada e gratuita.</li>
</ul>

<h2>Como Funciona o Fluxo de Atendimento?</h2>
<ol>
  <li>Preencha o formulário eletrônico abaixo informando seus dados de identificação e detalhando sua solicitação;</li>
  <li>Nosso sistema gerará automaticamente um <strong>Número de Protocolo Único (ex: LGPD-2026-XXXXXX)</strong> para rastreabilidade;</li>
  <li>Nossa equipe de privacidade e o DPO analisarão a requisição e emitirão o parecer conclusivo no prazo legal de até <strong>15 (quinze) dias úteis</strong>;</li>
  <li>Você poderá consultar o andamento a qualquer momento utilizando o seu protocolo de atendimento.</li>
</ol>
      `,
    },
  ];

  for (const pol of politicas) {
    const politicaCriada = await prisma.politicaInstitucional.upsert({
      where: { slug: pol.slug },
      update: {
        titulo: pol.titulo,
        categoria: pol.categoria,
        resumo: pol.resumo,
        conteudoHtml: pol.conteudoHtml,
        versao: pol.versao,
        ativo: pol.ativo,
        obrigatoria: pol.obrigatoria,
        atualizadoPorId: adminId,
      },
      create: {
        slug: pol.slug,
        titulo: pol.titulo,
        categoria: pol.categoria,
        resumo: pol.resumo,
        conteudoHtml: pol.conteudoHtml,
        versao: pol.versao,
        ativo: pol.ativo,
        obrigatoria: pol.obrigatoria,
        atualizadoPorId: adminId,
      },
    });

    // Registra versão inicial no histórico se não existir
    const existeHistorico = await prisma.historicoPolitica.findFirst({
      where: {
        politicaId: politicaCriada.id,
        versao: pol.versao,
      },
    });

    if (!existeHistorico) {
      await prisma.historicoPolitica.create({
        data: {
          politicaId: politicaCriada.id,
          versao: pol.versao,
          conteudoHtml: pol.conteudoHtml,
          notasRevisao: "Versão inicial parametrizada em conformidade com a LGPD (Lei nº 13.709/2018).",
          alteradoPorId: adminId,
        },
      });
    }

    console.log(`✅ Política LGPD configurada: ${pol.titulo} (${pol.slug}) - v${pol.versao}`);
  }

  console.log("\n🎉 Seed de Políticas Institucionais LGPD finalizado com sucesso!");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed de políticas LGPD:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
