import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  API_URL,
  estrelasSimbolos,
  formatarData,
  formatarMesAno,
  formatarNota,
  obterIniciais,
} from "../utils/formatadores";
import "./PerfilPublico.css";

const OPCOES_FILTRO = [
  { valor: "TODOS", rotulo: "Todos" },
  { valor: "LIDO", rotulo: "Lidos" },
  { valor: "LENDO", rotulo: "Lendo" },
  { valor: "QUERO_LER", rotulo: "Quero ler" },
  { valor: "ABANDONADO", rotulo: "Abandonados" },
];

const ROTULO_STATUS = {
  QUERO_LER: "Quero ler",
  LENDO: "Lendo",
  LIDO: "Lido",
  ABANDONADO: "Abandonado",
};

function PerfilPublico() {
  const { usuarioId } = useParams();

  const [perfil, setPerfil] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erro, setErro] = useState("");

  const [abaAtiva, setAbaAtiva] = useState("estante");
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [itemSelecionado, setItemSelecionado] = useState(null);
  const [spoilersRevelados, setSpoilersRevelados] = useState(new Set());

  const [editandoPerfil, setEditandoPerfil] = useState(false);
  const [nomeEdicao, setNomeEdicao] = useState("");
  const [usernameEdicao, setUsernameEdicao] = useState("");
  const [fotoEdicao, setFotoEdicao] = useState("");
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [erroEdicao, setErroEdicao] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil() {
      setCarregando(true);
      setNaoEncontrado(false);
      setErro("");
      setItemSelecionado(null);

      try {
        const resposta = await fetch(
          `${API_URL}/perfis/${encodeURIComponent(usuarioId)}`
        );

        if (!ativo) {
          return;
        }

        if (resposta.status === 404) {
          setNaoEncontrado(true);
          return;
        }

        if (!resposta.ok) {
          throw new Error("Não foi possível carregar o perfil deste leitor.");
        }

        const dados = await resposta.json();
        setPerfil(dados);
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

    carregarPerfil();

    return () => {
      ativo = false;
    };
  }, [usuarioId]);

  useEffect(() => {
    if (!itemSelecionado && !editandoPerfil) {
      return undefined;
    }

    function handleTecla(evento) {
      if (evento.key === "Escape") {
        setItemSelecionado(null);
        setEditandoPerfil(false);
      }
    }

    window.addEventListener("keydown", handleTecla);
    return () => window.removeEventListener("keydown", handleTecla);
  }, [itemSelecionado, editandoPerfil]);

  function handleRevelarSpoiler(resenhaId) {
    setSpoilersRevelados((anterior) => new Set(anterior).add(resenhaId));
  }

  function handleAbrirEdicaoPerfil() {
    if (!perfil) {
      return;
    }
    setNomeEdicao(perfil.nome || "");
    setUsernameEdicao(perfil.username || "");
    setFotoEdicao(perfil.foto_perfil || "");
    setErroEdicao("");
    setEditandoPerfil(true);
  }

  function handleSelecionarArquivoFoto(evento) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) {
      return;
    }

    if (!arquivo.type.startsWith("image/")) {
      setErroEdicao("Selecione um arquivo de imagem (PNG, JPG ou WebP).");
      return;
    }

    setErroEdicao("");
    const leitor = new FileReader();
    leitor.onload = () => {
      const imagem = new Image();
      imagem.onload = () => {
        const tamanho = 256;
        const canvas = document.createElement("canvas");
        canvas.width = tamanho;
        canvas.height = tamanho;
        const ctx = canvas.getContext("2d");

        const menorLado = Math.min(imagem.width, imagem.height);
        const origemX = (imagem.width - menorLado) / 2;
        const origemY = (imagem.height - menorLado) / 2;
        ctx.drawImage(
          imagem,
          origemX,
          origemY,
          menorLado,
          menorLado,
          0,
          0,
          tamanho,
          tamanho
        );

        setFotoEdicao(canvas.toDataURL("image/jpeg", 0.82));
      };
      imagem.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  }

  async function handleSalvarPerfil(evento) {
    evento.preventDefault();
    const token = sessionStorage.getItem("access_token");
    if (!token) {
      setErroEdicao("Faça login novamente para editar seu perfil.");
      return;
    }

    setSalvandoPerfil(true);
    setErroEdicao("");

    try {
      const resposta = await fetch(`${API_URL}/perfis/meu`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: nomeEdicao.trim(),
          username: usernameEdicao.trim() || null,
          foto_perfil: fotoEdicao.trim() || null,
        }),
      });

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(
          typeof dados.detail === "string"
            ? dados.detail
            : "Não foi possível atualizar o perfil."
        );
      }

      setPerfil((anterior) =>
        anterior
          ? {
              ...anterior,
              nome: dados.nome,
              username: dados.username,
              foto_perfil: dados.foto_perfil,
            }
          : anterior
      );
      setEditandoPerfil(false);
    } catch (erroSalvar) {
      setErroEdicao(erroSalvar.message || "Erro ao salvar alterações.");
    } finally {
      setSalvandoPerfil(false);
    }
  }

  if (carregando) {
    return (
      <main className="pagina-perfil">
        <p className="perfil-mensagem">Carregando perfil do leitor...</p>
      </main>
    );
  }

  if (naoEncontrado) {
    return (
      <main className="pagina-perfil">
        <Link to="/leitores" className="link-voltar-leitores">
          ← Voltar para leitores
        </Link>
        <div className="perfil-vazio">
          <h2>Leitor não encontrado</h2>
          <p>Este perfil não existe ou não está disponível.</p>
        </div>
      </main>
    );
  }

  if (erro || !perfil) {
    return (
      <main className="pagina-perfil">
        <Link to="/leitores" className="link-voltar-leitores">
          ← Voltar para leitores
        </Link>
        <p className="mensagem-erro">{erro || "Erro ao carregar perfil."}</p>
      </main>
    );
  }

  const { estatisticas, destaques, biblioteca, resenhas_recentes: resenhas } =
    perfil;

  const estanteFiltrada =
    filtroStatus === "TODOS"
      ? biblioteca
      : biblioteca.filter((item) => item.status === filtroStatus);

  const ehMeuPerfil =
    Boolean(sessionStorage.getItem("access_token")) &&
    String(perfil.id) === sessionStorage.getItem("usuario_id");

  return (
    <main className="pagina-perfil">
      <Link to="/leitores" className="link-voltar-leitores">
        ← Voltar para leitores
      </Link>

      <section className="perfil-cabecalho">
        <div className="perfil-identidade">
          <div className="perfil-avatar" aria-hidden="true">
            {perfil.foto_perfil ? (
              <img
                src={perfil.foto_perfil}
                alt={`Foto de ${perfil.nome}`}
                className="perfil-avatar-imagem"
              />
            ) : (
              obterIniciais(perfil.nome)
            )}
          </div>

          <div>
            <div className="perfil-nome-linha">
              <h1>{perfil.nome}</h1>
              {ehMeuPerfil && (
                <button
                  type="button"
                  className="botao-editar-perfil"
                  onClick={handleAbrirEdicaoPerfil}
                >
                  Editar perfil
                </button>
              )}
            </div>
            {perfil.username && (
              <p className="perfil-username">@{perfil.username}</p>
            )}
            <p className="perfil-membro-desde">
              Leitor desde {formatarMesAno(perfil.data_criacao)}
            </p>
          </div>
        </div>

        <div className="perfil-estatisticas">
          <div className="estatistica-item">
            <strong>{estatisticas.total_lidos}</strong>
            <span>Lidos</span>
          </div>
          <div className="estatistica-item">
            <strong>{estatisticas.total_lendo}</strong>
            <span>Lendo</span>
          </div>
          <div className="estatistica-item">
            <strong>{estatisticas.total_livros}</strong>
            <span>Estante</span>
          </div>
          <div className="estatistica-item">
            <strong>{estatisticas.total_resenhas}</strong>
            <span>Resenhas</span>
          </div>
          <div className="estatistica-item">
            <strong>
              {estatisticas.media_notas !== null
                ? `★ ${formatarNota(estatisticas.media_notas)}`
                : "—"}
            </strong>
            <span>Média</span>
          </div>
        </div>
      </section>

      {destaques.length > 0 && (
        <section className="perfil-secao">
          <div className="perfil-secao-titulo">
            <h2>Livros em destaque</h2>
            <span>Mais bem avaliados</span>
          </div>

          <div className="grade-destaques">
            {destaques.map((item) => (
              <button
                type="button"
                className="poster-card poster-destaque"
                key={item.id}
                onClick={() => setItemSelecionado(item)}
              >
                <div className="poster-capa">
                  {item.livro.capa ? (
                    <img
                      src={item.livro.capa}
                      alt={`Capa de ${item.livro.titulo}`}
                    />
                  ) : (
                    <div className="poster-capa-vazia">
                      <span>{item.livro.titulo}</span>
                    </div>
                  )}
                </div>

                <div className="poster-info">
                  <span className="poster-titulo">{item.livro.titulo}</span>
                  <div className="poster-rodape">
                    {item.nota !== null && (
                      <span
                        className="poster-estrelas"
                        title={`${formatarNota(item.nota)} de 5`}
                      >
                        {estrelasSimbolos(item.nota)}
                      </span>
                    )}
                    {item.total_resenhas > 0 && (
                      <span className="poster-tem-resenha" title="Possui resenha">
                        Resenha
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="perfil-secao">
        <div className="perfil-abas" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === "estante"}
            className={
              abaAtiva === "estante" ? "perfil-aba ativa" : "perfil-aba"
            }
            onClick={() => setAbaAtiva("estante")}
          >
            Estante ({biblioteca.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === "resenhas"}
            className={
              abaAtiva === "resenhas" ? "perfil-aba ativa" : "perfil-aba"
            }
            onClick={() => setAbaAtiva("resenhas")}
          >
            Resenhas ({resenhas.length})
          </button>
        </div>

        {abaAtiva === "estante" ? (
          <>
            <div className="perfil-filtros">
              {OPCOES_FILTRO.map((opcao) => (
                <button
                  type="button"
                  key={opcao.valor}
                  className={
                    filtroStatus === opcao.valor
                      ? "perfil-filtro ativo"
                      : "perfil-filtro"
                  }
                  onClick={() => setFiltroStatus(opcao.valor)}
                >
                  {opcao.rotulo}
                </button>
              ))}
            </div>

            {estanteFiltrada.length === 0 ? (
              <div className="perfil-vazio">
                <p>
                  {filtroStatus === "TODOS"
                    ? "Este leitor ainda não adicionou livros à estante."
                    : "Nenhum livro encontrado neste filtro."}
                </p>
              </div>
            ) : (
              <div className="grade-estante">
                {estanteFiltrada.map((item) => (
                  <button
                    type="button"
                    className="poster-card"
                    key={item.id}
                    onClick={() => setItemSelecionado(item)}
                  >
                    <div className="poster-capa">
                      {item.livro.capa ? (
                        <img
                          src={item.livro.capa}
                          alt={`Capa de ${item.livro.titulo}`}
                        />
                      ) : (
                        <div className="poster-capa-vazia">
                          <span>{item.livro.titulo}</span>
                        </div>
                      )}
                      <span
                        className={`poster-status status-${item.status.toLowerCase()}`}
                      >
                        {ROTULO_STATUS[item.status] || item.status}
                      </span>
                    </div>

                    <div className="poster-info">
                      <span className="poster-titulo">{item.livro.titulo}</span>
                      <div className="poster-rodape">
                        {item.nota !== null ? (
                          <span
                            className="poster-estrelas"
                            title={`${formatarNota(item.nota)} de 5`}
                          >
                            {estrelasSimbolos(item.nota)}
                          </span>
                        ) : (
                          <span className="poster-sem-nota">Sem nota</span>
                        )}
                        {item.total_resenhas > 0 && (
                          <span className="poster-tem-resenha">Resenha</span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : resenhas.length === 0 ? (
          <div className="perfil-vazio">
            <p>Este leitor ainda não publicou resenhas.</p>
          </div>
        ) : (
          <div className="perfil-lista-resenhas">
            {resenhas.map((resenha) => {
              const spoilerOculto =
                resenha.contem_spoiler && !spoilersRevelados.has(resenha.id);

              return (
                <article className="perfil-resenha-card" key={resenha.id}>
                  <div className="perfil-resenha-capa">
                    {resenha.livro_capa ? (
                      <img
                        src={resenha.livro_capa}
                        alt={`Capa de ${resenha.livro_titulo}`}
                      />
                    ) : (
                      <div className="perfil-resenha-capa-vazia">Sem capa</div>
                    )}
                  </div>

                  <div className="perfil-resenha-corpo">
                    <div className="perfil-resenha-topo">
                      <h3>{resenha.livro_titulo}</h3>
                      {resenha.nota !== null && (
                        <span className="poster-estrelas">
                          {estrelasSimbolos(resenha.nota)}{" "}
                          <small>{formatarNota(resenha.nota)}</small>
                        </span>
                      )}
                    </div>

                    <div className="perfil-resenha-meta">
                      <span>Publicado em {formatarData(resenha.data_criacao)}</span>
                      {resenha.contem_spoiler && (
                        <span className="badge-spoiler-perfil">Spoiler</span>
                      )}
                    </div>

                    {spoilerOculto ? (
                      <div className="spoiler-oculto-perfil">
                        <span>Esta resenha contém spoilers.</span>
                        <button
                          type="button"
                          onClick={() => handleRevelarSpoiler(resenha.id)}
                        >
                          Mostrar spoiler
                        </button>
                      </div>
                    ) : (
                      <p className="perfil-resenha-texto">{resenha.texto}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {itemSelecionado && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${itemSelecionado.livro.titulo}`}
          onClick={() => setItemSelecionado(null)}
        >
          <div
            className="modal-livro"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className="modal-fechar"
              aria-label="Fechar detalhes"
              onClick={() => setItemSelecionado(null)}
            >
              ×
            </button>

            <div className="modal-conteudo">
              <div className="modal-capa">
                {itemSelecionado.livro.capa ? (
                  <img
                    src={itemSelecionado.livro.capa}
                    alt={`Capa de ${itemSelecionado.livro.titulo}`}
                  />
                ) : (
                  <div className="poster-capa-vazia">
                    <span>Sem capa</span>
                  </div>
                )}
              </div>

              <div className="modal-info">
                <span
                  className={`modal-status status-${itemSelecionado.status.toLowerCase()}`}
                >
                  {ROTULO_STATUS[itemSelecionado.status] || itemSelecionado.status}
                </span>

                <h2>{itemSelecionado.livro.titulo}</h2>
                <p className="modal-autores">
                  {itemSelecionado.livro.autores.join(", ") ||
                    "Autor não informado"}
                </p>

                {itemSelecionado.nota !== null && (
                  <p className="modal-nota">
                    Avaliação de {perfil.nome}:{" "}
                    <span className="poster-estrelas">
                      {estrelasSimbolos(itemSelecionado.nota)}
                    </span>{" "}
                    <strong>{formatarNota(itemSelecionado.nota)} / 5</strong>
                  </p>
                )}

                {itemSelecionado.ultima_resenha && (
                  <div className="modal-resenha">
                    <span className="modal-resenha-titulo">
                      Resenha de {perfil.nome}
                    </span>
                    {itemSelecionado.ultima_resenha.contem_spoiler &&
                    !spoilersRevelados.has(
                      itemSelecionado.ultima_resenha.id
                    ) ? (
                      <div className="spoiler-oculto-perfil">
                        <span>Contém spoilers.</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleRevelarSpoiler(
                              itemSelecionado.ultima_resenha.id
                            )
                          }
                        >
                          Mostrar spoiler
                        </button>
                      </div>
                    ) : (
                      <p>{itemSelecionado.ultima_resenha.texto}</p>
                    )}
                  </div>
                )}

                <p className="modal-meta">
                  {itemSelecionado.livro.editora || "Editora não informada"}
                  {" · "}
                  {itemSelecionado.livro.data_publicacao || "Data não informada"}
                  {itemSelecionado.livro.isbn
                    ? ` · ISBN: ${itemSelecionado.livro.isbn}`
                    : ""}
                </p>

                {itemSelecionado.livro.descricao && (
                  <p className="modal-sinopse">
                    {itemSelecionado.livro.descricao}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {editandoPerfil && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Editar perfil"
          onClick={() => setEditandoPerfil(false)}
        >
          <div
            className="modal-conteudo modal-editar-perfil"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className="modal-fechar"
              onClick={() => setEditandoPerfil(false)}
              aria-label="Fechar edição de perfil"
            >
              ×
            </button>

            <h2 className="modal-editar-titulo">Editar perfil</h2>

            {erroEdicao && <p className="mensagem-erro">{erroEdicao}</p>}

            <form className="formulario-editar-perfil" onSubmit={handleSalvarPerfil}>
              <div className="edicao-foto-bloco">
                <div className="perfil-avatar" aria-hidden="true">
                  {fotoEdicao ? (
                    <img
                      src={fotoEdicao}
                      alt="Prévia da foto de perfil"
                      className="perfil-avatar-imagem"
                    />
                  ) : (
                    obterIniciais(nomeEdicao || perfil.nome)
                  )}
                </div>

                <div className="edicao-foto-acoes">
                  <label className="botao-escolher-foto">
                    Escolher foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSelecionarArquivoFoto}
                    />
                  </label>

                  {fotoEdicao && (
                    <button
                      type="button"
                      className="botao-remover-foto"
                      onClick={() => setFotoEdicao("")}
                    >
                      Remover foto
                    </button>
                  )}
                </div>
              </div>

              <div className="campo-edicao">
                <label htmlFor="editar-nome">Nome</label>
                <input
                  id="editar-nome"
                  type="text"
                  value={nomeEdicao}
                  onChange={(e) => setNomeEdicao(e.target.value)}
                  minLength={3}
                  maxLength={100}
                  required
                />
              </div>

              <div className="campo-edicao">
                <label htmlFor="editar-username">Nome de usuário (@)</label>
                <div className="input-com-arroba">
                  <span>@</span>
                  <input
                    id="editar-username"
                    type="text"
                    placeholder="seunome"
                    value={usernameEdicao}
                    onChange={(e) =>
                      setUsernameEdicao(e.target.value.replace(/^@+/, ""))
                    }
                    maxLength={30}
                  />
                </div>
                <small>
                  Use de 3 a 30 caracteres: letras, números, ponto, hífen ou
                  underline.
                </small>
              </div>

              <div className="campo-edicao">
                <label htmlFor="editar-foto-url">
                  Ou cole o link de uma imagem (opcional)
                </label>
                <input
                  id="editar-foto-url"
                  type="url"
                  placeholder="https://..."
                  value={fotoEdicao.startsWith("data:") ? "" : fotoEdicao}
                  onChange={(e) => setFotoEdicao(e.target.value)}
                />
              </div>

              <div className="edicao-rodape">
                <button
                  type="button"
                  className="botao-cancelar-edicao"
                  onClick={() => setEditandoPerfil(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="botao-salvar-edicao"
                  disabled={salvandoPerfil}
                >
                  {salvandoPerfil ? "Salvando..." : "Salvar alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default PerfilPublico;
