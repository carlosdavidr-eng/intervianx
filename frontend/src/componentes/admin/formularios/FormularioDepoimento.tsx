"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";

interface ValoresDepoimento {
  nome: string;
  cargo: string;
  empresa: string;
  foto: string;
  texto: string;
  avaliacao: number;
  destaque: boolean;
  ativo: boolean;
}

const vazios: ValoresDepoimento = {
  nome: "",
  cargo: "",
  empresa: "",
  foto: "/imagens/marca/intervia-principal-colorida.svg",
  texto: "",
  avaliacao: 5,
  destaque: true,
  ativo: true,
};

interface Props {
  id?: string;
}

export default function FormularioDepoimento({ id }: Props) {
  return (
    <FormularioEntidade<ValoresDepoimento>
      rota="depoimentos"
      titulo={id ? "Editar Depoimento" : "Novo Depoimento"}
      descricao={
        id
          ? "Atualize os dados da prova social exibida na Home e nas Landing Pages."
          : "Cadastre um novo depoimento de cliente ou parceiro estratégico."
      }
      acaoTexto={id ? "Salvar alterações" : "Cadastrar depoimento"}
      id={id}
      valoresVazios={vazios}
      campos={(v, a) => (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Campo
              rotulo="Nome do Cliente / Executivo"
              nome="nome"
              tipo="input"
              value={v.nome}
              onChange={(e) => a("nome", e.target.value)}
              placeholder="Ex.: Diretoria de Operações"
              required
            />
            <Campo
              rotulo="Cargo / Função"
              nome="cargo"
              tipo="input"
              value={v.cargo}
              onChange={(e) => a("cargo", e.target.value)}
              placeholder="Ex.: CTO / Head de Growth"
            />
            <Campo
              rotulo="Empresa / Organização"
              nome="empresa"
              tipo="input"
              value={v.empresa}
              onChange={(e) => a("empresa", e.target.value)}
              placeholder="Ex.: Grupo Empresarial Centro-Oeste"
            />
          </div>

          <Campo
            rotulo="Depoimento / Relato de Resultado"
            nome="texto"
            tipo="textarea"
            value={v.texto}
            onChange={(e) => a("texto", e.target.value)}
            placeholder="Descreva o impacto real gerado pela solução da Intervia..."
            rows={4}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Foto / Avatar ou Logo (URL ou caminho)"
              nome="foto"
              tipo="input"
              value={v.foto}
              onChange={(e) => a("foto", e.target.value)}
              placeholder="/imagens/marca/intervia-principal-colorida.svg ou https://..."
              dica="Aceita caminho relativo (/imagens/...) ou URL completa."
            />
            <Campo
              rotulo="Avaliação (Estrelas de 1 a 5)"
              nome="avaliacao"
              tipo="input"
              type="number"
              min={1}
              max={5}
              value={v.avaliacao}
              onChange={(e) => a("avaliacao", Math.max(1, Math.min(5, Number(e.target.value) || 5)))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <Alternar
              rotulo="Destaque na Home e Landing Pages"
              dica="Exibe este depoimento com prioridade nas seções de prova social."
              checked={v.destaque}
              onChange={(e) => a("destaque", e.target.checked)}
            />
            <Alternar
              rotulo="Depoimento Ativo"
              dica="Se desativado, ficará oculto nas páginas públicas."
              checked={v.ativo}
              onChange={(e) => a("ativo", e.target.checked)}
            />
          </div>
        </>
      )}
    />
  );
}

