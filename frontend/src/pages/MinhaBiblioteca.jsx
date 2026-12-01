import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AvaliacaoEstrelas from "../components/AvaliacaoEstrelas";
import SecaoResenhasLivro from "../components/SecaoResenhasLivro";
import {
  API_URL,
  estrelasSimbolos,
  formatarData,
  formatarNota,
} from "../utils/formatadores";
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

function MinhaBiblioteca() {
  const navigate = useNavigate();
  const [itens, setItens] = useState([]);
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [itemSelecionadoId, setItemSelecionadoId] = useState(null);
  const [sinopseAberta, setSinopseAberta] = useState(false);

  const [atualizandoId, setAtualizandoId] = useState(null);
  const [feedbackStatus, setFeedbackStatus] = useState(null);
  const [avaliandoId, setAvaliandoId] = useState(null);
  const [feedbackAvaliacao, setFeedbackAvaliacao] = useState(null);

  const usuarioId = sessionStorage.getItem("usuario_id");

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
  }, [navigate]);

  useEffect(() => {
    if (itemSelecionadoId === null) {
      return;
    }

    function handleKeyDown(evento) {
      if (evento.key === "Escape") {
        setItemSelecionadoId(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [itemSelecionadoId]);

  function abrirModalLivro(itemId) {
    setItemSelecionadoId(itemId);
    setSinopseAberta(false);
    setFeedbackStatus(null);
    setFeedbackAvaliacao(null);
  }

  function fecharModalLivro() {
    setItemSelecionadoId(null);
    setSinopseAberta(false);
    setFeedbackStatus(null);
    setFeedbackAvaliacao(null);
  }

  async function handleAtualizarStatus(itemId, novoStatus) {
    const token = sessionStorage.getItem("access_token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setAtualizandoId(itemId);
    setFeedbackStatus(null);

    try {
      const resposta = await fetch(`${API_URL}/biblioteca/${itemId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: novoStatus }),
      });

      if (resposta.status === 401) {
        sessionStorage.removeItem("access_token");
        sessionStorage.removeItem("usuario_id");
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

      setItens((anterior) =>
        anterior.map((item) => (item.id === itemId ? dados : item))
      );
      setFeedbackStatus({ tipo: "sucesso", texto: "Status atualizado!" });
    } catch (erroAtualizacao) {
      setFeedbackStatus({
        tipo: "erro",
        texto:
          erroAtualizacao.message || "Erro ao atualizar status de leitura.",
      });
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
    setFeedbackAvaliacao(null);

    try {
      const resposta = await fetch(
        `${API_URL}/biblioteca/${itemId}/avaliacao`,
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
        sessionStorage.removeItem("usuario_id");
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
      setFeedbackAvaliacao({ tipo: "sucesso", texto: "Avaliação salva!" });
    } catch (erroAvaliacao) {
      setFeedbackAvaliacao({
        tipo: "erro",
        texto: erroAvaliacao.message || "Erro ao salvar avaliação do livro.",
      });
    } finally {
      setAvaliandoId(null);
    }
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
  const totalLidos = itens.filter((i) => i.status === "LIDO").length;
  const totalLendo = itens.filter((i) => i.status === "LENDO").length;
  const notas = itens.map((i) => i.nota).filter((n) => n !== null);
  const mediaNotas =
    notas.length > 0
      ? notas.reduce((soma, nota) => soma + nota, 0) / notas.length
      : null;

  const itensFiltrados =
    filtroStatus === "TODOS"
      ? itens
      : itens.filter((item) => item.status === filtroStatus);

  const itemSelecionado =
    itemSelecionadoId !== null
      ? itens.find((item) => item.id === itemSelecionadoId) || null
      : null;

  return (
    <main className="pagina-biblioteca">
      <section className="topo-biblioteca">
        <div className="topo-biblioteca-texto">
          <h1>Minha Biblioteca</h1>
          <p>
            Clique em qualquer capa para atualizar o status, avaliar ou escrever
            sua resenha.
          </p>
        </div>

        <div className="topo-biblioteca-acoes">
          <Link to="/" className="botao-explorar">
            + Adicionar livro
          </Link>
          <Link to="/historico" className="botao-secundario">
            Diário
          </Link>
          {usuarioId && (
            <Link to={`/perfis/${usuarioId}`} className="botao-secundario">
              Meu perfil
            </Link>
          )}
        </div>
      </section>

      {!carregando && !erro && totalLivros > 0 && (
        <section className="resumo-biblioteca" aria-label="Resumo das leituras">
          <div className="resumo-item">
            <strong>{totalLivros}</strong>
            <span>Na estante</span>
          </div>
          <div className="resumo-item">
            <strong>{totalLidos}</strong>
            <span>Lidos</span>
          </div>
          <div className="resumo-item">
            <strong>{totalLendo}</strong>
            <span>Lendo</span>
          </div>
          <div className="resumo-item">
            <strong>{mediaNotas !== null ? formatarNota(mediaNotas) : "—"}</strong>
            <span>Nota média</span>
          </div>
        </section>
      )}

      <section className="secao-colecao">
        <div className="colecao-cabecalho">
          <div
            className="filtros-status"
            role="group"
            aria-label="Filtrar por status"
          >
            <button
              type="button"
              className={
                filtroStatus === "TODOS"
                  ? "filtro-botao ativo"
                  : "filtro-botao"
              }
              onClick={() => setFiltroStatus("TODOS")}
            >
              Todos ({totalLivros})
            </button>

            {OPCOES_STATUS.map((opcao) => {
              const quantidade = itens.filter(
                (i) => i.status === opcao.valor
              ).length;
              return (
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
                  {opcao.rotulo} ({quantidade})
                </button>
              );
            })}
          </div>
        </div>

        {carregando ? (
          <p className="mensagem-biblioteca">Carregando sua biblioteca...</p>
        ) : erro ? (
          <p className="mensagem-erro">{erro}</p>
        ) : itensFiltrados.length === 0 ? (
          <div className="biblioteca-vazia">
            {filtroStatus === "TODOS" ? (
              <>
                <p className="biblioteca-vazia-titulo">
                  Sua estante ainda está vazia.
                </p>
                <p className="biblioteca-vazia-descricao">
                  Pesquise por títulos ou autores para começar a montar sua
                  coleção pessoal.
                </p>
                <Link to="/" className="botao-explorar">
                  Explorar catálogo
                </Link>
              </>
            ) : (
              <>
                <p className="biblioteca-vazia-titulo">
                  Nenhum livro com o status &ldquo;
                  {ROTULO_POR_STATUS[filtroStatus]}&rdquo;.
                </p>
                <p className="biblioteca-vazia-descricao">
                  Escolha outro filtro acima ou atualize o status de um livro da
                  sua coleção.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="grade-estante">
            {itensFiltrados.map((item) => {
              const { livro } = item;
              const classeBadge = `poster-status status-${item.status.toLowerCase()}`;

              return (
                <button
                  key={item.id}
                  type="button"
                  className="poster-card"
                  onClick={() => abrirModalLivro(item.id)}
                  title={`Gerenciar ${livro.titulo}`}
                >
                  <div className="poster-moldura">
                    {livro.capa ? (
                      <img
                        src={livro.capa}
                        alt={`Capa de ${livro.titulo}`}
                        className="poster-imagem"
                      />
                    ) : (
                      <div className="poster-sem-capa">
                        <span>{livro.titulo}</span>
                      </div>
                    )}

                    <span className={classeBadge}>
                      {ROTULO_POR_STATUS[item.status] || item.status}
                    </span>

                    {item.total_resenhas > 0 && (
                      <span
                        className="poster-resenha-badge"
                        title="Possui resenha"
                      >
                        ✎
                      </span>
                    )}
                  </div>

                  <div className="poster-info">
                    <h3 className="poster-titulo">{livro.titulo}</h3>
                    <div className="poster-meta">
                      {item.nota !== null ? (
                        <span
                          className="poster-estrelas"
                          title={`Nota ${formatarNota(item.nota)} de 5`}
                        >
                          {estrelasSimbolos(item.nota)}
                        </span>
                      ) : (
                        <span className="poster-autor">
                          {livro.autores[0] || "Sem nota"}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {itemSelecionado && (
        <div
          className="modal-fundo"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-livro-titulo"
          onClick={fecharModalLivro}
        >
          <div
            className="modal-livro"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className="modal-fechar"
              onClick={fecharModalLivro}
              aria-label="Fechar detalhes do livro"
            >
              ×
            </button>

            <div className="modal-cabecalho">
              {itemSelecionado.livro.capa ? (
                <img
                  src={itemSelecionado.livro.capa}
                  alt={`Capa de ${itemSelecionado.livro.titulo}`}
                  className="modal-capa"
                />
              ) : (
                <div className="modal-capa modal-sem-capa">Sem capa</div>
              )}

              <div className="modal-cabecalho-info">
                <span
                  className={`status-badge status-${itemSelecionado.status.toLowerCase()}`}
                >
                  {ROTULO_POR_STATUS[itemSelecionado.status] ||
                    itemSelecionado.status}
                </span>

                <h2 id="modal-livro-titulo">{itemSelecionado.livro.titulo}</h2>

                <p className="modal-autores">
                  {itemSelecionado.livro.autores.join(", ") ||
                    "Autor não informado"}
                </p>

                <p className="modal-detalhes-meta">
                  {itemSelecionado.livro.editora || "Editora não informada"}
                  {" · "}
                  {itemSelecionado.livro.data_publicacao || "Ano não informado"}
                  {itemSelecionado.livro.isbn
                    ? ` · ISBN ${itemSelecionado.livro.isbn}`
                    : ""}
                </p>

                <p className="modal-data-adicao">
                  Adicionado em {formatarData(itemSelecionado.data_adicao)}
                </p>

                {itemSelecionado.livro.descricao && (
                  <button
                    type="button"
                    className="botao-sinopse"
                    onClick={() => setSinopseAberta((anterior) => !anterior)}
                  >
                    {sinopseAberta ? "Ocultar sinopse" : "Ver sinopse"}
                  </button>
                )}
              </div>
            </div>

            {sinopseAberta && itemSelecionado.livro.descricao && (
              <p className="modal-sinopse">{itemSelecionado.livro.descricao}</p>
            )}

            <div className="modal-controles">
              <div className="controle-bloco">
                <label htmlFor={`status-modal-${itemSelecionado.id}`}>
                  Status de leitura
                </label>

                <div className="controle-linha">
                  <select
                    id={`status-modal-${itemSelecionado.id}`}
                    value={itemSelecionado.status}
                    disabled={atualizandoId === itemSelecionado.id}
                    onChange={(evento) =>
                      handleAtualizarStatus(
                        itemSelecionado.id,
                        evento.target.value
                      )
                    }
                  >
                    {OPCOES_STATUS.map((opcao) => (
                      <option key={opcao.valor} value={opcao.valor}>
                        {opcao.rotulo}
                      </option>
                    ))}
                  </select>

                  {atualizandoId === itemSelecionado.id && (
                    <span className="feedback-inline salvando">Salvando...</span>
                  )}

                  {feedbackStatus && (
                    <span className={`feedback-inline ${feedbackStatus.tipo}`}>
                      {feedbackStatus.texto}
                    </span>
                  )}
                </div>
              </div>

              <div className="controle-bloco">
                <span className="controle-rotulo">Sua avaliação</span>

                <AvaliacaoEstrelas
                  nota={itemSelecionado.nota}
                  desabilitado={
                    itemSelecionado.status !== "LIDO" ||
                    avaliandoId === itemSelecionado.id
                  }
                  onAvaliar={(nota) =>
                    handleAvaliarLivro(itemSelecionado.id, nota)
                  }
                />

                {itemSelecionado.status !== "LIDO" && (
                  <span className="feedback-inline">
                    Marque como "Lido" para avaliar.
                  </span>
                )}

                {avaliandoId === itemSelecionado.id && (
                  <span className="feedback-inline salvando">
                    Salvando avaliação...
                  </span>
                )}

                {feedbackAvaliacao && (
                  <span className={`feedback-inline ${feedbackAvaliacao.tipo}`}>
                    {feedbackAvaliacao.texto}
                  </span>
                )}
              </div>
            </div>

            <SecaoResenhasLivro
              key={itemSelecionado.id}
              usuarioLivroId={itemSelecionado.id}
              status={itemSelecionado.status}
              ultimaResenha={itemSelecionado.ultima_resenha}
              totalResenhas={itemSelecionado.total_resenhas}
              onResenhasAlteradas={(listaAtualizada) =>
                handleResenhasAlteradas(itemSelecionado.id, listaAtualizada)
              }
            />
          </div>
        </div>
      )}
    </main>
  );
}

export default MinhaBiblioteca;
