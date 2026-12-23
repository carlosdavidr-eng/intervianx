import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";

export const controladorAuditoria = {
  /**
   * GET /api/admin/auditoria
   */
  async listar(requisicao: Request, resposta: Response): Promise<void> {
    const { modulo, acao, usuarioId, ip, busca, dias, limite = 100, pagina = 1 } = requisicao.query;

    const where: any = {};
    if (modulo && typeof modulo === "string") where.modulo = modulo;
    if (acao && typeof acao === "string") where.acao = acao;
    if (usuarioId) where.usuarioId = Number(usuarioId);
    if (ip && typeof ip === "string") where.ip = { contains: ip };
    if (dias) {
      const nDias = Math.min(Math.max(Number(dias) || 90, 1), 90);
      where.criadoEm = { gte: new Date(Date.now() - nDias * 24 * 60 * 60 * 1000) };
    }
    if (busca && typeof busca === "string" && busca.trim()) {
      const termo = busca.trim();
      where.OR = [
        { descricao: { contains: termo } },
        { usuarioNome: { contains: termo } },
        { usuarioEmail: { contains: termo } },
        { rotaApi: { contains: termo } },
        { telaSlug: { contains: termo } },
      ];
    }

    const take = Math.min(Number(limite) || 50, 200);
    const skip = (Math.max(Number(pagina) || 1, 1) - 1) * take;

    const [total, logs] = await Promise.all([
      bancoDeDados.logAuditoriaAdmin.count({ where }),
      bancoDeDados.logAuditoriaAdmin.findMany({
        where,
        orderBy: { criadoEm: "desc" },
        take,
        skip,
      }),
    ]);

    resposta.json({
      sucesso: true,
      dados: {
        total,
        pagina: Number(pagina) || 1,
        totalPaginas: Math.ceil(total / take),
        retencaoDias: 90,
        logs,
      },
    });
  },

  /**
   * GET /api/admin/auditoria/exportar/csv
   */
  async exportarCsv(requisicao: Request, resposta: Response): Promise<void> {
    const formato = String(requisicao.query.formato || "csv").toLowerCase();
    const logs = await bancoDeDados.logAuditoriaAdmin.findMany({
      orderBy: { criadoEm: "desc" },
      take: 2000,
    });

    if (formato === "json") {
      resposta.setHeader("Content-Type", "application/json; charset=utf-8");
      resposta.setHeader("Content-Disposition", `attachment; filename=auditoria-90d-intervia-${Date.now()}.json`);
      resposta.send(JSON.stringify({ retencaoDias: 90, total: logs.length, logs }, null, 2));
      return;
    }

    const cabecalho = "ID,Data/Hora,Módulo,Tela,Ação,Método,Rota,Status,Duração(ms),Operador,E-mail,Perfil,IP,ExpiraEm,Descrição\n";
    const linhas = logs
      .map((l) => {
        const dataStr = new Date(l.criadoEm).toISOString();
        const expiraStr = l.expiraEm ? new Date(l.expiraEm).toISOString() : "-";
        const descLimpa = (l.descricao || "").replace(/[\n\r,"]/g, " ");
        const opNome = (l.usuarioNome || "Sistema").replace(/[,"]/g, " ");
        const opEmail = (l.usuarioEmail || "-").replace(/[,"]/g, " ");
        return `${l.id},"${dataStr}","${l.modulo}","${l.telaSlug || "-"}","${l.acao}","${l.metodoHttp || "-"}","${l.rotaApi || "-"}","${l.statusHttp ?? "-"}","${l.duracaoMs ?? "-"}","${opNome}","${opEmail}","${l.roleSlug || "-"}","${l.ip || "-"}","${expiraStr}","${descLimpa}"`;
      })
      .join("\n");

    resposta.setHeader("Content-Type", "text/csv; charset=utf-8");
    resposta.setHeader("Content-Disposition", `attachment; filename=auditoria-90d-intervia-${Date.now()}.csv`);
    resposta.send("\uFEFF" + cabecalho + linhas);
  },
};
