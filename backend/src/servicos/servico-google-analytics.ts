import { servicoGa4Dados } from "./google-analytics/servico-ga4-dados";

export const servicoGoogleAnalytics = {
  async testarConexao() {
    return servicoGa4Dados.testarConexao();
  },

  async obterMetricas(dias: number = 30) {
    return servicoGa4Dados.obterMetricasGerais(dias);
  },

  limparCache(): void {
    servicoGa4Dados.limparCache();
  },
};
