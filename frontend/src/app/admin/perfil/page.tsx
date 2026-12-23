"use client";

import { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import Botao from "@/componentes/ui/botao";
import Campo from "@/componentes/ui/campo";
import { requisicaoApi } from "@/lib/api";
import { IconeUsuario, IconeCadeado, IconeEscudo } from "@/componentes/ui/IconesModernos";

interface UsuarioPerfil {
  id: number;
  nome: string;
  email: string;
  avatar: string | null;
  cargo: string | null;
  bio: string | null;
  perfil: string;
  roleSlug?: string;
  roleNome?: string;
  exige2fa?: boolean;
  mfaAtivo?: boolean;
  ativo: boolean;
  ultimoLogin: string | null;
  dataCriacao: string;
}

interface DispositivoConfiavel {
  id: string;
  nomeDispositivo: string | null;
  ip: string | null;
  ultimoUsoEm: string;
  expiraEm: string;
  criadoEm: string;
}

interface IdentidadeSocial {
  id: string;
  provedor: "google" | "facebook";
  emailProvedor: string;
  nomeProvedor: string | null;
  avatarUrl: string | null;
  vinculadoEm: string;
  ultimoUsoEm: string | null;
}

interface StatusSegurancaMfa {
  mfaAtivo: boolean;
  ativadoEm: string | null;
  ultimoUsoEm: string | null;
  exige2faPorPerfil: boolean;
  codigosBackupRestantes: number;
  dispositivosConfiaveis: DispositivoConfiavel[];
  identidadesSociais: IdentidadeSocial[];
  provedoresDisponiveis?: { google: boolean; facebook: boolean };
}

interface DadosEnrollmentMfa {
  qrCodeDataUrl: string;
  segredoManual: string;
  otpauthUri: string;
}

export default function MeuPerfilAdmin() {
  const [usuario, setUsuario] = useState<UsuarioPerfil | null>(null);
  const [statusSeguranca, setStatusSeguranca] = useState<StatusSegurancaMfa | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [avisoGlobal, setAvisoGlobal] = useState("");
  const [erroGlobal, setErroGlobal] = useState("");

  // Estados de Alteração de Senha
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [msgSucessoSenha, setMsgSucessoSenha] = useState("");
  const [erroSenha, setErroSenha] = useState("");

  // Estados do Wizard 2FA (Google Authenticator)
  const [enrollment, setEnrollment] = useState<DadosEnrollmentMfa | null>(null);
  const [codigoAtivacao, setCodigoAtivacao] = useState("");
  const [processandoMfa, setProcessandoMfa] = useState(false);
  const [codigosBackupGerados, setCodigosBackupGerados] = useState<string[] | null>(null);
  const [copiadoSegredo, setCopiadoSegredo] = useState(false);
  const [copiadoBackups, setCopiadoBackups] = useState(false);

  // Estados Desativação / Regeneração 2FA
  const [mostrarDesativar, setMostrarDesativar] = useState(false);
  const [codigoDesativar, setCodigoDesativar] = useState("");
  const [senhaDesativar, setSenhaDesativar] = useState("");
  const [mostrarRegenerar, setMostrarRegenerar] = useState(false);
  const [codigoRegenerar, setCodigoRegenerar] = useState("");

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const [respMe, respMfa] = await Promise.all([
        requisicaoApi<UsuarioPerfil>("/admin/auth/me"),
        requisicaoApi<StatusSegurancaMfa>("/admin/auth/2fa/status"),
      ]);
      if (respMe.sucesso) setUsuario(respMe.dados);
      if (respMfa.sucesso) setStatusSeguranca(respMfa.dados);
    } catch (err) {
      console.error(err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const vinculado = params.get("oauth_vinculado");
      const erroOauth = params.get("oauth_erro");
      if (vinculado) {
        setAvisoGlobal(`Conta ${vinculado.toUpperCase()} vinculada com sucesso ao seu perfil administrativo!`);
      } else if (erroOauth) {
        setErroGlobal(decodeURIComponent(erroOauth));
      }
      if (window.location.search) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
    carregarTudo();
  }, [carregarTudo]);

  const calcularForcaSenha = (senha: string) => {
    if (!senha) return { score: 0, label: "", color: "" };
    let score = 0;
    if (senha.length >= 8) score++;
    if (/[A-Z]/.test(senha)) score++;
    if (/[a-z]/.test(senha)) score++;
    if (/[0-9]/.test(senha)) score++;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(senha)) score++;

    if (score <= 2) return { score, label: "Fraca", color: "bg-rose-500" };
    if (score <= 4) return { score, label: "Média", color: "bg-amber-500" };
    return { score, label: "Forte (Segura)", color: "bg-emerald-500" };
  };

  const forca = calcularForcaSenha(novaSenha);

  const handleAlterarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroSenha("");
    setMsgSucessoSenha("");

    if (!senhaAtual || !novaSenha || !confirmarNovaSenha) {
      setErroSenha("Preencha todos os campos de senha.");
      return;
    }
    if (novaSenha !== confirmarNovaSenha) {
      setErroSenha("A nova senha e a confirmação não coincidem.");
      return;
    }
    if (novaSenha.length < 8) {
      setErroSenha("A nova senha deve ter no mínimo 8 caracteres.");
      return;
    }

    setSalvandoSenha(true);
    try {
      const resp = await requisicaoApi<{ mensagem?: string }>("/admin/auth/alterar-senha", {
        method: "POST",
        body: JSON.stringify({ senhaAtual, novaSenha }),
      });

      if (resp.sucesso) {
        setMsgSucessoSenha(
          "Senha alterada com sucesso! Todas as outras sessões abertas foram desconectadas por segurança."
        );
        setSenhaAtual("");
        setNovaSenha("");
        setConfirmarNovaSenha("");
      } else {
        setErroSenha(resp.erro?.mensagem || "Não foi possível alterar a senha.");
      }
    } catch {
      setErroSenha("Erro ao processar alteração de senha.");
    } finally {
      setSalvandoSenha(false);
    }
  };

  // === AÇÕES 2FA (GOOGLE AUTHENTICATOR) ===
  const handleIniciarAtivacao2fa = async () => {
    setProcessandoMfa(true);
    setErroGlobal("");
    setAvisoGlobal("");
    setCodigosBackupGerados(null);

    try {
      const resp = await requisicaoApi<DadosEnrollmentMfa>("/admin/auth/2fa/iniciar-ativacao", {
        method: "POST",
      });
      if (resp.sucesso && resp.dados) {
        setEnrollment(resp.dados);
        setCodigoAtivacao("");
      } else {
        setErroGlobal(!resp.sucesso ? resp.erro?.mensagem || "Erro ao gerar QR Code 2FA." : "Erro ao gerar QR Code.");
      }
    } catch {
      setErroGlobal("Falha ao comunicar com o servidor para iniciar 2FA.");
    } finally {
      setProcessandoMfa(false);
    }
  };

  const handleConfirmarAtivacao2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    const codigoLimpo = codigoAtivacao.replace(/\D/g, "");
    if (codigoLimpo.length !== 6) {
      setErroGlobal("Digite os 6 dígitos exibidos no aplicativo Google Authenticator.");
      return;
    }

    setProcessandoMfa(true);
    setErroGlobal("");

    try {
      const resp = await requisicaoApi<{ codigosBackup: string[]; mensagem: string }>(
        "/admin/auth/2fa/confirmar-ativacao",
        {
          method: "POST",
          body: JSON.stringify({ codigo: codigoLimpo }),
        }
      );

      if (resp.sucesso && resp.dados) {
        setEnrollment(null);
        setCodigosBackupGerados(resp.dados.codigosBackup);
        setAvisoGlobal("Google Authenticator (2FA) ativado com sucesso! Guarde seus códigos de recuperação abaixo.");
        await carregarTudo();
      } else {
        setErroGlobal(!resp.sucesso ? resp.erro?.mensagem || "Código inválido." : "Código inválido.");
      }
    } catch {
      setErroGlobal("Falha ao confirmar ativação 2FA.");
    } finally {
      setProcessandoMfa(false);
    }
  };

  const handleRegenerarBackups = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessandoMfa(true);
    setErroGlobal("");

    try {
      const resp = await requisicaoApi<{ codigosBackup: string[] }>("/admin/auth/2fa/backup-codes/regenerar", {
        method: "POST",
        body: JSON.stringify({ codigoTotp: codigoRegenerar.replace(/\D/g, "") }),
      });

      if (resp.sucesso && resp.dados) {
        setCodigosBackupGerados(resp.dados.codigosBackup);
        setMostrarRegenerar(false);
        setCodigoRegenerar("");
        setAvisoGlobal("Novos códigos de recuperação gerados! Os códigos anteriores foram invalidados.");
        await carregarTudo();
      } else {
        setErroGlobal(!resp.sucesso ? resp.erro?.mensagem || "Não foi possível regenerar códigos." : "Erro.");
      }
    } catch {
      setErroGlobal("Falha ao regenerar códigos de recuperação.");
    } finally {
      setProcessandoMfa(false);
    }
  };

  const handleDesativar2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessandoMfa(true);
    setErroGlobal("");

    try {
      const resp = await requisicaoApi<{ mensagem: string }>("/admin/auth/2fa/desativar", {
        method: "POST",
        body: JSON.stringify({
          senhaAtual: senhaDesativar,
          codigoTotp: codigoDesativar.replace(/\D/g, ""),
        }),
      });

      if (resp.sucesso) {
        setMostrarDesativar(false);
        setCodigoDesativar("");
        setSenhaDesativar("");
        setAvisoGlobal("Autenticação em 2 fatores (2FA) desativada.");
        await carregarTudo();
      } else {
        setErroGlobal(!resp.sucesso ? resp.erro?.mensagem || "Não foi possível desativar 2FA." : "Erro.");
      }
    } catch {
      setErroGlobal("Falha ao desativar 2FA.");
    } finally {
      setProcessandoMfa(false);
    }
  };

  const handleRevogarDispositivo = async (id: string) => {
    try {
      const resp = await requisicaoApi<{ mensagem: string }>(`/admin/auth/2fa/dispositivos/${id}`, {
        method: "DELETE",
      });
      if (resp.sucesso) {
        setAvisoGlobal(id === "todos" ? "Todos os dispositivos confiáveis foram revogados." : "Dispositivo revogado.");
        await carregarTudo();
      }
    } catch {
      setErroGlobal("Erro ao revogar dispositivo confiável.");
    }
  };

  // === AÇÕES LOGIN SOCIAL (VINCULAR / DESVINCULAR) ===
  const handleVincularSocial = async (provedor: "google" | "facebook") => {
    setErroGlobal("");
    try {
      const resp = await requisicaoApi<{ urlAutorizacao: string }>(`/admin/auth/${provedor}/vincular`, {
        method: "POST",
      });
      if (resp.sucesso && resp.dados?.urlAutorizacao) {
        window.location.href = resp.dados.urlAutorizacao;
      } else {
        setErroGlobal(!resp.sucesso ? resp.erro?.mensagem || "Provedor indisponível." : "Erro ao vincular.");
      }
    } catch {
      setErroGlobal("Falha ao iniciar vinculação social.");
    }
  };

  const handleDesvincularSocial = async (provedor: "google" | "facebook") => {
    setErroGlobal("");
    try {
      const resp = await requisicaoApi<{ mensagem: string }>(`/admin/auth/${provedor}/desvincular`, {
        method: "DELETE",
      });
      if (resp.sucesso) {
        setAvisoGlobal(`Conta ${provedor.toUpperCase()} desvinculada com sucesso.`);
        await carregarTudo();
      } else {
        setErroGlobal(!resp.sucesso ? resp.erro?.mensagem || "Não foi possível desvincular." : "Erro.");
      }
    } catch {
      setErroGlobal("Erro ao desvincular conta social.");
    }
  };

  const copiarTexto = async (texto: string, tipo: "segredo" | "backups") => {
    try {
      await navigator.clipboard.writeText(texto);
      if (tipo === "segredo") {
        setCopiadoSegredo(true);
        setTimeout(() => setCopiadoSegredo(false), 2000);
      } else {
        setCopiadoBackups(true);
        setTimeout(() => setCopiadoBackups(false), 2000);
      }
    } catch {}
  };

  const baixarCodigosTxt = (codigos: string[]) => {
    const conteudo = [
      "INTERVIA SOLUCOES DE INFORMATICA LTDA — CÓDIGOS DE RECUPERAÇÃO 2FA (USO ÚNICO)",
      `Conta: ${usuario?.email || ""}`,
      `Gerado em: ${new Date().toLocaleString("pt-BR")}`,
      "------------------------------------------------------------",
      ...codigos.map((c, idx) => `${String(idx + 1).padStart(2, "0")}. ${c}`),
      "------------------------------------------------------------",
      "Guarde este arquivo em local seguro (cofre de senhas). Cada código só pode ser usado 1 vez.",
    ].join("\n");

    const blob = new Blob([conteudo], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `intervia-backup-codes-2fa-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rotuloPerfil = (u: UsuarioPerfil) => {
    if (u.roleNome) return u.roleNome;
    if (u.perfil === "admin") return "Super Admin";
    if (u.perfil === "gestor") return "Gestor Comercial";
    if (u.perfil === "editor") return "Editor de Conteúdo";
    return "Visualizador";
  };

  const identidadeGoogle = statusSeguranca?.identidadesSociais?.find((i) => i.provedor === "google");
  const identidadeFacebook = statusSeguranca?.identidadesSociais?.find((i) => i.provedor === "facebook");

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl">
        {/* Cabeçalho */}
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h1 className="text-base xl:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <IconeUsuario className="w-6 h-6 text-blue-500 dark:text-blue-400" />
            <span>Meu Perfil & Segurança</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Gerencie sua autenticação em 2 fatores (Google Authenticator), contas sociais vinculadas e senha de acesso.
          </p>
        </div>

        {avisoGlobal && (
          <div className="p-4 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-sm font-medium">
            {avisoGlobal}
          </div>
        )}

        {erroGlobal && (
          <div className="p-4 rounded-xl bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/30 text-sm font-medium">
            {erroGlobal}
          </div>
        )}

        {carregando ? (
          <div className="p-12 text-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
            Carregando perfil e configurações de segurança...
          </div>
        ) : (
          usuario && (
            <div className="space-y-6">
              {/* =============================================================== */}
              {/* SEÇÃO 1: AUTENTICAÇÃO EM 2 FATORES (GOOGLE AUTHENTICATOR TOTP)  */}
              {/* =============================================================== */}
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <IconeEscudo className="w-5 h-5 text-emerald-500" />
                      <span>Autenticação em 2 Fatores (Google Authenticator)</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Proteja sua conta administrativa exigindo um código dinâmico de 6 dígitos (TOTP RFC 6238) a cada login.
                    </p>
                  </div>

                  <div>
                    {statusSeguranca?.mfaAtivo ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        2FA ATIVO
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        2FA DESATIVADO
                      </span>
                    )}
                  </div>
                </div>

                {/* Exibição única dos Códigos de Recuperação recém-gerados */}
                {codigosBackupGerados && (
                  <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300">
                        Guarde seus 10 Códigos de Recuperação (exibidos apenas esta vez!)
                      </h3>
                      <p className="text-xs text-amber-700/90 dark:text-amber-200/80 mt-0.5">
                        Caso perca o celular com o Google Authenticator, você poderá usar um destes códigos de uso único para recuperar o acesso.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {codigosBackupGerados.map((code) => (
                        <div
                          key={code}
                          className="px-3 py-2 rounded-lg bg-slate-950 text-emerald-300 font-mono text-xs sm:text-sm text-center border border-white/10 select-all"
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => copiarTexto(codigosBackupGerados.join("\n"), "backups")}
                        className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white/10 hover:bg-slate-800 text-white text-xs font-semibold transition"
                      >
                        {copiadoBackups ? "✓ Copiados!" : "Copiar Todos"}
                      </button>
                      <button
                        type="button"
                        onClick={() => baixarCodigosTxt(codigosBackupGerados)}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                      >
                        Baixar arquivo .TXT
                      </button>
                    </div>
                  </div>
                )}

                {/* Caso 2FA NÃO esteja ativo e não iniciou wizard */}
                {!statusSeguranca?.mfaAtivo && !enrollment && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      Escaneie um <strong>QR Code gerado localmente</strong> no seu aplicativo <strong>Google Authenticator</strong> (Android/iOS) e valide com o primeiro código de 6 dígitos.
                    </div>
                    <Botao
                      type="button"
                      variante="primario"
                      carregando={processandoMfa}
                      onClick={handleIniciarAtivacao2fa}
                      className="shrink-0"
                    >
                      Ativar Google Authenticator (2FA)
                    </Botao>
                  </div>
                )}

                {/* Wizard de Ativação: QR Code + Chave Manual + Confirmação 6 dígitos */}
                {enrollment && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#09090B] border border-emerald-500/30 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="flex flex-col items-center text-center space-y-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Passo 1: Escaneie o QR Code
                      </span>
                      <div className="p-3 bg-white rounded-2xl shadow-lg border border-slate-200">
                        <img
                          src={enrollment.qrCodeDataUrl}
                          alt="QR Code Google Authenticator Intervia"
                          width={220}
                          height={220}
                          className="w-52 h-52 object-contain"
                        />
                      </div>
                      <div className="w-full max-w-xs space-y-1.5">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ou digite a chave manual (Base32) no aplicativo:
                        </p>
                        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          <code className="text-xs font-mono text-slate-800 dark:text-emerald-300 break-all flex-1">
                            {enrollment.segredoManual}
                          </code>
                          <button
                            type="button"
                            onClick={() => copiarTexto(enrollment.segredoManual, "segredo")}
                            className="px-2 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 shrink-0"
                          >
                            {copiadoSegredo ? "Copiado!" : "Copiar"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handleConfirmarAtivacao2fa} className="space-y-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          Passo 2: Confirme o Código
                        </span>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                          Digite os 6 dígitos gerados no Google Authenticator
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Após confirmar, geraremos seus 10 códigos de recuperação de emergência.
                        </p>
                      </div>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={codigoAtivacao}
                        onChange={(e) => setCodigoAtivacao(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className="w-full h-14 text-center text-lg xl:text-[22px] tracking-[0.45em] font-mono font-bold rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 text-slate-900 dark:text-white outline-none"
                        required
                      />

                      <div className="flex flex-wrap gap-2">
                        <Botao type="submit" variante="primario" carregando={processandoMfa} className="flex-1">
                          {processandoMfa ? "Validando..." : "Confirmar e Ativar 2FA"}
                        </Botao>
                        <button
                          type="button"
                          onClick={() => setEnrollment(null)}
                          className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Painel de Gestão quando 2FA está ATIVO */}
                {statusSeguranca?.mfaAtivo && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500">Ativado em</div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                          {statusSeguranca.ativadoEm
                            ? new Date(statusSeguranca.ativadoEm).toLocaleDateString("pt-BR")
                            : "Ativo"}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500">Códigos de Backup Restantes</div>
                        <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {statusSeguranca.codigosBackupRestantes} de 10 disponíveis
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500">Dispositivos Confiáveis</div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                          {statusSeguranca.dispositivosConfiaveis?.length || 0} navegador(es)
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMostrarRegenerar((v) => !v);
                          setMostrarDesativar(false);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-semibold transition"
                      >
                        Regenerar Códigos de Backup
                      </button>

                      {!statusSeguranca.exige2faPorPerfil && (
                        <button
                          type="button"
                          onClick={() => {
                            setMostrarDesativar((v) => !v);
                            setMostrarRegenerar(false);
                          }}
                          className="px-3.5 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-500/30 text-xs font-semibold transition"
                        >
                          Desativar 2FA
                        </button>
                      )}
                    </div>

                    {mostrarRegenerar && (
                      <form
                        onSubmit={handleRegenerarBackups}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-blue-500/30 flex flex-col sm:flex-row gap-3 items-end"
                      >
                        <div className="flex-1 w-full">
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Código atual do Google Authenticator (6 dígitos)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={codigoRegenerar}
                            onChange={(e) => setCodigoRegenerar(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="123456"
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-sm"
                            required
                          />
                        </div>
                        <Botao type="submit" variante="primario" carregando={processandoMfa}>
                          Gerar Novos Códigos
                        </Botao>
                      </form>
                    )}

                    {mostrarDesativar && (
                      <form
                        onSubmit={handleDesativar2fa}
                        className="p-4 rounded-xl bg-red-500/5 border border-red-500/30 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                      >
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Sua Senha Atual
                          </label>
                          <input
                            type="password"
                            value={senhaDesativar}
                            onChange={(e) => setSenhaDesativar(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Código 2FA (6 dígitos)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={codigoDesativar}
                            onChange={(e) => setCodigoDesativar(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-sm"
                            required
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={processandoMfa}
                          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
                        >
                          Confirmar Desativação
                        </button>
                      </form>
                    )}

                    {/* Lista de Dispositivos Confiáveis (30 dias) */}
                    {statusSeguranca.dispositivosConfiaveis?.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Navegadores Confiáveis (30 dias)
                          </h3>
                          <button
                            type="button"
                            onClick={() => handleRevogarDispositivo("todos")}
                            className="text-xs text-red-500 hover:underline"
                          >
                            Revogar todos
                          </button>
                        </div>
                        <div className="space-y-2">
                          {statusSeguranca.dispositivosConfiaveis.map((disp) => (
                            <div
                              key={disp.id}
                              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-slate-800 dark:text-slate-200">
                                  {disp.nomeDispositivo || "Navegador Confiável"}
                                </div>
                                <div className="text-slate-500">
                                  IP: {disp.ip || "-"} • Expira em{" "}
                                  {new Date(disp.expiraEm).toLocaleDateString("pt-BR")}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRevogarDispositivo(disp.id)}
                                className="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 font-medium"
                              >
                                Revogar
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* =============================================================== */}
              {/* SEÇÃO 2: CONTAS SOCIAIS VINCULADAS (GOOGLE & FACEBOOK)          */}
              {/* =============================================================== */}
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Login Social Vinculado (Google & Facebook)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Vincule sua conta Google ou Facebook para entrar rapidamente no `/admin` mantendo a proteção do 2FA.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Google */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">Google OAuth 2.0</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {identidadeGoogle ? identidadeGoogle.emailProvedor : "Não vinculado"}
                        </div>
                      </div>
                    </div>

                    {identidadeGoogle ? (
                      <button
                        type="button"
                        onClick={() => handleDesvincularSocial("google")}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                      >
                        Desvincular
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleVincularSocial("google")}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Vincular Google
                      </button>
                    )}
                  </div>

                  {/* Facebook */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">Facebook Login</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {identidadeFacebook
                            ? identidadeFacebook.emailProvedor
                            : statusSeguranca?.provedoresDisponiveis?.facebook === false
                            ? "Aguardando App Secret no servidor"
                            : "Não vinculado"}
                        </div>
                      </div>
                    </div>

                    {identidadeFacebook ? (
                      <button
                        type="button"
                        onClick={() => handleDesvincularSocial("facebook")}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                      >
                        Desvincular
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={statusSeguranca?.provedoresDisponiveis?.facebook === false}
                        onClick={() => handleVincularSocial("facebook")}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-40 text-white"
                      >
                        Vincular Facebook
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* =============================================================== */}
              {/* SEÇÃO 3: INFORMAÇÕES DA CONTA + ALTERAÇÃO DE SENHA              */}
              {/* =============================================================== */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl md:col-span-1 space-y-4 text-center shadow-sm">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-lg xl:text-[22px] flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20 border-2 border-slate-200 dark:border-slate-700">
                    {usuario.nome.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">{usuario.nome}</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs">{usuario.email}</p>
                    <div className="mt-2">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-800 dark:text-blue-300 border border-blue-500/30 inline-block">
                        {rotuloPerfil(usuario)}
                      </span>
                    </div>
                  </div>

                  <hr className="border-slate-200 dark:border-slate-800" />

                  <div className="text-left text-xs space-y-2 text-slate-500 dark:text-slate-400">
                    <div>
                      <strong className="text-slate-700 dark:text-slate-300">Cargo:</strong> {usuario.cargo || "Não informado"}
                    </div>
                    <div>
                      <strong className="text-slate-700 dark:text-slate-300">Criado em:</strong>{" "}
                      {new Date(usuario.dataCriacao).toLocaleDateString("pt-BR")}
                    </div>
                    <div>
                      <strong className="text-slate-700 dark:text-slate-300">Último Acesso:</strong>{" "}
                      {usuario.ultimoLogin ? new Date(usuario.ultimoLogin).toLocaleString("pt-BR") : "Sessão Atual"}
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl md:col-span-2 shadow-sm">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                    <IconeCadeado className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                    <span>Alteração de Senha Segura</span>
                  </h2>

                  {msgSucessoSenha && (
                    <div className="p-4 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-xs sm:text-sm font-medium mb-4">
                      {msgSucessoSenha}
                    </div>
                  )}

                  {erroSenha && (
                    <div className="p-4 rounded-xl bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/30 text-xs sm:text-sm font-medium mb-4">
                      {erroSenha}
                    </div>
                  )}

                  <form onSubmit={handleAlterarSenha} className="space-y-4">
                    <Campo
                      rotulo="Senha Atual"
                      nome="senhaAtual"
                      tipo="input"
                      type="password"
                      value={senhaAtual}
                      onChange={(e) => setSenhaAtual(e.target.value)}
                      placeholder="Digite sua senha atual"
                      required
                    />

                    <div>
                      <Campo
                        rotulo="Nova Senha"
                        nome="novaSenha"
                        tipo="input"
                        type="password"
                        value={novaSenha}
                        onChange={(e) => setNovaSenha(e.target.value)}
                        placeholder="Mínimo de 8 caracteres com maiúscula, minúscula, número e símbolo"
                        required
                      />
                      {novaSenha && (
                        <div className="mt-1.5 space-y-1">
                          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>Força:</span>
                            <span className="font-semibold">{forca.label}</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${forca.color} transition-all duration-300`}
                              style={{ width: `${(forca.score / 5) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <Campo
                      rotulo="Confirmar Nova Senha"
                      nome="confirmarNovaSenha"
                      tipo="input"
                      type="password"
                      value={confirmarNovaSenha}
                      onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                      placeholder="Repita exatamente a nova senha"
                      required
                    />

                    <div className="pt-2">
                      <Botao type="submit" variante="primario" carregando={salvandoSenha} className="w-full sm:w-auto">
                        {salvandoSenha ? "Alterando Senha..." : "Atualizar Senha"}
                      </Botao>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </AdminLayout>
  );
}
