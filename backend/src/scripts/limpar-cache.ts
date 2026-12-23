import fs from "fs";
import path from "path";

async function limparCacheLocalEServidor() {
  console.log("🧹 Iniciando limpeza de caches do sistema...");

  // 1. Limpar cache de compilação Next.js (.next/cache)
  const caminhoCacheFrontend = path.join(__dirname, "../../../frontend/.next/cache");
  try {
    if (fs.existsSync(caminhoCacheFrontend)) {
      fs.rmSync(caminhoCacheFrontend, { recursive: true, force: true });
      console.log("✅ Cache do Frontend Next.js (.next/cache) excluído com sucesso.");
    } else {
      console.log("ℹ️ Diretório de cache do Next.js (.next/cache) não continha arquivos residuais.");
    }
  } catch (err: any) {
    console.warn(`⚠️ Aviso ao limpar cache do frontend: ${err.message}`);
  }

  // 2. Chamar endpoint de revalidação de rotas no Frontend se estiver online
  const urlFrontend = process.env.URL_FRONTEND || "http://localhost:3000";
  try {
    const res = await fetch(`${urlFrontend}/api/revalidar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.SEGREDO_JWT || ""}`,
      },
      body: JSON.stringify({ caminho: "tudo" }),
    });

    if (res.ok) {
      const dados = await res.json();
      console.log("✅ Revalidação on-demand do Next.js disparada com sucesso:", dados);
    } else {
      console.log(`ℹ️ Servidor frontend não respondeu com 200 (Status: ${res.status}). O cache será renovado na próxima inicialização.`);
    }
  } catch (e: any) {
    console.log(`ℹ️ Frontend offline durante o script: ${e.message}`);
  }

  console.log("🎉 Limpeza de cache concluída com sucesso!");
}

limparCacheLocalEServidor();
