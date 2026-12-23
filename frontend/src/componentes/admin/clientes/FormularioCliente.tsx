"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Botao from "@/componentes/ui/botao";
import Badge from "@/componentes/ui/badge";
import { requisicaoApi } from "@/lib/api";

interface FormularioClienteProps {
  clienteId?: number | string;
  clienteInicial?: any;
  aoSalvarSucesso?: (cliente: any) => void;
  aoCancelar?: () => void;
  modoModal?: boolean;
}

export default function FormularioCliente({
  clienteId,
  clienteInicial,
  aoSalvarSucesso,
  aoCancelar,
  modoModal = false,
}: FormularioClienteProps) {
  const router = useRouter();

  const [tipoPessoa, setTipoPessoa] = useState<"PJ" | "PF" | "ESTRANGEIRO">("PJ");
  const [documento, setDocumento] = useState("");
  const [razaoSocial, setRazaoSocial] = useState("");
  const [nomeFantasia, setNomeFantasia] = useState("");
  const [situacaoCadastral, setSituacaoCadastral] = useState("NAO_CONSULTADO");
  const [motivoSituacaoCadastral, setMotivoSituacaoCadastral] = useState("");
  const [dataAbertura, setDataAbertura] = useState("");
  const [porte, setPorte] = useState("");
  const [naturezaJuridicaDescricao, setNaturezaJuridicaDescricao] = useState("");

  const [cnaePrincipalCodigo, setCnaePrincipalCodigo] = useState("");
  const [cnaePrincipalDescricao, setCnaePrincipalDescricao] = useState("");

  const [optanteSimplesNacional, setOptanteSimplesNacional] = useState(false);
  const [optanteMei, setOptanteMei] = useState(false);

  const [inscricaoMunicipal, setInscricaoMunicipal] = useState("");
  const [inscricaoEstadual, setInscricaoEstadual] = useState("");
  const [imIsento, setImIsento] = useState(false);
  const [ieIsento, setIeIsento] = useState(false);

  const [email, setEmail] = useState("");
  const [emailFiscal, setEmailFiscal] = useState("");
  const [telefone, setTelefone] = useState("");
  const [celularWhatsapp, setCelularWhatsapp] = useState("");
  const [contatoResponsavel, setContatoResponsavel] = useState("");

  // Endereço Nacional
  const [cep, setCep] = useState("");
  const [logradouro, setLogradouro] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [codigoMunicipioIbge, setCodigoMunicipioIbge] = useState("");
  const [nomeMunicipio, setNomeMunicipio] = useState("");
  const [uf, setUf] = useState("");

  // Endereço Internacional
  const [codigoPaisBacen, setCodigoPaisBacen] = useState("1058");
  const [nomePais, setNomePais] = useState("Brasil");
  const [nifExterior, setNifExterior] = useState("");
  const [cidadeExterior, setCidadeExterior] = useState("");
  const [estadoProvinciaExterior, setEstadoProvinciaExterior] = useState("");
  const [codigoPostalExterior, setCodigoPostalExterior] = useState("");

  // Parâmetros de Retenção
  const [substitutoTributario, setSubstitutoTributario] = useState(false);
  const [exigeRetencaoIss, setExigeRetencaoIss] = useState(false);
  const [exigeRetencaoIrrf, setExigeRetencaoIrrf] = useState(false);
  const [exigeRetencaoCsrf, setExigeRetencaoCsrf] = useState(false);
  const [exigeRetencaoInss, setExigeRetencaoInss] = useState(false);

  const [observacoes, setObservacoes] = useState("");
  const [ativo, setAtivo] = useState(true);

  // Estados de Operação
  const [carregandoDados, setCarregandoDados] = useState(false);
  const [buscandoReceita, setBuscandoReceita] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucessoMsg, setSucessoMsg] = useState("");

  const preencherFormularioComDados = (c: any) => {
    if (!c) return;
    setTipoPessoa(c.tipoPessoa || "PJ");
    setDocumento(c.documentoFormatado || c.documento || "");
    setRazaoSocial(c.razaoSocial || "");
    setNomeFantasia(c.nomeFantasia || "");
    setSituacaoCadastral(c.situacaoCadastral || "NAO_CONSULTADO");
    setMotivoSituacaoCadastral(c.motivoSituacaoCadastral || "");
    setDataAbertura(c.dataAbertura ? c.dataAbertura.slice(0, 10) : "");
    setPorte(c.porte || "");
    setNaturezaJuridicaDescricao(c.naturezaJuridicaDescricao || "");
    setCnaePrincipalCodigo(c.cnaePrincipalCodigo || "");
    setCnaePrincipalDescricao(c.cnaePrincipalDescricao || "");
    setOptanteSimplesNacional(Boolean(c.optanteSimplesNacional));
    setOptanteMei(Boolean(c.optanteMei));
    setInscricaoMunicipal(c.inscricaoMunicipal || "");
    setInscricaoEstadual(c.inscricaoEstadual || "");
    setEmail(c.email || "");
    setEmailFiscal(c.emailFiscal || c.email || "");
    setTelefone(c.telefone || "");
    setCelularWhatsapp(c.celularWhatsapp || "");
    setContatoResponsavel(c.contatoResponsavel || "");
    setCep(c.cep || "");
    setLogradouro(c.logradouro || "");
    setNumero(c.numero || "");
    setComplemento(c.complemento || "");
    setBairro(c.bairro || "");
    setCodigoMunicipioIbge(c.codigoMunicipioIbge || "");
    setNomeMunicipio(c.nomeMunicipio || "");
    setUf(c.uf || "");
    setCodigoPaisBacen(c.codigoPaisBacen || "1058");
    setNomePais(c.nomePais || "Brasil");
    setNifExterior(c.nifExterior || "");
    setCidadeExterior(c.cidadeExterior || "");
    setEstadoProvinciaExterior(c.estadoProvinciaExterior || "");
    setCodigoPostalExterior(c.codigoPostalExterior || "");
    setSubstitutoTributario(Boolean(c.substitutoTributario));
    setExigeRetencaoIss(Boolean(c.exigeRetencaoIss));
    setExigeRetencaoIrrf(Boolean(c.exigeRetencaoIrrf));
    setExigeRetencaoCsrf(Boolean(c.exigeRetencaoCsrf));
    setExigeRetencaoInss(Boolean(c.exigeRetencaoInss));
    setObservacoes(c.observacoes || "");
    setAtivo(c.ativo !== false);
  };

  useEffect(() => {
    if (clienteInicial) {
      preencherFormularioComDados(clienteInicial);
    } else if (clienteId) {
      setCarregandoDados(true);
      requisicaoApi<any>(`/admin/clientes/${clienteId}`)
        .then((res) => {
          if (res.sucesso && res.dados) {
            preencherFormularioComDados(res.dados);
          }
        })
        .finally(() => setCarregandoDados(false));
    }
  }, [clienteId, clienteInicial]);

  // Formatação de Documentos
  const formatarDocumentoDigitado = (val: string, tipo: string) => {
    const raw = val.replace(/[^0-9A-Z]/gi, "").toUpperCase();
    if (tipo === "PF") {
      const digitos = raw.replace(/\D/g, "").slice(0, 11);
      return digitos
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    }
    if (tipo === "PJ") {
      if (raw.length <= 14) {
        if (/^\d+$/.test(raw)) {
          return raw
            .replace(/(\d{2})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d)/, "$1/$2")
            .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
        }
        return raw;
      }
      return raw.slice(0, 14);
    }
    return raw;
  };

  const handleDocumentoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatado = formatarDocumentoDigitado(e.target.value, tipoPessoa);
    setDocumento(formatado);
  };

  const handleBuscarReceita = async () => {
    const limpo = documento.replace(/[^0-9A-Z]/gi, "");
    if (limpo.length !== 14) {
      setErro("Informe um CNPJ válido com 14 caracteres para consulta automática na Receita Federal.");
      return;
    }

    setBuscandoReceita(true);
    setErro("");
    setSucessoMsg("");

    try {
      const res = await requisicaoApi<any>("/admin/clientes/consulta-cnpj", {
        method: "POST",
        body: JSON.stringify({ cnpj: limpo }),
      });

      if (res.sucesso && res.dados) {
        const d = res.dados;
        setDocumento(d.documentoFormatado || d.documento);
        setRazaoSocial(d.razaoSocial || "");
        setNomeFantasia(d.nomeFantasia || d.razaoSocial || "");
        setSituacaoCadastral(d.situacaoCadastral || "ATIVA");
        setMotivoSituacaoCadastral(d.motivoSituacaoCadastral || "");
        setDataAbertura(d.dataAbertura || "");
        setPorte(d.porte || "");
        setNaturezaJuridicaDescricao(d.naturezaJuridicaDescricao || "");
        setCnaePrincipalCodigo(d.cnaePrincipalCodigo || "");
        setCnaePrincipalDescricao(d.cnaePrincipalDescricao || "");
        setOptanteSimplesNacional(Boolean(d.optanteSimplesNacional));
        setOptanteMei(Boolean(d.optanteMei));
        if (d.email) setEmail(d.email);
        if (d.email && !emailFiscal) setEmailFiscal(d.email);
        if (d.telefone) setTelefone(d.telefone);
        if (d.cep) setCep(d.cep);
        if (d.logradouro) setLogradouro(d.logradouro);
        if (d.numero) setNumero(d.numero);
        if (d.complemento) setComplemento(d.complemento);
        if (d.bairro) setBairro(d.bairro);
        if (d.codigoMunicipioIbge) setCodigoMunicipioIbge(d.codigoMunicipioIbge);
        if (d.nomeMunicipio) setNomeMunicipio(d.nomeMunicipio);
        if (d.uf) setUf(d.uf);

        setSucessoMsg(`Dados cadastrais e fiscais sincronizados com sucesso via ${d.origemProvedor}!`);
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao consultar CNPJ na base pública.");
      }
    } catch (e: any) {
      setErro(e.message || "Falha na comunicação com a base da Receita Federal.");
    } finally {
      setBuscandoReceita(false);
    }
  };

  const handleBuscarCep = async () => {
    const limpo = cep.replace(/\D/g, "");
    if (limpo.length !== 8) {
      setErro("Informe um CEP com 8 dígitos para consulta.");
      return;
    }

    setBuscandoCep(true);
    setErro("");

    try {
      const res = await requisicaoApi<any>("/admin/clientes/consulta-cep", {
        method: "POST",
        body: JSON.stringify({ cep: limpo }),
      });

      if (res.sucesso && res.dados) {
        const d = res.dados;
        setLogradouro(d.logradouro || "");
        setBairro(d.bairro || "");
        setNomeMunicipio(d.nomeMunicipio || "");
        setUf(d.uf || "");
        if (d.codigoMunicipioIbge) setCodigoMunicipioIbge(d.codigoMunicipioIbge);
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "CEP não encontrado.");
      }
    } catch (e: any) {
      setErro(e.message || "Erro na consulta de CEP.");
    } finally {
      setBuscandoCep(false);
    }
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    setSucessoMsg("");

    const payload = {
      tipoPessoa,
      documento: documento.replace(/[^0-9A-Z]/gi, ""),
      razaoSocial,
      nomeFantasia: nomeFantasia || undefined,
      email: email || undefined,
      emailFiscal: emailFiscal || email || undefined,
      telefone: telefone || undefined,
      celularWhatsapp: celularWhatsapp || undefined,
      contatoResponsavel: contatoResponsavel || undefined,
      cep: cep ? cep.replace(/\D/g, "") : undefined,
      logradouro: logradouro || undefined,
      numero: numero || undefined,
      complemento: complemento || undefined,
      bairro: bairro || undefined,
      codigoMunicipioIbge: codigoMunicipioIbge || undefined,
      nomeMunicipio: nomeMunicipio || undefined,
      uf: uf ? uf.toUpperCase() : undefined,
      optanteSimplesNacional,
      optanteMei,
      inscricaoMunicipal: imIsento ? "ISENTO" : inscricaoMunicipal || undefined,
      inscricaoEstadual: ieIsento ? "ISENTO" : inscricaoEstadual || undefined,
      substitutoTributario,
      exigeRetencaoIss,
      exigeRetencaoIrrf,
      exigeRetencaoCsrf,
      exigeRetencaoInss,
      codigoPaisBacen,
      nomePais,
      nifExterior: nifExterior || undefined,
      cidadeExterior: cidadeExterior || undefined,
      estadoProvinciaExterior: estadoProvinciaExterior || undefined,
      codigoPostalExterior: codigoPostalExterior || undefined,
      cnaePrincipalCodigo: cnaePrincipalCodigo || undefined,
      cnaePrincipalDescricao: cnaePrincipalDescricao || undefined,
      observacoes: observacoes || undefined,
      ativo,
    };

    try {
      const url = clienteId ? `/admin/clientes/${clienteId}` : "/admin/clientes";
      const method = clienteId ? "PUT" : "POST";

      const res = await requisicaoApi<any>(url, {
        method,
        body: JSON.stringify(payload),
      });

      if (res.sucesso) {
        if (aoSalvarSucesso) {
          aoSalvarSucesso(res.dados);
        } else {
          router.push("/admin/clientes");
        }
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao salvar cliente.");
      }
    } catch (err: any) {
      setErro(err.message || "Falha ao enviar requisição.");
    } finally {
      setSalvando(false);
    }
  };

  if (carregandoDados) {
    return (
      <div className="p-12 text-center text-slate-400 space-y-3">
        <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm">Carregando dados cadastrais e fiscais do cliente...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSalvar} className="space-y-6">
      {/* Alertas */}
      {erro && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-red-950/70 border border-rose-200 dark:border-red-500/40 text-rose-800 dark:text-red-200 text-sm flex items-start gap-3 shadow-sm">
          <span className="text-lg">⚠️</span>
          <div className="flex-1">
            <div className="font-bold">Atenção ao preencher os dados:</div>
            <div>{erro}</div>
          </div>
          <button type="button" onClick={() => setErro("")} className="text-rose-600 dark:text-red-400 hover:text-rose-950 dark:hover:text-white text-xs">
            ✕
          </button>
        </div>
      )}

      {sucessoMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{sucessoMsg}</span>
          </div>
          <button type="button" onClick={() => setSucessoMsg("")} className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-950 dark:hover:text-white text-xs">
            ✕
          </button>
        </div>
      )}

      {/* Seletor de Perfil do Tomador (Pills Modernos) */}
      <div className="p-2 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm dark:shadow-xl flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => setTipoPessoa("PJ")}
          className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            tipoPessoa === "PJ"
              ? "bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md shadow-cyan-950/20 border border-cyan-400/40"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
          }`}
        >
          <span className="text-base">🏢</span>
          <span>Pessoa Jurídica (CNPJ)</span>
        </button>

        <button
          type="button"
          onClick={() => setTipoPessoa("PF")}
          className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            tipoPessoa === "PF"
              ? "bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md shadow-cyan-950/20 border border-cyan-400/40"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
          }`}
        >
          <span className="text-base">👤</span>
          <span>Pessoa Física (CPF)</span>
        </button>

        <button
          type="button"
          onClick={() => setTipoPessoa("ESTRANGEIRO")}
          className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            tipoPessoa === "ESTRANGEIRO"
              ? "bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md shadow-cyan-950/20 border border-cyan-400/40"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
          }`}
        >
          <span className="text-base">🌐</span>
          <span>Tomador Estrangeiro (Exterior)</span>
        </button>
      </div>

      {/* CARD 1: Identificação Cadastral & Dados Governamentais */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-2xl dark:shadow-slate-950/40 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/80 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-700 dark:text-cyan-400 text-lg font-bold">
              1
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-wide">
                Identificação Cadastral & Automação Governamental
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tipoPessoa === "PJ"
                  ? "Consulta em tempo real à Receita Federal para preenchimento de Razão Social, CNAE e regime fiscal."
                  : tipoPessoa === "PF"
                  ? "Dados cadastrais de Pessoa Física para emissão de nota com retenções municipais."
                  : "Dados para faturamento de exportação de serviços (NIF e enquadramento internacional)."}
              </p>
            </div>
          </div>

          {tipoPessoa === "PJ" && situacaoCadastral && situacaoCadastral !== "NAO_CONSULTADO" && (
            <div>
              {situacaoCadastral === "ATIVA" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  SITUAÇÃO ATIVA NA RECEITA
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 dark:bg-red-950 border border-rose-200 dark:border-red-500/40 text-rose-800 dark:text-red-300 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  SITUAÇÃO {situacaoCadastral}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Documento Principal */}
          <div className={tipoPessoa === "PJ" ? "md:col-span-5" : "md:col-span-4"}>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {tipoPessoa === "PJ" ? "CNPJ (Numérico ou Alfanumérico 2026) *" : tipoPessoa === "PF" ? "CPF *" : "NIF no Exterior *"}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={documento}
                onChange={handleDocumentoChange}
                placeholder={tipoPessoa === "PJ" ? "00.000.000/0000-00" : tipoPessoa === "PF" ? "000.000.000-00" : "Tax ID / NIF"}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
              {tipoPessoa === "PJ" && (
                <button
                  type="button"
                  disabled={buscandoReceita}
                  onClick={handleBuscarReceita}
                  className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 whitespace-nowrap shadow-sm transition-all"
                  title="Consultar dados na Receita Federal (BrasilAPI/CNPJ.ws/ReceitaWS)"
                >
                  {buscandoReceita ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Buscando...</span>
                    </>
                  ) : (
                    <>
                      <span>🔍</span>
                      <span>Buscar Dados</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Razão Social */}
          <div className={tipoPessoa === "PJ" ? "md:col-span-7" : "md:col-span-8"}>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {tipoPessoa === "PJ" ? "Razão Social Oficial *" : "Nome Completo *"}
            </label>
            <input
              type="text"
              required
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              placeholder="Razão Social ou Nome do Tomador..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          {/* Nome Fantasia */}
          {tipoPessoa === "PJ" && (
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Nome Fantasia (Comercial)</label>
              <input
                type="text"
                value={nomeFantasia}
                onChange={(e) => setNomeFantasia(e.target.value)}
                placeholder="Nome Fantasia se houver..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>
          )}

          {/* Inscrições Fiscal Municipal e Estadual */}
          {tipoPessoa === "PJ" && (
            <>
              <div className="md:col-span-3">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Inscrição Municipal</label>
                  <label className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={imIsento}
                      onChange={(e) => setImIsento(e.target.checked)}
                      className="w-3 h-3 rounded text-cyan-500"
                    />
                    <span>Isento</span>
                  </label>
                </div>
                <input
                  type="text"
                  disabled={imIsento}
                  value={imIsento ? "ISENTO" : inscricaoMunicipal}
                  onChange={(e) => setInscricaoMunicipal(e.target.value)}
                  placeholder="Número da IM..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:opacity-50 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                />
              </div>

              <div className="md:col-span-3">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Inscrição Estadual</label>
                  <label className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ieIsento}
                      onChange={(e) => setIeIsento(e.target.checked)}
                      className="w-3 h-3 rounded text-cyan-500"
                    />
                    <span>Isento</span>
                  </label>
                </div>
                <input
                  type="text"
                  disabled={ieIsento}
                  value={ieIsento ? "ISENTO" : inscricaoEstadual}
                  onChange={(e) => setInscricaoEstadual(e.target.value)}
                  placeholder="Número da IE..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:opacity-50 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                />
              </div>
            </>
          )}

          {/* Regime Tributário (Simples / MEI) */}
          {tipoPessoa === "PJ" && (
            <div className="md:col-span-12 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Regime Tributário do Tomador (Relevante para Retenção de ISS):
              </span>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optanteSimplesNacional}
                    onChange={(e) => setOptanteSimplesNacional(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Optante pelo Simples Nacional</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optanteMei}
                    onChange={(e) => setOptanteMei(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-xs font-bold text-teal-600 dark:text-teal-400">Microempreendedor Individual (MEI)</span>
                </label>
              </div>
            </div>
          )}

          {/* CNAE Principal se PJ */}
          {tipoPessoa === "PJ" && cnaePrincipalCodigo && (
            <div className="md:col-span-12 p-3.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-500/30 flex items-center gap-3">
              <span className="text-lg">📊</span>
              <div className="text-xs text-slate-800 dark:text-slate-200">
                <span className="font-bold text-cyan-700 dark:text-cyan-300 font-mono mr-2">CNAE Principal {cnaePrincipalCodigo}:</span>
                <span>{cnaePrincipalDescricao || "Atividade econômica primária registrada na Receita Federal."}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CARD 2: Endereço & Localização (Nacional ou Exterior) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-2xl dark:shadow-slate-950/40 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/80 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-700 dark:text-cyan-400 text-lg font-bold">
            2
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-wide">
              {tipoPessoa === "ESTRANGEIRO" ? "Endereço Internacional (Exportação)" : "Endereço Nacional & Código IBGE (Obrigatório DPS)"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tipoPessoa === "ESTRANGEIRO"
                ? "Código BACEN do país e localização para declaração de exportação de serviços."
                : "A NFS-e Nacional exige estritamente o código IBGE de 7 dígitos do município para apuração do local de incidência."}
            </p>
          </div>
        </div>

        {tipoPessoa !== "ESTRANGEIRO" ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* CEP */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">CEP (8 dígitos) *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={cep}
                  onChange={(e) => setCep(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  placeholder="00000-000"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                />
                <button
                  type="button"
                  disabled={buscandoCep}
                  onClick={handleBuscarCep}
                  className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 font-bold rounded-xl text-xs whitespace-nowrap transition-colors"
                >
                  {buscandoCep ? "..." : "Buscar CEP"}
                </button>
              </div>
            </div>

            {/* Logradouro */}
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Logradouro / Rua / Avenida *</label>
              <input
                type="text"
                required
                value={logradouro}
                onChange={(e) => setLogradouro(e.target.value)}
                placeholder="Av. Principal, Rua das Flores..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            {/* Número */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Número *</label>
              <input
                type="text"
                required
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="1000 ou S/N"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            {/* Complemento */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Complemento</label>
              <input
                type="text"
                value={complemento}
                onChange={(e) => setComplemento(e.target.value)}
                placeholder="Sala 102, Bloco B..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            {/* Bairro */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Bairro *</label>
              <input
                type="text"
                required
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                placeholder="Centro, Setor Comercial..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            {/* Município */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Município *</label>
              <input
                type="text"
                required
                value={nomeMunicipio}
                onChange={(e) => setNomeMunicipio(e.target.value)}
                placeholder="Nome da cidade..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            {/* UF */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">UF *</label>
              <input
                type="text"
                required
                maxLength={2}
                value={uf}
                onChange={(e) => setUf(e.target.value.toUpperCase())}
                placeholder="MT"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white uppercase text-center font-mono font-bold focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            {/* Código IBGE de 7 Dígitos */}
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                <span>Código IBGE do Município (7 dígitos) *</span>
                {codigoMunicipioIbge.length === 7 && (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">✓ Válido</span>
                )}
              </label>
              <input
                type="text"
                required
                maxLength={7}
                value={codigoMunicipioIbge}
                onChange={(e) => setCodigoMunicipioIbge(e.target.value.replace(/\D/g, ""))}
                placeholder="Ex: 5101803"
                className={`w-full bg-slate-50 dark:bg-slate-950 border rounded-xl px-3.5 py-2.5 text-sm font-mono transition-colors ${
                  codigoMunicipioIbge.length === 7
                    ? "border-emerald-500/50 text-emerald-700 dark:text-emerald-300 focus:border-emerald-400"
                    : "border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white focus:border-cyan-500"
                }`}
              />
            </div>

            <div className="md:col-span-5 flex items-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                💡 O código IBGE é preenchido automaticamente ao consultar o CNPJ ou CEP.
              </div>
            </div>
          </div>
        ) : (
          /* Endereço Internacional */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">País de Residência/Sede *</label>
              <input
                type="text"
                required
                value={nomePais}
                onChange={(e) => setNomePais(e.target.value)}
                placeholder="Estados Unidos, Portugal, Alemanha..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Código BACEN do País (4 dígitos)</label>
              <input
                type="text"
                maxLength={4}
                value={codigoPaisBacen}
                onChange={(e) => setCodigoPaisBacen(e.target.value)}
                placeholder="2496 (EUA), 1058 (Brasil)..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Cidade no Exterior *</label>
              <input
                type="text"
                required
                value={cidadeExterior}
                onChange={(e) => setCidadeExterior(e.target.value)}
                placeholder="New York, Lisboa, Berlin..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Estado / Província no Exterior</label>
              <input
                type="text"
                value={estadoProvinciaExterior}
                onChange={(e) => setEstadoProvinciaExterior(e.target.value)}
                placeholder="NY, Califórnia..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Código Postal (Zip Code)</label>
              <input
                type="text"
                value={codigoPostalExterior}
                onChange={(e) => setCodigoPostalExterior(e.target.value)}
                placeholder="10001, 4000-001..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
            </div>
          </div>
        )}
      </div>

      {/* CARD 3: Contatos & Despacho Fiscal de Documentos */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-2xl dark:shadow-slate-950/40 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/80 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-700 dark:text-cyan-400 text-lg font-bold">
            3
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-wide">
              Contatos & Despacho Fiscal Automatizado (XML + DANFSE)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              E-mails dedicados para envio do espelho fiscal após autorização na Sefin Nacional.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">E-mail Comercial / Geral</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contato@empresa.com"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">E-mail Fiscal (NFe/NFSe)</label>
              {email && email !== emailFiscal && (
                <button
                  type="button"
                  onClick={() => setEmailFiscal(email)}
                  className="text-[10px] text-cyan-600 dark:text-cyan-400 font-medium hover:underline"
                >
                  Copiar comercial
                </button>
              )}
            </div>
            <input
              type="email"
              value={emailFiscal}
              onChange={(e) => setEmailFiscal(e.target.value)}
              placeholder="fiscal@empresa.com"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Celular / WhatsApp Comercial</label>
            <input
              type="text"
              value={celularWhatsapp}
              onChange={(e) => setCelularWhatsapp(e.target.value)}
              placeholder="(66) 99999-9999"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Telefone Fixo / PABX</label>
            <input
              type="text"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder="(66) 3401-0000"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* CARD 4: Regras de Retenção Fiscal (Padrão para Emissão NFS-e) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-2xl dark:shadow-slate-950/40 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/80 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-700 dark:text-cyan-400 text-lg font-bold">
            4
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-wide">
              Regras Padrão de Retenção Tributária na Fonte (NFS-e Nacional 2026)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure se o tomador é substituto tributário ou exige retenção por padrão na geração de novas DPS.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <label
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              substitutoTributario
                ? "bg-cyan-50 border-cyan-400 text-cyan-950 dark:bg-cyan-950/40 dark:border-cyan-500/60 dark:text-white shadow-sm dark:shadow-cyan-950/30"
                : "bg-slate-50 border-slate-200 hover:border-slate-300 dark:bg-slate-950/80 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-base">🏛️</span>
              <input
                type="checkbox"
                checked={substitutoTributario}
                onChange={(e) => setSubstitutoTributario(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500"
              />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-white">Substituto Tributário</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Tomador recolhe ISSQN</div>
            </div>
          </label>

          <label
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              exigeRetencaoIss
                ? "bg-cyan-50 border-cyan-400 text-cyan-950 dark:bg-cyan-950/40 dark:border-cyan-500/60 dark:text-white shadow-sm dark:shadow-cyan-950/30"
                : "bg-slate-50 border-slate-200 hover:border-slate-300 dark:bg-slate-950/80 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-base">📌</span>
              <input
                type="checkbox"
                checked={exigeRetencaoIss}
                onChange={(e) => setExigeRetencaoIss(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500"
              />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-white">Retém ISSQN</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Retenção de ISS pelo tomador</div>
            </div>
          </label>

          <label
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              exigeRetencaoIrrf
                ? "bg-cyan-50 border-cyan-400 text-cyan-950 dark:bg-cyan-950/40 dark:border-cyan-500/60 dark:text-white shadow-sm dark:shadow-cyan-950/30"
                : "bg-slate-50 border-slate-200 hover:border-slate-300 dark:bg-slate-950/80 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-base">📉</span>
              <input
                type="checkbox"
                checked={exigeRetencaoIrrf}
                onChange={(e) => setExigeRetencaoIrrf(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500"
              />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-white">Retém IRRF</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Alíquota padrão 1,5%</div>
            </div>
          </label>

          <label
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              exigeRetencaoCsrf
                ? "bg-cyan-50 border-cyan-400 text-cyan-950 dark:bg-cyan-950/40 dark:border-cyan-500/60 dark:text-white shadow-sm dark:shadow-cyan-950/30"
                : "bg-slate-50 border-slate-200 hover:border-slate-300 dark:bg-slate-950/80 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-base">📑</span>
              <input
                type="checkbox"
                checked={exigeRetencaoCsrf}
                onChange={(e) => setExigeRetencaoCsrf(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500"
              />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-white">Retém CSRF</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">PIS/COFINS/CSLL (4,65%)</div>
            </div>
          </label>

          <label
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              exigeRetencaoInss
                ? "bg-cyan-50 border-cyan-400 text-cyan-950 dark:bg-cyan-950/40 dark:border-cyan-500/60 dark:text-white shadow-sm dark:shadow-cyan-950/30"
                : "bg-slate-50 border-slate-200 hover:border-slate-300 dark:bg-slate-950/80 dark:border-slate-800 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-base">🛡️</span>
              <input
                type="checkbox"
                checked={exigeRetencaoInss}
                onChange={(e) => setExigeRetencaoInss(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500"
              />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-white">Retém INSS</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Previdência Social (11%)</div>
            </div>
          </label>
        </div>
      </div>

      {/* CARD 5: Observações e Status */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-2xl dark:shadow-slate-950/40 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Observações Fiscais Internas</label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="w-4 h-4 rounded text-cyan-500"
            />
            <span className="text-xs font-bold text-slate-900 dark:text-white">Cadastro Ativo</span>
          </label>
        </div>

        <textarea
          rows={2}
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          placeholder="Anotações internas sobre faturamento, contrato ou especificidades do tomador..."
          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
        />
      </div>

      {/* Barra de Ações Final */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
        {aoCancelar ? (
          <Botao type="button" variante="secundario" onClick={aoCancelar} disabled={salvando}>
            Cancelar
          </Botao>
        ) : (
          <Link href="/admin/clientes">
            <Botao type="button" variante="secundario">
              ← Cancelar e Voltar
            </Botao>
          </Link>
        )}

        <Botao type="submit" variante="primario" disabled={salvando}>
          {salvando ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              <span>Salvando Dados...</span>
            </span>
          ) : (
            <span>💾 {clienteId ? "Salvar Alterações do Cliente" : "Cadastrar Cliente & Salvar Tomador"}</span>
          )}
        </Botao>
      </div>
    </form>
  );
}

