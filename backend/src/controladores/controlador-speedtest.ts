import os from "os";
import { Request, Response } from "express";
import { ErroNegocioSpeedtest, speedtestService } from "../servicos/speedtest/SpeedtestService";

let cacheIpExterno: { ip: string; expiraEm: number } | null = null;
const cacheIspPorIp = new Map<
  string,
  { isp: string; org: string; asn: string; cidade: string; uf: string; expiraEm: number }
>();

const REGEX_IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const REGEX_IPV6 = /^[0-9a-fA-F:]{3,45}$/;
const REGEX_IP_VALIDO = /^(?:(?:\d{1,3}\.){3}\d{1,3}|[0-9a-fA-F:]{3,45})$/;

export class ControladorSpeedtest {
  private limparIp(valor?: string | null): string {
    if (!valor) return "";
    return valor.replace(/^::ffff:/i, "").trim();
  }

  private ehIpv4(ip?: string | null): boolean {
    return Boolean(ip && REGEX_IPV4.test(ip));
  }

  private ehIpv6(ip?: string | null): boolean {
    return Boolean(ip && ip.includes(":") && REGEX_IPV6.test(ip));
  }

  /**
   * Ordem rigorosa de leitura atrás de Cloudflare / Nginx / Hostinger CDN:
   * 1. CF-Connecting-IP
   * 2. X-Real-IP
   * 3. Primeiro IP válido de X-Forwarded-For (split(',')[0].trim())
   * 4. Fallback req.ip / req.socket.remoteAddress
   */
  private extrairIp(req: Request): string {
    const lerCabecalho = (nome: string): string => {
      const val = req.headers[nome];
      return Array.isArray(val) ? val[0] || "" : typeof val === "string" ? val : "";
    };

    const candidatos: string[] = [];

    const cfIp = this.limparIp(lerCabecalho("cf-connecting-ip"));
    if (cfIp && REGEX_IP_VALIDO.test(cfIp)) candidatos.push(cfIp);

    const xRealIp = this.limparIp(lerCabecalho("x-real-ip"));
    if (xRealIp && REGEX_IP_VALIDO.test(xRealIp)) candidatos.push(xRealIp);

    const xff = lerCabecalho("x-forwarded-for");
    if (xff) {
      for (const parte of xff.split(",")) {
        const ip = this.limparIp(parte);
        if (ip && REGEX_IP_VALIDO.test(ip)) candidatos.push(ip);
      }
    }

    const reqIp = this.limparIp(req.ip || req.socket?.remoteAddress || "");
    if (reqIp && REGEX_IP_VALIDO.test(reqIp)) candidatos.push(reqIp);

    const primeiroPublico = candidatos.find((ip) => !this.isIpPrivadoOuLoopback(ip));
    return primeiroPublico || candidatos[0] || "127.0.0.1";
  }

  private isIpPrivadoOuLoopback(ip: string): boolean {
    const lower = ip.toLowerCase();
    return (
      lower === "::1" ||
      lower === "127.0.0.1" ||
      lower.startsWith("10.") ||
      lower.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(lower) ||
      lower.startsWith("fe80:") ||
      lower.startsWith("fc") ||
      lower.startsWith("fd")
    );
  }

  private obterIpLocalRede(): string {
    try {
      const interfaces = os.networkInterfaces();
      for (const lista of Object.values(interfaces)) {
        if (!lista) continue;
        for (const item of lista) {
          if (item.family === "IPv4" && !item.internal && item.address) {
            return item.address;
          }
        }
      }
    } catch {
      // ignora erro de leitura de interfaces
    }
    return "127.0.0.1";
  }

  private async resolverIpExterno(ipReq: string): Promise<string> {
    if (!this.isIpPrivadoOuLoopback(ipReq)) {
      return ipReq;
    }
    const agora = Date.now();
    if (cacheIpExterno && cacheIpExterno.expiraEm > agora) {
      return cacheIpExterno.ip;
    }
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      const resp = await fetch("https://api.ipify.org?format=json", { signal: ctrl.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const json = (await resp.json()) as { ip?: string };
        if (json?.ip && typeof json.ip === "string") {
          cacheIpExterno = { ip: json.ip.trim(), expiraEm: agora + 5 * 60 * 1000 };
          return cacheIpExterno.ip;
        }
      }
    } catch {
      // fallback para ipReq se offline
    }
    return ipReq;
  }

