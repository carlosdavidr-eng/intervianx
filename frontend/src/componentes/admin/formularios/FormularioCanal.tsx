"use client";

import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";

interface ValoresCanal {
  nome: string;
  tipo: string;
  linkOuNumero: string;
  mensagemBoasVindas: string;
  icone: string;
  ativo: boolean;
  ordem: number;
}

const vazios: ValoresCanal = {
  nome: "",
  tipo: "whatsapp",
  linkOuNumero: "",
  mensagemBoasVindas: "",
  icone: "",
  ativo: true,
  ordem: 0,
};

interface Props {
  id?: string;
}

export default function FormularioCanal({ id }: Props) {
  return (
    <FormularioEntidade<ValoresCanal>
      rota="canais"
      titulo={id ? "Editar Canal de Atendimento" : "Novo Canal de Atendimento"}
      descricao={id ? "Atualize os dados do canal de atendimento." : "Cadastre um novo canal para exibição no site."}
      acaoTexto={id ? "Salvar alterações" : "Criar canal"}
      id={id}
      valoresVazios={vazios}
      campos={(v, a) => (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Nome do Canal"
              nome="nome"
              tipo="input"
              value={v.nome}
              onChange={(e) => a("nome", e.target.value)}
              placeholder="Ex.: WhatsApp Comercial"
              required
            />

            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Tipo do Canal <span className="text-red-400">*</span>
              </label>
              <select
                value={v.tipo}
                onChange={(e) => a("tipo", e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-ink-800/80 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                required
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="telegram">Telegram</option>
                <option value="outro">Outro</option>
              </select>
              <p className="text-xs text-ink-300 mt-1">Define a cor, o ícone e o comportamento do botão.</p>
            </div>
          </div>

          <Campo
            rotulo="Link ou Número"
            nome="linkOuNumero"
            tipo="input"
            value={v.linkOuNumero}
            onChange={(e) => a("linkOuNumero", e.target.value)}
            placeholder={
              v.tipo === "whatsapp"
                ? "Ex.: 5566984130316 (Número com DDD e DDI)"
                : v.tipo === "instagram"
                ? "Ex.: intervia ou https://www.instagram.com/intervianet/"
                : v.tipo === "telegram"
                ? "Ex.: intervia ou https://t.me/intervia"
                : "Ex.: https://..."
            }
            dica={
              v.tipo === "whatsapp"
                ? "Informe apenas os dígitos do número (ex: 5566984130316) ou link curto de WhatsApp."
                : "Informe o nome de usuário ou o link completo do perfil."
            }
            required
          />

          <Campo
            rotulo="Mensagem de Boas-Vindas (opcional)"
            nome="mensagemBoasVindas"
            tipo="textarea"
            value={v.mensagemBoasVindas || ""}
            onChange={(e) => a("mensagemBoasVindas", e.target.value)}
            placeholder="Ex.: Olá! Gostaria de mais informações sobre os serviços da Intervia."
            dica="Para o WhatsApp, esta mensagem será preenchida automaticamente na conversa do usuário ao clicar."
            rows={3}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Campo
              rotulo="Ordem de Exibição"
              nome="ordem"
              tipo="input"
              type="number"
              value={v.ordem}
              onChange={(e) => a("ordem", Number(e.target.value))}
              min={0}
            />
            <Alternar
              rotulo="Canal ativo"
              dica="Se desativado, o botão não será exibido para os visitantes."
              checked={v.ativo}
              onChange={(e) => a("ativo", e.target.checked)}
            />
          </div>
        </>
      )}
    />
  );
}
