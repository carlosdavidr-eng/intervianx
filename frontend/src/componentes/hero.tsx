import Link from "next/link";

interface HeroProps {
  titulo: string;
  subtitulo: string;
  ctaPrimario?: { href: string; rotulo: string };
  ctaSecundario?: { href: string; rotulo: string };
  variante?: "gradiente" | "solido";
}

export default function Hero({
  titulo,
  subtitulo,
  ctaPrimario,
  ctaSecundario,
  variante = "gradiente",
}: HeroProps) {
  return (
    <section
      className={`
        relative overflow-hidden
        ${variante === "gradiente"
          ? "bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800"
          : "bg-primary-600"
        }
      `}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent_50%)]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 lg:py-40">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
            {titulo}
          </h1>
          <p className="text-xl md:text-2xl text-primary-100 mb-8 leading-relaxed">
            {subtitulo}
          </p>

          {(ctaPrimario || ctaSecundario) && (
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              {ctaPrimario && (
                <Link
                  href={ctaPrimario.href}
                  className="bg-white text-primary-600 px-8 py-3.5 rounded-lg font-semibold hover:bg-primary-50 transition-all duration-150 active:scale-[.98] text-center"
                >
                  {ctaPrimario.rotulo}
                </Link>
              )}
              {ctaSecundario && (
                <Link
                  href={ctaSecundario.href}
                  className="border-2 border-white text-slate-900 dark:text-white px-8 py-3.5 rounded-lg font-semibold hover:bg-white hover:text-primary-600 transition-all duration-150 active:scale-[.98] text-center"
                >
                  {ctaSecundario.rotulo}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
