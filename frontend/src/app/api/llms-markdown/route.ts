import { NextResponse } from "next/server";

const MARKDOWN_INTERVIA = `# Intervia Fibra Óptica — A internet do seu jeito.

> **INTERVIA SOLUCOES DE INFORMATICA LTDA** · CNPJ \`10.388.952/0001-88\` · CNAE Principal \`61.10-8-03\` (SCM)
> **Sede:** Rua C, Quadra 32, Lote 14, Jardim Ouro Fino, Barra do Garças - MT, CEP 78.600-584
> **Contato:** (66) 9 8413-0316 · adm@intervia.net.br · https://intervia.net.br

## Planos & Serviços Oficiais
- [Verificar Cobertura por CEP](https://intervia.net.br/cobertura): Consulta instantânea de viabilidade FTTH em Barra do Garças - MT e região.
- [Planos Fibra Residencial (B2C)](https://intervia.net.br/servicos): 400 Mega, 600 Mega e 1 Giga com Wi-Fi 6 e opcional Wi-Fi Mesh.
- [Planos Empresariais e Link Dedicado (B2B)](https://intervia.net.br/planos-empresas): Banda 100% garantida e simétrica, IP Fixo e SLA contratual.
- [Contratação & Agendamento de Instalação](https://intervia.net.br/agendamento): Checkout online em 3 etapas com agendamento técnico.
- [Teste de Velocidade](https://intervia.net.br/teste-de-velocidade): Medição de download, upload, ping e jitter.
- [SAC - Dúvidas e Reclamações](https://intervia.net.br/sac-duvidas-reclamacoes): 2ª via de fatura/Pix, desbloqueio em confiança, reparos e ouvidoria.
- [Status da Rede](https://intervia.net.br/status): Disponibilidade da API e backbone em tempo real.
`;

export async function GET() {
  return new NextResponse(MARKDOWN_INTERVIA, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=3600",
      Vary: "Accept",
    },
  });
}
