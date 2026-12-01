import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../utils/formatadores";
import "./PesquisaLivros.css";

function normalizarTexto(texto) {
  return (texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function extrairAutoresSugeridos(listasDeLivros, termoDigitado) {
  const termoNorm = normalizarTexto(termoDigitado);
  const palavras = termoNorm.split(/\s+/).filter(Boolean);
  const vistos = new Map();

  for (const lista of listasDeLivros) {
    for (const livro of lista) {
      for (const autor of livro.autores || []) {
        const autorLimpo = autor.trim();
        const chave = normalizarTexto(autorLimpo);
        if (!chave || vistos.has(chave)) {
          continue;
        }

        const combinaCompleto = chave.includes(termoNorm);
        const combinaPalavras =
          palavras.length > 0 &&
          palavras.every((palavra) => chave.includes(palavra));

        if (combinaCompleto || combinaPalavras) {
          vistos.set(chave, {
            nome: autorLimpo,
            prioridade: combinaCompleto ? 0 : 1,
          });
        }
      }
    }
  }

  return Array.from(vistos.values())
    .sort((a, b) => a.prioridade - b.prioridade)
    .slice(0, 3)
    .map((item) => item.nome);
}

function PesquisaLivros() {
  const navigate = useNavigate();
  const containerBuscaRef = useRef(null);

  const [termo, setTermo] = useState("");
  const [termoPesquisado, setTermoPesquisado] = useState("");
  const [livros, setLivros] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [pesquisou, setPesquisou] = useState(false);

  const [sugestoesLivros, setSugestoesLivros] = useState([]);
  const [sugestoesAutores, setSugestoesAutores] = useState([]);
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
        const [respGeral, respAutor] = await Promise.all([
          fetch(
            `${API_URL}/livros/pesquisa?termo=${encodeURIComponent(
              termoLimpo
            )}&max_resultados=6`,
            { signal: controlador.signal }
          ),
          fetch(
            `${API_URL}/livros/pesquisa?termo=${encodeURIComponent(
              `inauthor:${termoLimpo}`
            )}&max_resultados=5`,
            { signal: controlador.signal }
          ),
        ]);

        const dadosGeral = respGeral.ok ? await respGeral.json() : { livros: [] };
        const dadosAutor = respAutor.ok ? await respAutor.json() : { livros: [] };

        const livrosGeral = dadosGeral.livros || [];
        const livrosAutor = dadosAutor.livros || [];

        const autores = extrairAutoresSugeridos(
          [livrosAutor, livrosGeral],
          termoLimpo
        );

        setSugestoesAutores(autores);
        setSugestoesLivros(livrosGeral.slice(0, 5));
      } catch (erroBusca) {
        if (erroBusca.name !== "AbortError") {
          setSugestoesAutores([]);
          setSugestoesLivros([]);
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

  async function executarPesquisa(queryApi, rotuloExibicao = queryApi) {
    const queryLimpa = queryApi.trim();
    if (queryLimpa.length < 2) {
      setErro("Digite pelo menos 2 caracteres.");
      return;
    }

    setMostrarSugestoes(false);
    setCarregando(true);
    setErro("");
    setPesquisou(true);
    setTermoPesquisado(rotuloExibicao.trim());
    setLivros([]);
    setFeedbackPorLivro({});

    try {
      const resposta = await fetch(
        `${API_URL}/livros/pesquisa?termo=${encodeURIComponent(
          queryLimpa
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
    executarPesquisa(termo, termo);
  }

  function handleAlterarTermo(novoValor) {
    setTermo(novoValor);
    if (novoValor.trim().length < 3) {
      setSugestoesAutores([]);
      setSugestoesLivros([]);
      setMostrarSugestoes(false);
    } else {
      setMostrarSugestoes(true);
    }
  }

  function handleSelecionarAutor(nomeAutor) {
    setTermo(nomeAutor);
    setMostrarSugestoes(false);
    executarPesquisa(`inauthor:"${nomeAutor}"`, nomeAutor);
  }

  function handleSelecionarLivro(livro) {
    setTermo(livro.titulo);
    setMostrarSugestoes(false);
    setLivroSelecionado(livro);
    setLivros((anterior) => (anterior.length > 0 ? anterior : sugestoesLivros));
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

  const temSugestoes =
    sugestoesAutores.length > 0 || sugestoesLivros.length > 0;

  const deveExibirDropdown =
    mostrarSugestoes &&
    termo.trim().length >= 3 &&
    (carregandoSugestoes || temSugestoes);

  return (
    <main className="pagina-pesquisa">
      <section className="introducao">
        <h1>Encontre seu próximo livro</h1>
        <p>
          Digite o título ou nome do autor para ver sugestões instantâneas e
          montar sua estante.
        </p>

        <div className="container-busca" ref={containerBuscaRef}>
          <form className="formulario-pesquisa" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Ex.: O Nome do Vento, Machado de Assis, Tolkien..."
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
              {carregandoSugestoes && !temSugestoes ? (
                <div className="sugestao-estado">Buscando sugestões...</div>
              ) : (
                <>
                  {sugestoesAutores.length > 0 && (
                    <div className="sugestoes-grupo">
                      <div className="sugestoes-rotulo">Autores</div>
                      {sugestoesAutores.map((autor) => (
                        <button
                          key={autor}
                          type="button"
                          className="sugestao-item sugestao-autor"
                          role="option"
                          onClick={() => handleSelecionarAutor(autor)}
                        >
                          <span className="sugestao-icone-autor" aria-hidden="true">
                            ✎
                          </span>
                          <div className="sugestao-info">
                            <strong>{autor}</strong>
                            <span>Ver livros deste autor</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {sugestoesLivros.length > 0 && (
                    <div className="sugestoes-grupo">
                      <div className="sugestoes-rotulo">Livros</div>
                      {sugestoesLivros.map((livro) => {
                        const jaNaEstante = livrosNaBiblioteca.has(livro.id);
                        return (
                          <button
                            key={livro.id}
                            type="button"
                            className="sugestao-item"
                            role="option"
                            onClick={() => handleSelecionarLivro(livro)}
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
                              <span className="sugestao-tag-salvo">
                                Na estante
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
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
            Nenhum livro encontrado para &ldquo;{termoPesquisado || termo}&rdquo;.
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
