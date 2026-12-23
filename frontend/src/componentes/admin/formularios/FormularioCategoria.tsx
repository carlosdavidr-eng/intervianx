"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";

interface ValoresCategoria {
  nome: string;
  slug: string;
  descricao: string;
  ativo: boolean;
}

const vazios: ValoresCategoria = {
  nome: "",
  slug: "",
  descricao: "",
  ativo: true,
};

interface Props {
  id?: string;
}

export default function FormularioCategoria({ id }: Props) {
  return (
    <FormularioEntidade<ValoresCategoria>
      rota="categorias"
      titulo={id ? "Editar Categoria" : "Nova Categoria"}
      descricao={id ? "Atualize os dados da categoria." : "Crie uma nova categoria para o blog."}
      acaoTexto={id ? "Salvar alterações" : "Criar categoria"}
      id={id}
      valoresVazios={vazios}
      campos={(v, a) => (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Nome"
              nome="nome"
              tipo="input"
              value={v.nome}
              onChange={(e) => a("nome", e.target.value)}
              placeholder="Ex.: Desenvolvimento"
              required
            />
            <Campo
              rotulo="Slug"
              nome="slug"
              tipo="input"
              value={v.slug}
              onChange={(e) => a("slug", e.target.value)}
              placeholder="Deixe vazio para gerar automaticamente"
              dica="URL amigável da categoria."
            />
          </div>

          <Campo
            rotulo="Descrição"
            nome="descricao"
            tipo="textarea"
            value={v.descricao}
            onChange={(e) => a("descricao", e.target.value)}
            placeholder="Breve descrição da categoria."
            rows={3}
          />

          <Alternar
            rotulo="Categoria ativa"
            dica="Se desativada, não será exibida publicamente."
            checked={v.ativo}
            onChange={(e) => a("ativo", e.target.checked)}
          />
        </>
      )}
    />
  );
}