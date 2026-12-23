/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['recharts'],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3333',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: '**.intervia.net.br',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'intervia.net.br',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'api.intervia.net.br',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'homologacaointervia.online',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: '**.homologacaointervia.online',
        pathname: '/uploads/**',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/agendamento',
        destination: '/contato',
        permanent: false,
      },
      {
        source: '/agendamento/:path*',
        destination: '/contato',
        permanent: false,
      },
      {
        source: '/planos',
        destination: '/servicos',
        permanent: true,
      },
      {
        source: '/empresas',
        destination: '/planos-empresas',
        permanent: true,
      },
      {
        source: '/barra-do-garcas-mt',
        destination: '/cobertura',
        permanent: true,
      },
      {
        source: '/pontal-do-araguaia-mt',
        destination: '/cobertura',
        permanent: true,
      },
      {
        source: '/aragarcas-go',
        destination: '/cobertura',
        permanent: true,
      },
      {
        source: '/about',
        destination: '/quem-somos',
        permanent: true,
      },
      {
        source: '/contact',
        destination: '/contato',
        permanent: true,
      },
      {
        source: '/privacy',
        destination: '/politica-de-privacidade',
        permanent: true,
      },
      {
        source: '/terms',
        destination: '/termos-de-uso',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    let rawBackendUrl =
      process.env.URL_BACKEND ||
      process.env.NEXT_PUBLIC_API_URL ||
      (process.env.NODE_ENV === 'production' ? 'https://api.intervia.net.br' : 'http://localhost:3333');
    
    let backendHostBase = rawBackendUrl.trim().replace(/\/api$/, '').replace(/\/$/, '');
    
    // Evita loop de proxy recursivo caso a URL aponte para o domínio do próprio frontend
    if (backendHostBase === 'https://intervia.net.br' || backendHostBase === 'http://intervia.net.br' || backendHostBase === 'https://www.intervia.net.br') {
      backendHostBase = 'https://api.intervia.net.br';
    } else if (backendHostBase === 'https://homologacaointervia.online' || backendHostBase === 'http://homologacaointervia.online' || backendHostBase === 'https://www.homologacaointervia.online') {
      backendHostBase = 'https://api.homologacaointervia.online';
    }

    return {
      beforeFiles: [
        {
          source: '/',
          has: [
            {
              type: 'header',
              key: 'accept',
              value: '(.*)text/markdown(.*)',
            },
          ],
          destination: '/api/llms-markdown',
        },
      ],
      afterFiles: [
        {
          source: '/api/:path*',
          destination: `${backendHostBase}/api/:path*`,
        },
      ],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: '/',
        headers: [
          {
            key: 'Link',
            value: '</llms.txt>; rel="alternate"; type="text/markdown", </.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"',
          },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow, noarchive',
          },
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
        ],
      },
      {
        source: '/img/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/imagens/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/icons/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(self), browsing-topics=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com https://vlibras.gov.br https://*.vlibras.gov.br https://cdn.jsdelivr.net",
              "worker-src 'self' blob:",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://www.gstatic.com https://translate.googleapis.com https://vlibras.gov.br https://*.vlibras.gov.br",
              "font-src 'self' data: https://fonts.gstatic.com https://vlibras.gov.br",
              "img-src 'self' data: blob: https:",
              "media-src 'self' data: blob: https:",
              `connect-src 'self' https://api.intervia.net.br https://api.homologacaointervia.online https://homologacaointervia.online https://speed.cloudflare.com https://*.ooklaserver.net https://*.ooklaserver.net:8080 https://cdn.jsdelivr.net https://storage.googleapis.com https://vlibras.gov.br https://*.vlibras.gov.br https://api.ipify.org https://api4.ipify.org https://api6.ipify.org https://api64.ipify.org https://nominatim.openstreetmap.org https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.facebook.com https://connect.facebook.net https://graph.facebook.com https://translate.googleapis.com https://translate-pa.googleapis.com http://192.168.0.1 http://192.168.1.1 http://10.0.0.1${process.env.NODE_ENV === 'production' ? '' : ' http://localhost:3333'}`,
              "frame-src 'self' https://vlibras.gov.br https://*.vlibras.gov.br https://www.facebook.com https://www.youtube-nocookie.com https://www.youtube.com https://www.instagram.com https://platform.twitter.com https://twitter.com https://x.com https://*.speedtestcustom.com https://www.speedtest.net https://speedtest.net",
              "form-action 'self' https://www.facebook.com",
              "object-src 'none'",
              "base-uri 'self'",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;