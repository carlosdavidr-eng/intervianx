"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Botao from "../../componentes/ui/botao";
import Campo from "../../componentes/ui/campo";
import Modal from "../../componentes/ui/modal";
import { requisicaoApi, obterUrlApi } from "@/lib/api";

interface DadosLoginResposta {
  requer2fa?: boolean;
  desafioMfaToken?: string;
  provedor?: string;
  token?: string;
  tokenAtualizacao?: string;
  usuario?: {
    id: number;
    nome: string;
    email: string;
    perfil?: string;
    roleSlug?: string;
    roleNome?: string;
    mfaAtivo?: boolean;
    exige2fa?: boolean;
  };
}

interface OpcaoEmailMascarado {
  id: string;
  mascara: string;
}

interface DadosInicioRecuperacao {
  desafioToken: string;
  opcoes: OpcaoEmailMascarado[];
  expiraEmSegundos: number;
}

interface ProvedoresDisponiveis {
  google: boolean;
  facebook: boolean;
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [carregando, setCarregando] = useState(false);

  // Provedores OAuth ativos no servidor
  const [provedores, setProvedores] = useState<ProvedoresDisponiveis>({
    google: true,
    facebook: false,
  });

  // Etapa 2FA (Google Authenticator / Backup Code)
  const [etapaMfa, setEtapaMfa] = useState(false);
  const [desafioMfaToken, setDesafioMfaToken] = useState("");
  const [digitosOtp, setDigitosOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [usarBackupCode, setUsarBackupCode] = useState(false);
  const [codigoBackup, setCodigoBackup] = useState("");
  const [lembrarDispositivo, setLembrarDispositivo] = useState(false);
  const [validandoMfa, setValidandoMfa] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Modal Recuperação de Senha (E-mail Mascarado + Decoys Anti-Enumeração)
  const [modalEsqueciAberto, setModalEsqueciAberto] = useState(false);
  const [etapaRecuperacao, setEtapaRecuperacao] = useState<"identificar" | "escolher" | "concluido">("identificar");
  const [identificadorRecuperacao, setIdentificadorRecuperacao] = useState("");
  const [honeypotWebsite, setHoneypotWebsite] = useState("");
  const [desafioRecuperacaoToken, setDesafioRecuperacaoToken] = useState("");
  const [opcoesMascaradas, setOpcoesMascaradas] = useState<OpcaoEmailMascarado[]>([]);
  const [opcaoSelecionadaId, setOpcaoSelecionadaId] = useState("");
  const [carregandoRecuperacao, setCarregandoRecuperacao] = useState(false);
  const [msgRecuperacao, setMsgRecuperacao] = useState("");
  const [erroRecuperacao, setErroRecuperacao] = useState("");
  const router = useRouter();

  const finalizarSessaoAutenticada = useCallback((dados: DadosLoginResposta) => {
    if (!dados.token || !dados.tokenAtualizacao) return;
    localStorage.setItem("token", dados.token);
    localStorage.setItem("tokenAtualizacao", dados.tokenAtualizacao);
    localStorage.setItem("ultimoAcessoAdmin", Date.now().toString());
    if (dados.usuario?.roleSlug) {
      localStorage.setItem("adminRoleSlug", dados.usuario.roleSlug);
    }
    router.push("/admin/dashboard");
  }, [router]);

  const executarLogin = useCallback(
    async (emailParaLogin: string, senhaParaLogin: string) => {
      const emailLimpo = emailParaLogin.trim();
      const senhaLimpa = senhaParaLogin.trim();

      if (!emailLimpo || !senhaLimpa) {
        setErro("Por favor, preencha o e-mail e a senha.");
        return;
      }

      setCarregando(true);
      setErro("");
      setAviso("");

      try {
        const resposta = await requisicaoApi<DadosLoginResposta>("/admin/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: emailLimpo, senha: senhaLimpa }),
        });

        if (resposta.sucesso) {
          if (resposta.dados.requer2fa && resposta.dados.desafioMfaToken) {
            setDesafioMfaToken(resposta.dados.desafioMfaToken);
            setEtapaMfa(true);
            setDigitosOtp(["", "", "", "", "", ""]);
            setCodigoBackup("");
            setUsarBackupCode(false);
            setTimeout(() => otpRefs.current[0]?.focus(), 80);
          } else {
            finalizarSessaoAutenticada(resposta.dados);
          }
        } else {
          setErro(resposta.erro?.mensagem || "Erro ao fazer login. Verifique suas credenciais.");
        }
      } catch (err) {
        console.error("Erro ao realizar login:", err);
        setErro("Erro de comunicação com o servidor. Tente novamente.");
      } finally {
        setCarregando(false);
      }
    },
    [finalizarSessaoAutenticada]
  );

