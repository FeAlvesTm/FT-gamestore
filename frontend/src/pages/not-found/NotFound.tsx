import { Link } from "react-router";
import { Layout } from "../layout/Layout";
import { Placeholder } from "@/components/ui/Placeholder";

export function NotFound() {
  return (
    <Layout>
      <section className="flex w-full flex-1 flex-col items-center justify-center gap-8 px-20 py-40">
        <Placeholder
          titulo="Página não encontrada"
          detalhe="O endereço que você acessou não existe ou foi movido"
          className="min-h-[400px]"
        />

        <Link
          to="/"
          className="text-[#d4af37] font-montserrat text-sm font-semibold uppercase tracking-wider transition-colors hover:text-[#f5de93]"
        >
          Voltar para a loja
        </Link>
      </section>
    </Layout>
  );
}
