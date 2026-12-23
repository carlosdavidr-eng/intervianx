/**
 * Configuração do Gerenciador de Processos PM2 para Produção (Hostinger VPS ou Cloud)
 * Executa tanto o Backend Express quanto o Frontend Next.js com auto-restart e logs isolados.
 *
 * Para iniciar: pm2 start ecosystem.config.js
 * Para salvar na inicialização: pm2 save && pm2 startup
 */

module.exports = {
  apps: [
    {
      name: 'intervia-backend',
      cwd: './backend',
      script: 'server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 3333,
        TZ: 'America/Sao_Paulo',
      },
    },
    {
      name: 'intervia-frontend',
      cwd: './frontend',
      script: 'server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        TZ: 'America/Sao_Paulo',
      },
    },
  ],
};
