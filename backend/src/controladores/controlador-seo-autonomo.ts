import { Request, Response } from "express";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { servicoSeoAutonomo, ServicoSeoAutonomo } from "../servicos/seo-autonomo/servico-seo-autonomo";

/**
 * Controlador POO: ControladorSeoAutonomo
 * Expõe endpoints administrativos (autenticados + RBAC + POST para mutações)
 * e endpoint público de leitura de Meta Overrides para o Next.js SSR/ISR.
 */
export class ControladorSeoAutonomo {
  private readonly servico: ServicoSeoAutonomo;

  constructor(servico: ServicoSeoAutonomo = servicoSeoAutonomo) {
    this.servico = servico;
  }

  private extrairContextoAuditoria(req: RequisicaoComUsuario) {
    return {
      usuarioId: req.usuario?.id ?? null,
      usuarioNome: req.usuario?.nome ?? null,
      usuarioEmail: req.usuario?.email ?? null,
      ip: req.ip || (req.headers["x-forwarded-for"] as string) || null,
      userAgent: req.headers["user-agent"] || null,
    };
  }

  public obterPainel = async (_req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const dados = await this.servico.obterPainel();
    res.json({ sucesso: true, dados });
  };

  public executarAnalise = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const modoPilotoAutomatico = Boolean(req.body?.modoPilotoAutomatico === true);
    const resultado = await this.servico.executarCicloAnalise(
      modoPilotoAutomatico,
      this.extrairContextoAuditoria(req)
    );
    res.json({ sucesso: true, dados: resultado });
  };

  public aprovarDecisao = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID da decisão SEO inválido." },
      });
      return;
    }

    try {
      const resultado = await this.servico.aprovarEAplicar(id, this.extrairContextoAuditoria(req));
      res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_APLICAR_DECISAO", mensagem: erro?.message || "Erro ao aplicar decisão." },
      });
    }
  };

  public rejeitarDecisao = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID da decisão SEO inválido." },
      });
      return;
    }

    try {
      const resultado = await this.servico.rejeitarDecisao(id, this.extrairContextoAuditoria(req));
      res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_REJEITAR_DECISAO", mensagem: erro?.message || "Erro ao rejeitar decisão." },
      });
    }
  };

  public reverterDecisao = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID da decisão SEO inválido." },
      });
      return;
    }

    try {
      const resultado = await this.servico.reverterDecisao(id, this.extrairContextoAuditoria(req));
      res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_REVERTER_DECISAO", mensagem: erro?.message || "Erro ao reverter decisão." },
      });
    }
  };

  public obterMetaOverridePublico = async (req: Request, res: Response): Promise<void> => {
    const caminho = typeof req.query.caminho === "string" ? req.query.caminho : "/";
    const override = await this.servico.obterOverridePorRota(caminho);
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    res.json({ sucesso: true, dados: override });
  };
}

export const controladorSeoAutonomo = new ControladorSeoAutonomo();
