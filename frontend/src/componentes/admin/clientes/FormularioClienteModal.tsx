"use client";

import Modal from "@/componentes/ui/modal";
import FormularioCliente from "./FormularioCliente";

interface FormularioClienteModalProps {
  aberto: boolean;
  aoFechar: () => void;
  clienteParaEditar?: any | null;
  aoSalvarSucesso: (cliente: any) => void;
}

export default function FormularioClienteModal({
  aberto,
  aoFechar,
  clienteParaEditar,
  aoSalvarSucesso,
}: FormularioClienteModalProps) {
  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      larguraMaxima="5xl"
      titulo={
        clienteParaEditar
          ? `Editar Tomador: ${clienteParaEditar.razaoSocial || clienteParaEditar.nomeFantasia}`
          : "Novo Cliente / Tomador de Serviço (NFS-e Nacional 2026)"
      }
      descricao="Cadastro com preenchimento automatizado via Receita Federal, enriquecimento de endereço e validação estrita de código IBGE."
    >
      <div className="max-h-[82vh] overflow-y-auto pr-1 sm:pr-2">
        <FormularioCliente
          clienteId={clienteParaEditar?.id}
          clienteInicial={clienteParaEditar}
          aoSalvarSucesso={(cliente) => {
            aoSalvarSucesso(cliente);
            aoFechar();
          }}
          aoCancelar={aoFechar}
          modoModal={true}
        />
      </div>
    </Modal>
  );
}
