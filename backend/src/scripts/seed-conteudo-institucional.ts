import { garantirTabelaESeedLandingPages } from "../controladores/controlador-landing-pages";

async function executarSeedConteudoInstitucional() {
  console.log("Iniciando seed idempotente de conteúdo institucional e Landing Pages (PT-BR)...");
  await garantirTabelaESeedLandingPages();
  console.log("Tabela landing_pages e seed inicial verificados com sucesso.");
}

executarSeedConteudoInstitucional()
  .then(() => {
    console.log("Seed institucional concluído com sucesso!");
    process.exit(0);
  })
  .catch((erro) => {
    console.error("Erro ao executar seed institucional:", erro);
    process.exit(1);
  });