  private async resolverMetadadosIsp(ip: string): Promise<{
    isp: string;
    org: string;
    asn: string;
    cidade: string;
    uf: string;
  }> {
    const fallback = {
      isp: "Provedor de Internet Local",
      org: "",
      asn: "",
      cidade: "Barra do Garças",
      uf: "MT",
    };
    if (!ip || this.isIpPrivadoOuLoopback(ip) || !REGEX_IP_VALIDO.test(ip)) {
      return fallback;
    }
    const agora = Date.now();
    const emCache = cacheIspPorIp.get(ip);
    if (emCache && emCache.expiraEm > agora) {
      return emCache;
    }
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3000);
      const resp = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const json = (await resp.json()) as {
          success?: boolean;
          city?: string;
          region_code?: string;
          connection?: { isp?: string; org?: string; asn?: number | string };
        };
        if (json?.success) {
          const dados = {
            isp: String(json.connection?.isp || json.connection?.org || fallback.isp).trim(),
            org: String(json.connection?.org || "").trim(),
            asn: json.connection?.asn ? `AS${json.connection.asn}` : "",
            cidade: String(json.city || fallback.cidade).trim(),
            uf: String(json.region_code || fallback.uf).trim(),
          };
          cacheIspPorIp.set(ip, { ...dados, expiraEm: agora + 10 * 60 * 1000 });
          return dados;
        }
      }
    } catch {
      // mantém fallback seguro
    }
    return fallback;
  }

  private tratarErro(res: Response, erro: unknown, padrao: string): void {
    if (erro instanceof ErroNegocioSpeedtest) {
      res.status(erro.statusCode).json({ sucesso: false, erro: { mensagem: erro.message } });
      return;
    }
    console.error("[ControladorSpeedtest]", erro);
    res.status(500).json({ sucesso: false, erro: { mensagem: padrao } });
  }

  public async obterConfigPublica(req: Request, res: Response): Promise<void> {
    try {
      const config = await speedtestService.obterConfig();
      const ipReq = this.extrairIp(req);
      const ipQueryRaw = typeof req.query.ipCliente === "string" ? this.limparIp(req.query.ipCliente) : "";
      const ipV4Query = typeof req.query.ipV4 === "string" ? this.limparIp(req.query.ipV4) : "";
      const ipV6Query = typeof req.query.ipV6 === "string" ? this.limparIp(req.query.ipV6) : "";

      let ipV4: string | null =
        ipV4Query && this.ehIpv4(ipV4Query) && !this.isIpPrivadoOuLoopback(ipV4Query)
          ? ipV4Query
          : ipQueryRaw && this.ehIpv4(ipQueryRaw) && !this.isIpPrivadoOuLoopback(ipQueryRaw)
          ? ipQueryRaw
          : this.ehIpv4(ipReq) && !this.isIpPrivadoOuLoopback(ipReq)
          ? ipReq
          : null;

      const ipV6: string | null =
        ipV6Query && this.ehIpv6(ipV6Query) && !this.isIpPrivadoOuLoopback(ipV6Query)
          ? ipV6Query
          : ipQueryRaw && this.ehIpv6(ipQueryRaw) && !this.isIpPrivadoOuLoopback(ipQueryRaw)
          ? ipQueryRaw
          : this.ehIpv6(ipReq) && !this.isIpPrivadoOuLoopback(ipReq)
          ? ipReq
          : null;

      let ipBase = ipV4 || ipV6 || (await this.resolverIpExterno(ipReq));
      if (!ipV4 && this.ehIpv4(ipBase) && !this.isIpPrivadoOuLoopback(ipBase)) {
        ipV4 = ipBase;
      }

      const ispInfo = await this.resolverMetadadosIsp(ipBase);

      // Só retorna IP local do servidor quando acessado em ambiente local (localhost/LAN).
      // Em produção/homologação na nuvem, nunca retorna 127.0.0.1 como IP local do cliente.
      const isAcessoLocal = ipReq === "::1" || ipReq === "127.0.0.1";
      const ipLocalDetectado = isAcessoLocal
        ? this.obterIpLocalRede()
        : this.isIpPrivadoOuLoopback(ipReq)
        ? ipReq
        : null;
      const ipLocalRede = ipLocalDetectado && ipLocalDetectado !== "127.0.0.1" ? ipLocalDetectado : null;

      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.json({
        sucesso: true,
        dados: {
          ...config,
          ipCliente: config.exibirIpCliente ? ipBase : null,
          ipMascarado: speedtestService.mascararIp(ipBase),
          ipExterno: config.exibirIpCliente ? ipBase : null,
          ipExternoMascarado: speedtestService.mascararIp(ipBase),
          ipV4: config.exibirIpCliente ? ipV4 : null,
          ipV4Mascarado: ipV4 ? speedtestService.mascararIp(ipV4) : null,
          ipV6: config.exibirIpCliente ? ipV6 : null,
          ipV6Mascarado: ipV6 ? speedtestService.mascararIp(ipV6) : null,
          ipLocalRede: config.exibirIpCliente ? ipLocalRede : null,
          provedorDetectado: ispInfo.isp,
          provedorOrg: ispInfo.org,
          provedorAsn: ispInfo.asn,
          cidadeCliente: ispInfo.cidade,
          ufCliente: ispInfo.uf,
          apiCertificacao: "Teste realizado utilizando a API Speed (Speedtest by Ookla), válida e recomendada pela Anatel.",
          servidorPadrao: config.ooklaServerId
            ? `Speedtest Ookla Server #${config.ooklaServerId}`
            : "Intervia — Barra do Garças/MT",
        },
      });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar configuração do teste de velocidade.");
    }
  }

  public async salvarResultadoPublico(req: Request, res: Response): Promise<void> {
    try {
      const ipReq = this.extrairIp(req);
      const ipExterno = await this.resolverIpExterno(ipReq);
      const ua = String(req.headers["user-agent"] || "desconhecido");
      const dados = await speedtestService.registrarResultado(req.body, ipExterno, ua);
      res.status(201).json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao registrar resultado do teste.");
    }
  }

  public async obterConfigAdmin(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await speedtestService.obterConfig();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar configuração do speedtest.");
    }
  }

  public async atualizarConfigAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await speedtestService.atualizarConfig(req.body);
      res.json({ sucesso: true, mensagem: "Configurações do Teste de Velocidade salvas!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao salvar configurações do speedtest.");
    }
  }

  public async listarResultadosAdmin(req: Request, res: Response): Promise<void> {
    try {
      const resultado = await speedtestService.listarResultadosAdmin({
        tipoConexao: typeof req.query.tipoConexao === "string" ? req.query.tipoConexao : undefined,
        busca: typeof req.query.busca === "string" ? req.query.busca : undefined,
      });
      res.json({ sucesso: true, ...resultado });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar resultados de speedtest.");
    }
  }

  public async excluirResultadoAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await speedtestService.excluirResultado(id);
      res.json({ sucesso: true, mensagem: "Registro removido com sucesso." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir registro de teste.");
    }
  }
}

export const controladorSpeedtest = new ControladorSpeedtest();
