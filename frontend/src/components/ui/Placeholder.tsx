import { cn } from "@/lib/utils";

interface PlaceholderProps {
  titulo: string;
  detalhe?: string;
  carregando?: boolean;
  className?: string;
}

export function Placeholder({
  titulo,
  detalhe,
  carregando = false,
  className,
}: PlaceholderProps) {
  return (
    <div
      role={carregando ? "status" : undefined}
      aria-live={carregando ? "polite" : undefined}
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/20 px-8 py-10 text-center text-3xl mt-20",
        "min-h-60",
        carregando && "animate-pulse",
        className,
      )}
    >
      <p className="font-montserrat font-bold text-white/70">{titulo}</p>
      {detalhe && (
        <p className="font-sans text-base font-normal text-white/40">
          {detalhe}
        </p>
      )}
    </div>
  );
}
