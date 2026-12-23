import { Request, Response } from "express";
import { ErroNegocioQuemSomos, quemSomosService } from "../servicos/institucional/QuemSomosService";

export class ControladorQuemSomos {
  private tratarErro(res: Response, erro: unknown, padrao: string): void {
    if (erro instanceof ErroNegocioQuemSomos) {
      res.status(erro.statusCode).json({ sucesso: false, erro: { mensagem: erro.message } });
      return;
    }
    console.error("[ControladorQuemSomos]", erro);
    res.status(500).json({ sucesso: false, erro: { mensagem: padrao } });
  }

  public async obterPublico(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await quemSomosService.obterPublico();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar página institucional Quem Somos.");
    }
  }

  public async obterAdmin(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await quemSomosService.obterAdmin();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar dados institucionais no painel.");
    }
  }

  public async salvar(req: Request, res: Response): Promise<void> {
    try {
      const dados = await quemSomosService.salvar(req.body);
      res.json({ sucesso: true, mensagem: "Página Quem Somos salva com sucesso!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao salvar página Quem Somos.");
    }
  }

  public async alternarStatus(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await quemSomosService.alternarStatus();
      res.json({ sucesso: true, mensagem: "Status atualizado com sucesso.", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao alternar status de Quem Somos.");
    }
  }

  public async uploadBanner(req: Request, res: Response): Promise<void> {
    try {
      const dados = await quemSomosService.uploadBannerBase64(req.body);
      res.status(201).json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao enviar banner institucional.");
    }
  }
}

export const controladorQuemSomos = new ControladorQuemSomos();