  // Verificar código 2FA (TOTP 6 dígitos ou Backup Code)
  const handleVerificarMfa = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const codigoFinal = usarBackupCode ? codigoBackup.trim() : digitosOtp.join("");

    if (!usarBackupCode && codigoFinal.length !== 6) {
      setErro("Informe os 6 dígitos do Google Authenticator.");
      return;
    }
    if (usarBackupCode && codigoFinal.length < 8) {
      setErro("Informe um código de recuperação válido (ex.: XXXX-XXXX).");
      return;
    }

    setValidandoMfa(true);
    setErro("");

    try {
      const resposta = await requisicaoApi<DadosLoginResposta>("/admin/auth/2fa/verificar", {
        method: "POST",
        body: JSON.stringify({
          desafioMfaToken,
          codigo: codigoFinal,
          usarBackupCode,
          lembrarDispositivo,
        }),
      });

      if (resposta.sucesso) {
        finalizarSessaoAutenticada(resposta.dados);
      } else {
        setErro(resposta.erro?.mensagem || "Código inválido ou expirado. Tente novamente.");
        if (!usarBackupCode) {
          setDigitosOtp(["", "", "", "", "", ""]);
          setTimeout(() => otpRefs.current[0]?.focus(), 50);
        }
      }
    } catch {
      setErro("Falha de comunicação ao validar o código 2FA.");
    } finally {
      setValidandoMfa(false);
    }
  };

  // Manipulação fluida dos 6 campos OTP
  const handleOtpChange = (index: number, valor: string) => {
    const apenasDigitos = valor.replace(/\D/g, "");
    if (!apenasDigitos) {
      const novo = [...digitosOtp];
      novo[index] = "";
      setDigitosOtp(novo);
      return;
    }

    if (apenasDigitos.length > 1) {
      const fatia = apenasDigitos.slice(0, 6).split("");
      const novo = ["", "", "", "", "", ""];
      fatia.forEach((d, i) => {
        novo[i] = d;
      });
      setDigitosOtp(novo);
      const prox = Math.min(fatia.length, 5);
      otpRefs.current[prox]?.focus();
      return;
    }

    const novo = [...digitosOtp];
    novo[index] = apenasDigitos[0];
    setDigitosOtp(novo);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digitosOtp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // Etapa 1 da Recuperação Segura: obter 4 e-mails mascarados (1 real + 3 decoys)
  const handleIniciarRecuperacao = async (e: React.FormEvent) => {
    e.preventDefault();
    const idLimpo = identificadorRecuperacao.trim();
    if (!idLimpo) {
      setErroRecuperacao("Informe seu e-mail ou nome de usuário cadastrado.");
      return;
    }

    setCarregandoRecuperacao(true);
    setErroRecuperacao("");
    setMsgRecuperacao("");

    try {
      const resp = await requisicaoApi<DadosInicioRecuperacao>("/admin/auth/recuperacao/iniciar", {
        method: "POST",
        body: JSON.stringify({
          identificador: idLimpo,
          website: honeypotWebsite,
        }),
      });

      if (resp.sucesso && resp.dados?.opcoes?.length) {
        setDesafioRecuperacaoToken(resp.dados.desafioToken);
        setOpcoesMascaradas(resp.dados.opcoes);
        setOpcaoSelecionadaId("");
        setEtapaRecuperacao("escolher");
      } else {
        setErroRecuperacao(
          !resp.sucesso ? resp.erro?.mensagem || "Não foi possível iniciar a recuperação." : "Tente novamente."
        );
      }
    } catch {
      setErroRecuperacao("Falha de conexão ao iniciar recuperação.");
    } finally {
      setCarregandoRecuperacao(false);
    }
  };

  // Etapa 2 da Recuperação Segura: confirmar o e-mail mascarado correto
  const handleConfirmarRecuperacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opcaoSelecionadaId) {
      setErroRecuperacao("Selecione qual dos e-mails abaixo corresponde à sua conta.");
      return;
    }

    setCarregandoRecuperacao(true);
    setErroRecuperacao("");

    try {
      const resp = await requisicaoApi<{ mensagem: string }>("/admin/auth/recuperacao/confirmar", {
        method: "POST",
        body: JSON.stringify({
          desafioToken: desafioRecuperacaoToken,
          opcaoId: opcaoSelecionadaId,
        }),
      });

      if (resp.sucesso) {
        setMsgRecuperacao(
          resp.dados?.mensagem ||
            "Se a conta e o e-mail selecionado estiverem corretos, enviamos um link seguro de redefinição. Verifique sua caixa de entrada e spam."
        );
        setEtapaRecuperacao("concluido");
      } else {
        setErroRecuperacao(resp.erro?.mensagem || "Não foi possível validar sua escolha.");
      }
    } catch {
      setErroRecuperacao("Falha de conexão ao confirmar recuperação.");
    } finally {
      setCarregandoRecuperacao(false);
    }
  };

  const abrirModalRecuperacao = () => {
    setModalEsqueciAberto(true);
    setEtapaRecuperacao("identificar");
    setIdentificadorRecuperacao(email);
    setHoneypotWebsite("");
    setOpcoesMascaradas([]);
    setOpcaoSelecionadaId("");
    setMsgRecuperacao("");
    setErroRecuperacao("");
  };

  const iniciarLoginSocial = (provedor: "google" | "facebook") => {
    const baseUrl = obterUrlApi();
    // Redirecionamento para o endpoint OAuth do backend (URL absoluta potencialmente em outro domínio)
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `${baseUrl}/admin/auth/${provedor}/iniciar`;
  };

  // Efeito inicial: detectar retorno OAuth (?oauth_code= / ?oauth_erro=), carregar provedores e checar sessão
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const oauthCode = params.get("oauth_code");
    const oauthErro = params.get("oauth_erro");

    if (window.location.search) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    // Buscar provedores OAuth habilitados no backend
    requisicaoApi<ProvedoresDisponiveis>("/admin/auth/provedores")
      .then((res) => {
        if (res.sucesso && res.dados) {
          setProvedores(res.dados);
        }
      })
      .catch(() => {});

    if (oauthErro) {
      setErro(decodeURIComponent(oauthErro));
      return;
    }

    if (oauthCode) {
      setCarregando(true);
      setAviso("Validando autenticação social segura...");
      requisicaoApi<DadosLoginResposta>("/admin/auth/oauth/trocar-codigo", {
        method: "POST",
        body: JSON.stringify({ codigo: oauthCode }),
      })
        .then((res) => {
          setAviso("");
          if (res.sucesso) {
            if (res.dados.requer2fa && res.dados.desafioMfaToken) {
              setDesafioMfaToken(res.dados.desafioMfaToken);
              setEtapaMfa(true);
              setAviso("Identidade social confirmada! Informe o código do Google Authenticator para concluir.");
              setTimeout(() => otpRefs.current[0]?.focus(), 100);
            } else {
              finalizarSessaoAutenticada(res.dados);
            }
          } else {
            setErro(res.erro?.mensagem || "Não foi possível concluir o login social.");
          }
        })
        .catch(() => {
          setAviso("");
          setErro("Falha de comunicação ao concluir login social.");
        })
        .finally(() => setCarregando(false));
      return;
    }

    const msgSessao = sessionStorage.getItem("mensagemLogin");
    if (msgSessao) {
      setAviso(msgSessao);
      sessionStorage.removeItem("mensagemLogin");
    }

    const token = localStorage.getItem("token");
    const ultimoAcessoStr = localStorage.getItem("ultimoAcessoAdmin");
    const agora = Date.now();

    if (token) {
      if (ultimoAcessoStr && agora - Number(ultimoAcessoStr) < 5 * 60 * 1000) {
        router.push("/admin/dashboard");
      } else {
        localStorage.removeItem("token");
        localStorage.removeItem("tokenAtualizacao");
        localStorage.removeItem("ultimoAcessoAdmin");
        setAviso("Sua sessão foi encerrada por inatividade (3 horas). Por favor, realize o login.");
      }
    }
  }, [finalizarSessaoAutenticada, router]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    executarLogin(email, senha);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F8FAFC] via-white to-[#EEF4FB] dark:from-[#070B19] dark:via-[#0B1126] dark:to-[#111A3A] text-[#4A4A49] dark:text-slate-100 relative overflow-hidden p-4">
      {/* Background Decorativo Sutil Intervia UI 2026 */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-24 right-1/4 w-[520px] h-[520px] bg-[#88D1F5]/25 dark:bg-[#283583]/30 rounded-full blur-[120px]" />
        <div className="absolute -bottom-24 left-1/4 w-[440px] h-[440px] bg-[#283583]/10 dark:bg-[#0086CD]/15 rounded-full blur-[110px]" />
      </div>

      {/* Cartão de Login Intervia UI 2026 */}
      <div className="relative w-full max-w-md bg-white dark:bg-[#0E152B] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl shadow-[#283583]/10 z-10">
        <div className="text-center mb-7">
          <img
            src="/imagens/marca/intervia-principal-colorida.svg"
            alt="Intervia Fibra Óptica"
            width={220}
            height={56}
            className="h-12 sm:h-14 w-auto mx-auto object-contain dark:hidden"
            loading="eager"
          />
          <img
            src="/imagens/marca/intervia-principal-negativa-azul-claro.svg"
            alt="Intervia Fibra Óptica"
            width={220}
            height={56}
            className="h-12 sm:h-14 w-auto mx-auto object-contain hidden dark:block"
            loading="eager"
          />
          <span className="mt-4 inline-flex items-center rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
            Intervia Core • Painel Administrativo
          </span>
          <h1 className="text-base xl:text-lg font-bold text-[#283583] dark:text-white tracking-tight mt-2.5">
            {etapaMfa ? "Verificação em 2 Etapas" : "Área Administrativa"}
          </h1>
          <p className="text-[#4A4A49] dark:text-slate-400 text-sm mt-1">
            {etapaMfa
              ? "Digite o código de 6 dígitos do seu Google Authenticator"
              : "Faça login para gerenciar planos, banners e landing pages"}
          </p>
        </div>

        {aviso && (
          <div
            className="p-3.5 rounded-xl mb-5 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs sm:text-sm font-medium animate-in fade-in duration-200 flex items-center gap-2"
            role="status"
          >
            <span className="text-base">⏳</span>
            <span>{aviso}</span>
          </div>
        )}

        {erro && (
          <div
            className="p-3.5 rounded-xl mb-5 bg-red-50 dark:bg-red-500/15 text-[#E40521] dark:text-red-300 border border-red-200 dark:border-red-500/30 text-xs sm:text-sm font-medium animate-in fade-in duration-200"
            role="alert"
          >
            {erro}
          </div>
        )}

        {!etapaMfa ? (
          <>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Campo
                rotulo="E-mail"
                nome="email"
                tipo="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                required
              />

              <Campo
                rotulo="Senha"
                nome="senha"
                tipo="input"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />

              <Botao
                type="submit"
                variante="primario"
                tamanho="lg"
                carregando={carregando}
                className="w-full mt-1 !rounded-full !bg-[#283583] hover:!bg-[#1e2866] !text-white font-bold shadow-md shadow-[#283583]/20 transition-all"
              >
                {carregando ? "Entrando..." : "Entrar no Painel"}
              </Botao>

              {/* Botão Esqueci minha senha posicionado diretamente abaixo de Entrar no Painel */}
              <button
                type="button"
                onClick={abrirModalRecuperacao}
                className="w-full py-2.5 px-4 rounded-full border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-xs sm:text-sm font-semibold text-[#283583] dark:text-[#88D1F5] transition flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 text-[#0086CD] dark:text-[#88D1F5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                  />
                </svg>
                <span>Esqueci minha senha</span>
              </button>

              <div className="pt-2 text-center">
                <Link
                  href="/"
                  className="text-xs font-semibold text-slate-500 hover:text-[#283583] dark:text-slate-400 dark:hover:text-[#88D1F5] transition-colors"
                >
                  ← Voltar para o site da Intervia
                </Link>
              </div>
            </form>

            {/* Login Social (Google & Facebook) */}
            {(provedores.google || provedores.facebook) && (
              <div className="mt-6">
                <div className="relative flex items-center justify-center mb-4">
                  <div className="border-t border-slate-200 dark:border-white/10 w-full" />
                  <span className="px-3 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-transparent whitespace-nowrap">
                    ou acesse com conta autorizada
                  </span>
                  <div className="border-t border-slate-200 dark:border-white/10 w-full" />
                </div>

                <div className="space-y-2.5">
                  {provedores.google && (
                    <button
                      type="button"
                      onClick={() => iniciarLoginSocial("google")}
                      disabled={carregando}
                      className="w-full py-2.5 px-4 rounded-full border border-slate-200 dark:border-slate-700 bg-white hover:bg-[#F8FAFC] text-slate-800 font-semibold text-sm flex items-center justify-center gap-3 shadow-sm transition-all disabled:opacity-50"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                      <span>Continuar com Google</span>
                    </button>
                  )}

                  {provedores.facebook && (
                    <button
                      type="button"
                      onClick={() => iniciarLoginSocial("facebook")}
                      disabled={carregando}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm flex items-center justify-center gap-3 shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                      <span>Continuar com Facebook</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Etapa 2: Verificação 2FA (Google Authenticator / Código de Recuperação) */
          <form onSubmit={handleVerificarMfa} className="space-y-5">
            {!usarBackupCode ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 text-center mb-3">
                  Código de 6 dígitos (Google Authenticator)
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {digitosOtp.map((digito, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={digito}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-full h-12 sm:h-14 text-center text-xl font-mono font-bold rounded-xl bg-ink-900/90 border border-white/15 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/30 text-white outline-none transition"
                      aria-label={`Dígito ${idx + 1} do código 2FA`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <Campo
                rotulo="Código de Recuperação (uso único)"
                nome="codigoBackup"
                tipo="input"
                type="text"
                value={codigoBackup}
                onChange={(e) => setCodigoBackup(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX"
                required
              />
            )}

            <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lembrarDispositivo}
                onChange={(e) => setLembrarDispositivo(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-ink-900 text-emerald-500 focus:ring-emerald-500"
              />
              <span>Lembrar este navegador confiável por 30 dias</span>
            </label>

            <Botao
              type="submit"
              variante="primario"
              tamanho="lg"
              carregando={validandoMfa}
              className="w-full font-semibold shadow-lg shadow-primary-600/30"
            >
              {validandoMfa ? "Validando 2FA..." : "Confirmar e Entrar"}
            </Botao>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUsarBackupCode((v) => !v);
                  setErro("");
                }}
                className="text-primary-400 hover:text-primary-300 hover:underline transition"
              >
                {usarBackupCode ? "Usar código do aplicativo (6 dígitos)" : "Usar código de recuperação"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEtapaMfa(false);
                  setDesafioMfaToken("");
                  setErro("");
                }}
                className="text-slate-400 hover:text-white transition"
              >
                Voltar ao login
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Modal Recuperação Segura com E-mail Mascarado + Alternativas Decoy */}
      <Modal
        aberto={modalEsqueciAberto}
        aoFechar={() => setModalEsqueciAberto(false)}
        titulo="Recuperação Segura de Senha"
      >
        {etapaRecuperacao === "identificar" && (
          <form onSubmit={handleIniciarRecuperacao} className="space-y-4">
            <p className="text-sm text-slate-300">
              Informe seu e-mail ou nome de acesso. Na próxima etapa, exibiremos opções parcialmente mascaradas para confirmar que você é o titular da conta antes do envio.
            </p>

            {/* Campo Honeypot invisível para bloqueio automático de bots */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypotWebsite}
              onChange={(e) => setHoneypotWebsite(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            {erroRecuperacao && (
              <div className="p-3.5 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs sm:text-sm font-medium">
                {erroRecuperacao}
              </div>
            )}

            <Campo
              rotulo="E-mail ou Usuário Administrativo"
              nome="identificadorRecuperacao"
              tipo="input"
              type="text"
              value={identificadorRecuperacao}
              onChange={(e) => setIdentificadorRecuperacao(e.target.value)}
              placeholder="adm@intervia.net.br"
              required
            />

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setModalEsqueciAberto(false)}
                className="px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 rounded-lg transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={carregandoRecuperacao}
                className="px-5 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg shadow-lg shadow-blue-600/30 transition"
              >
                {carregandoRecuperacao ? "Verificando..." : "Continuar"}
              </button>
            </div>
          </form>
        )}

        {etapaRecuperacao === "escolher" && (
          <form onSubmit={handleConfirmarRecuperacao} className="space-y-4">
            <p className="text-sm text-slate-300">
              Selecione qual dos endereços abaixo corresponde ao seu e-mail real cadastrado. O link de redefinição só será disparado se a alternativa correta for marcada:
            </p>

            {erroRecuperacao && (
              <div className="p-3.5 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs sm:text-sm font-medium">
                {erroRecuperacao}
              </div>
            )}

            <div className="space-y-2.5">
              {opcoesMascaradas.map((opcao) => {
                const selecionada = opcaoSelecionadaId === opcao.id;
                return (
                  <label
                    key={opcao.id}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      selecionada
                        ? "bg-blue-600/20 border-blue-400 text-white"
                        : "bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="opcaoEmailMascarado"
                      value={opcao.id}
                      checked={selecionada}
                      onChange={() => setOpcaoSelecionadaId(opcao.id)}
                      className="w-4 h-4 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="font-mono text-sm tracking-wide">{opcao.mascara}</span>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-3">
              <button
                type="button"
                onClick={() => {
                  setEtapaRecuperacao("identificar");
                  setErroRecuperacao("");
                }}
                className="px-3 py-2 text-xs text-slate-400 hover:text-white transition"
              >
                ← Voltar
              </button>
              <button
                type="submit"
                disabled={carregandoRecuperacao || !opcaoSelecionadaId}
                className="px-5 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg shadow-lg shadow-emerald-600/25 transition"
              >
                {carregandoRecuperacao ? "Enviando..." : "Enviar Link de Redefinição"}
              </button>
            </div>
          </form>
        )}

        {etapaRecuperacao === "concluido" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs sm:text-sm font-medium">
              {msgRecuperacao}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setModalEsqueciAberto(false)}
                className="px-5 py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition"
              >
                Entendi, Fechar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
