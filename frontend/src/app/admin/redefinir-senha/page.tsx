"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Botao from "@/componentes/ui/botao";
import Campo from "@/componentes/ui/campo";
import { obterUrlApi } from "@/lib/api";
import { IconeCheck, IconeAlerta } from "@/componentes/ui/IconesModernos";

function RedefinirSenhaConteudo() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") || "";

  const [validandoToken, setValidandoToken] = useState(true);
  const [tokenValido, setTokenValido] = useState(false);
  const [nomeUsuario, setNomeUsuario] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");

  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);

  const baseUrl = obterUrlApi();

  // Validar token no carregamento da página
  useEffect(() => {
    if (!token) {
      setValidandoToken(false);
      setTokenValido(false);
      setErro("Link de recuperação inválido ou token ausente.");
      return;
    }

    async function validar() {
      try {
        const resp = await fetch(`${baseUrl}/auth/validar-token-recuperacao`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await resp.json();

        if (data.sucesso) {
          setTokenValido(true);
          setNomeUsuario(data.dados?.nome || "Operador");
          setEmailUsuario(data.dados?.email || "");
        } else {
          setTokenValido(false);
          setErro(data.erro?.mensagem || "Este link de recuperação é inválido ou já expirou.");
        }
      } catch {
        setTokenValido(false);
        setErro("Erro ao validar token com o servidor.");
      } finally {
        setValidandoToken(false);
      }
    }

    validar();
  }, [token, baseUrl]);

  // Medidor de força da senha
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");

    if (!novaSenha || !confirmarSenha) {
      setErro("Preencha todos os campos.");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro("As senhas informadas não coincidem.");
      return;
    }

    if (novaSenha.length < 8) {
      setErro("A nova senha deve ter no mínimo 8 caracteres.");
      return;
    }

    setCarregando(true);

    try {
      const resp = await fetch(`${baseUrl}/auth/redefinir-senha-com-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, novaSenha }),
      });
      const data = await resp.json();

      if (data.sucesso) {
        setSucesso(true);
        setTimeout(() => {
          router.push("/admin");
        }, 3000);
      } else {
        setErro(data.erro?.mensagem || "Não foi possível redefinir a senha.");
      }
    } catch {
      setErro("Erro de comunicação ao salvar nova senha.");
    } finally {
      setCarregando(false);
    }
  };

  if (validandoToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto"></div>
          <p className="text-slate-400 text-sm">Validando link de recuperação seguro...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F8FAFC] via-white to-[#EEF4FB] dark:from-[#070B19] dark:via-[#0B1126] dark:to-[#111A3A] text-[#4A4A49] dark:text-slate-100 relative overflow-hidden p-4">
      {/* Background Decorativo Sutil */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-24 right-1/4 w-[520px] h-[520px] bg-[#88D1F5]/25 dark:bg-[#283583]/30 rounded-full blur-[120px]" />
        <div className="absolute -bottom-24 left-1/4 w-[440px] h-[440px] bg-[#283583]/10 dark:bg-[#0086CD]/15 rounded-full blur-[110px]" />
      </div>

      <div className="relative w-full max-w-md bg-white dark:bg-[#0E152B] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-8 shadow-xl shadow-[#283583]/10 z-10">
        <div className="text-center mb-6">
          <img
            src="/imagens/marca/intervia-principal-colorida.svg"
            alt="Intervia Fibra Óptica"
            width={220}
            height={56}
            className="h-12 w-auto mx-auto object-contain dark:hidden"
          />
          <img
            src="/imagens/marca/intervia-principal-negativa-azul-claro.svg"
            alt="Intervia Fibra Óptica"
            width={220}
            height={56}
            className="h-12 w-auto mx-auto object-contain hidden dark:block"
          />
          <h1 className="text-base xl:text-lg font-bold text-[#283583] dark:text-white tracking-tight mt-4">Redefinir Senha</h1>
          {tokenValido && (
            <p className="text-[#4A4A49] dark:text-slate-400 text-xs mt-1">
              Criando nova senha para <strong>{emailUsuario || nomeUsuario}</strong>
            </p>
          )}
        </div>

        {sucesso ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <IconeCheck className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-sm font-semibold text-emerald-400">Senha Alterada com Sucesso!</h2>
            <p className="text-sm text-slate-300">
              Sua senha foi redefinida com sucesso. Redirecionando para a tela de login...
            </p>
            <Link
              href="/admin"
              className="inline-block mt-4 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition"
            >
              Ir para o Login Agora
            </Link>
          </div>
        ) : !tokenValido ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-14 h-14 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
              <IconeAlerta className="w-8 h-8 text-rose-400" />
            </div>
            <h2 className="text-sm font-semibold text-rose-400">Link Inválido ou Expirado</h2>
            <p className="text-sm text-slate-300">
              {erro || "O link que você utilizou já foi usado ou expirou após 30 minutos."}
            </p>
            <Link
              href="/admin"
              className="inline-block mt-4 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg transition"
            >
              Voltar para o Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {erro && (
              <div className="p-3.5 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-medium">
                {erro}
              </div>
            )}

            <div>
              <Campo
                rotulo="Nova Senha"
                nome="novaSenha"
                tipo="input"
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
              />
              {novaSenha && (
                <div className="mt-1.5 space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Força:</span>
                    <span className="font-semibold">{forca.label}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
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
              nome="confirmarSenha"
              tipo="input"
              type="password"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              placeholder="Repita a nova senha"
              required
            />

            <Botao
              type="submit"
              variante="primario"
              tamanho="lg"
              carregando={carregando}
              className="w-full mt-2 font-semibold shadow-lg shadow-primary-600/30 hover:scale-[1.01] active:scale-[.99] transition-all"
            >
              {carregando ? "Salvando..." : "Salvar Nova Senha"}
            </Botao>

            <div className="text-center pt-2">
              <Link href="/admin" className="text-xs text-slate-400 hover:text-slate-200 transition">
                ← Voltar para o Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function RedefinirSenhaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
        </div>
      }
    >
      <RedefinirSenhaConteudo />
    </Suspense>
  );
}
