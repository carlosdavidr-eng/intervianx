import { HTMLAttributes } from "react";

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  largura?: string;
  altura?: string;
  redondo?: boolean;
}

export default function Skeleton({ largura = "w-full", altura = "h-4", redondo = false, className = "", ...props }: SkeletonProps) {
  return (
    <div
      className={`
        ${largura} ${altura}
        bg-slate-200 dark:bg-white/10 rounded
        animate-pulse
        ${redondo ? "rounded-full" : "rounded-lg"}
        ${className}
      `}
      {...props}
    />
  );
}
