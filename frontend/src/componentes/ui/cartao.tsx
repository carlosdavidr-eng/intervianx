import { HTMLAttributes, forwardRef } from "react";

interface CartaoProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  comSombra?: boolean;
  comHover?: boolean;
}

const Cartao = forwardRef<HTMLDivElement, CartaoProps>(
  ({ children, comSombra = true, comHover = true, className = "", ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          bg-white dark:bg-ink-800/50 backdrop-blur-md rounded-xl border border-slate-200/80 dark:border-white/5
          ${comSombra ? "shadow-sm dark:shadow-soft" : ""}
          ${comHover ? "transition-all duration-300 ease-soft hover:shadow-md dark:hover:shadow-elevated hover:-translate-y-0.5" : ""}
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Cartao.displayName = "Cartao";

export default Cartao;
