"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";

interface ValoresServico {
  nome: string;
  slug: string;
  titulo: string;
  descricaoCurta: string;
  descricao: string;
  icone: string;
  imagem: string;
  ativo: boolean;
  ordem: number;
}

const vazios: ValoresServico = {
  nome: "",
  slug: "",
  titulo: "",
  descricaoCurta: "",
  descricao: "",
  icone: "",
  imagem: "",
  ativo: true,
  ordem: 0,
};

interface Props {
  id?: string;
}

export default function FormularioServico({ id }: Props) {
  return (
    <FormularioEntidade<ValoresServico>
      rota="servicos"
      titulo={id ? "Editar Serviço" : "Novo Serviço"}
      descricao={id ? "Atualize os dados do serviço." : "Cadastre um novo serviço."}
      acaoTexto={id ? "Salvar alterações" : "Criar serviço"}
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
              placeholder="Ex.: Desenvolvimento Web"
              required
            />
            <Campo
              rotulo="Slug"
              nome="slug"
              tipo="input"
              value={v.slug}
              onChange={(e) => a("slug", e.target.value)}
              placeholder="Deixe vazio para gerar automaticamente"
              dica="URL amigável do serviço."
            />
          </div>

          <Campo
            rotulo="Título"
            nome="titulo"
            tipo="input"
            value={v.titulo}
            onChange={(e) => a("titulo", e.target.value)}
            placeholder="Título exibido no card"
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Ícone"
              nome="icone"
              tipo="input"
              value={v.icone}
              onChange={(e) => a("icone", e.target.value)}
              placeholder="Ex.: icone-engrenagem ou nome do ícone"
            />
            <Campo
              rotulo="Imagem (URL)"
              nome="imagem"
              tipo="input"
              value={v.imagem}
              onChange={(e) => a("imagem", e.target.value)}
              placeholder="https://..."
            />
          </div>

          <Campo
            rotulo="Descrição curta"
            nome="descricaoCurta"
            tipo="textarea"
            value={v.descricaoCurta}
            onChange={(e) => a("descricaoCurta", e.target.value)}
            placeholder="Resumo exibido na listagem."
            rows={2}
          />

          <EditorTinyMCE
            rotulo="Descrição Completa do Serviço"
            valor={v.descricao}
            onChange={(novoHtml) => a("descricao", novoHtml)}
            placeholder="Descrição detalhada do serviço com formatação, tópicos, diferenciais e tabelas..."
            altura={450}
            obrigatorio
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
              rotulo="Serviço ativo"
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