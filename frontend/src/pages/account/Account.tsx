import { Layout } from "../layout/Layout";
import classes from "./Account.module.css";
import { useState, useEffect, type ReactNode } from "react";
import { useUser } from "@/context/useUser";
import {
  getUserOrders,
  getLibrary,
  type UserOrders,
  type LibraryGame,
} from "@/services/userService";
import { formatarBRL } from "@/lib/preco";

type Aba = "visao" | "biblioteca" | "pedidos";

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "visao", rotulo: "Visão geral" },
  { id: "biblioteca", rotulo: "Biblioteca" },
  { id: "pedidos", rotulo: "Pedidos" },
];

function IconeUsuario() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function IconeBiblioteca() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function IconeRecibo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 2h12a1 1 0 0 1 1 1v18l-3-2-2 2-2-2-2 2-2-2-3 2V3a1 1 0 0 1 1-1z" />
      <path d="M9 7h6M9 11h6M9 15h3" />
    </svg>
  );
}

function IconePacote() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
    </svg>
  );
}

function EstadoVazio({
  icone,
  titulo,
  texto,
}: {
  icone: ReactNode;
  titulo: string;
  texto: string;
}) {
  return (
    <div className={classes.vazio}>
      <span className={classes.vazioIcone}>{icone}</span>
      <p className={classes.vazioTitulo}>{titulo}</p>
      <p className={classes.vazioTexto}>{texto}</p>
    </div>
  );
}

export function Account() {
  const [aba, setAba] = useState<Aba>("visao");
  const { user, sair } = useUser();
  const [orders, setOrders] = useState<UserOrders[]>([]);
  const [library, setLibrary] = useState<LibraryGame[]>([]);

  useEffect(() => {
    getUserOrders()
      .then(setOrders)
      .catch(() => setOrders([]));

    getLibrary()
      .then(setLibrary)
      .catch(() => setLibrary([]));
  }, []);

  return (
    <Layout>
      <section className={classes.pagina}>
        <div className={classes.wrap}>
          <header className={classes.hero}>
            <div className={classes.avatar} aria-hidden="true">
              ?
            </div>

            <div className={classes.heroTexto}>
              <p className={classes.heroSaudacao}>Minha conta</p>
              <h1 className={classes.heroNome}>{user?.name}</h1>
              <p className={classes.heroEmail}>{user?.email}</p>
            </div>

            <div className={classes.heroAcoes}>
              <span className={classes.badge}>Cliente</span>
              <button type="button" className={classes.btnSair} onClick={sair}>
                Sair
              </button>
            </div>
          </header>

          <div className={classes.grid}>
            <nav className={classes.menu} aria-label="Seções da conta">
              {ABAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${classes.menuItem} ${
                    aba === item.id ? classes.menuItemAtivo : ""
                  }`}
                  onClick={() => setAba(item.id)}
                  aria-current={aba === item.id ? "page" : undefined}
                >
                  <span className={classes.menuIcone}>
                    {item.id === "visao" && <IconeUsuario />}
                    {item.id === "biblioteca" && <IconeBiblioteca />}
                    {item.id === "pedidos" && <IconeRecibo />}
                  </span>
                  {item.rotulo}
                </button>
              ))}
            </nav>

            <div className={classes.painel}>
              {aba === "visao" && (
                <section className={classes.card}>
                  <h2 className={classes.cardTitulo}>Dados da conta</h2>

                  <div className={classes.campos}>
                    <div className={classes.campo}>
                      <span className={classes.rotulo}>Nome</span>
                      <input
                        className={classes.input}
                        placeholder="—"
                        readOnly
                        value={user?.name}
                      />
                    </div>
                    <div className={classes.campo}>
                      <span className={classes.rotulo}>E-mail</span>
                      <input
                        className={classes.input}
                        placeholder="—"
                        readOnly
                        value={user?.email}
                      />
                    </div>
                    <div className={classes.campo}>
                      <span className={classes.rotulo}>Membro desde</span>
                      <input
                        className={classes.input}
                        placeholder="—"
                        readOnly
                        disabled
                      />
                    </div>
                    <div className={classes.campo}>
                      <span className={classes.rotulo}>Senha</span>
                      <input
                        className={classes.input}
                        placeholder="••••••••"
                        readOnly
                        disabled
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className={classes.btnPrimario}
                    disabled
                  >
                    Editar dados
                  </button>
                </section>
              )}

              {aba === "biblioteca" && (
                <section className={classes.card}>
                  <h2 className={classes.cardTitulo}>Biblioteca</h2>

                  {library.length > 0 ? (
                    <div className={classes.gridJogos}>
                      {library.map((jogo) => (
                        <div
                          key={`${jogo.appid}-${jogo.created_at}`}
                          className={classes.jogoFantasma}
                        >
                          {jogo.header_image && (
                            <img
                              src={jogo.header_image}
                              alt={jogo.game_name}
                              className={classes.jogoCapa}
                            />
                          )}
                          <p className={classes.jogoNome}>{jogo.game_name}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EstadoVazio
                      icone={<IconeBiblioteca />}
                      titulo="Nenhum jogo na biblioteca"
                      texto="Quando você comprar um jogo, ele fica disponível aqui."
                    />
                  )}
                </section>
              )}

              {aba === "pedidos" && (
                <section className={classes.card}>
                  <h2 className={classes.cardTitulo}>Pedidos</h2>
                  <p className={classes.cardTexto}>
                    Histórico de compras, com status e nota fiscal.
                  </p>

                  {orders.length > 0 ? (
                    <div className={classes.tabela}>
                      <div className={classes.tabelaCabecalho}>
                        <span>Pedido</span>
                        <span>Data</span>
                        <span>Status</span>
                        <span>Total</span>
                      </div>

                      {orders.map((order) => (
                        <div key={order.codigo} className={classes.tabelaLinha}>
                          <span>{order.codigo}</span>
                          <span>
                            {new Date(order.created_at).toLocaleDateString(
                              "pt-BR",
                            )}
                          </span>
                          <span>{order.status}</span>
                          <span>{formatarBRL(order.total_cents / 100)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EstadoVazio
                      icone={<IconePacote />}
                      titulo="Nenhum pedido ainda"
                      texto="Suas compras vão aparecer aqui com data, status e valor."
                    />
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
