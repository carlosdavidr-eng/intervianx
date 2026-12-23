"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";

interface ValoresProjeto {
  nome: string;
  slug: string;
  titulo: string;
  descricao: string;
  imagemPrincipal: string;
  cliente: string;
  url: string;
  tecnologias: string[];
  resultado: string;
  ativo: boolean;
  ordem: number;
}

const vazios: ValoresProjeto = {
  nome: "",
  slug: "",
  titulo: "",
  descricao: "",
  imagemPrincipal: "",
  cliente: "",
  url: "",
  tecnologias: [],
  resultado: "",
  ativo: true,
  ordem: 0,
};

interface Props {
  id?: string;
}

export default function FormularioProjeto({ id }: Props) {
  return (
    <FormularioEntidade<ValoresProjeto>
      rota="projetos"
      titulo={id ? "Editar Projeto" : "Novo Projeto"}
      descricao={id ? "Atualize os dados do projeto." : "Cadastre um novo case de sucesso."}
      acaoTexto={id ? "Salvar alterações" : "Criar projeto"}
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
              placeholder="Ex.: E-commerce Plus"
              required
            />
            <Campo
              rotulo="Slug"
              nome="slug"
              tipo="input"
              value={v.slug}
              onChange={(e) => a("slug", e.target.value)}
              placeholder="Deixe vazio para gerar automaticamente"
              dica="URL amigável do projeto."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Título"
              nome="titulo"
              tipo="input"
              value={v.titulo}
              onChange={(e) => a("titulo", e.target.value)}
              placeholder="Título exibido no card"
              required
            />
            <Campo
              rotulo="Cliente"
              nome="cliente"
              tipo="input"
              value={v.cliente}
              onChange={(e) => a("cliente", e.target.value)}
              placeholder="Ex.: Empresa XYZ"
            />
          </div>

          <Campo
            rotulo="Descrição"
            nome="descricao"
            tipo="textarea"
            value={v.descricao}
            onChange={(e) => a("descricao", e.target.value)}
            placeholder="Descreva o projeto e os resultados..."
            required
            rows={6}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Imagem principal (URL)"
              nome="imagemPrincipal"
              tipo="input"
              value={v.imagemPrincipal}
              onChange={(e) => a("imagemPrincipal", e.target.value)}
              placeholder="https://..."
            />
            <Campo
              rotulo="URL do projeto"
              nome="url"
              tipo="input"
              value={v.url}
              onChange={(e) => a("url", e.target.value)}
              placeholder="https://..."
            />
          </div>

          <Campo
            rotulo="Tecnologias"
            nome="tecnologias"
            tipo="input"
            value={v.tecnologias.join(", ")}
            onChange={(e) =>
              a(
                "tecnologias",
                e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
              )
            }
            placeholder="React, Next.js, Node.js"
            dica="Separe as tecnologias por vírgula."
          />

          <Campo
            rotulo="Resultado"
            nome="resultado"
            tipo="textarea"
            value={v.resultado}
            onChange={(e) => a("resultado", e.target.value)}
            placeholder="Métricas e resultados alcançados..."
            rows={3}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Ordem"
              nome="ordem"
              tipo="input"
              type="number"
              value={v.ordem}
              onChange={(e) => a("ordem", Number(e.target.value))}
              min={0}
            />
            <Alternar
              rotulo="Projeto ativo"
              dica="Se desativado, não será exibido publicamente."
              checked={v.ativo}
              onChange={(e) => a("ativo", e.target.checked)}
            />
          </div>
        </>
      )}
    />
  );
}