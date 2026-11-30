import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AvaliacaoEstrelas from "../components/AvaliacaoEstrelas";
import SecaoResenhasLivro from "../components/SecaoResenhasLivro";
import "./MinhaBiblioteca.css";

const OPCOES_STATUS = [
  { valor: "QUERO_LER", rotulo: "Quero ler" },
  { valor: "LENDO", rotulo: "Lendo" },
  { valor: "LIDO", rotulo: "Lido" },
  { valor: "ABANDONADO", rotulo: "Abandonado" },
];

const ROTULO_POR_STATUS = {
  QUERO_LER: "Quero ler",
  LENDO: "Lendo",
  LIDO: "Lido",
  ABANDONADO: "Abandonado",
};

function formatarData(dataIso) {
  if (!dataIso) {
    return "";
  }

  return new Date(dataIso).toLocaleDateString("pt-BR");
}

function MinhaBiblioteca() {
  const navigate = useNavigate();
  const [itens, setItens] = useState([]);
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [atualizandoId, setAtualizandoId] = useState(null);
  const [feedbackPorItem, setFeedbackPorItem] = useState({});
  const [avaliandoId, setAvaliandoId] = useState(null);
  const [feedbackAvaliacaoPorItem, setFeedbackAvaliacaoPorItem] = useState({});
  const [detalhesAbertos, setDetalhesAbertos] = useState(new Set());

  useEffect(() => {
    let ativo = true;

    async function carregarBiblioteca() {
      const token = sessionStorage.getItem("access_token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setCarregando(true);
      setErro("");

      const url =
        filtroStatus === "TODOS"
          ? "http://127.0.0.1:8000/biblioteca"
          : `http://127.0.0.1:8000/biblioteca?status=${encodeURIComponent(filtroStatus)}`;

      try {
        const resposta = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!ativo) {
          return;
        }

        if (resposta.status === 401) {
          sessionStorage.removeItem("access_token");
          navigate("/login", { replace: true });
          return;
        }

        if (!resposta.ok) {
          throw new Error("Não foi possível carregar sua biblioteca.");
        }

        const dados = await resposta.json();
        setItens(dados);
      } catch (erroRequisicao) {
        if (!ativo) {
          return;
        }

        setErro(
          erroRequisicao.message ||
            "Não foi possível conectar ao servidor. Tente novamente."
        );
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarBiblioteca();

    return () => {
      ativo = false;
    };
  }, [navigate, filtroStatus]);

  async function handleAtualizarStatus(itemId, novoStatus) {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setAtualizandoId(itemId);
    setFeedbackPorItem((anterior) => ({
      ...anterior,
      [itemId]: null,
    }));

    try {
      const resposta = await fetch(
        `http://127.0.0.1:8000/biblioteca/${itemId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: novoStatus }),
        }
      );

      if (resposta.status === 401) {
        sessionStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          typeof dados.detail === "string"
            ? dados.detail
            : "Não foi possível atualizar o status."
        );
      }

      setItens((anterior) => {
        if (filtroStatus !== "TODOS" && dados.status !== filtroStatus) {
          return anterior.filter((item) => item.id !== itemId);
        }

        return anterior.map((item) => (item.id === itemId ? dados : item));
      });

      setFeedbackPorItem((anterior) => ({
        ...anterior,
        [itemId]: {
          tipo: "sucesso",
          texto: "Status atualizado!",
        },
      }));
    } catch (erroAtualizacao) {
      setFeedbackPorItem((anterior) => ({
        ...anterior,
        [itemId]: {
          tipo: "erro",
          texto:
            erroAtualizacao.message || "Erro ao atualizar status de leitura.",
        },
      }));
    } finally {
      setAtualizandoId(null);
    }
  }

  async function handleAvaliarLivro(itemId, nota) {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setAvaliandoId(itemId);
    setFeedbackAvaliacaoPorItem((anterior) => ({
      ...anterior,
      [itemId]: null,
    }));

    try {
      const resposta = await fetch(
        `http://127.0.0.1:8000/biblioteca/${itemId}/avaliacao`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ nota }),
        }
      );

      if (resposta.status === 401) {
        sessionStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          typeof dados.detail === "string"
            ? dados.detail
            : "Não foi possível salvar sua avaliação."
        );
      }

      setItens((anterior) =>
        anterior.map((item) =>
          item.id === itemId ? { ...item, nota: dados.nota } : item
        )
      );

      setFeedbackAvaliacaoPorItem((anterior) => ({
        ...anterior,
        [itemId]: {
          tipo: "sucesso",
          texto: "Avaliação salva!",
        },
      }));
    } catch (erroAvaliacao) {
      setFeedbackAvaliacaoPorItem((anterior) => ({
        ...anterior,
        [itemId]: {
          tipo: "erro",
          texto:
            erroAvaliacao.message || "Erro ao salvar avaliação do livro.",
        },
      }));
    } finally {
      setAvaliandoId(null);
    }
  }

  function handleAlternarDetalhes(itemId) {
    setDetalhesAbertos((anterior) => {
      const proximo = new Set(anterior);
      if (proximo.has(itemId)) {
        proximo.delete(itemId);
      } else {
        proximo.add(itemId);
      }
      return proximo;
    });
  }

  function handleResenhasAlteradas(itemId, listaAtualizada) {
    const maisRecente = listaAtualizada.length > 0 ? listaAtualizada[0] : null;

    setItens((anterior) =>
      anterior.map((item) =>
        item.id === itemId
          ? {
              ...item,
              total_resenhas: listaAtualizada.length,
              ultima_resenha: maisRecente
                ? {
                    id: maisRecente.id,
                    texto: maisRecente.texto,
                    contem_spoiler: maisRecente.contem_spoiler,
                    data_criacao: maisRecente.data_criacao,
                  }
                : null,
            }
          : item
      )
    );
  }

  const totalLivros = itens.length;
  const rotuloTotal =
    totalLivros === 1 ? "1 livro" : `${totalLivros} livros`;

  return (
    <main className="pagina-biblioteca">
      <section className="introducao-biblioteca">
        <div className="introducao-texto">
          <h1>Minha Biblioteca</h1>
          <p>
            Acompanhe sua coleção pessoal de livros e organize suas próximas
            leituras em um só lugar.
          </p>
        </div>

        <Link to="/" className="botao-explorar">
          Pesquisar livros
        </Link>
      </section>

      <section className="secao-colecao">
        <div className="colecao-cabecalho">
          <h2>
            Sua coleção {!carregando && totalLivros > 0 ? `(${rotuloTotal})` : ""}
          </h2>

          <div className="filtros-status" role="group" aria-label="Filtrar por status">
            <button
              type="button"
              className={
                filtroStatus === "TODOS"
                  ? "filtro-botao ativo"
                  : "filtro-botao"
              }
              onClick={() => setFiltroStatus("TODOS")}
            >
              Todos
            </button>

            {OPCOES_STATUS.map((opcao) => (
              <button
                type="button"
                key={opcao.valor}
                className={
                  filtroStatus === opcao.valor
                    ? "filtro-botao ativo"
                    : "filtro-botao"
                }
                onClick={() => setFiltroStatus(opcao.valor)}
              >
                {opcao.rotulo}
              </button>
            ))}
          </div>
        </div>

        {carregando ? (
          <p className="mensagem-biblioteca">Carregando sua biblioteca...</p>
        ) : erro ? (
          <p className="mensagem-erro">{erro}</p>
        ) : totalLivros === 0 ? (
          <div className="biblioteca-vazia">
            {filtroStatus === "TODOS" ? (
              <>
                <p className="biblioteca-vazia-titulo">
                  Sua biblioteca ainda está vazia.
                </p>
                <p className="biblioteca-vazia-descricao">
                  Pesquise por títulos ou autores para começar a montar sua
                  estante pessoal.
                </p>
                <Link to="/" className="botao-explorar">
                  Explorar catálogo
                </Link>
              </>
            ) : (
              <>
                <p className="biblioteca-vazia-titulo">
                  Nenhum livro com o status &ldquo;{ROTULO_POR_STATUS[filtroStatus]}&rdquo;.
                </p>
                <p className="biblioteca-vazia-descricao">
                  Altere o filtro acima ou atualize o status de algum livro da
                  sua coleção.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="lista-biblioteca">
            {itens.map((item) => {
              const { livro } = item;
              const salvandoEste = atualizandoId === item.id;
              const feedback = feedbackPorItem[item.id];
              const avaliandoEste = avaliandoId === item.id;
              const feedbackAvaliacao = feedbackAvaliacaoPorItem[item.id];
              const detalhesVisiveis = detalhesAbertos.has(item.id);
              const classeBadge = `status-badge status-${item.status.toLowerCase()}`;

              return (
                <article className="biblioteca-card" key={item.id}>
                  <button
                    type="button"
                    className="biblioteca-capa biblioteca-capa-botao"
                    onClick={() => handleAlternarDetalhes(item.id)}
                    title="Clique para ver detalhes do livro"
                  >
                    {livro.capa ? (
                      <img
                        src={livro.capa}
                        alt={`Capa de ${livro.titulo}`}
                      />
                    ) : (
                      <div className="biblioteca-capa-indisponivel">
                        Capa indisponível
                      </div>
                    )}
                  </button>

                  <div className="biblioteca-informacoes">
                    <div className="biblioteca-titulo-linha">
                      <button
                        type="button"
                        className="biblioteca-titulo-botao"
                        onClick={() => handleAlternarDetalhes(item.id)}
                      >
                        <h3>{livro.titulo}</h3>
                      </button>
                      <span className={classeBadge}>
                        {ROTULO_POR_STATUS[item.status] || item.status}
                      </span>
                    </div>

                    <p className="biblioteca-autores">
                      {livro.autores.join(", ") || "Autor não informado"}
                    </p>

                    <button
                      type="button"
                      className="botao-detalhes-livro"
                      onClick={() => handleAlternarDetalhes(item.id)}
                    >
                      {detalhesVisiveis
                        ? "Ocultar detalhes do livro"
                        : "Ver detalhes do livro"}
                    </button>

                    {detalhesVisiveis && (
                      <div className="biblioteca-detalhes-extras">
                        <p className="biblioteca-meta">
                          <strong>Editora:</strong>{" "}
                          {livro.editora || "Não informada"}
                          {" · "}
                          <strong>Publicação:</strong>{" "}
                          {livro.data_publicacao || "Não informada"}
                          {livro.isbn ? ` · ISBN: ${livro.isbn}` : ""}
                        </p>

                        <p className="biblioteca-data-adicao">
                          Adicionado à sua biblioteca em{" "}
                          {formatarData(item.data_adicao)}
                        </p>

                        <p className="biblioteca-descricao-completa">
                          {livro.descricao || "Sinopse não disponível."}
                        </p>
                      </div>
                    )}

                    <div className="biblioteca-status-controle">
                      <label htmlFor={`status-${item.id}`}>
                        Status de leitura:
                      </label>

                      <select
                        id={`status-${item.id}`}
                        value={item.status}
                        disabled={salvandoEste}
                        onChange={(evento) =>
                          handleAtualizarStatus(item.id, evento.target.value)
                        }
                      >
                        {OPCOES_STATUS.map((opcao) => (
                          <option key={opcao.valor} value={opcao.valor}>
                            {opcao.rotulo}
                          </option>
                        ))}
                      </select>

                      {salvandoEste && (
                        <span className="status-feedback salvando">
                          Salvando...
                        </span>
                      )}

                      {!salvandoEste && feedback && (
                        <span className={`status-feedback ${feedback.tipo}`}>
                          {feedback.texto}
                        </span>
                      )}
                    </div>

                    <div className="biblioteca-avaliacao-controle">
                      {item.status === "LIDO" ? (
                        <>
                          <span className="avaliacao-rotulo">Sua avaliação:</span>
                          <AvaliacaoEstrelas
                            nota={item.nota}
                            desabilitado={avaliandoEste}
                            onAvaliar={(novaNota) =>
                              handleAvaliarLivro(item.id, novaNota)
                            }
                          />

                          {avaliandoEste && (
                            <span className="status-feedback salvando">
                              Salvando...
                            </span>
                          )}

                          {!avaliandoEste && feedbackAvaliacao && (
                            <span
                              className={`status-feedback ${feedbackAvaliacao.tipo}`}
                            >
                              {feedbackAvaliacao.texto}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="avaliacao-dica">
                          Marque como &ldquo;Lido&rdquo; para avaliar este livro.
                          {item.nota !== null && item.nota !== undefined
                            ? ` (Nota registrada: ${item.nota.toFixed(1).replace(".", ",")} / 5)`
                            : ""}
                        </span>
                      )}
                    </div>

                    <SecaoResenhasLivro
                      usuarioLivroId={item.id}
                      status={item.status}
                      ultimaResenha={item.ultima_resenha}
                      totalResenhas={item.total_resenhas}
                      onResenhasAlteradas={(lista) =>
                        handleResenhasAlteradas(item.id, lista)
                      }
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default MinhaBiblioteca;
