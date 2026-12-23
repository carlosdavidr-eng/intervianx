"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";

interface ValoresPagina {
  titulo: string;
  slug: string;
  descricao: string;
  conteudo: string;
  imagemPrincipal: string;
  seoTitulo: string;
  seoDescricao: string;
  seoCanonical: string;
  ativo: boolean;
  ordem: number;
}

const vazios: ValoresPagina = {
  titulo: "",
  slug: "",
  descricao: "",
  conteudo: "",
  imagemPrincipal: "",
  seoTitulo: "",
  seoDescricao: "",
  seoCanonical: "",
  ativo: true,
  ordem: 0,
};

interface Props {
  id?: string;
}

export default function FormularioPagina({ id }: Props) {
  return (
    <FormularioEntidade<ValoresPagina>
      rota="paginas"
      titulo={id ? "Editar Página" : "Nova Página"}
      descricao={id ? "Atualize os dados da página." : "Crie uma nova página do site."}
      acaoTexto={id ? "Salvar alterações" : "Criar página"}
      id={id}
      valoresVazios={vazios}
      campos={(v, a) => (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Título"
              nome="titulo"
              tipo="input"
              value={v.titulo}
              onChange={(e) => a("titulo", e.target.value)}
              placeholder="Ex.: Sobre nós"
              required
            />
            <Campo
              rotulo="Slug"
              nome="slug"
              tipo="input"
              value={v.slug}
              onChange={(e) => a("slug", e.target.value)}
              placeholder="Deixe vazio para gerar automaticamente"
              dica="URL amigável da página."
            />
          </div>

          <Campo
            rotulo="Descrição"
            nome="descricao"
            tipo="textarea"
            value={v.descricao}
            onChange={(e) => a("descricao", e.target.value)}
            placeholder="Breve descrição exibida no resumo."
            rows={2}
          />

          <EditorTinyMCE
            rotulo="Conteúdo da Página"
            valor={v.conteudo}
            onChange={(novoHtml) => a("conteudo", novoHtml)}
            placeholder="Conteúdo completo da página (textos, tabelas, seções, imagens)..."
            altura={450}
            obrigatorio
          />

          <Campo
            rotulo="Imagem principal (URL)"
            nome="imagemPrincipal"
            tipo="input"
            value={v.imagemPrincipal}
            onChange={(e) => a("imagemPrincipal", e.target.value)}
            placeholder="https://..."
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
              rotulo="Página ativa"
              dica="Se desativada, não será exibida publicamente."
              checked={v.ativo}
              onChange={(e) => a("ativo", e.target.checked)}
            />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">SEO</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Campo
                rotulo="Título SEO"
                nome="seoTitulo"
                tipo="input"
                value={v.seoTitulo}
                onChange={(e) => a("seoTitulo", e.target.value)}
              />
              <Campo
                rotulo="Canonical (URL)"
                nome="seoCanonical"
                tipo="input"
                value={v.seoCanonical}
                onChange={(e) => a("seoCanonical", e.target.value)}
                placeholder="https://..."
              />
              <Campo
                rotulo="Descrição SEO"
                nome="seoDescricao"
                tipo="textarea"
                value={v.seoDescricao}
                onChange={(e) => a("seoDescricao", e.target.value)}
                rows={2}
              />
            </div>
          </div>
        </>
      )}
    />
  );
}