import { Request, Response, NextFunction } from "express";

export type ManipuladorAssincrono<Req = Request> = (
  requisicao: Req,
  resposta: Response,
  proximo: NextFunction
) => Promise<any>;

export function envolverAssincrono<Req = Request>(
  manipulador: (requisicao: Req, resposta: Response, proximo: NextFunction) => Promise<any>
) {
  return (requisicao: Request, resposta: Response, proximo: NextFunction): void => {
    Promise.resolve(manipulador(requisicao as any, resposta, proximo)).catch(proximo);
  };
}