"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Botao from "@/componentes/ui/botao";
import Badge from "@/componentes/ui/badge";
import LivePreviewDanfse from "@/componentes/admin/nfse/LivePreviewDanfse";
import { requisicaoApi } from "@/lib/api";

export interface ItemCatalogoServicoNfse {
  id: number;
  codigoCnae: string;
  codigoCnaeFormatado: string;
  descricaoCnaeIbge: string;
  codigoTributacaoNacional: string;
  itemLc116: string;
  descricaoServicoLc116: string;
  codigoNbs: string;
  descricaoNbs: string;
  aliquotaIssReferencia: number;
  permiteDeducaoMateriais: boolean;
}

export interface ItemMaterialConjugado {
  descricao: string;
  ncm: string;
  quantidade: number;
  valorUnitario: number;
}

interface FormularioEmissaoNfseProps {
  emissaoId?: number;
}

export default function FormularioEmissaoNfse({ emissaoId }: FormularioEmissaoNfseProps) {
  const router = useRouter();
  const modoEdicao = Boolean(emissaoId);

  const [abaAtiva, setAbaAtiva] = useState<"tomador" | "servico" | "tributos" | "espelho">(
    "tomador"
  );
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [consultandoCnpj, setConsultandoCnpj] = useState(false);
  const [consultandoCep, setConsultandoCep] = useState(false);
  const [erro, setErro] = useState("");
  const [sucessoMsg, setSucessoMsg] = useState("");

  const [catalogoServicos, setCatalogoServicos] = useState<ItemCatalogoServicoNfse[]>([]);
  const [tomadoresRecentes, setTomadoresRecentes] = useState<any[]>([]);
  const [ambienteAtivo, setAmbienteAtivo] = useState("homologacao_sandbox");
  const [aliquotaCbsPadrao, setAliquotaCbsPadrao] = useState(0.9);
  const [aliquotaIbsPadrao, setAliquotaIbsPadrao] = useState(0.1);

  // Estado do Tomador
  const [tipoDocumento, setTipoDocumento] = useState<"CNPJ" | "CPF" | "NIF">("CNPJ");
  const [documento, setDocumento] = useState("");
  const [razaoSocial, setRazaoSocial] = useState("");
  const [nomeFantasia, setNomeFantasia] = useState("");
  const [inscricaoMunicipal, setInscricaoMunicipal] = useState("");
  const [emailTomador, setEmailTomador] = useState("");
  const [telefoneTomador, setTelefoneTomador] = useState("");
  const [cepTomador, setCepTomador] = useState("");
  const [logradouroTomador, setLogradouroTomador] = useState("");
  const [numeroTomador, setNumeroTomador] = useState("");
  const [complementoTomador, setComplementoTomador] = useState("");
  const [bairroTomador, setBairroTomador] = useState("");
  const [codigoMunicipioIbgeTomador, setCodigoMunicipioIbgeTomador] = useState("5101803");
  const [nomeMunicipioTomador, setNomeMunicipioTomador] = useState("Barra do Garças");
  const [ufTomador, setUfTomador] = useState("MT");

  // Estado do Serviço e Classificação Fiscal
  const [dataCompetencia, setDataCompetencia] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [codigoCnae, setCodigoCnae] = useState("6202300");
  const [codigoTributacaoNacional, setCodigoTributacaoNacional] = useState("010101");
  const [codigoNbs, setCodigoNbs] = useState("115021000");
  const [codigoMunicipioPrestacao, setCodigoMunicipioPrestacao] = useState("5101803");
  const [nomeMunicipioPrestacao, setNomeMunicipioPrestacao] = useState("Barra do Garças");
  const [discriminacaoServico, setDiscriminacaoServico] = useState("");
  const [informacoesComplementares, setInformacoesComplementares] = useState(
    "Documento emitido por ME/EPP optante pelo Simples Nacional. Não gera direito a crédito fiscal de IPI."
  );

  // Materiais Conjugados
  const [possuiMateriaisConjugados, setPossuiMateriaisConjugados] = useState(false);
  const [materiaisConjugados, setMateriaisConjugados] = useState<ItemMaterialConjugado[]>([]);

  // Valores e Tributos
  const [valorServicoBruto, setValorServicoBruto] = useState<number>(0);
  const [valorDescontoIncondicionado, setValorDescontoIncondicionado] = useState<number>(0);
  const [valorDescontoCondicionado, setValorDescontoCondicionado] = useState<number>(0);
  const [aliquotaIss, setAliquotaIss] = useState<number>(2.0);
  const [issRetido, setIssRetido] = useState<boolean>(false);
  const [valorRetencaoIrrf, setValorRetencaoIrrf] = useState<number>(0);
  const [valorRetencaoPis, setValorRetencaoPis] = useState<number>(0);
  const [valorRetencaoCofins, setValorRetencaoCofins] = useState<number>(0);
  const [valorRetencaoCsll, setValorRetencaoCsll] = useState<number>(0);
  const [valorRetencaoInss, setValorRetencaoInss] = useState<number>(0);

  useEffect(() => {
    async function carregarBase() {
      setCarregandoDados(true);
      try {
        const [resCat, resTom, resCfg] = await Promise.all([
          requisicaoApi<ItemCatalogoServicoNfse[]>("/admin/nfse/catalogo/servicos"),
          requisicaoApi<any[]>("/admin/nfse/tomadores"),
          requisicaoApi<any>("/admin/nfse/configuracoes"),
        ]);

        if (resCat.sucesso) {
          setCatalogoServicos(resCat.dados);
        }
        if (resTom.sucesso) {
          setTomadoresRecentes(resTom.dados);
        }
        if (resCfg.sucesso && resCfg.dados?.configuracao) {
          const cfg = resCfg.dados.configuracao;
          setAmbienteAtivo(cfg.ambienteSefin || "homologacao_sandbox");
          setAliquotaIss(Number(cfg.aliquotaIssPadraoSn || 2));
          setAliquotaCbsPadrao(Number(cfg.aliquotaCbsTeste2026 || 0.9));
          setAliquotaIbsPadrao(Number(cfg.aliquotaIbsTeste2026 || 0.1));
        }

        if (emissaoId) {
          const resEmissao = await requisicaoApi<any>(`/admin/nfse/emissoes/${emissaoId}`);
          if (resEmissao.sucesso && resEmissao.dados) {
            const e = resEmissao.dados;
            setTipoDocumento(e.tomadorTipoDocumento || "CNPJ");
            setDocumento(e.tomadorDocumento || "");
            setRazaoSocial(e.tomadorRazaoSocial || "");
            setEmailTomador(e.tomadorEmail || "");
            setTelefoneTomador(e.tomadorTelefone || "");
            setCepTomador(e.tomadorCep || "");
            setLogradouroTomador(e.tomadorLogradouro || "");
            setNumeroTomador(e.tomadorNumero || "");
            setComplementoTomador(e.tomadorComplemento || "");
            setBairroTomador(e.tomadorBairro || "");
            setCodigoMunicipioIbgeTomador(e.tomadorCodigoMunicipioIbge || "5101803");
            setNomeMunicipioTomador(e.tomadorNomeMunicipio || "Barra do Garças");
            setUfTomador(e.tomadorUf || "MT");
            setDataCompetencia(e.dataCompetencia || new Date().toISOString().slice(0, 10));
            setCodigoCnae(e.codigoCnae || "6202300");
            setCodigoTributacaoNacional(e.codigoTributacaoNacional || "010101");
            setCodigoNbs(e.codigoNbs || "115021000");
            setCodigoMunicipioPrestacao(e.codigoMunicipioPrestacao || "5101803");
            setDiscriminacaoServico(e.discriminacaoServico || "");
            setInformacoesComplementares(e.informacoesComplementares || "");
            setValorServicoBruto(Number(e.valorServicoBruto || 0));
            setValorDescontoIncondicionado(Number(e.valorDescontoIncondicionado || 0));
            setValorDescontoCondicionado(Number(e.valorDescontoCondicionado || 0));
            setAliquotaIss(Number(e.aliquotaIss || 2));
            setIssRetido(Boolean(e.issRetido));
            setValorRetencaoIrrf(Number(e.valorRetencaoIrrf || 0));
            setValorRetencaoPis(Number(e.valorRetencaoPis || 0));
            setValorRetencaoCofins(Number(e.valorRetencaoCofins || 0));
            setValorRetencaoCsll(Number(e.valorRetencaoCsll || 0));
            setValorRetencaoInss(Number(e.valorRetencaoInss || 0));

            if (e.itensMateriaisJson) {
              try {
                const parsed = JSON.parse(e.itensMateriaisJson);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  setPossuiMateriaisConjugados(true);
                  setMateriaisConjugados(parsed);
                }
              } catch {}
            }
          }
        }
      } finally {
        setCarregandoDados(false);
      }
    }

    carregarBase();
  }, [emissaoId]);

  const servicoSelecionado = useMemo(() => {
    return catalogoServicos.find(
      (item) =>
        item.codigoCnae === codigoCnae &&
        item.codigoTributacaoNacional === codigoTributacaoNacional
    );
  }, [catalogoServicos, codigoCnae, codigoTributacaoNacional]);

  const totalMateriaisConjugados = useMemo(() => {
    if (!possuiMateriaisConjugados) return 0;
    return Number(
      materiaisConjugados
        .reduce(
          (acc, item) => acc + Number(item.quantidade || 0) * Number(item.valorUnitario || 0),
          0
        )
        .toFixed(2)
    );
  }, [possuiMateriaisConjugados, materiaisConjugados]);

  const calculosFiscais = useMemo(() => {
    const bruto = Number(valorServicoBruto || 0);
    const descIncond = Number(valorDescontoIncondicionado || 0);
    const deducaoMat = possuiMateriaisConjugados ? totalMateriaisConjugados : 0;
    const baseIss = Math.max(0, Number((bruto - descIncond - deducaoMat).toFixed(2)));
    const vIss = Number(((baseIss * Number(aliquotaIss || 0)) / 100).toFixed(2));
    const retFederais =
      Number(valorRetencaoIrrf || 0) +
      Number(valorRetencaoPis || 0) +
      Number(valorRetencaoCofins || 0) +
      Number(valorRetencaoCsll || 0) +
      Number(valorRetencaoInss || 0);
    const totalRetido = retFederais + (issRetido ? vIss : 0);
    const valorLiquido = Math.max(0, Number((bruto - descIncond - totalRetido).toFixed(2)));
    const vCbs = Number(((baseIss * aliquotaCbsPadrao) / 100).toFixed(2));
    const vIbs = Number(((baseIss * aliquotaIbsPadrao) / 100).toFixed(2));

    return {
      bruto,
      descIncond,
      deducaoMat,
      baseIss,
      vIss,
      retFederais,
      totalRetido,
      valorLiquido,
      vCbs,
      vIbs,
    };
  }, [
    valorServicoBruto,
    valorDescontoIncondicionado,
    possuiMateriaisConjugados,
    totalMateriaisConjugados,
    aliquotaIss,
    issRetido,
    valorRetencaoIrrf,
    valorRetencaoPis,
    valorRetencaoCofins,
    valorRetencaoCsll,
    valorRetencaoInss,
    aliquotaCbsPadrao,
    aliquotaIbsPadrao,
  ]);

  const handleConsultarCnpjNaReceita = async () => {
    const docLimpo = documento.replace(/\D/g, "");
    if (docLimpo.length !== 14) {
      setErro("Informe um CNPJ com 14 dígitos numéricos para busca automática na Receita Federal.");
      return;
    }

    setErro("");
    setConsultandoCnpj(true);
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/consulta-cnpj/${docLimpo}`);
      if (res.sucesso && res.dados) {
        const d = res.dados;
        setTipoDocumento("CNPJ");
        setDocumento(d.cnpj || docLimpo);
        setRazaoSocial(d.razaoSocial || "");
        setNomeFantasia(d.nomeFantasia || "");
        setCepTomador(d.cep || "");
        setLogradouroTomador(d.logradouro || "");
        setNumeroTomador(d.numero || "S/N");
        setComplementoTomador(d.complemento || "");
        setBairroTomador(d.bairro || "");
        setNomeMunicipioTomador(d.nomeMunicipio || "Barra do Garças");
        setUfTomador(d.uf || "MT");
        setCodigoMunicipioIbgeTomador(d.codigoMunicipioIbge || "5101803");
        if (d.email) setEmailTomador(d.email);
        if (d.telefone) setTelefoneTomador(d.telefone);
        setSucessoMsg(
          `CNPJ consultado com sucesso: ${d.razaoSocial} (${d.nomeMunicipio}/${d.uf} — IBGE ${d.codigoMunicipioIbge})`
        );
      } else {
        setErro(
          (!res.sucesso && res.erro?.mensagem) ||
            "Não foi possível consultar este CNPJ automaticamente. Preencha manualmente."
        );
      }
    } finally {
      setConsultandoCnpj(false);
    }
  };

  const handleConsultarCep = async () => {
    const cepLimpo = cepTomador.replace(/\D/g, "");
    if (cepLimpo.length !== 8) {
      setErro("Informe um CEP válido com 8 dígitos.");
      return;
    }

    setErro("");
    setConsultandoCep(true);
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/consulta-cep/${cepLimpo}`);
      if (res.sucesso && res.dados) {
        const d = res.dados;
        setLogradouroTomador(d.logradouro || logradouroTomador);
        setBairroTomador(d.bairro || bairroTomador);
        setNomeMunicipioTomador(d.nomeMunicipio || nomeMunicipioTomador);
        setUfTomador(d.uf || ufTomador);
        setCodigoMunicipioIbgeTomador(d.codigoMunicipioIbge || "5101803");
      } else {
        setErro("CEP não encontrado na base ViaCEP/IBGE.");
      }
    } finally {
      setConsultandoCep(false);
    }
  };

  const handleSelecionarTomadorSalvo = (idStr: string) => {
    const tom = tomadoresRecentes.find((t) => String(t.id) === idStr);
    if (!tom) return;
    setTipoDocumento(tom.tipoDocumento || "CNPJ");
    setDocumento(tom.documento || "");
    setRazaoSocial(tom.nomeRazaoSocial || "");
    setNomeFantasia(tom.nomeFantasia || "");
    setInscricaoMunicipal(tom.inscricaoMunicipal || "");
    setEmailTomador(tom.email || "");
    setTelefoneTomador(tom.telefone || "");
    setCepTomador(tom.cep || "");
    setLogradouroTomador(tom.logradouro || "");
    setNumeroTomador(tom.numero || "");
    setComplementoTomador(tom.complemento || "");
    setBairroTomador(tom.bairro || "");
    setCodigoMunicipioIbgeTomador(tom.codigoMunicipioIbge || "5101803");
    setNomeMunicipioTomador(tom.nomeMunicipio || "Barra do Garças");
    setUfTomador(tom.uf || "MT");
  };

  const handleSelecionarItemCatalogo = (chaveCombinada: string) => {
    const [cnae, ctrib, nbs] = chaveCombinada.split("|");
    if (!cnae || !ctrib) return;
    setCodigoCnae(cnae);
    setCodigoTributacaoNacional(ctrib);
    if (nbs) setCodigoNbs(nbs);

    const item = catalogoServicos.find(
      (i) => i.codigoCnae === cnae && i.codigoTributacaoNacional === ctrib
    );
    if (item) {
      setAliquotaIss(Number(item.aliquotaIssReferencia || 2));
    }
  };

  const aplicarTemplateDiscriminacao = (tipo: "software" | "saas" | "consultoria" | "trafego") => {
    const competenciaFormatada = dataCompetencia.split("-").reverse().slice(1).join("/");
    if (tipo === "software") {
      setDiscriminacaoServico(
        `Prestação de serviços de engenharia de software, análise, arquitetura e desenvolvimento de sistema corporativo sob encomenda (Competência ${competenciaFormatada}), conforme contrato comercial firmado entre as partes.`
      );
    } else if (tipo === "saas") {
      setDiscriminacaoServico(
        `Licenciamento mensal de direito de uso de plataforma digital corporativa e módulos de automação inteligente em nuvem (Competência ${competenciaFormatada}).`
      );
    } else if (tipo === "consultoria") {
      setDiscriminacaoServico(
        `Consultoria especializada em Tecnologia da Informação, Arquitetura Cloud, Segurança Cibernética, Conformidade LGPD e Inteligência Artificial (Competência ${competenciaFormatada}).`
      );
    } else if (tipo === "trafego") {
      setDiscriminacaoServico(
        `Planejamento estratégico de mídia de performance, gestão de campanhas de tráfego pago (Google Ads / Meta Ads) e otimização de funis de conversão comercial (Competência ${competenciaFormatada}).`
      );
    }
  };

  const handleSubmeter = async (emitirAgora: boolean) => {
    setErro("");
    setSucessoMsg("");

    if (!documento.replace(/\D/g, "") || !razaoSocial.trim()) {
      setErro("Preencha o CNPJ/CPF e a Razão Social/Nome do Tomador do Serviço.");
      setAbaAtiva("tomador");
      return;
    }

    if (discriminacaoServico.trim().length < 10) {
      setErro("A discriminação detalhada do serviço deve conter pelo menos 10 caracteres.");
      setAbaAtiva("servico");
      return;
    }

    if (Number(valorServicoBruto) <= 0) {
      setErro("Informe um Valor Bruto do Serviço maior que R$ 0,00.");
      setAbaAtiva("tributos");
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        tomador: {
          tipoDocumento,
          documento: documento.replace(/\D/g, ""),
          razaoSocial: razaoSocial.trim(),
          nomeFantasia: nomeFantasia.trim(),
          inscricaoMunicipal: inscricaoMunicipal.trim(),
          email: emailTomador.trim(),
          telefone: telefoneTomador.replace(/\D/g, ""),
          cep: cepTomador.replace(/\D/g, ""),
          logradouro: logradouroTomador.trim(),
          numero: numeroTomador.trim() || "S/N",
          complemento: complementoTomador.trim(),
          bairro: bairroTomador.trim() || "Centro",
          codigoMunicipioIbge: codigoMunicipioIbgeTomador.replace(/\D/g, "") || "5101803",
          nomeMunicipio: nomeMunicipioTomador.trim() || "Barra do Garças",
          uf: ufTomador.trim().toUpperCase() || "MT",
        },
        dataCompetencia,
        codigoCnae: codigoCnae.replace(/\D/g, ""),
        codigoTributacaoNacional: codigoTributacaoNacional.replace(/\D/g, ""),
        codigoNbs: codigoNbs.replace(/\D/g, ""),
        discriminacaoServico: discriminacaoServico.trim(),
        informacoesComplementares: informacoesComplementares.trim(),
        codigoMunicipioPrestacao: codigoMunicipioPrestacao.replace(/\D/g, "") || "5101803",
        nomeMunicipioPrestacao: nomeMunicipioPrestacao.trim() || "Barra do Garças",
        possuiMateriaisConjugados,
        materiaisConjugadosJson: possuiMateriaisConjugados
          ? JSON.stringify(materiaisConjugados)
          : "",
        valorMateriaisConjugados: totalMateriaisConjugados,
        valorServicoBruto: Number(valorServicoBruto),
        valorDescontoIncondicionado: Number(valorDescontoIncondicionado || 0),
        valorDescontoCondicionado: Number(valorDescontoCondicionado || 0),
        valorDeducoes: totalMateriaisConjugados,
        issRetido,
        aliquotaIss: Number(aliquotaIss),
        valorRetencaoIrrf: Number(valorRetencaoIrrf || 0),
        valorRetencaoPis: Number(valorRetencaoPis || 0),
        valorRetencaoCofins: Number(valorRetencaoCofins || 0),
        valorRetencaoCsll: Number(valorRetencaoCsll || 0),
        valorRetencaoInss: Number(valorRetencaoInss || 0),
        emitirAgora,
      };

      const res = await requisicaoApi<any>(
        modoEdicao ? `/admin/nfse/emissoes/${emissaoId}` : "/admin/nfse/emissoes",
        {
          method: modoEdicao ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      if (res.sucesso && res.dados) {
        router.push(`/admin/nfse/${res.dados.id}`);
      } else {
        setErro(
          (!res.sucesso && res.erro?.mensagem) ||
            "Falha ao processar a Declaração de Prestação de Serviços (DPS)."
        );
      }
    } finally {
      setSalvando(false);
    }
  };

  if (carregandoDados) {
    return (
      <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400">
        Carregando motor tributário e catálogos oficiais CNAE / LC 116 / NBS...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner de Ambiente Ativo */}
      <div
        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
          ambienteAtivo === "producao"
            ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-500/40 dark:text-emerald-200"
            : "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-500/40 dark:text-amber-200"
        }`}
      >
        <div className="flex items-center gap-3">
          <Badge variante={ambienteAtivo === "producao" ? "sucesso" : "atencao"}>
            {ambienteAtivo === "producao"
              ? "PRODUÇÃO OFICIAL (VALOR FISCAL)"
              : ambienteAtivo === "homologacao_sefin"
              ? "HOMOLOGAÇÃO SEFIN NACIONAL (PRODUÇÃO RESTRITA)"
              : "HOMOLOGAÇÃO SANDBOX ASSISTIDA (SEM VALOR FISCAL)"}
          </Badge>
          <span className="text-xs sm:text-sm">
            Prestador: <strong>Intervia LTDA (10.388.952/0001-88)</strong> • Barra do Garças -
            MT (IBGE 5101803)
          </span>
        </div>
        <Link
          href="/admin/nfse/configuracoes"
          className="text-xs font-semibold underline hover:opacity-80"
        >
          Alterar Ambiente / Certificado A1
        </Link>
      </div>

      {erro && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-red-950/60 border border-rose-200 dark:border-red-500/40 text-rose-800 dark:text-red-200 text-sm">
          ⚠️ {erro}
        </div>
      )}

      {sucessoMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-sm">
          ✅ {sucessoMsg}
        </div>
      )}

      {/* Navegação por Abas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-white dark:bg-slate-900/90 p-2 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        {[
          { id: "tomador", titulo: "1. Tomador & Localidade" },
          { id: "servico", titulo: "2. CNAE, LC 116 & NBS" },
          { id: "tributos", titulo: "3. Valores, ISS & IBS/CBS" },
          { id: "espelho", titulo: "4. Espelho & Transmissão" },
        ].map((aba) => (
          <button
            key={aba.id}
            type="button"
            onClick={() => setAbaAtiva(aba.id as any)}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              abaAtiva === aba.id
                ? "bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
            }`}
          >
            {aba.titulo}
          </button>
        ))}
      </div>

      {/* ABA 1: TOMADOR DO SERVIÇO */}
      {abaAtiva === "tomador" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Identificação do Tomador do Serviço (Cliente B2B / B2C)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consulte o CNPJ direto na base governamental ou selecione um cliente recorrente.
              </p>
            </div>
            {tomadoresRecentes.length > 0 && (
              <select
                onChange={(e) => handleSelecionarTomadorSalvo(e.target.value)}
                defaultValue=""
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="">⚡ Carregar Tomador Cadastrado...</option>
                {tomadoresRecentes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nomeRazaoSocial} ({t.documento})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tipo de Documento
              </label>
              <select
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                <option value="CNPJ">CNPJ (Pessoa Jurídica)</option>
                <option value="CPF">CPF (Pessoa Física)</option>
                <option value="NIF">NIF (Exterior)</option>
              </select>
            </div>

            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Número do {tipoDocumento} *
              </label>
              <input
                type="text"
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                placeholder={tipoDocumento === "CNPJ" ? "00.000.000/0001-00" : "000.000.000-00"}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="md:col-span-4 flex items-end">
              {tipoDocumento === "CNPJ" && (
                <Botao
                  type="button"
                  variante="secundario"
                  onClick={handleConsultarCnpjNaReceita}
                  disabled={consultandoCnpj}
                  className="w-full"
                >
                  {consultandoCnpj
                    ? "Consultando Receita/IBGE..."
                    : "🔍 Buscar CNPJ na Receita / IBGE"}
                </Botao>
              )}
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Razão Social / Nome Completo *
              </label>
              <input
                type="text"
                value={razaoSocial}
                onChange={(e) => setRazaoSocial(e.target.value)}
                placeholder="Ex: Empresa Cliente Tecnologia S.A."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nome Fantasia
              </label>
              <input
                type="text"
                value={nomeFantasia}
                onChange={(e) => setNomeFantasia(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Inscrição Municipal
              </label>
              <input
                type="text"
                value={inscricaoMunicipal}
                onChange={(e) => setInscricaoMunicipal(e.target.value)}
                placeholder="Opcional"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">CEP *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cepTomador}
                  onChange={(e) => setCepTomador(e.target.value)}
                  placeholder="78600-000"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
                />
                <button
                  type="button"
                  onClick={handleConsultarCep}
                  disabled={consultandoCep}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-cyan-300 dark:border-slate-700 text-xs font-bold rounded-lg shrink-0"
                >
                  {consultandoCep ? "..." : "CEP"}
                </button>
              </div>
            </div>

            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Logradouro</label>
              <input
                type="text"
                value={logradouroTomador}
                onChange={(e) => setLogradouroTomador(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Número</label>
              <input
                type="text"
                value={numeroTomador}
                onChange={(e) => setNumeroTomador(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bairro</label>
              <input
                type="text"
                value={bairroTomador}
                onChange={(e) => setBairroTomador(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Código Município IBGE (7 dígitos) *
              </label>
              <input
                type="text"
                value={codigoMunicipioIbgeTomador}
                onChange={(e) => setCodigoMunicipioIbgeTomador(e.target.value)}
                maxLength={7}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-cyan-600 dark:text-cyan-300 font-mono font-semibold"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Município</label>
              <input
                type="text"
                value={nomeMunicipioTomador}
                onChange={(e) => setNomeMunicipioTomador(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">UF</label>
              <input
                type="text"
                value={ufTomador}
                onChange={(e) => setUfTomador(e.target.value.toUpperCase())}
                maxLength={2}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white uppercase font-bold"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                E-mail para envio do XML / DANFSE
              </label>
              <input
                type="email"
                value={emailTomador}
                onChange={(e) => setEmailTomador(e.target.value)}
                placeholder="financeiro@cliente.com.br"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
            <Botao type="button" onClick={() => setAbaAtiva("servico")}>
              Próximo: Classificação CNAE & Serviço →
            </Botao>
          </div>
        </div>
      )}

      {/* ABA 2: SERVIÇO, CNAE, LC 116 E NBS */}
      {abaAtiva === "servico" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Classificação Fiscal Nacional (CNAE IBGE × Item LC 116/03 × NBS)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Selecione a atividade econômica habilitada no CNPJ da Intervia. Os códigos
              cTribNac (6 dígitos) e NBS (9 dígitos) são vinculados automaticamente.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-9">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catálogo Oficial CNAE × Lista Nacional de Serviços (LC 116/03) × NBS *
              </label>
              <select
                value={`${codigoCnae}|${codigoTributacaoNacional}|${codigoNbs}`}
                onChange={(e) => handleSelecionarItemCatalogo(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {catalogoServicos.map((item) => (
                  <option
                    key={item.id}
                    value={`${item.codigoCnae}|${item.codigoTributacaoNacional}|${item.codigoNbs}`}
                  >
                    CNAE {item.codigoCnaeFormatado} — LC 116 ({item.itemLc116} / cTribNac{" "}
                    {item.codigoTributacaoNacional}) — NBS {item.codigoNbs} —{" "}
                    {item.descricaoServicoLc116}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Data de Competência *
              </label>
              <input
                type="date"
                value={dataCompetencia}
                onChange={(e) => setDataCompetencia(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] uppercase text-slate-500 dark:text-slate-400 block">
                Subclasse CNAE (IBGE)
              </span>
              <strong className="text-sm text-cyan-600 dark:text-cyan-400 font-mono">{codigoCnae}</strong>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                {servicoSelecionado?.descricaoCnaeIbge || "Desenvolvimento de sistemas"}
              </p>
            </div>

            <div className="md:col-span-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] uppercase text-slate-500 dark:text-slate-400 block">
                Código Tributação Nacional (cTribNac - LC 116)
              </span>
              <strong className="text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                {codigoTributacaoNacional} (Item {servicoSelecionado?.itemLc116 || "01.01"})
              </strong>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                {servicoSelecionado?.descricaoServicoLc116}
              </p>
            </div>

            <div className="md:col-span-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] uppercase text-slate-500 dark:text-slate-400 block">
                Código NBS (9 dígitos - Padrão 2026)
              </span>
              <strong className="text-sm text-purple-600 dark:text-purple-400 font-mono">{codigoNbs}</strong>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{servicoSelecionado?.descricaoNbs}</p>
            </div>

            <div className="md:col-span-12">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Discriminação Detalhada dos Serviços Prestados *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => aplicarTemplateDiscriminacao("software")}
                    className="text-[11px] px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-cyan-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-cyan-300 dark:border-transparent font-medium"
                  >
                    + Template Software Sob Medida
                  </button>
                  <button
                    type="button"
                    onClick={() => aplicarTemplateDiscriminacao("saas")}
                    className="text-[11px] px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-cyan-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-cyan-300 dark:border-transparent font-medium"
                  >
                    + Template Licenciamento SaaS
                  </button>
                  <button
                    type="button"
                    onClick={() => aplicarTemplateDiscriminacao("consultoria")}
                    className="text-[11px] px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-cyan-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-cyan-300 dark:border-transparent font-medium"
                  >
                    + Template Consultoria TI & IA
                  </button>
                  <button
                    type="button"
                    onClick={() => aplicarTemplateDiscriminacao("trafego")}
                    className="text-[11px] px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-cyan-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-cyan-300 dark:border-transparent font-medium"
                  >
                    + Template Tráfego Pago & Mídia
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={discriminacaoServico}
                onChange={(e) => setDiscriminacaoServico(e.target.value)}
                placeholder="Descreva detalhadamente os serviços prestados, número de contrato, entregáveis, competência e dados bancários para recebimento..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            {/* Materiais / Produtos Conjugados */}
            <div className="md:col-span-12 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Serviços e Materiais/Produtos Conjugados (Opcional)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Vincule hardwares, licenças físicas ou materiais aplicados na prestação quando
                    permitido pelo item da LC 116/03.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={possuiMateriaisConjugados}
                  onChange={(e) => setPossuiMateriaisConjugados(e.target.checked)}
                  className="h-5 w-5 accent-cyan-500"
                />
              </div>

              {possuiMateriaisConjugados && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  {materiaisConjugados.map((mat, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        placeholder="Descrição do material/equipamento"
                        value={mat.descricao}
                        onChange={(e) => {
                          const copia = [...materiaisConjugados];
                          copia[idx].descricao = e.target.value;
                          setMateriaisConjugados(copia);
                        }}
                        className="sm:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="NCM (8 dígitos)"
                        value={mat.ncm}
                        onChange={(e) => {
                          const copia = [...materiaisConjugados];
                          copia[idx].ncm = e.target.value;
                          setMateriaisConjugados(copia);
                        }}
                        className="sm:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-mono"
                      />
                      <input
                        type="number"
                        placeholder="Qtd"
                        value={mat.quantidade}
                        onChange={(e) => {
                          const copia = [...materiaisConjugados];
                          copia[idx].quantidade = Number(e.target.value);
                          setMateriaisConjugados(copia);
                        }}
                        className="sm:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Valor Unit. (R$)"
                        value={mat.valorUnitario}
                        onChange={(e) => {
                          const copia = [...materiaisConjugados];
                          copia[idx].valorUnitario = Number(e.target.value);
                          setMateriaisConjugados(copia);
                        }}
                        className="sm:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMateriaisConjugados(materiaisConjugados.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 bg-rose-50 text-rose-700 border border-rose-200 dark:bg-red-950/60 dark:text-red-300 dark:border-transparent rounded text-xs font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setMateriaisConjugados([
                        ...materiaisConjugados,
                        { descricao: "", ncm: "84713019", quantidade: 1, valorUnitario: 0 },
                      ])
                    }
                    className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline font-medium"
                  >
                    + Adicionar item de material conjugado
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <Botao type="button" variante="fantasma" onClick={() => setAbaAtiva("tomador")}>
              ← Voltar ao Tomador
            </Botao>
            <Botao type="button" onClick={() => setAbaAtiva("tributos")}>
              Próximo: Valores, ISS & IBS/CBS 2026 →
            </Botao>
          </div>
        </div>
      )}

      {/* ABA 3: VALORES, ISSQN, RETENÇÕES E REFORMA TRIBUTÁRIA 2026 */}
      {abaAtiva === "tributos" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Apuração de Valores, ISSQN, Retenções Federais e Reforma Tributária (LC 214/2025)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cálculo automático em tempo real conforme as regras do Simples Nacional e destaque
              informativo de CBS (0,9%) e IBS (0,1%) vigentes em novembro de 2026.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-1">
                Valor Bruto do Serviço (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={valorServicoBruto}
                onChange={(e) => setValorServicoBruto(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-emerald-500/50 rounded-lg px-3 py-2.5 text-base font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Desconto Incondicionado (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={valorDescontoIncondicionado}
                onChange={(e) => setValorDescontoIncondicionado(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alíquota ISSQN (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="5"
                value={aliquotaIss}
                onChange={(e) => setAliquotaIss(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={issRetido}
                  onChange={(e) => setIssRetido(e.target.checked)}
                  className="h-4 w-4 accent-cyan-500"
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  ISSQN Retido pelo Tomador
                </span>
              </label>
            </div>
          </div>

          {/* Retenções Federais */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Retenções Federais na Fonte (Opcional — IRRF / PIS / COFINS / CSLL / INSS)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">IRRF (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={valorRetencaoIrrf}
                  onChange={(e) => setValorRetencaoIrrf(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">PIS (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={valorRetencaoPis}
                  onChange={(e) => setValorRetencaoPis(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">COFINS (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={valorRetencaoCofins}
                  onChange={(e) => setValorRetencaoCofins(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">CSLL (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={valorRetencaoCsll}
                  onChange={(e) => setValorRetencaoCsll(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">INSS / CP (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={valorRetencaoInss}
                  onChange={(e) => setValorRetencaoInss(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Resumo Tributário Calculado */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block">Base de Cálculo ISS</span>
              <strong className="text-base text-slate-900 dark:text-white font-mono">
                R$ {calculosFiscais.baseIss.toFixed(2)}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block">
                ISSQN ({aliquotaIss.toFixed(2)}%)
              </span>
              <strong className="text-base text-cyan-600 dark:text-cyan-400 font-mono">
                R$ {calculosFiscais.vIss.toFixed(2)}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block">
                CBS 2026 ({aliquotaCbsPadrao}%)
              </span>
              <strong className="text-base text-purple-700 dark:text-purple-300 font-mono">
                R$ {calculosFiscais.vCbs.toFixed(2)}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block">
                IBS 2026 ({aliquotaIbsPadrao}%)
              </span>
              <strong className="text-base text-purple-700 dark:text-purple-300 font-mono">
                R$ {calculosFiscais.vIbs.toFixed(2)}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/40">
              <span className="text-[11px] text-emerald-800 dark:text-emerald-300 block font-semibold">
                VALOR LÍQUIDO DA NFS-e
              </span>
              <strong className="text-lg text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                R$ {calculosFiscais.valorLiquido.toFixed(2)}
              </strong>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <Botao type="button" variante="fantasma" onClick={() => setAbaAtiva("servico")}>
              ← Voltar ao Serviço
            </Botao>
            <Botao type="button" onClick={() => setAbaAtiva("espelho")}>
              Próximo: Revisar Espelho da Nota →
            </Botao>
          </div>
        </div>
      )}

      {/* ABA 4: ESPELHO PRÉ-EMISSÃO & TRANSMISSÃO */}
      {abaAtiva === "espelho" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Espelho de Conferência da DPS (Padrão Nacional v1.01)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Revise os dados antes de salvar como Rascunho ou assinar e transmitir para a Sefin
                  Nacional / Homologação.
                </p>
              </div>
              <Badge variante={ambienteAtivo === "producao" ? "sucesso" : "atencao"}>
                Ambiente: {ambienteAtivo.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase block">
                  Prestador (Emitente)
                </span>
                <p className="text-slate-900 dark:text-white font-semibold">
                  Intervia LTDA — CNPJ 10.388.952/0001-88
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Município Emissor: Barra do Garças - MT (IBGE 5101803) • Optante Simples Nacional
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase block">
                  Tomador do Serviço (Destinatário)
                </span>
                <p className="text-slate-900 dark:text-white font-semibold">
                  {razaoSocial || "Não informado"} — {tipoDocumento}: {documento || "Não informado"}
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {logradouroTomador}, {numeroTomador} - {bairroTomador} • {nomeMunicipioTomador}/
                  {ufTomador} (IBGE {codigoMunicipioIbgeTomador})
                </p>
              </div>

              <div className="md:col-span-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase block">
                  Enquadramento Tributário Nacional & Discriminação
                </span>
                <div className="flex flex-wrap gap-3 text-cyan-600 dark:text-cyan-300 font-mono font-medium">
                  <span>CNAE: {codigoCnae}</span>
                  <span>•</span>
                  <span>cTribNac (LC 116): {codigoTributacaoNacional}</span>
                  <span>•</span>
                  <span>NBS: {codigoNbs}</span>
                  <span>•</span>
                  <span>Competência: {dataCompetencia}</span>
                </div>
                <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap pt-1">{discriminacaoServico}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <Botao type="button" variante="fantasma" onClick={() => setAbaAtiva("tributos")}>
                ← Voltar aos Valores
              </Botao>

              <div className="flex flex-wrap gap-3">
                <Botao
                  type="button"
                  variante="secundario"
                  disabled={salvando}
                  onClick={() => handleSubmeter(false)}
                >
                  {salvando ? "Processando..." : "💾 Salvar Rascunho"}
                </Botao>

                <Botao
                  type="button"
                  variante="primario"
                  disabled={salvando}
                  onClick={() => handleSubmeter(true)}
                >
                  {salvando
                    ? "Assinando e Transmitindo..."
                    : ambienteAtivo === "producao"
                    ? "🚀 Assinar XML e Emitir NFS-e"
                    : "🧪 Emitir em Homologação"}
                </Botao>
              </div>
            </div>
          </div>

          {/* Coluna Direita: Live Preview Realista do DANFSE */}
          <div className="lg:col-span-5">
            <LivePreviewDanfse
              dataCompetencia={dataCompetencia}
              tomador={{
                razaoSocial,
                tipoDocumento,
                documento,
                email: emailTomador,
                telefone: telefoneTomador,
                municipio: nomeMunicipioTomador,
                uf: ufTomador,
                logradouro: logradouroTomador,
                numero: numeroTomador,
                bairro: bairroTomador,
                cep: cepTomador,
              }}
              servico={{
                discriminacao: discriminacaoServico,
                codigoCnae,
                codigoTributacaoNacional,
                codigoNbs,
                municipioPrestacao: `${nomeMunicipioPrestacao}/${ufTomador}`,
              }}
              valores={{
                valorServicoBruto: calculosFiscais.bruto,
                descontoIncondicionado: calculosFiscais.descIncond,
                aliquotaIss,
                valorIss: calculosFiscais.vIss,
                issRetido,
                retencaoIrrf: Number(valorRetencaoIrrf || 0),
                retencaoPis: Number(valorRetencaoPis || 0),
                retencaoCofins: Number(valorRetencaoCofins || 0),
                retencaoCsll: Number(valorRetencaoCsll || 0),
                retencaoInss: Number(valorRetencaoInss || 0),
                valorLiquido: calculosFiscais.valorLiquido,
                cbsCalculada: calculosFiscais.vCbs,
                ibsCalculado: calculosFiscais.vIbs,
              }}
              ambiente={ambienteAtivo}
            />
          </div>
        </div>
      )}
    </div>
  );
}
