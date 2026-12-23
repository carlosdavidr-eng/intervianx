/**
 * Ponto de entrada padrão para o Node.js App Manager da Hostinger (Passenger / PM2 / Cloud)
 * Este arquivo carrega o ambiente de produção e delega a execução para dist/servidor.js
 */

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Carregamento resiliente de variáveis de ambiente de produção
const arquivosEnv = [
  path.join(__dirname, '.env.producao'),
  path.join(__dirname, '.env.production'),
  path.join(__dirname, '..', '.env.producao'),
  path.join(__dirname, '..', '.env.production'),
  path.join(__dirname, '.env'),
  path.join(__dirname, '..', '.env'),
];

for (const arq of arquivosEnv) {
  if (fs.existsSync(arq)) {
    dotenv.config({ path: arq, override: false });
  }
}

const arquivoCompilado = path.join(__dirname, 'dist', 'servidor.js');

if (!fs.existsSync(arquivoCompilado)) {
  console.error('[ERRO CRÍTICO] O arquivo compilado dist/servidor.js não foi encontrado.');
  console.error('Execute o comando de build antes de iniciar: npm run build');
  process.exit(1);
}

require(arquivoCompilado);

