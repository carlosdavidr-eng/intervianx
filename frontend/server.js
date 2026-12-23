/**
 * Ponto de entrada customizado do Next.js para Hostinger (hPanel / PM2 / CloudLinux / VPS)
 * Garante que todos os assets estáticos (/_next/static/*, imagens, fontes) e páginas SSR sejam servidos com 100% de estabilidade.
 */

process.env.TZ = 'America/Sao_Paulo';

const { createServer } = require('http');
const { parse } = require('url');
const path = require('path');
const fs = require('fs');
const next = require('next');

const porta = parseInt(process.env.PORT, 10) || 3000;
const hostname = process.env.HOSTNAME || '0.0.0.0';
const dev = process.env.NODE_ENV !== 'production';

// Tabela de MIME types para entrega estática direta
const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.map': 'application/json',
};

const app = next({
  dev,
  dir: __dirname,
  hostname,
  port: porta,
});

const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const servidor = createServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true);
        const { pathname } = parsedUrl;

        // Servimento direto resiliente de arquivos estáticos /_next/static/*
        if (pathname && pathname.startsWith('/_next/static/')) {
          const relativo = pathname.replace('/_next/static/', '');
          const caminhoArquivo = path.join(__dirname, '.next', 'static', relativo);

          // 1. Entrega do arquivo exato se existir
          if (fs.existsSync(caminhoArquivo) && fs.statSync(caminhoArquivo).isFile()) {
            const ext = path.extname(caminhoArquivo).toLowerCase();
            const contentType = MIME_TYPES[ext] || 'application/octet-stream';
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            const stream = fs.createReadStream(caminhoArquivo);
            return stream.pipe(res);
          }

          // 2. Fallback resiliente para CSS caso haja requisições com hashes de builds anteriores
          if (pathname.includes('/css/') && pathname.endsWith('.css')) {
            const pastaCss = path.join(__dirname, '.next', 'static', 'css');
            if (fs.existsSync(pastaCss)) {
              const arquivosCss = fs.readdirSync(pastaCss).filter((f) => f.endsWith('.css'));
              if (arquivosCss.length > 0) {
                // Seleciona o arquivo CSS principal disponível no disco
                const cssPrincipal = path.join(pastaCss, arquivosCss[0]);
                res.setHeader('Content-Type', 'text/css; charset=utf-8');
                res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
                const stream = fs.createReadStream(cssPrincipal);
                return stream.pipe(res);
              }
            }
          }
        }

        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error('[ERRO] Falha ao processar requisição no Next.js:', req.url, err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.end('Erro interno no servidor');
        }
      }
    });

    servidor.listen(porta, hostname, (err) => {
      if (err) {
        console.error('[ERRO CRÍTICO] Falha ao vincular porta do servidor:', err);
        process.exit(1);
      }
      console.log(`[INFO] Frontend Next.js 14 em execução em http://${hostname}:${porta} (Ambiente: ${dev ? 'desenvolvimento' : 'producao'})`);
    });
  })
  .catch((err) => {
    console.error('[ERRO CRÍTICO] Falha ao preparar aplicação Next.js:', err);
    process.exit(1);
  });
