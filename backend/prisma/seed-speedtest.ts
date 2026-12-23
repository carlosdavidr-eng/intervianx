import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function executarSeedSpeedtest() {
  console.log("🚀 Sincronizando configurações iniciais do Teste de Velocidade Intervia...");

  const existente = await prisma.speedtestConfig.findFirst({ orderBy: { id: "asc" } });
  const dados = {
    modoOperacao: "engine_local",
    ooklaEmbedUrl: null,
    ooklaServerId: "",
    tituloPagina: "Teste de Velocidade & Diagnóstico Wi-Fi vs. Cabo (LAN)",
    subtituloPagina:
      "Meça em tempo real Download, Upload, Ping e Jitter e descubra se o gargalo está na internet ou no seu roteador/Wi-Fi. Integrado ao ecossistema Speedtest by Ookla.",
    mensagemDicaWifi:
      "No Wi-Fi 2.4 GHz o alcance é maior, porém a velocidade real costuma limitar-se entre 40 e 90 Mbps devido a paredes e interferências. Para atingir planos de 500MB a 900MB Fibra Ultra, conecte-se à rede Wi-Fi 5 GHz / Wi-Fi 6G próximo ao roteador ou utilize cabo de rede Gigabit.",
    mensagemDicaLan:
      "Via Cabo de Rede (LAN) você elimina interferências sem fio. Se a medição travar próximo de 90–100 Mbps em um plano de 500MB+, verifique se o cabo é Cat5e/Cat6 e se a placa de rede do computador está negociando em Gigabit Ethernet (1000 Mbps) e não Fast Ethernet (100 Mbps).",
    exibirIpCliente: true,
    permitirHistoricoPublico: true,
    ativo: true,
  };

  if (existente) {
    await prisma.speedtestConfig.update({ where: { id: existente.id }, data: dados });
    console.log(`✅ speedtest_config (id=${existente.id}) atualizado!`);
  } else {
    const criado = await prisma.speedtestConfig.create({ data: dados });
    console.log(`✅ speedtest_config (id=${criado.id}) criado!`);
  }
}

executarSeedSpeedtest()
  .catch((e) => {
    console.error("❌ Erro no seeder speedtest:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
