"use client";

import { useCallback, useEffect, useState } from "react";
import { requisicaoApi, obterToken } from "@/lib/api";

export function useListaAdmin<T>(rota: string) {
  const [itens, setItens] = useState<T[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    const token = obterToken();
    if (!token) return;
    setCarregando(true);
    setErro("");

    const resposta = await requisicaoApi<T[]>(`/admin/${rota}`);
    if (resposta.sucesso) {
      setItens(resposta.dados);
    } else {
      setErro(resposta.erro?.mensagem || "Erro ao carregar dados.");
    }
    setCarregando(false);
  }, [rota]);

  const excluir = useCallback(
    async (id: number | string) => {
      const resposta = await requisicaoApi<null>(`/admin/${rota}/${id}`, { method: "DELETE" });
      if (resposta.sucesso) {
        await carregar();
        return null;
      }
      return resposta.erro?.mensagem || "Erro ao excluir registro.";
    },
    [rota, carregar]
  );

  useEffect(() => {
    carregar();
  }, [carregar]);

  return { itens, setItens, carregando, erro, carregar, excluir };
}