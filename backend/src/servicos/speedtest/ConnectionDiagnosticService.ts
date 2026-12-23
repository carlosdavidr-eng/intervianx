/**
 * ConnectionDiagnosticService — Análise técnica inteligente Wi-Fi vs. LAN (Cabo)
 */

export type TipoConexaoTeste = "wifi" | "lan" | "desconhecido";
export type FrequenciaWifiTeste = "2.4ghz" | "5ghz" | "6ghz" | "nao_aplicavel";

export interface EntradaDiagnostico {
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  tipoConexao: TipoConexaoTeste;
  frequenciaWifi: FrequenciaWifiTeste;
}

export interface ResultadoDiagnostico {
  nivel: "excelente" | "bom" | "atencao" | "critico";
  veredito: string;
  resumo: string;
  recomendacoes: string[];
  gargaloProvavel: "nenhum" | "wifi_24ghz" | "fast_ethernet_100" | "latencia_alta" | "link_lento";
}

export class ConnectionDiagnosticService {
  public analisar(entrada: EntradaDiagnostico): ResultadoDiagnostico {
    const { downloadMbps, pingMs, jitterMs, tipoConexao, frequenciaWifi } = entrada;
    const recomendacoes: string[] = [];

    // 1. Cenário Wi-Fi 2.4 GHz com velocidade abaixo de 100 Mbps
    if (tipoConexao === "wifi" && frequenciaWifi === "2.4ghz" && downloadMbps < 110) {
      recomendacoes.push(
        "Troque para a rede Wi-Fi 5 GHz ou Wi-Fi 6G do seu roteador para liberar velocidades de 500MB a 900MB.",
        "Evite obstáculos (paredes de concreto, espelhos e micro-ondas) entre o roteador e o aparelho.",
        "Faça um segundo teste conectado via Cabo de Rede (LAN) para comparar e confirmar a entrega total da fibra."
      );
      return {
        nivel: "atencao",
        veredito: "Atenção: Limite característico de Wi-Fi 2.4 GHz detectado",
        resumo: `Sua medição em Wi-Fi 2.4 GHz registrou ${downloadMbps.toFixed(1)} Mbps. Essa frequência prioriza alcance, mas limita fisicamente a banda real. A fibra da Intervia provavelmente está entregando muito mais velocidade no cabo ou em 5 GHz/6G.`,
        recomendacoes,
        gargaloProvavel: "wifi_24ghz",
      };
    }

    // 2. Cenário LAN (Cabo) travado próximo de 90–100 Mbps (Fast Ethernet 100Mbps)
    if (tipoConexao === "lan" && downloadMbps >= 80 && downloadMbps <= 105) {
      recomendacoes.push(
        "Verifique se o cabo de rede possui 8 fios e certificação Cat5e ou Cat6.",
        "Confira nas configurações da placa de rede se a negociação está em 1.0 Gbps (Gigabit Ethernet) e não limitada a 100 Mbps (Fast Ethernet).",
        "Planos Fibra Ultra de 600MB a 900MB exigem porta LAN Gigabit (10/100/1000)."
      );
      return {
        nivel: "atencao",
        veredito: "Possível gargalo de porta/cabo Fast Ethernet (100 Mbps)",
        resumo: `O teste via Cabo (LAN) atingiu ${downloadMbps.toFixed(1)} Mbps — padrão típico de cabo Cat5 antigo ou placa de rede limitada a 100 Mbps. Se seu plano for de 500MB a 900MB, verifique o cabo Cat5e/Cat6.`,
        recomendacoes,
        gargaloProvavel: "fast_ethernet_100",
      };
    }

    // 3. Latência / Jitter elevados
    if (pingMs > 65 || jitterMs > 25) {
      recomendacoes.push(
        "Feche downloads, atualizações de jogos ou streamings 4K em outros dispositivos durante o teste.",
        tipoConexao === "wifi"
          ? "Para jogos online e videochamadas, prefira cabo de rede (LAN) ou Wi-Fi 5 GHz/6G próximo ao roteador."
          : "Reinicie a ONU/roteador por 30 segundos e repita o teste. Se persistir, acione nosso suporte técnico local."
      );
      return {
        nivel: "atencao",
        veredito: "Latência (Ping/Jitter) acima do ideal para jogos online",
        resumo: `Download de ${downloadMbps.toFixed(1)} Mbps com Ping de ${pingMs.toFixed(1)} ms e Jitter de ${jitterMs.toFixed(1)} ms. Nossa rede fibra em Barra do Garças opera em média próxima a 30 ms.`,
        recomendacoes,
        gargaloProvavel: "latencia_alta",
      };
    }

    // 4. Ultra velocidade excelente (300+ Mbps)
    if (downloadMbps >= 300) {
      recomendacoes.push(
        "Sua conexão está pronta para Streaming 4K simultâneo, InterviaTV + HBO Max, home office e jogos competitivos.",
        "Salve este resultado no comparativo local caso queira comparar com outros cômodos da casa."
      );
      return {
        nivel: "excelente",
        veredito: "Excelente para Streaming 4K, Home Office e Jogos Online",
        resumo: `Desempenho de ultra velocidade (${downloadMbps.toFixed(1)} Mbps de download e ${pingMs.toFixed(1)} ms de ping) com excelente estabilidade.`,
        recomendacoes,
        gargaloProvavel: "nenhum",
      };
    }

    // 5. Bom desempenho (50–299 Mbps)
    if (downloadMbps >= 50) {
      recomendacoes.push(
        tipoConexao === "wifi"
          ? "Ótima navegação! Para extrair 100% de planos 500MB–900MB, teste no Wi-Fi 5 GHz/6G ou no cabo Gigabit."
          : "Boa estabilidade via cabo. Se contratou plano superior a 500MB, feche aplicativos em segundo plano e teste novamente."
      );
      return {
        nivel: "bom",
        veredito: "Boa velocidade para streaming HD/4K e trabalho remoto",
        resumo: `Medição de ${downloadMbps.toFixed(1)} Mbps com ping de ${pingMs.toFixed(1)} ms.`,
        recomendacoes,
        gargaloProvavel: "nenhum",
      };
    }

    // 6. Abaixo de 50 Mbps
    recomendacoes.push(
      "Verifique se há outros dispositivos baixando arquivos pesados na mesma rede.",
      "Reinicie o roteador e a ONU (aguarde 30 segundos) e refaça o teste próximo ao equipamento ou via cabo.",
      "Caso a lentidão continue, clique no botão abaixo para enviar este diagnóstico completo ao suporte técnico Intervia."
    );
    return {
      nivel: "critico",
      veredito: "Velocidade abaixo do esperado — recomendamos diagnóstico técnico",
      resumo: `A medição registrou ${downloadMbps.toFixed(1)} Mbps de download. Se você possui plano Fibra Óptica, vale validar o cabo/Wi-Fi ou acionar nosso suporte técnico.`,
      recomendacoes,
      gargaloProvavel: "link_lento",
    };
  }
}

export const connectionDiagnosticService = new ConnectionDiagnosticService();
