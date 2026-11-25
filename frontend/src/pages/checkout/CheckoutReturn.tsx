import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import classes from "./CheckoutReturn.module.css";
import { Layout } from "../layout/Layout";
import { Placeholder } from "@/components/ui/Placeholder";
import { getOrderStatus } from "../../services/checkoutService";

type Situacao = "carregando" | "pago" | "pendente" | "recusado" | "indefinido";

const TEXTO_POR_SITUACAO: Record<
  Situacao,
  { titulo: string; detalhe: string; loading?: boolean }
> = {
  carregando: {
    titulo: "Conferindo o pagamento...",
    detalhe: "Aguarde um instante",
    loading: true,
  },
  pago: {
    titulo: "Pagamento aprovado",
    detalhe: "Seus jogos já estão na sua biblioteca",
  },
  pendente: {
    titulo: "Pagamento pendente",
    detalhe: "Assim que for confirmado, o jogo entra na sua biblioteca",
  },
  recusado: {
    titulo: "Pagamento não aprovado",
    detalhe: "Tente novamente com outro meio de pagamento",
  },
  indefinido: {
    titulo: "Não foi possível confirmar o pagamento",
    detalhe: "Confira seus pedidos na área da conta",
  },
};

export function CheckoutReturn() {
  const [searchParams] = useSearchParams();
  const codigo = searchParams.get("codigo") ?? "";
  const [situacao, setSituacao] = useState<Situacao>("carregando");

  useEffect(() => {
    if (codigo === "") {
      setSituacao("indefinido");
      return;
    }

    let ativo = true;

    getOrderStatus(codigo)
      .then((dados) => {
        if (!ativo) return;

        if (
          dados.status === "pago" ||
          dados.status === "pendente" ||
          dados.status === "recusado"
        ) {
          setSituacao(dados.status);
        } else {
          setSituacao("indefinido");
        }
      })
      .catch(() => {
        if (ativo) setSituacao("indefinido");
      });

    return () => {
      ativo = false;
    };
  }, [codigo]);

  const texto = TEXTO_POR_SITUACAO[situacao];

  return (
    <Layout>
      <main className={classes.pagina}>
        <div className={classes.wrap}>
          <Placeholder
            titulo={texto.titulo}
            detalhe={texto.detalhe}
            carregando={texto.loading}
            className="min-h-[400px]"
          />

          {codigo !== "" && (
            <p className={classes.codigo}>
              Pedido <strong>{codigo}</strong>
            </p>
          )}

          <div className={classes.acoes}>
            {situacao === "pago" && (
              <Link to="/account" className={classes.primario}>
                Ver minha biblioteca
              </Link>
            )}

            {situacao === "pendente" && (
              <Link to="/account" className={classes.primario}>
                Acompanhar em meus pedidos
              </Link>
            )}

            {situacao === "recusado" && (
              <Link to="/cart" className={classes.primario}>
                Tentar novamente
              </Link>
            )}

            {situacao === "indefinido" && (
              <Link to="/account" className={classes.primario}>
                Ver meus pedidos
              </Link>
            )}

            <Link to="/catalog" className={classes.secundario}>
              Voltar ao catálogo
            </Link>
          </div>
        </div>
      </main>
    </Layout>
  );
}
