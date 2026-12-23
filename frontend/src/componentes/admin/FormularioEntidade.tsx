"use client";

import { useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import Formulario from "@/componentes/ui/form";
import Skeleton from "@/componentes/ui/skeleton";
import { requisicaoApi } from "@/lib/api";

interface FormularioEntidadeProps<T extends object> {
  rota: string;
  titulo: string;
  descricao?: string;
  acaoTexto: string;
  id?: string;
  valoresVazios: T;
  campos: (valores: T, aoAlterar: (campo: keyof T, valor: unknown) => void) => ReactNode;
}

export default function FormularioEntidade<T extends object>({
  rota,
  titulo,
  descricao,
  acaoTexto,
  id,
  valoresVazios,
  campos,
}: FormularioEntidadeProps<T>) {
  const router = useRouter();
  const editando = !!id;

  const [valores, setValores] = useState<T>(valoresVazios);
  const [carregando, setCarregando] = useState(editando);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!editando || !id) return;

    (async () => {
      const resposta = await requisicaoApi<T>(`/admin/${rota}/${id}`);
      if (resposta.sucesso) {
        setValores({ ...valoresVazios, ...resposta.dados });
      } else {
        setErro(resposta.erro?.mensagem || "Erro ao carregar dados.");
      }
      setCarregando(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, editando, rota]);

  const aoAlterar = (campo: keyof T, valor: unknown) => {
    setValores((v) => ({ ...v, [campo]: valor }));
  };

  const aoEnviar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setSalvando(true);
    setErro("");

    const resposta = await requisicaoApi<T>(editando ? `/admin/${rota}/${id}` : `/admin/${rota}`, {
      method: editando ? "PUT" : "POST",
      body: JSON.stringify(valores),
    });

    if (resposta.sucesso) {
      router.push(`/admin/${rota}`);
      router.refresh();
    } else {
      setErro(resposta.erro?.mensagem || "Erro ao salvar. Verifique os campos e tente novamente.");
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} largura="w-full" altura="h-12" />
        ))}
      </div>
    );
  }

  return (
    <Formulario
      titulo={titulo}
      descricao={descricao}
      acaoTexto={acaoTexto}
      aoCancelar={() => router.push(`/admin/${rota}`)}
      aoEnviar={aoEnviar}
      carregando={salvando}
      erro={erro}
    >
      {campos(valores, aoAlterar)}
    </Formulario>
  );
}