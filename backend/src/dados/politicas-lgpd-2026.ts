export interface PoliticaPadraoLGPD {
  slug: string;
  titulo: string;
  categoria: string;
  versao: string;
  obrigatoria: boolean;
  ativo: boolean;
  resumo: string;
  conteudoHtml: string;
}

export const POLITICAS_OFICIAIS_LGPD_2026: PoliticaPadraoLGPD[] = [
  {
    slug: "politica-privacidade",
    titulo: "Política de Privacidade e Proteção de Dados Pessoais",
    categoria: "PRIVACIDADE",
    versao: "2.0",
    obrigatoria: true,
    ativo: true,
    resumo:
      "Política completa de privacidade inspirada nas melhores práticas de transparência do setor e em conformidade integral com a LGPD (Lei nº 13.709/2018) e Resoluções da ANPD (2024–2026).",
    conteudoHtml: `<h2>Introdução</h2>
<p>Quando você utiliza os serviços da <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> (inscrita no CNPJ sob o nº <strong>10.388.952/0001-88</strong>, com sede em Barra do Garças, Estado de Mato Grosso, Brasil), você confia a nós as suas informações. Entendemos que essa é uma grande responsabilidade e trabalhamos continuamente para proteger os seus dados e colocar você no controle.</p>
<p>Esta Política de Privacidade tem como objetivo ajudar você a entender quais informações coletamos, por que as coletamos, com quem as compartilhamos e como você pode atualizar, gerenciar, exportar e excluir essas informações, em total conformidade com a <strong>Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD)</strong>, o <strong>Marco Civil da Internet (Lei nº 12.965/2014)</strong> e as <strong>Resoluções da Autoridade Nacional de Proteção de Dados (ANPD)</strong> vigentes em 2026.</p>

<h3>Controlador e Encarregado pelo Tratamento de Dados (DPO)</h3>
<p>Nos termos do art. 41 da LGPD e da <strong>Resolução CD/ANPD nº 18/2024</strong> (Regulamento sobre a atuação do Encarregado), a Intervia atua como Controladora dos dados pessoais tratados em seu portal (<a href="https://intervia.net.br">https://intervia.net.br</a>), simuladores, APIs e painel administrativo. Nosso Encarregado (DPO) e seu substituto formal podem ser contatados pelos canais públicos abaixo:</p>
<ul>
  <li><strong>E-mail oficial do Encarregado (DPO):</strong> <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a></li>
  <li><strong>Canal institucional complementar:</strong> <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a></li>
  <li><strong>Portal de Autoatendimento LGPD (Art. 18):</strong> <a href="/direitos-do-titular">https://intervia.net.br/direitos-do-titular</a></li>
</ul>

<h2>1. Informações que coletamos</h2>
<p>Coletamos informações para fornecer serviços melhores a todos os nossos usuários e clientes — desde descobrir preferências básicas, como o idioma ou tema visual escolhido, até funcionalidades avançadas, como orçamentos de software, gestão de CRM, atendimento por Inteligência Artificial e emissão de Notas Fiscais de Serviço Eletrônicas (NFS-e Nacional).</p>

<h3>1.1 Informações que você nos fornece diretamente</h3>
<p>Ao preencher formulários de contato, solicitar orçamentos na Calculadora de Projetos, interagir com o chat de atendimento ou contratar nossos serviços, você nos fornece dados pessoais como:</p>
<ul>
  <li><strong>Dados cadastrais e de identificação:</strong> nome completo, razão social, CPF ou CNPJ, cargo e empresa.</li>
  <li><strong>Dados de contato:</strong> endereço de e-mail corporativo ou pessoal, número de telefone/WhatsApp, cidade e estado.</li>
  <li><strong>Dados do projeto ou atendimento:</strong> escopo técnico, mensagens enviadas no formulário ou no chat especialista, anexos e preferências comerciais.</li>
  <li><strong>Dados de acesso administrativo (quando aplicável):</strong> credenciais de usuário autenticado, registros de sessão e permissões internas.</li>
</ul>

<h3>1.2 Informações que coletamos enquanto você usa nossos serviços</h3>
<p>Coletamos informações sobre os navegadores, dispositivos e aplicativos que você usa para acessar o portal da Intervia, o que nos ajuda a oferecer recursos de segurança, compatibilidade e melhoria contínua. Essas informações incluem:</p>
<ul>
  <li><strong>Registros de acesso e rede:</strong> endereço IP (armazenado de forma anonimizada nos registros de consentimento e mantido em logs de segurança pelo prazo legal do Marco Civil da Internet), data e hora de acesso em horário oficial de Brasília (UTC-3), páginas visitadas, URL de origem e códigos de resposta HTTP.</li>
  <li><strong>Informações do dispositivo e navegador:</strong> tipo de dispositivo, sistema operacional, resolução de tela, navegador utilizado (<em>User-Agent</em>) e preferências de tema (claro/escuro).</li>
  <li><strong>Cookies e tecnologias semelhantes:</strong> identificadores de sessão, preferências funcionais e, apenas quando autorizados por você, cookies analíticos e de marketing (detalhados na <a href="/politica-de-cookies">Política de Cookies</a>).</li>
</ul>

<h3>1.3 Informações obtidas de fontes públicas e integrações autorizadas</h3>
<p>Para viabilizar cadastros empresariais, consultas econômicas e obrigações fiscais (como a emissão de NFS-e), podemos consultar dados públicos ou oficiais em bases governamentais e financeiras (como Receita Federal/CNPJ, IBGE, Banco Central do Brasil, B3 e Portal Nacional da NFS-e), bem como receber dados quando você inicia contato por canais integrados (WhatsApp, Instagram ou Telegram).</p>

<h2>2. Por que a Intervia coleta dados</h2>
<p>Utilizamos os dados coletados para os seguintes propósitos específicos e legítimos:</p>
<ul>
  <li><strong>Fornecer nossos serviços:</strong> responder a solicitações de orçamento, operar formulários, gerar simulações financeiras e emitir documentos fiscais contratados.</li>
  <li><strong>Manter e melhorar nossos serviços:</strong> monitorar desempenho, diagnosticar erros técnicos, evitar interrupções e otimizar a experiência de navegação em dispositivos móveis e desktop.</li>
  <li><strong>Desenvolver novos recursos e soluções:</strong> analisar métricas agregadas de uso para evoluir nossas ferramentas, calculadoras e integrações.</li>
  <li><strong>Oferecer atendimento inteligente e personalizado:</strong> disponibilizar nosso assistente virtual com Inteligência Artificial (Google Gemini API) para tirar dúvidas sobre tecnologia, prazos e tráfego pago em tempo real.</li>
  <li><strong>Medir desempenho e campanhas:</strong> compreender, mediante seu consentimento prévio, a eficácia de conteúdos e campanhas (Google Analytics 4 e plataformas de anúncios).</li>
  <li><strong>Comunicar-se com você:</strong> retornar contatos comerciais, enviar confirmações de protocolo LGPD (Art. 18) e prestar suporte técnico.</li>
  <li><strong>Proteger a Intervia, nossos usuários e o público:</strong> detectar, prevenir e responder a fraudes, abusos, ataques cibernéticos, spam e riscos à segurança.</li>
</ul>

<h2>3. Bases Legais de Tratamento (Arts. 7º e 11 da LGPD)</h2>
<p>Todo tratamento de dados pessoais realizado pela Intervia está amparado em ao menos uma das bases legais previstas na Lei nº 13.709/2018:</p>
<table>
  <thead>
    <tr>
      <th>Finalidade do Tratamento</th>
      <th>Dados Principais</th>
      <th>Base Legal (LGPD)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Orçamentos, propostas comerciais e execução de contratos de software/tráfego pago</td>
      <td>Nome, empresa, CPF/CNPJ, e-mail, telefone, escopo</td>
      <td>Execução de contrato ou procedimentos preliminares (Art. 7º, V)</td>
    </tr>
    <tr>
      <td>Emissão de NFS-e Nacional, faturamento e obrigações contábeis/fiscais</td>
      <td>Razão social, CNPJ/CPF, endereço fiscal, valores</td>
      <td>Cumprimento de obrigação legal ou regulatória (Art. 7º, II)</td>
    </tr>
    <tr>
      <td>Guarda de registros de acesso, prevenção a ataques e proteção contra fraudes</td>
      <td>IP, data/hora, User-Agent, logs de auditoria</td>
      <td>Cumprimento de obrigação legal (Marco Civil, Art. 15) e Legítimo Interesse (Art. 7º, IX)</td>
    </tr>
    <tr>
      <td>Atendimento via Chat com Inteligência Artificial e retorno comercial solicitado</td>
      <td>Nome, contato e histórico da conversa</td>
      <td>Procedimentos preliminares (Art. 7º, V) e Legítimo Interesse (Art. 7º, IX)</td>
    </tr>
    <tr>
      <td>Cookies de Analytics (GA4) e Publicidade/Remarketing</td>
      <td>Identificadores online e eventos de navegação</td>
      <td>Consentimento expresso e revogável do titular (Art. 7º, I e Art. 8º)</td>
    </tr>
    <tr>
      <td>Atendimento a requisições do titular (Art. 18) e defesa em processos</td>
      <td>Dados de identificação e protocolo</td>
      <td>Obrigação legal (Art. 7º, II) e Exercício regular de direitos (Art. 7º, VI)</td>
    </tr>
  </tbody>
</table>

<h3>Transparência sobre Inteligência Artificial e Decisões Automatizadas (Art. 20)</h3>
<p>Nosso portal disponibiliza assistente virtual baseado em modelos de Inteligência Artificial (Google Gemini API) para agilizar o atendimento inicial e estimativas técnicas. <strong>Nenhuma decisão contratual, de crédito, jurídica ou restritiva de direitos é tomada de forma exclusivamente automatizada sem supervisão humana.</strong> Caso deseje revisão humana de qualquer interação automatizada, utilize nosso <a href="/direitos-do-titular">Canal do Titular</a> (Art. 20 da LGPD).</p>

<h2>4. Seus Controles de Privacidade e Direitos (Arts. 18, 19 e 20)</h2>
<p>Você tem controle total sobre os seus dados pessoais. A qualquer momento, e de forma gratuita, você pode exercer todos os direitos previstos no art. 18 da LGPD diretamente pelo nosso <a href="/direitos-do-titular">Portal de Direitos do Titular</a> ou pelo e-mail <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a>:</p>
<ul>
  <li><strong>Confirmação e Acesso:</strong> saber se tratamos seus dados e receber cópia clara e completa em até <strong>15 (quinze) dias</strong> (Art. 19).</li>
  <li><strong>Correção:</strong> atualizar ou corrigir dados incompletos, inexatos ou desatualizados.</li>
  <li><strong>Anonimização, bloqueio ou eliminação:</strong> solicitar em caso de dados desnecessários, excessivos ou tratados em desconformidade com a lei.</li>
  <li><strong>Portabilidade:</strong> solicitar a transferência estruturada dos seus dados a outro fornecedor, observados os segredos comercial e industrial.</li>
  <li><strong>Eliminação dos dados tratados com consentimento e revogação:</strong> retirar seu consentimento de forma facilitada a qualquer momento (Art. 8º, § 5º), inclusive clicando no botão <strong>"Cookies"</strong> no rodapé do site.</li>
  <li><strong>Informação sobre compartilhamento e consequências da negativa de consentimento.</strong></li>
  <li><strong>Revisão de decisões automatizadas (Art. 20) e Peticionamento à ANPD (Art. 18, § 1º).</strong></li>
</ul>

<h2>5. Compartilhamento das suas informações</h2>
<p><strong>A Intervia não vende, aluga ou comercializa seus dados pessoais.</strong> Compartilhamos informações apenas nas hipóteses estritamente necessárias:</p>
<ul>
  <li><strong>Com o seu consentimento:</strong> quando você autoriza integrações analíticas ou de marketing no banner de cookies.</li>
  <li><strong>Para processamento externo (Operadores):</strong> com provedores de infraestrutura em nuvem, hospedagem, banco de dados, envio de e-mails transacionais, mensageria e processamento de IA, todos vinculados contratualmente por deveres de confidencialidade, segurança da informação e conformidade com a LGPD.</li>
  <li><strong>Por motivos legais e regulatórios:</strong> quando necessário para cumprir lei aplicável, ordem judicial, requisição da ANPD, Receita Federal/SEFAZ (emissão de NFS-e) ou para proteger direitos, propriedade e segurança da Intervia e de terceiros.</li>
</ul>

<h2>6. Manter suas informações seguras</h2>
<p>Desenvolvemos nossos sistemas com foco em <em>Privacy by Design</em> e <em>Security by Design</em> (Arts. 46 a 49 da LGPD). Adotamos criptografia em trânsito (TLS 1.2/1.3 e HSTS), senhas com hash irreversível (Bcrypt), cofre criptográfico AES-256-GCM para credenciais e certificados digitais, controle de acesso baseado em função, proteção contra ataques web (XSS, SQL Injection, CSRF e Prototype Pollution) e trilha de auditoria administrativa. Mais detalhes estão disponíveis na nossa <a href="/seguranca-da-informacao">Política de Segurança da Informação</a>.</p>
<p>Em observância à <strong>Resolução CD/ANPD nº 15/2024</strong>, caso ocorra incidente de segurança que possa acarretar risco ou dano relevante aos titulares, comunicaremos formalmente a ANPD e os titulares afetados no prazo regulamentar de até <strong>3 (três) dias úteis</strong>.</p>

<h2>7. Retenção, Exportação e Exclusão de Dados</h2>
<p>Armazenamos suas informações apenas pelo tempo necessário para cumprir as finalidades descritas nesta Política ou exigências legais:</p>
<ul>
  <li><strong>Registros de acesso à aplicação:</strong> mínimo de <strong>6 (seis) meses</strong> (Marco Civil da Internet, Lei nº 12.965/2014, Art. 15).</li>
  <li><strong>Documentos fiscais, NFS-e e contratos:</strong> mínimo de <strong>5 (cinco) anos</strong> após o encerramento ou exercício fiscal (legislação tributária e Código Civil).</li>
  <li><strong>Leads, atendimentos e contatos comerciais:</strong> durante a relação ativa ou até solicitação de exclusão/revogação pelo titular, respeitada a guarda legal.</li>
  <li><strong>Logs de consentimento de cookies:</strong> mantidos pelo prazo prescricional aplicável como prova de conformidade, com IP anonimizado.</li>
</ul>
<p>Após o término do tratamento e inexistindo obrigação legal de conservação (Arts. 15 e 16 da LGPD), os dados são eliminados com segurança ou anonimizados de forma irreversível.</p>

<h2>8. Transferência Internacional de Dados (Resoluções ANPD nº 19/2024 e nº 32/2026)</h2>
<p>Alguns provedores de nuvem, infraestrutura e Inteligência Artificial utilizados pela Intervia operam servidores fora do Brasil (como Estados Unidos e União Europeia). Nesses casos, garantimos o cumprimento integral do art. 33 da LGPD e das normas da ANPD:</p>
<ul>
  <li>Para países ou blocos com decisão de adequação reconhecida — incluindo a <strong>União Europeia / Espaço Econômico Europeu</strong>, reconhecida pela <strong>Resolução CD/ANPD nº 32, de 26 de janeiro de 2026</strong> — a transferência ocorre com base no nível adequado de proteção.</li>
  <li>Para os demais países, adotamos as <strong>Cláusulas-Padrão Contratuais (CPCs)</strong> e salvaguardas técnicas estabelecidas pela <strong>Resolução CD/ANPD nº 19/2024</strong>.</li>
</ul>

<h2>9. Proteção de Crianças e Adolescentes (Art. 14 da LGPD)</h2>
<p>Nossos serviços corporativos, soluções de software e simuladores financeiros destinam-se exclusivamente a pessoas maiores de 18 anos e representantes empresariais. Não coletamos intencionalmente dados pessoais de crianças ou adolescentes. Caso identifiquemos envio involuntário sem consentimento específico de responsável legal, os registros serão eliminados imediatamente.</p>

<h2>10. Alterações nesta Política e Legislação Aplicável</h2>
<p>Podemos atualizar esta Política periodicamente para refletir evoluções tecnológicas, novos serviços ou atualizações normativas da ANPD. A versão vigente e sua data de atualização estarão sempre visíveis no cabeçalho desta página, mantendo-se histórico de revisões para auditoria. Esta Política é regida pelas leis da República Federativa do Brasil.</p>`,
  },
  {
    slug: "termos-uso",
    titulo: "Termos e Condições de Uso da Plataforma",
    categoria: "TERMOS",
    versao: "2.0",
    obrigatoria: true,
    ativo: true,
    resumo:
      "Termos e Condições de Uso completos que regem o relacionamento entre você e a INTERVIA SOLUCOES DE INFORMATICA LTDA, com transparência contratual, propriedade intelectual, limites de uso e garantias.",
    conteudoHtml: `<h2>1. Seu relacionamento com a Intervia</h2>
<p>Estes Termos de Uso ajudam a definir o relacionamento entre você e a <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> (CNPJ <strong>10.388.952/0001-88</strong>, com sede em Barra do Garças/MT). De modo geral, damos a você permissão para acessar e utilizar nosso portal (<a href="https://intervia.net.br">https://intervia.net.br</a>), simuladores, conteúdos informativos e canais de atendimento, desde que você concorde em cumprir estes Termos.</p>
<p>Leia estes Termos com atenção. Ao navegar pelo site, utilizar nossas calculadoras, interagir com nossa Inteligência Artificial ou contratar nossos serviços, você declara ter capacidade civil plena (ou representar pessoa jurídica com poderes válidos) e aceitar as regras aqui descritas.</p>

<h2>2. Serviços abrangidos e o que você pode esperar de nós</h2>
<p>A Intervia desenvolve sistemas sob medida, aplicativos web e mobile, soluções de CRM Omnichannel com Inteligência Artificial, gestão de tráfego pago (Google, Meta e TikTok Ads) e disponibiliza no portal ferramentas gratuitas de apoio e informação.</p>

<h3>2.1 Melhoria contínua e alterações nos serviços</h3>
<p>Estamos constantemente desenvolvendo novas tecnologias e aprimorando nossos recursos. Podemos adicionar ou remover funcionalidades, ajustar limites operacionais, atualizar interfaces ou suspender temporariamente o portal para manutenção técnica, segurança ou evolução de infraestrutura.</p>

<h3>2.2 Caráter estritamente informativo dos Simuladores, Cotações e Estimativas</h3>
<p>As ferramentas disponibilizadas gratuitamente no portal — incluindo a <strong>Calculadora de Projetos</strong>, o <strong>Simulador Financeiro</strong> e o painel <strong>Intervia Money &amp; Agro</strong> (cotações de dólar, Selic/CDI, Ibovespa, criptoativos e indicadores do agronegócio) — têm caráter <strong>exclusivamente informativo e educacional</strong>:</p>
<ul>
  <li>As estimativas de investimento da Calculadora de Projetos não constituem proposta comercial vinculante; valores e prazos definitivos dependem de briefing técnico e contrato específico.</li>
  <li>Os dados financeiros e de mercado exibidos em tempo real são obtidos de APIs e fontes públicas e não configuram recomendação de investimento, consultoria financeira (CVM) ou oferta de crédito bancário.</li>
</ul>

<h2>3. O que esperamos de você</h2>
<p>A permissão que concedemos a você para usar nossos serviços permanece válida enquanto você cumprir suas responsabilidades de conduta:</p>
<ul>
  <li><strong>Respeitar a legislação vigente:</strong> cumprir as leis brasileiras aplicáveis (Código Civil, Código de Defesa do Consumidor, Marco Civil da Internet e LGPD) e os direitos de terceiros.</li>
  <li><strong>Não abusar nem prejudicar os serviços:</strong> é expressamente proibido:
    <ul>
      <li>Utilizar robôs, <em>scrapers</em>, <em>crawlers</em> ou automações não autorizadas para extrair dados, cotações ou conteúdos em massa;</li>
      <li>Realizar tentativas de invasão, ataques de negação de serviço (DDoS), exploração de vulnerabilidades, injeção de código malicioso (XSS/SQLi) ou engenharia reversa de APIs;</li>
      <li>Utilizar o chat de Inteligência Artificial para gerar spam, conteúdo ilícito, discriminatório, fraudulento ou tentar manipular instruções internas do sistema (<em>prompt injection</em>);</li>
      <li>Fornecer dados cadastrais falsos ou se passar por terceiros ao abrir solicitações ou formulários.</li>
    </ul>
  </li>
</ul>
<p>Caso detectemos uso abusivo ou violação destes Termos, poderemos bloquear endereços IP, limitar requisições (<em>rate limiting</em>) ou suspender o acesso, sem prejuízo das medidas legais cabíveis.</p>

<h2>4. Conteúdo nos nossos serviços e Propriedade Intelectual</h2>

<h3>4.1 Seu conteúdo</h3>
<p>Quando você envia mensagens, briefings, especificações de projeto ou dúvidas pelo portal, você mantém a titularidade sobre o seu conteúdo e suas ideias. Você concede à Intervia licença limitada apenas para processar, analisar, responder à sua solicitação e elaborar propostas técnicas ou orçamentos solicitados por você.</p>

<h3>4.2 Propriedade Intelectual da Intervia</h3>
<p>Todo o código-fonte, arquitetura de software, APIs, interface visual, marca, logotipos, textos, artigos, gráficos e ferramentas deste portal são de propriedade exclusiva da <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> ou de seus licenciadores, protegidos pelas Leis nº 9.279/1996 (Propriedade Industrial), nº 9.609/1998 (Lei de Software) e nº 9.610/1998 (Direitos Autorais). Estes Termos não transferem a você qualquer direito de propriedade intelectual sobre nossos ativos.</p>

<h3>4.3 Projetos contratados sob medida</h3>
<p>A entrega de código-fonte, licenciamento de software, SLAs de disponibilidade e gestão de tráfego pago para clientes contratantes são regidos por <strong>Contrato de Prestação de Serviços</strong> específico, que prevalece sobre estes Termos gerais no que for particularizado.</p>

<h2>5. Em caso de problemas ou desacordos</h2>
<p>Tanto a legislação brasileira quanto estes Termos dão a você o direito a padrões adequados de qualidade de serviço e canais claros de solução de problemas.</p>
<ul>
  <li><strong>Garantia e Disponibilidade:</strong> empregamos esforços contínuos de engenharia e segurança para manter o portal estável, mas não garantimos disponibilidade ininterrupta diante de falhas de provedores externos de internet, energia ou serviços de terceiros (APIs econômicas, operadoras de telecomunicação).</li>
  <li><strong>Consumidores e Relações Empresariais:</strong> se você for consumidor nos termos do <strong>Código de Defesa do Consumidor (Lei nº 8.078/1990)</strong>, nenhuma cláusula destes Termos limita ou exclui seus direitos irrenunciáveis previstos em lei. Em relações estritamente empresariais (B2B), a Intervia não se responsabiliza por lucros cessantes ou decisões financeiras tomadas exclusivamente com base em simuladores gratuitos.</li>
  <li><strong>Rescisão:</strong> você pode deixar de usar nossos serviços a qualquer momento, e podemos suspender ou encerrar acessos que violem estes Termos ou ofereçam risco de segurança.</li>
</ul>

<h2>6. Sobre estes Termos, Lei Aplicável e Foro</h2>
<p>Podemos atualizar estes Termos para refletir mudanças nos nossos serviços ou na legislação brasileira, publicando a nova versão com data de vigência atualizada nesta página. Se alguma disposição destes Termos for considerada inválida, as demais permanecerão plenamente vigentes.</p>
<p>Estes Termos são regidos pelas leis da <strong>República Federativa do Brasil</strong>. Fica eleito o foro da Comarca de <strong>Barra do Garças/MT</strong> para dirimir eventuais controvérsias, ressalvado o direito do consumidor de optar pelo foro de seu próprio domicílio (art. 101, I, do CDC).</p>`,
  },
  {
    slug: "politica-cookies",
    titulo: "Política de Cookies e Tecnologias de Rastreamento",
    categoria: "COOKIES",
    versao: "2.0",
    obrigatoria: true,
    ativo: true,
    resumo:
      "Explicação transparente sobre como a Intervia utiliza cookies e armazenamento local para funcionalidade, segurança, análise e publicidade, conforme o Guia da ANPD e o padrão de transparência do Google.",
    conteudoHtml: `<h2>1. O que são cookies e tecnologias semelhantes</h2>
<p>Cookies são pequenos arquivos de texto enviados ao seu navegador pelo site que você visita. Eles ajudam o site a lembrar informações sobre a sua visita, o que pode facilitar o próximo acesso e tornar o portal mais útil, rápido e seguro para você. Tecnologias semelhantes — como o armazenamento local do navegador (<code>localStorage</code> e <code>sessionStorage</code>), tags de script e pixels de medição — desempenham funções equivalentes.</p>
<p>Esta Política segue integralmente o <strong>Guia Orientativo sobre Cookies e Proteção de Dados Pessoais da ANPD</strong> e a <strong>LGPD (Lei nº 13.709/2018)</strong>.</p>

<h2>2. Tipos de cookies que utilizamos</h2>
<p>De acordo com a duração e a origem, utilizamos:</p>
<ul>
  <li><strong>Cookies de sessão e persistentes:</strong> cookies de sessão são apagados quando você fecha o navegador; cookies persistentes permanecem armazenados por um prazo definido para lembrar suas preferências em visitas futuras.</li>
  <li><strong>Cookies próprios e de terceiros:</strong> cookies próprios são definidos diretamente pelo domínio <code>intervia.net.br</code>; cookies de terceiros são definidos por parceiros autorizados (como Google Analytics ou plataformas de anúncios, exclusivamente quando você consente).</li>
</ul>

<h2>3. Finalidades dos cookies (Funcionalidade, Segurança, Analytics e Publicidade)</h2>
<p>Organizamos todas as tecnologias utilizadas em quatro categorias transparentes:</p>

<h3>3.1 Essenciais e Segurança (Sempre ativos — Estritamente Necessários)</h3>
<p>Esses recursos são indispensáveis para que o portal funcione corretamente e permaneça protegido. Eles permitem autenticar sessões administrativas, prevenir ataques CSRF, aplicar limites de requisição contra robôs e registrar a sua escolha de privacidade no banner de cookies. Sem eles, o site não opera com segurança.</p>

<h3>3.2 Funcionalidade e Preferências</h3>
<p>Permitem que o site lembre as escolhas feitas por você — como a preferência entre <strong>modo claro ou modo escuro</strong>, o idioma selecionado e o estado do assistente de chat — proporcionando uma experiência personalizada e contínua.</p>

<h3>3.3 Análise e Desempenho (Google Analytics 4 — Mediante Consentimento)</h3>
<p>Utilizados apenas se você autorizar no painel de cookies. Ajudam a Intervia a entender, de forma agregada e estatística, como os visitantes interagem com o site (páginas mais acessadas, tempo médio de leitura, dispositivos utilizados e eventuais erros de carregamento), permitindo melhorar continuamente nossos serviços.</p>

<h3>3.4 Publicidade e Medição de Conversões (Mediante Consentimento)</h3>
<p>Ativados exclusivamente com seu consentimento expresso (<em>opt-in</em>). Permitem medir a eficácia de campanhas publicitárias (Google Ads, Meta Ads ou TikTok Ads), evitar a exibição repetitiva de um mesmo anúncio e apresentar ofertas relevantes aos seus interesses profissionais.</p>

<h2>4. Tabela Técnica de Cookies e Armazenamento Local</h2>
<table>
  <thead>
    <tr>
      <th>Identificador</th>
      <th>Categoria</th>
      <th>Finalidade</th>
      <th>Duração</th>
      <th>Base Legal</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>intervia_consentimento_cookies</code></td>
      <td>Essencial / Segurança</td>
      <td>Armazena suas preferências de consentimento de cookies e versão aceita</td>
      <td>12 meses</td>
      <td>Obrigação legal / LGPD Art. 7º, II</td>
    </tr>
    <tr>
      <td><code>intervia_tema_preferido</code></td>
      <td>Funcionalidade</td>
      <td>Lembra a escolha entre tema claro (Light) e escuro (Dark)</td>
      <td>Persistente (localStorage)</td>
      <td>Legítimo Interesse / Solicitação do usuário</td>
    </tr>
    <tr>
      <td><code>token_admin</code> (sessão autenticada)</td>
      <td>Essencial / Segurança</td>
      <td>Autenticação segura e controle de sessão na área administrativa</td>
      <td>Sessão / Expiração controlada</td>
      <td>Execução de contrato / Segurança</td>
    </tr>
    <tr>
      <td><code>_ga</code> / <code>_ga_*</code> (Google Analytics 4)</td>
      <td>Análise (Analytics)</td>
      <td>Distingue visitantes e sessões para métricas agregadas de uso</td>
      <td>Até 24 meses</td>
      <td>Consentimento prévio (Opt-in)</td>
    </tr>
    <tr>
      <td><code>_gcl_au</code> / <code>_fbp</code> / <code>_ttp</code></td>
      <td>Publicidade / Marketing</td>
      <td>Atribuição de conversões e remarketing em campanhas autorizadas</td>
      <td>Até 90 dias</td>
      <td>Consentimento prévio (Opt-in)</td>
    </tr>
  </tbody>
</table>

<h2>5. Como gerenciar ou revogar seu consentimento (Art. 8º, § 5º da LGPD)</h2>
<p>Você pode alterar ou revogar suas preferências de cookies a qualquer momento, com a mesma facilidade com que concedeu:</p>
<ul>
  <li><strong>Pelo nosso portal:</strong> clique no botão <strong>"Cookies"</strong> localizado no rodapé de qualquer página para reabrir a Central de Preferências e ativar ou desativar categorias não essenciais instantaneamente. Todo registro de aceite ou alteração é gravado com data, versão e IP anonimizado como prova de conformidade.</li>
  <li><strong>Pelas configurações do seu navegador:</strong> você também pode bloquear ou apagar cookies diretamente no <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, <strong>Mozilla Firefox</strong> ou <strong>Apple Safari</strong> (em Configurações &gt; Privacidade e Segurança &gt; Cookies e dados de sites). Observe que o bloqueio de cookies essenciais pode afetar recursos básicos do site.</li>
</ul>`,
  },
  {
    slug: "seguranca-informacao",
    titulo: "Política de Segurança da Informação (PSI Externa)",
    categoria: "SEGURANCA",
    versao: "2.0",
    obrigatoria: true,
    ativo: true,
    resumo:
      "Diretrizes técnicas e organizacionais de proteção de dados, criptografia, defesa de aplicações e resposta a incidentes da Intervia (LGPD Arts. 46 a 49 e Resolução CD/ANPD nº 15/2024).",
    conteudoHtml: `<h2>1. Compromisso com a Segurança por Concepção</h2>
<p>A segurança da informação é parte central da engenharia da <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> (CNPJ <strong>10.388.952/0001-88</strong>). Em conformidade com os <strong>arts. 46 a 49 da LGPD (Lei nº 13.709/2018)</strong>, aplicamos os princípios de <em>Security by Design</em> e <em>Privacy by Default</em> desde a concepção de cada sistema, API e banco de dados que operamos.</p>

<h2>2. Criptografia e Proteção de Dados em Trânsito e em Repouso</h2>
<ul>
  <li><strong>Comunicação Criptografada:</strong> todo o tráfego entre o navegador do usuário, nosso frontend e nossas APIs trafega obrigatoriamente sobre HTTPS com protocolo <strong>TLS 1.2/1.3</strong> e cabeçalhos <strong>HSTS</strong> (<em>HTTP Strict Transport Security</em>).</li>
  <li><strong>Proteção de Credenciais:</strong> senhas administrativas e tokens são armazenados com algoritmos de hash criptográfico forte e salt único (<strong>Bcrypt</strong>), nunca em texto plano.</li>
  <li><strong>Cofre Criptográfico (AES-256-GCM):</strong> chaves de integração sensíveis (como credenciais de serviços analíticos e certificados digitais A1 para emissão de NFS-e Nacional) são armazenadas em cofre cifrado com algoritmo autenticado <strong>AES-256-GCM</strong>.</li>
</ul>

<h2>3. Segurança de Aplicações e Infraestrutura (Padrão OWASP)</h2>
<p>Nossa arquitetura implementa múltiplas camadas de defesa em profundidade contra as principais ameaças descritas pelo padrão <strong>OWASP Top 10</strong>:</p>
<ul>
  <li><strong>Prevenção contra Injeções e Manipulação de Dados:</strong> consultas parametrizadas via ORM (Prisma), validação estrita de entradas e higienização de conteúdo HTML/Rich Text contra XSS.</li>
  <li><strong>Defesa contra Poluição de Protótipo (CWE-1321):</strong> sanitização de objetos JSON recebidos pela API e bloqueio de chaves perigosas (<code>__proto__</code>, <code>constructor</code>, <code>prototype</code>).</li>
  <li><strong>Cabeçalhos de Segurança e Isolamento:</strong> política de segurança de conteúdo (CSP), proteção contra clickjacking (<code>X-Frame-Options</code>) e bloqueio de MIME sniffing via Helmet.</li>
  <li><strong>Controle de Taxa (Rate Limiting):</strong> proteção ativa contra força bruta, enumeração de contas e ataques de negação de serviço (DDoS) em rotas públicas e autenticadas.</li>
</ul>

<h2>4. Controle de Acesso, Zero-Trust e Trilha de Auditoria</h2>
<ul>
  <li><strong>Menor Privilégio (RBAC):</strong> o acesso administrativo é segmentado por perfis e autenticado por tokens assinados (JWT), com expiração controlada de sessão e encerramento automático após inatividade na área administrativa.</li>
  <li><strong>Auditabilidade Completa:</strong> ações críticas de criação, alteração, exclusão de políticas, atendimentos LGPD e emissões fiscais são registradas em trilha de auditoria com identificação de autor, IP e carimbo de data/hora oficial (UTC-3).</li>
</ul>

<h2>5. Gestão de Incidentes e Comunicação à ANPD (Resolução CD/ANPD nº 15/2024)</h2>
<p>Mantemos plano estruturado de resposta a incidentes de segurança, backups periódicos e monitoramento contínuo. Em caso de incidente de segurança envolvendo dados pessoais que possa acarretar risco ou dano relevante aos titulares:</p>
<ul>
  <li>Adotamos contenção imediata e análise técnica de causa raiz;</li>
  <li>Realizamos a comunicação formal à <strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong> e aos titulares afetados no prazo regulamentar de até <strong>3 (três) dias úteis</strong> previsto na <strong>Resolução CD/ANPD nº 15/2024</strong>.</li>
</ul>

<h2>6. Reporte Responsável de Vulnerabilidades</h2>
<p>Pesquisadores de segurança, clientes ou usuários que identificarem qualquer suspeita de vulnerabilidade ou incidente envolvendo nossos serviços podem reportar diretamente ao nosso time técnico e Encarregado (DPO) pelo e-mail <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a>.</p>`,
  },
  {
    slug: "direitos-titular",
    titulo: "Canal de Atendimento aos Direitos do Titular (Art. 18 LGPD)",
    categoria: "PRIVACIDADE",
    versao: "2.0",
    obrigatoria: true,
    ativo: true,
    resumo:
      "Portal oficial de transparência e exercício gratuito dos direitos previstos nos artigos 18, 19 e 20 da LGPD perante a INTERVIA SOLUCOES DE INFORMATICA LTDA.",
    conteudoHtml: `<h2>1. Você no Controle das Suas Informações</h2>
<p>Na <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> (CNPJ <strong>10.388.952/0001-88</strong>), acreditamos que privacidade significa transparência e controle real. Em cumprimento integral aos <strong>arts. 18, 19 e 20 da Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD)</strong>, disponibilizamos este Canal Oficial de Autoatendimento para que você exerça qualquer um dos seus direitos de forma simples, direta e gratuita.</p>

<h2>2. Direitos Garantidos pela LGPD</h2>
<p>Por meio do formulário abaixo ou do e-mail do nosso Encarregado pelo Tratamento de Dados Pessoais (DPO — <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a>), você pode solicitar:</p>
<ol>
  <li><strong>Confirmação da existência de tratamento:</strong> saber se a Intervia trata algum dado pessoal relacionado a você (Art. 18, I).</li>
  <li><strong>Acesso aos dados:</strong> receber cópia clara, completa e legível das informações pessoais que mantemos sobre você, inclusive origem, critérios e finalidade do tratamento (Art. 18, II e Art. 19).</li>
  <li><strong>Correção de dados:</strong> solicitar a retificação de dados incompletos, inexatos ou desatualizados (Art. 18, III).</li>
  <li><strong>Anonimização, bloqueio ou eliminação:</strong> requerer para dados considerados desnecessários, excessivos ou tratados em desconformidade com a LGPD (Art. 18, IV).</li>
  <li><strong>Portabilidade dos dados:</strong> solicitar a transferência de seus dados a outro fornecedor de serviço ou produto, observados os segredos comercial e industrial (Art. 18, V).</li>
  <li><strong>Eliminação dos dados tratados com consentimento:</strong> pedir a exclusão definitiva dos dados pessoais coletados com base no seu consentimento, ressalvadas as hipóteses de guarda legal do art. 16 (Art. 18, VI).</li>
  <li><strong>Informação sobre compartilhamento:</strong> saber com quais entidades públicas e privadas a Intervia realizou uso compartilhado de seus dados (Art. 18, VII).</li>
  <li><strong>Informação sobre a possibilidade de não fornecer consentimento:</strong> entender claramente quais são as consequências da negativa em situações que dependem de consentimento (Art. 18, VIII).</li>
  <li><strong>Revogação do consentimento:</strong> retirar sua autorização anteriormente concedida a qualquer momento e sem custos (Art. 18, IX e Art. 8º, § 5º).</li>
  <li><strong>Revisão de decisões automatizadas:</strong> solicitar revisão humana de decisões tomadas unicamente com base em tratamento automatizado, inclusive no uso de recursos de Inteligência Artificial (Art. 20).</li>
</ol>

<h2>3. Como Funciona o Atendimento, Verificação e Prazos</h2>
<ul>
  <li><strong>Gratuidade absoluta:</strong> nenhuma taxa é cobrada para o registro ou atendimento de requisições LGPD.</li>
  <li><strong>Verificação de Identidade Antifraude:</strong> para evitar que terceiros não autorizados acessem ou excluam suas informações, nosso Encarregado (DPO) poderá solicitar confirmação adicional de identidade antes da entrega ou exclusão dos registros.</li>
  <li><strong>Prazo Legal de Resposta (Art. 19):</strong> a confirmação de existência ou o acesso em formato simplificado é providenciado com prioridade máxima, e a resposta clara e completa será fornecida em até <strong>15 (quinze) dias</strong> contados da data do requerimento.</li>
  <li><strong>Protocolo de Rastreabilidade:</strong> após enviar o formulário abaixo, o sistema gera imediatamente um <strong>código de protocolo único</strong> para acompanhamento e auditoria de conformidade.</li>
</ul>

<h2>4. Direito de Peticionamento à ANPD (Art. 18, § 1º)</h2>
<p>Caso você entenda que sua solicitação não foi atendida de forma satisfatória após o contato com nosso Encarregado (DPO — <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a>), a LGPD assegura o direito de peticionar diretamente perante a <strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong> por meio do portal oficial <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">https://www.gov.br/anpd</a>.</p>`,
  },
];
