import { Layout } from "../layout/Layout";
import classes from "./Account.module.css";
import { useState, useEffect, type ReactNode } from "react";
import axios from "axios";
import { User, LayoutGrid, ReceiptText, Box } from "lucide-react";
import { useUser } from "@/context/useUser";
import {
  getUserOrders,
  getLibrary,
  type UserOrders,
  type LibraryGame,
} from "@/services/userService";
import { formatarBRL } from "@/lib/preco";
import { trocarSenha } from "@/services/authService";

type Aba = "visao" | "biblioteca" | "pedidos";

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "visao", rotulo: "Visão geral" },
  { id: "biblioteca", rotulo: "Biblioteca" },
  { id: "pedidos", rotulo: "Pedidos" },
];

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
  const { user, sair, atualizar } = useUser();
  const [orders, setOrders] = useState<UserOrders[]>([]);
  const [library, setLibrary] = useState<LibraryGame[]>([]);

  const [editando, setEditando] = useState(false);
  const [nomeRascunho, setNomeRascunho] = useState("");
  const [emailRascunho, setEmailRascunho] = useState("");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState("");

  const nomeExibido = editando ? nomeRascunho : (user?.name ?? "");
  const emailExibido = editando ? emailRascunho : (user?.email ?? "");
  const membroDesde = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("pt-BR")
    : "—";

  const trocandoSenha = senhaNova !== "" || confirmarSenha !== "";

  const limparSenhas = () => {
    setSenhaAtual("");
    setSenhaNova("");
    setConfirmarSenha("");
  };

  const iniciarEdicao = () => {
    setNomeRascunho(user?.name ?? "");
    setEmailRascunho(user?.email ?? "");
    limparSenhas();
    setErroForm("");
    setEditando(true);
  };

  const cancelarEdicao = () => {
    limparSenhas();
    setErroForm("");
    setEditando(false);
  };

  const salvarDados = async () => {
    setErroForm("");

    if (trocandoSenha) {
      if (senhaAtual === "") {
        setErroForm("Informe a senha atual para alterá-la.");
        return;
      }

      if (senhaNova.length < 8) {
        setErroForm("A nova senha precisa ter ao menos 8 caracteres.");
        return;
      }

      if (senhaNova !== confirmarSenha) {
        setErroForm("A confirmação não confere com a nova senha.");
        return;
      }
    }

    setSalvando(true);

    try {
      await atualizar(nomeRascunho.trim(), emailRascunho.trim());

      if (trocandoSenha) {
        await trocarSenha(senhaAtual, senhaNova);
      }

      limparSenhas();
      setEditando(false);
    } catch (error) {
      const mensagem =
        axios.isAxiosError(error) && error.response?.data?.error
          ? String(error.response.data.error)
          : "Não foi possível salvar as alterações.";
      setErroForm(mensagem);
    } finally {
      setSalvando(false);
    }
  };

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
                    {item.id === "visao" && <User />}
                    {item.id === "biblioteca" && <LayoutGrid />}
                    {item.id === "pedidos" && <ReceiptText />}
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
                        readOnly={!editando}
                        value={nomeExibido}
                        onChange={(e) => setNomeRascunho(e.target.value)}
                      />
                    </div>
                    <div className={classes.campo}>
                      <span className={classes.rotulo}>E-mail</span>
                      <input
                        className={classes.input}
                        placeholder="—"
                        readOnly={!editando}
                        value={emailExibido}
                        onChange={(e) => setEmailRascunho(e.target.value)}
                      />
                    </div>
                    <div className={classes.campo}>
                      <span className={classes.rotulo}>Membro desde</span>
                      <input
                        className={classes.input}
                        placeholder="—"
                        readOnly
                        value={membroDesde}
                      />
                    </div>

                    {editando ? (
                      <>
                        <div className={classes.campo}>
                          <span className={classes.rotulo}>Senha atual</span>
                          <input
                            className={classes.input}
                            type="password"
                            autoComplete="current-password"
                            placeholder="••••••••"
                            value={senhaAtual}
                            onChange={(e) => setSenhaAtual(e.target.value)}
                          />
                        </div>
                        <div className={classes.campo}>
                          <span className={classes.rotulo}>Nova senha</span>
                          <input
                            className={classes.input}
                            type="password"
                            autoComplete="new-password"
                            placeholder="mínimo 8 caracteres"
                            value={senhaNova}
                            onChange={(e) => setSenhaNova(e.target.value)}
                          />
                        </div>
                        <div className={classes.campo}>
                          <span className={classes.rotulo}>
                            Confirmar nova senha
                          </span>
                          <input
                            className={classes.input}
                            type="password"
                            autoComplete="new-password"
                            placeholder="repita a nova senha"
                            value={confirmarSenha}
                            onChange={(e) => setConfirmarSenha(e.target.value)}
                          />
                        </div>
                      </>
                    ) : (
                      <div className={classes.campo}>
                        <span className={classes.rotulo}>Senha</span>
                        <input
                          className={classes.input}
                          placeholder="••••••••"
                          readOnly
                          disabled
                        />
                      </div>
                    )}
                  </div>

                  {editando ? (
                    <div className={classes.acoesForm}>
                      <button
                        type="button"
                        className={classes.btnPrimario}
                        onClick={salvarDados}
                        disabled={salvando}
                      >
                        {salvando ? "Salvando..." : "Salvar alterações"}
                      </button>
                      <button
                        type="button"
                        className={classes.btnSecundario}
                        onClick={cancelarEdicao}
                        disabled={salvando}
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={classes.btnPrimario}
                      onClick={iniciarEdicao}
                    >
                      Editar dados
                    </button>
                  )}

                  {erroForm !== "" && (
                    <p className={classes.erroForm}>{erroForm}</p>
                  )}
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
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EstadoVazio
                      icone={<LayoutGrid />}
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
                          <span className={classes.celula}>
                            <span className={classes.celulaRotulo}>Pedido</span>
                            <span className={classes.celulaValor}>
                              {order.codigo}
                            </span>
                          </span>
                          <span className={classes.celula}>
                            <span className={classes.celulaRotulo}>Data</span>
                            <span className={classes.celulaValor}>
                              {new Date(order.created_at).toLocaleDateString(
                                "pt-BR",
                              )}
                            </span>
                          </span>
                          <span className={classes.celula}>
                            <span className={classes.celulaRotulo}>Status</span>
                            <span className={classes.celulaValor}>
                              {order.status}
                            </span>
                          </span>
                          <span className={classes.celula}>
                            <span className={classes.celulaRotulo}>Total</span>
                            <span className={classes.celulaValor}>
                              {formatarBRL(order.total_cents / 100)}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EstadoVazio
                      icone={<Box />}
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
