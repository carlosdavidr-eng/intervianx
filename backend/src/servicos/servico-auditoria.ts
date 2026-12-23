import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { RETENCAO_AUDITORIA_DIAS, sanitizarPayloadAuditoria } from "./identidade/AuditRetentionService";

export interface DadosRegistroAuditoria {
  usuarioId?: number | null;
  usuarioNome?: string | null;
  usuarioEmail?: string | null;
  roleSlug?: string | null;
  acao: string;
  metodoAuth?: string | null;
  modulo: string;
  telaSlug?: string | null;
  recursoId?: string | null;
  descricao: string;
  detalhes?: any;
  antes?: any;
  depois?: any;
  ip?: string | null;
  userAgent?: string | null;
}

export const servicoAuditoria = {
  async registrar(dados: DadosRegistroAuditoria): Promise<void> {
    try {
      const detalhesJson = dados.detalhes
        ? typeof dados.detalhes === "string"
          ? dados.detalhes
          : JSON.stringify(sanitizarPayloadAuditoria(dados.detalhes))
        : null;

      const antesJson = dados.antes
        ? typeof dados.antes === "string"
          ? dados.antes
          : JSON.stringify(sanitizarPayloadAuditoria(dados.antes))
        : null;

      const depoisJson = dados.depois
        ? typeof dados.depois === "string"
          ? dados.depois
          : JSON.stringify(sanitizarPayloadAuditoria(dados.depois))
        : null;

      const expiraEm = new Date(Date.now() + RETENCAO_AUDITORIA_DIAS * 24 * 60 * 60 * 1000);

      await bancoDeDados.logAuditoriaAdmin.create({
        data: {
          usuarioId: dados.usuarioId || null,
          usuarioNome: dados.usuarioNome || null,
          usuarioEmail: dados.usuarioEmail || null,
          roleSlug: dados.roleSlug || null,
          acao: dados.acao,
          metodoAuth: dados.metodoAuth || null,
          modulo: dados.modulo,
          telaSlug: dados.telaSlug || null,
          recursoId: dados.recursoId ? String(dados.recursoId).slice(0, 80) : null,
          descricao: dados.descricao,
          detalhesJson,
          antesJson,
          depoisJson,
          ip: dados.ip || null,
          userAgent: dados.userAgent ? dados.userAgent.substring(0, 255) : null,
          expiraEm,
        },
      });
    } catch (erro) {
      console.error("[servicoAuditoria.registrar] Erro ao gravar log de auditoria:", erro);
    }
  },
};
