import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../utils/formatadores";
import "./PesquisaLivros.css";

function PesquisaLivros() {
  const navigate = useNavigate();
  const containerBuscaRef = useRef(null);

  const [termo, setTermo] = useState("");
  const [livros, setLivros] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [pesquisou, setPesquisou] = useState(false);

  const [sugestoes, setSugestoes] = useState([]);
  const [carregandoSugestoes, setCarregandoSugestoes] = useState(false);
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);

  const [livroSelecionado, setLivroSelecionado] = useState(null);
  const [livrosNaBiblioteca, setLivrosNaBiblioteca] = useState(new Set());
  const [adicionandoId, setAdicionandoId] = useState(null);
  const [feedbackPorLivro, setFeedbackPorLivro] = useState({});

  const autenticado = Boolean(sessionStorage.getItem("access_token"));

  useEffect(() => {
    let ativo = true;

    async function carregarIdsBiblioteca() {
      const token = sessionStorage.getItem("access_token");
      if (!token) {
        return;
      }

      try {
        const resposta = await fetch(`${API_URL}/biblioteca`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!ativo) {
          return;
        }

        if (resposta.status === 401) {
          sessionStorage.removeItem("access_token");
          sessionStorage.removeItem("usuario_id");
          return;
        }

        if (!resposta.ok) {
          return;
        }

        const itens = await resposta.json();
        setLivrosNaBiblioteca(
          new Set(itens.map((item) => item.livro.google_books_id))
        );
      } catch {
        // Ignora erro silencioso ao pré-carregar IDs da biblioteca
      }
    }

    carregarIdsBiblioteca();

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    const termoLimpo = termo.trim();
    if (termoLimpo.length < 3) {
      return undefined;
    }

    const controlador = new AbortController();
    const temporizador = setTimeout(async () => {
      setCarregandoSugestoes(true);

      try {
        const resposta = await fetch(
          `${API_URL}/livros/pesquisa?termo=${encodeURIComponent(
            termoLimpo
          )}&max_resultados=5`,
          { signal: controlador.signal }
        );

        if (!resposta.ok) {
          setSugestoes([]);
          return;
        }

        const dados = await resposta.json();
        setSugestoes(dados.livros || []);
      } catch (erroBusca) {
        if (erroBusca.name !== "AbortError") {
          setSugestoes([]);
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCarregandoSugestoes(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(temporizador);
      controlador.abort();
    };
  }, [termo]);

  useEffect(() => {
    function handleCliqueFora(evento) {
      if (
        containerBuscaRef.current &&
        !containerBuscaRef.current.contains(evento.target)
      ) {
        setMostrarSugestoes(false);
      }
    }

    function handleTecla(evento) {
      if (evento.key === "Escape") {
        setMostrarSugestoes(false);
        setLivroSelecionado(null);
      }
    }

    document.addEventListener("mousedown", handleCliqueFora);
    window.addEventListener("keydown", handleTecla);
    return () => {
      document.removeEventListener("mousedown", handleCliqueFora);
      window.removeEventListener("keydown", handleTecla);
    };
  }, []);

  async function executarPesquisa(termoBusca) {
    const termoLimpo = termoBusca.trim();
    if (termoLimpo.length < 2) {
      setErro("Digite pelo menos 2 caracteres.");
      return;
    }

    setMostrarSugestoes(false);
    setCarregando(true);
    setErro("");
    setPesquisou(true);
    setLivros([]);
    setFeedbackPorLivro({});

    try {
      const resposta = await fetch(
        `${API_URL}/livros/pesquisa?termo=${encodeURIComponent(
          termoLimpo
        )}&max_resultados=12`
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error("Não foi possível realizar a pesquisa.");
      }

      setLivros(dados.livros || []);
    } catch (erroRequisicao) {
      setErro(erroRequisicao.message || "Erro ao pesquisar livros.");
    } finally {
      setCarregando(false);
    }
  }

  function handleSubmit(evento) {
    evento.preventDefault();
    executarPesquisa(termo);
  }

  function handleAlterarTermo(novoValor) {
    setTermo(novoValor);
    if (novoValor.trim().length < 3) {
      setSugestoes([]);
      setMostrarSugestoes(false);
    } else {
      setMostrarSugestoes(true);
    }
  }

  function handleSelecionarSugestao(livro) {
    setTermo(livro.titulo);
    setMostrarSugestoes(false);
    setLivroSelecionado(livro);
    setLivros((anterior) => (anterior.length > 0 ? anterior : sugestoes));
    setPesquisou(true);
  }

  async function handleAdicionarBiblioteca(livro) {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!livro.id || !livro.titulo) {
      setFeedbackPorLivro((anterior) => ({
        ...anterior,
        [livro.id]: {
          tipo: "erro",
          texto: "Este livro não possui dados suficientes para ser salvo.",
        },
      }));
      return;
    }

    setAdicionandoId(livro.id);
    setFeedbackPorLivro((anterior) => ({
      ...anterior,
      [livro.id]: null,
    }));

    try {
      const resposta = await fetch(`${API_URL}/biblioteca`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          google_books_id: livro.id,
          titulo: livro.titulo,
          autores: livro.autores || [],
          editora: livro.editora || null,
          data_publicacao: livro.data_publicacao || null,
          isbn: livro.isbn || null,
          descricao: livro.descricao || null,
          capa: livro.capa || null,
        }),
      });

      if (resposta.status === 401) {
        sessionStorage.removeItem("access_token");
        sessionStorage.removeItem("usuario_id");
        navigate("/login");
        return;
      }

      const dados = await resposta.json();

      if (resposta.status === 409) {
        setLivrosNaBiblioteca((anterior) => new Set(anterior).add(livro.id));
        setFeedbackPorLivro((anterior) => ({
          ...anterior,
          [livro.id]: {
            tipo: "aviso",
            texto: dados.detail || "Este livro já está na sua biblioteca.",
          },
        }));
        return;
      }

      if (!resposta.ok) {
        throw new Error(
          typeof dados.detail === "string"
            ? dados.detail
            : "Não foi possível adicionar o livro à biblioteca."
        );
      }

      setLivrosNaBiblioteca((anterior) => new Set(anterior).add(livro.id));
      setFeedbackPorLivro((anterior) => ({
        ...anterior,
        [livro.id]: {
          tipo: "sucesso",
          texto: "Livro adicionado à sua biblioteca!",
        },
      }));
    } catch (erroAdicao) {
      setFeedbackPorLivro((anterior) => ({
        ...anterior,
        [livro.id]: {
          tipo: "erro",
          texto: erroAdicao.message || "Erro ao adicionar livro à biblioteca.",
        },
      }));
    } finally {
      setAdicionandoId(null);
    }
  }

  const deveExibirDropdown =
    mostrarSugestoes &&
    termo.trim().length >= 3 &&
    (carregandoSugestoes || sugestoes.length > 0);

  return (
    <main className="pagina-pesquisa">
      <section className="introducao">
        <h1>Encontre seu próximo livro</h1>
        <p>
          Digite o título ou autor para ver sugestões instantâneas e adicionar
          novas leituras à sua estante.
        </p>

        <div className="container-busca" ref={containerBuscaRef}>
          <form className="formulario-pesquisa" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Ex.: O Nome do Vento, Duna, Machado de Assis..."
              value={termo}
              onFocus={() => {
                if (termo.trim().length >= 3) {
                  setMostrarSugestoes(true);
                }
              }}
              onChange={(evento) => handleAlterarTermo(evento.target.value)}
              autoComplete="off"
              aria-label="Pesquisar livros por título ou autor"
            />

            <button type="submit" disabled={carregando}>
              {carregando ? "Buscando..." : "Pesquisar"}
            </button>
          </form>

          {deveExibirDropdown && (
            <div className="dropdown-sugestoes" role="listbox">
              {carregandoSugestoes && sugestoes.length === 0 ? (
                <div className="sugestao-estado">Buscando sugestões...</div>
              ) : (
                sugestoes.map((livro) => {
                  const jaNaEstante = livrosNaBiblioteca.has(livro.id);
                  return (
                    <button
                      key={livro.id}
                      type="button"
                      className="sugestao-item"
                      role="option"
                      onClick={() => handleSelecionarSugestao(livro)}
                    >
                      {livro.capa ? (
                        <img
                          src={livro.capa}
                          alt=""
                          className="sugestao-capa"
                        />
                      ) : (
                        <div className="sugestao-capa sugestao-sem-capa">
                          Livro
                        </div>
                      )}

                      <div className="sugestao-info">
                        <strong>{livro.titulo}</strong>
                        <span>
                          {livro.autores?.length > 0
                            ? livro.autores.join(", ")
                            : "Autor não informado"}
                        </span>
                      </div>

                      {jaNaEstante && (
                        <span className="sugestao-tag-salvo">Na estante</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {erro && <p className="mensagem-erro">{erro}</p>}
      </section>

      <section className="secao-resultados">
        {carregando && (
          <p className="mensagem-pesquisa">Buscando livros no catálogo...</p>
        )}

        {!carregando && pesquisou && livros.length === 0 && !erro && (
          <p className="mensagem-pesquisa">
            Nenhum livro encontrado para &ldquo;{termo}&rdquo;.
          </p>
        )}

        {!carregando && livros.length > 0 && (
          <>
            <p className="dica-resultados">
              Clique em uma capa para ver detalhes e adicionar à sua biblioteca.
            </p>

            <div className="grade-pesquisa">
              {livros.map((livro, index) => {
                const jaNaBiblioteca = livrosNaBiblioteca.has(livro.id);

                return (
                  <button
                    key={livro.id || index}
                    type="button"
                    className="capa-resultado-card"
                    onClick={() => setLivroSelecionado(livro)}
                    title={`Ver detalhes de ${livro.titulo}`}
                  >
                    <div className="capa-resultado-moldura">
                      {livro.capa ? (
                        <img
                          src={livro.capa}
                          alt={`Capa de ${livro.titulo}`}
                          className="capa-resultado-imagem"
                        />
                      ) : (
                        <div className="capa-resultado-vazia">
                          <span>{livro.titulo}</span>
                        </div>
                      )}

                      {jaNaBiblioteca && (
                        <span
                          className="capa-salvo-badge"
                          title="Já está na sua biblioteca"
                        >
                          ✓
                        </span>
                      )}
                    </div>

                    <h3 className="capa-resultado-titulo">{livro.titulo}</h3>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      {livroSelecionado && (
        <div
          className="modal-pesquisa-fundo"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-pesquisa-titulo"
          onClick={() => setLivroSelecionado(null)}
        >
          <div
            className="modal-pesquisa-card"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className="modal-pesquisa-fechar"
              onClick={() => setLivroSelecionado(null)}
              aria-label="Fechar detalhes do livro"
            >
              ×
            </button>

            <div className="modal-pesquisa-cabecalho">
              {livroSelecionado.capa ? (
                <img
                  src={livroSelecionado.capa}
                  alt={`Capa de ${livroSelecionado.titulo}`}
                  className="modal-pesquisa-capa"
                />
              ) : (
                <div className="modal-pesquisa-capa modal-pesquisa-sem-capa">
                  Sem capa
                </div>
              )}

              <div className="modal-pesquisa-info">
                <h2 id="modal-pesquisa-titulo">{livroSelecionado.titulo}</h2>

                <p className="modal-pesquisa-autores">
                  {livroSelecionado.autores?.join(", ") || "Autor não informado"}
                </p>

                <p className="modal-pesquisa-meta">
                  <strong>Editora:</strong>{" "}
                  {livroSelecionado.editora || "Não informada"}
                  {" · "}
                  <strong>Publicação:</strong>{" "}
                  {livroSelecionado.data_publicacao || "Não informada"}
                  {livroSelecionado.isbn
                    ? ` · ISBN: ${livroSelecionado.isbn}`
                    : ""}
                </p>

                <div className="modal-pesquisa-acoes">
                  {autenticado ? (
                    <button
                      type="button"
                      className={
                        livrosNaBiblioteca.has(livroSelecionado.id)
                          ? "botao-adicionar ja-adicionado"
                          : "botao-adicionar"
                      }
                      disabled={
                        livrosNaBiblioteca.has(livroSelecionado.id) ||
                        adicionandoId === livroSelecionado.id
                      }
                      onClick={() =>
                        handleAdicionarBiblioteca(livroSelecionado)
                      }
                    >
                      {livrosNaBiblioteca.has(livroSelecionado.id)
                        ? "✓ Já está na biblioteca"
                        : adicionandoId === livroSelecionado.id
                          ? "Adicionando..."
                          : "+ Adicionar à biblioteca"}
                    </button>
                  ) : (
                    <Link to="/login" className="botao-adicionar">
                      Entrar para adicionar
                    </Link>
                  )}

                  {livrosNaBiblioteca.has(livroSelecionado.id) && (
                    <Link to="/biblioteca" className="link-minha-biblioteca">
                      Ver na minha biblioteca
                    </Link>
                  )}
                </div>

                {feedbackPorLivro[livroSelecionado.id] && (
                  <p
                    className={`feedback-livro ${
                      feedbackPorLivro[livroSelecionado.id].tipo
                    }`}
                  >
                    {feedbackPorLivro[livroSelecionado.id].texto}
                  </p>
                )}
              </div>
            </div>

            <div className="modal-pesquisa-sinopse">
              <h3>Sinopse</h3>
              <p>
                {livroSelecionado.descricao ||
                  "Descrição não disponível para esta edição."}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default PesquisaLivros;
