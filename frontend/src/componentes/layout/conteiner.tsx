import { HTMLAttributes } from "react";

interface ConteinerProps extends HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  tamanho?: "sm" | "md" | "lg" | "xl" | "full";
  como?: "div" | "section" | "article";
}

const larguras: Record<string, string> = {
  sm: "max-w-3xl",
  md: "max-w-5xl",
  lg: "max-w-7xl",
  xl: "max-w-7xl",
  full: "max-w-full",
};

export default function Conteiner({
  children,
  tamanho = "lg",
  como = "div",
  className = "",
  ...props
}: ConteinerProps) {
  const largura = larguras[tamanho] || larguras.lg;
  const classes = `w-full ${largura} mx-auto px-4 sm:px-6 lg:px-8 ${className}`;

  if (como === "section") {
    return (
      <section className={classes} {...props}>
        {children}
      </section>
    );
  }

  if (como === "article") {
    return (
      <article className={classes} {...props}>
        {children}
      </article>
    );
  }

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}
