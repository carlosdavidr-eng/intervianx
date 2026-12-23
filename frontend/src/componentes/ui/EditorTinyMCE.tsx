"use client";

import type { ComponentType } from "react";
import type { IAllProps } from "@tinymce/tinymce-react";
import dynamic from "next/dynamic";
import { obterToken, obterUrlApi } from "@/lib/api";

// Carregamento dinâmico no cliente (sem SSR) para compatibilidade com Next.js
const Editor = dynamic<IAllProps>(
  () => import("@tinymce/tinymce-react").then((mod) => mod.Editor as unknown as ComponentType<IAllProps>),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 w-full bg-slate-50 border border-slate-200 rounded-2xl animate-pulse flex flex-col items-center justify-center gap-2 text-slate-500">
        <div className="w-7 h-7 border-2 border-[#283583] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-[#283583]">Carregando editor visual...</span>
      </div>
    ),
  }
);

interface EditorTinyMCEProps {
  rotulo?: string;
  valor: string;
  onChange: (conteudo: string) => void;
  altura?: number;
  placeholder?: string;
  obrigatorio?: boolean;
  compacto?: boolean;
}

export default function EditorTinyMCE({
  rotulo,
  valor,
  onChange,
  altura = 380,
  placeholder,
  obrigatorio = false,
  compacto = false,
}: EditorTinyMCEProps) {
  return (
    <div className="space-y-1.5">
      {rotulo && (
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
          {rotulo} {obrigatorio && <span className="text-[#E40521]">*</span>}
        </label>
      )}

      <div className="border border-slate-300 rounded-2xl overflow-hidden shadow-sm bg-white focus-within:border-[#0086CD] focus-within:ring-2 focus-within:ring-[#0086CD]/15 transition-all">
        <Editor
          tinymceScriptSrc="/tinymce/tinymce.min.js"
          licenseKey="gpl"
          value={valor}
          onEditorChange={(novoValor) => onChange(novoValor)}
          init={{
            language: "pt_BR",
            language_url: "/tinymce/langs/pt_BR.js",
            height: altura,
            menubar: compacto ? false : "edit view insert format tools table help",
            skin: "oxide",
            content_css: "default",
            branding: false,
            promotion: false,
            plugins: [
              "advlist",
              "autolink",
              "lists",
              "link",
              "image",
              "charmap",
              "preview",
              "anchor",
              "searchreplace",
              "visualblocks",
              "code",
              "fullscreen",
              "insertdatetime",
              "media",
              "table",
              "help",
              "wordcount",
            ],
            toolbar_mode: "wrap",
            toolbar:
              "undo redo | blocks fontfamily fontsize | " +
              "bold italic underline strikethrough superscript subscript | forecolor backcolor | " +
              "alignleft aligncenter alignright alignjustify | lineheight | outdent indent | " +
              "bullist numlist | blockquote hr | " +
              "table link image media charmap | searchreplace removeformat code fullscreen preview",
            font_family_formats:
              "Exo (Oficial Intervia)=Exo, sans-serif; Inter=Inter, sans-serif; Arial=arial, helvetica, sans-serif; Georgia=georgia, palatino, serif; Times New Roman=times new roman, times, serif; Verdana=verdana, geneva, sans-serif; Courier New=courier new, courier, monospace",
            font_size_formats: "10px 11px 12px 13px 14px 15px 16px 18px 20px 22px 24px 28px 32px 36px 48px",
            line_height_formats: "1 1.15 1.35 1.5 1.65 1.8 2",
            placeholder: placeholder || "Escreva o conteúdo formatado aqui...",
            content_style: `
              body {
                font-family: 'Exo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                font-size: 15px;
                line-height: 1.65;
                color: #4A4A49;
                background-color: #FFFFFF;
                padding: 16px;
                margin: 0;
              }
              h1, h2, h3, h4 { color: #283583; font-weight: 700; margin-top: 1em; margin-bottom: 0.45em; }
              p { margin: 0 0 0.75em 0; }
              a { color: #0086CD; text-decoration: underline; }
              img { max-width: 100%; height: auto; border-radius: 10px; }
              table { border-collapse: collapse; width: 100%; margin: 12px 0; }
              th { background-color: #F8FAFC; color: #283583; font-weight: 700; }
              th, td { border: 1px solid #CBD5E1; padding: 8px 10px; }
              blockquote { border-left: 4px solid #0086CD; padding-left: 14px; margin: 12px 0; color: #4A4A49; background: #F8FAFC; padding-top: 8px; padding-bottom: 8px; border-radius: 0 8px 8px 0; }
              code { background-color: #F1F5F9; color: #283583; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 13px; }
              pre { background-color: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 8px; overflow-x: auto; }
            `,
            images_upload_handler: async (blobInfo) => {
              const formData = new FormData();
              formData.append("arquivo", blobInfo.blob(), blobInfo.filename());

              const token = obterToken();
              const apiUrl = obterUrlApi();
              const urlBackendBase = apiUrl.replace(/\/api$/, "");

              const resposta = await fetch(`${apiUrl}/admin/arquivos/upload`, {
                method: "POST",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
              });

              const resultado = await resposta.json();
              if (!resultado.sucesso || !resultado.dados?.url) {
                throw new Error(resultado.erro?.mensagem || "Falha no envio da imagem.");
              }

              const urlImagem = resultado.dados.url;
              return urlImagem.startsWith("http") ? urlImagem : `${urlBackendBase}${urlImagem}`;
            },
          }}
        />
      </div>
    </div>
  );
}
