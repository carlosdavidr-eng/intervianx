"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";

interface ValoresUsuario {
  nome: string;
  email: string;
  senha: string;
  cargo: string;
  perfil: "admin" | "editor" | "usuario";
  ativo: boolean;
}

const vazios: ValoresUsuario = {
  nome: "",
  email: "",
  senha: "",
  cargo: "",
  perfil: "editor",
  ativo: true,
};

interface Props {
  id?: string;
}

export default function FormularioUsuario({ id }: Props) {
  return (
    <FormularioEntidade<ValoresUsuario>
      rota="usuarios"
      titulo={id ? "Editar Usuário" : "Novo Usuário"}
      descricao={id ? "Atualize os dados do usuário." : "Crie um novo usuário do painel."}
      acaoTexto={id ? "Salvar alterações" : "Criar usuário"}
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
              placeholder="Nome completo"
              required
            />
            <Campo
              rotulo="Email"
              nome="email"
              tipo="input"
              type="email"
              value={v.email}
              onChange={(e) => a("email", e.target.value)}
              placeholder="email@exemplo.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo={id ? "Nova senha (opcional)" : "Senha"}
              nome="senha"
              tipo="input"
              type="password"
              value={v.senha}
              onChange={(e) => a("senha", e.target.value)}
              placeholder={id ? "Deixe vazio para manter" : "Mínimo de 6 caracteres"}
              required={!id}
              minLength={6}
              autoComplete="new-password"
            />
            <Campo
              rotulo="Cargo"
              nome="cargo"
              tipo="input"
              value={v.cargo}
              onChange={(e) => a("cargo", e.target.value)}
              placeholder="Ex.: CEO, Desenvolvedor"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Perfil"
              nome="perfil"
              tipo="select"
              value={v.perfil}
              onChange={(e) => a("perfil", e.target.value)}
              opcoes={[
                { valor: "admin", rotulo: "Administrador" },
                { valor: "editor", rotulo: "Editor" },
                { valor: "usuario", rotulo: "Usuário" },
              ]}
            />
            <div className="flex items-end pb-1">
              <Alternar
                rotulo="Usuário ativo"
                dica="Se desativado, não poderá acessar o painel."
                checked={v.ativo}
                onChange={(e) => a("ativo", e.target.checked)}
              />
            </div>
          </div>
        </>
      )}
    />
  );
}