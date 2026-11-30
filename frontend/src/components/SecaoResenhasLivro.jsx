import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SecaoResenhasLivro.css";

function formatarData(dataIso) {
  if (!dataIso) {
    return "";
  }
  return new Date(dataIso).toLocaleDateString("pt-BR");
}

function formatarNota(valor) {
  return valor.toFixed(1).replace(".", ",");
}

function SecaoResenhasLivro({
  usuarioLivroId,
  status,
  ultimaResenha = null,
  totalResenhas = 0,
  onResenhasAlteradas,
}) {
  const navigate = useNavigate();

  const [aberta, setAberta] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [resenhas, setResenhas] = useState([]);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [textoNovo, setTextoNovo] = useState("");
  const [spoilerNovo, setSpoilerNovo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const [editandoId, setEditandoId] = useState(null);
  const [textoEdicao, setTextoEdicao] = useState("");
  const [spoilerEdicao, setSpoilerEdicao] = useState(false);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const [excluindoId, setExcluindoId] = useState(null);
  const [spoilersRevelados, setSpoilersRevelados] = useState(new Set());

  function redirecionarSeNaoAutorizado(resposta) {
    if (resposta.status === 401) {
      sessionStorage.removeItem("access_token");
      navigate("/login", { replace: true });
      return true;
    }
    return false;
  }

  async function carregarResenhas() {
    const token = sessionStorage.getItem("access_token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const resposta = await fetch(
        `http://127.0.0.1:8000/resenhas/biblioteca/${usuarioLivroId}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (redirecionarSeNaoAutorizado(resposta)) {
        return;
      }

      if (!resposta.ok) {
        throw new Error("Não foi possível carregar as resenhas.");
      }

      const dados = await resposta.json();
      setResenhas(dados);
    } catch (erroRequisicao) {
      setErro(erroRequisicao.message || "Erro ao carregar resenhas.");
    } finally {
      setCarregando(false);
    }
  }

  function handleAlternarSecao() {
    const proximoEstado = !aberta;
    setAberta(proximoEstado);
    setSucesso("");
    setErro("");

    if (proximoEstado) {
      carregarResenhas();
    }
  }

  async function handlePublicar(evento) {
    evento.preventDefault();
    setErro("");
    setSucesso("");

    if (textoNovo.trim().length < 10) {
      setErro("A resenha precisa ter pelo menos 10 caracteres.");
      return;
    }

    const token = sessionStorage.getItem("access_token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setEnviando(true);

    try {
      const resposta = await fetch(
        `http://127.0.0.1:8000/resenhas/biblioteca/${usuarioLivroId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            texto: textoNovo.trim(),
            contem_spoiler: spoilerNovo,
          }),
        }
      );

      if (redirecionarSeNaoAutorizado(resposta)) {
        return;
      }

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          typeof dados.detail === "string"
            ? dados.detail
            : "Não foi possível publicar a resenha."
        );
      }

      const novaLista = [dados, ...resenhas];
      setResenhas(novaLista);
      onResenhasAlteradas?.(novaLista);
      setTextoNovo("");
      setSpoilerNovo(false);
      setSucesso("Resenha publicada com sucesso!");
    } catch (erroEnvio) {
      setErro(erroEnvio.message || "Erro ao publicar resenha.");
    } finally {
      setEnviando(false);
    }
  }

  function handleIniciarEdicao(resenha) {
    setEditandoId(resenha.id);
    setTextoEdicao(resenha.texto);
    setSpoilerEdicao(resenha.contem_spoiler);
    setErro("");
    setSucesso("");
  }

  function handleCancelarEdicao() {
    setEditandoId(null);
    setTextoEdicao("");
    setSpoilerEdicao(false);
  }

  async function handleSalvarEdicao(resenhaId) {
    setErro("");
    setSucesso("");

    if (textoEdicao.trim().length < 10) {
      setErro("A resenha precisa ter pelo menos 10 caracteres.");
      return;
    }

    const token = sessionStorage.getItem("access_token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setSalvandoEdicao(true);

    try {
      const resposta = await fetch(
        `http://127.0.0.1:8000/resenhas/${resenhaId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            texto: textoEdicao.trim(),
            contem_spoiler: spoilerEdicao,
          }),
        }
      );

      if (redirecionarSeNaoAutorizado(resposta)) {
        return;
      }

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          typeof dados.detail === "string"
            ? dados.detail
            : "Não foi possível atualizar a resenha."
        );
      }

      const novaLista = resenhas.map((item) =>
        item.id === resenhaId ? dados : item
      );
      setResenhas(novaLista);
      onResenhasAlteradas?.(novaLista);
      handleCancelarEdicao();
      setSucesso("Resenha atualizada!");
    } catch (erroAtualizacao) {
      setErro(erroAtualizacao.message || "Erro ao atualizar resenha.");
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function handleExcluir(resenhaId) {
    const token = sessionStorage.getItem("access_token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setExcluindoId(resenhaId);
    setErro("");
    setSucesso("");

    try {
      const resposta = await fetch(
        `http://127.0.0.1:8000/resenhas/${resenhaId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (redirecionarSeNaoAutorizado(resposta)) {
        return;
      }

      if (!resposta.ok) {
        throw new Error("Não foi possível excluir a resenha.");
      }

      const novaLista = resenhas.filter((item) => item.id !== resenhaId);
      setResenhas(novaLista);
      onResenhasAlteradas?.(novaLista);
      setSucesso("Resenha excluída.");
    } catch (erroExclusao) {
      setErro(erroExclusao.message || "Erro ao excluir resenha.");
    } finally {
      setExcluindoId(null);
    }
  }

  function handleRevelarSpoiler(resenhaId) {
    setSpoilersRevelados((anterior) => new Set(anterior).add(resenhaId));
  }

  const spoilerResumoOculto =
    ultimaResenha?.contem_spoiler && !spoilersRevelados.has(ultimaResenha.id);

  let rotuloBotao = "Escrever resenha";
  if (aberta) {
    rotuloBotao = "Fechar resenhas";
  } else if (totalResenhas > 1) {
    rotuloBotao = `Ver e gerenciar resenhas (${totalResenhas})`;
  } else if (totalResenhas === 1) {
    rotuloBotao = "Gerenciar resenha";
  } else if (status !== "LIDO") {
    rotuloBotao = "Resenhas";
  }

  return (
    <div className="secao-resenhas">
      {!aberta && ultimaResenha && (
        <div className="resenha-destaque-card">
          <div className="resenha-cabecalho">
            <span className="resenha-rotulo-destaque">Sua resenha</span>
            <span className="resenha-data">
              {formatarData(ultimaResenha.data_criacao)}
            </span>
            {ultimaResenha.contem_spoiler && (
              <span className="resenha-badge-spoiler">Spoiler</span>
            )}
          </div>

          {spoilerResumoOculto ? (
            <div className="resenha-spoiler-aviso">
              <span>Esta resenha contém spoilers.</span>
              <button
                type="button"
                className="botao-link"
                onClick={() => handleRevelarSpoiler(ultimaResenha.id)}
              >
                Mostrar spoiler
              </button>
            </div>
          ) : (
            <p className="resenha-texto">{ultimaResenha.texto}</p>
          )}
        </div>
      )}

      <button
        type="button"
        className="botao-toggle-resenhas"
        onClick={handleAlternarSecao}
      >
        {rotuloBotao}
      </button>

      {aberta && (
        <div className="resenhas-conteudo">
          {erro && <p className="resenha-mensagem erro">{erro}</p>}
          {sucesso && <p className="resenha-mensagem sucesso">{sucesso}</p>}

          {status === "LIDO" ? (
            <form className="resenha-formulario" onSubmit={handlePublicar}>
              <label htmlFor={`nova-resenha-${usuarioLivroId}`}>
                Escrever nova resenha
              </label>

              <textarea
                id={`nova-resenha-${usuarioLivroId}`}
                rows={3}
                maxLength={5000}
                placeholder="Compartilhe o que você achou desta leitura (mínimo de 10 caracteres)..."
                value={textoNovo}
                onChange={(evento) => setTextoNovo(evento.target.value)}
                disabled={enviando}
              />

              <div className="resenha-formulario-rodape">
                <label className="checkbox-spoiler">
                  <input
                    type="checkbox"
                    checked={spoilerNovo}
                    onChange={(evento) => setSpoilerNovo(evento.target.checked)}
                    disabled={enviando}
                  />
                  Contém spoilers
                </label>

                <div className="resenha-formulario-acoes">
                  <span className="contador-caracteres">
                    {textoNovo.trim().length}/5000
                  </span>
                  <button
                    type="submit"
                    className="botao-publicar-resenha"
                    disabled={enviando}
                  >
                    {enviando ? "Publicando..." : "Publicar resenha"}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <p className="resenha-dica">
              Marque como &ldquo;Lido&rdquo; para escrever uma resenha deste livro.
            </p>
          )}

          {carregando ? (
            <p className="resenha-estado">Carregando resenhas...</p>
          ) : resenhas.length === 0 ? (
            <p className="resenha-estado">
              Você ainda não escreveu resenhas para este livro.
            </p>
          ) : (
            <div className="resenhas-lista">
              {resenhas.map((resenha) => {
                const editandoEsta = editandoId === resenha.id;
                const spoilerOculto =
                  resenha.contem_spoiler && !spoilersRevelados.has(resenha.id);

                return (
                  <div className="resenha-item" key={resenha.id}>
                    <div className="resenha-cabecalho">
                      <span className="resenha-data">
                        {formatarData(resenha.data_criacao)}
                      </span>

                      {resenha.nota !== null && resenha.nota !== undefined && (
                        <span className="resenha-nota">
                          ★ {formatarNota(resenha.nota)} / 5
                        </span>
                      )}

                      {resenha.contem_spoiler && (
                        <span className="resenha-badge-spoiler">Spoiler</span>
                      )}
                    </div>

                    {editandoEsta ? (
                      <div className="resenha-edicao">
                        <textarea
                          rows={3}
                          maxLength={5000}
                          value={textoEdicao}
                          onChange={(evento) => setTextoEdicao(evento.target.value)}
                          disabled={salvandoEdicao}
                        />

                        <div className="resenha-formulario-rodape">
                          <label className="checkbox-spoiler">
                            <input
                              type="checkbox"
                              checked={spoilerEdicao}
                              onChange={(evento) =>
                                setSpoilerEdicao(evento.target.checked)
                              }
                              disabled={salvandoEdicao}
                            />
                            Contém spoilers
                          </label>

                          <div className="resenha-acoes-item">
                            <button
                              type="button"
                              className="botao-secundario"
                              onClick={handleCancelarEdicao}
                              disabled={salvandoEdicao}
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              className="botao-publicar-resenha"
                              onClick={() => handleSalvarEdicao(resenha.id)}
                              disabled={salvandoEdicao}
                            >
                              {salvandoEdicao ? "Salvando..." : "Salvar"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {spoilerOculto ? (
                          <div className="resenha-spoiler-aviso">
                            <span>Esta resenha contém spoilers.</span>
                            <button
                              type="button"
                              className="botao-link"
                              onClick={() => handleRevelarSpoiler(resenha.id)}
                            >
                              Mostrar spoiler
                            </button>
                          </div>
                        ) : (
                          <p className="resenha-texto">{resenha.texto}</p>
                        )}

                        <div className="resenha-acoes-item">
                          <button
                            type="button"
                            className="botao-link"
                            onClick={() => handleIniciarEdicao(resenha)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="botao-link perigo"
                            disabled={excluindoId === resenha.id}
                            onClick={() => handleExcluir(resenha.id)}
                          >
                            {excluindoId === resenha.id
                              ? "Excluindo..."
                              : "Excluir"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SecaoResenhasLivro;
