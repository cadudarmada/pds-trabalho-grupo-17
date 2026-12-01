import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL, formatarMesAno, obterIniciais } from "../utils/formatadores";
import "./Leitores.css";

function Leitores() {
  const [termoInput, setTermoInput] = useState("");
  const [termoBusca, setTermoBusca] = useState("");
  const [leitores, setLeitores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarLeitores() {
      setCarregando(true);
      setErro("");

      const url = termoBusca
        ? `${API_URL}/perfis?termo=${encodeURIComponent(termoBusca)}`
        : `${API_URL}/perfis`;

      try {
        const resposta = await fetch(url);
        if (!ativo) {
          return;
        }

        if (!resposta.ok) {
          throw new Error("Não foi possível carregar os leitores.");
        }

        const dados = await resposta.json();
        setLeitores(dados);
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

    carregarLeitores();

    return () => {
      ativo = false;
    };
  }, [termoBusca]);

  function handleSubmit(evento) {
    evento.preventDefault();
    setTermoBusca(termoInput.trim());
  }

  function handleLimpar() {
    setTermoInput("");
    setTermoBusca("");
  }

  return (
    <main className="pagina-leitores">
      <section className="introducao-leitores">
        <h1>Comunidade de leitores</h1>
        <p>
          Explore perfis públicos, descubra estantes e veja o que outros
          leitores estão avaliando e resenhando.
        </p>

        <form className="formulario-leitores" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Buscar leitor por nome ou @username..."
            value={termoInput}
            onChange={(evento) => setTermoInput(evento.target.value)}
          />

          <button type="submit" disabled={carregando}>
            Buscar
          </button>

          {termoBusca && (
            <button
              type="button"
              className="botao-limpar-busca"
              onClick={handleLimpar}
            >
              Limpar
            </button>
          )}
        </form>
      </section>

      <section className="secao-leitores">
        <h2>
          {termoBusca
            ? `Resultados para "${termoBusca}"`
            : "Leitores recentes"}
        </h2>

        {carregando ? (
          <p className="mensagem-leitores">Carregando leitores...</p>
        ) : erro ? (
          <p className="mensagem-erro">{erro}</p>
        ) : leitores.length === 0 ? (
          <div className="leitores-vazio">
            <p>
              {termoBusca
                ? `Nenhum leitor encontrado para "${termoBusca}".`
                : "Ainda não há leitores cadastrados."}
            </p>
          </div>
        ) : (
          <div className="grade-leitores">
            {leitores.map((leitor) => (
              <article className="leitor-card" key={leitor.id}>
                <div className="leitor-cabecalho">
                  <div className="leitor-avatar" aria-hidden="true">
                    {leitor.foto_perfil ? (
                      <img
                        src={leitor.foto_perfil}
                        alt={`Foto de ${leitor.nome}`}
                        className="leitor-avatar-imagem"
                      />
                    ) : (
                      obterIniciais(leitor.nome)
                    )}
                  </div>

                  <div className="leitor-identidade">
                    <h3>{leitor.nome}</h3>
                    {leitor.username && (
                      <span className="leitor-username">@{leitor.username}</span>
                    )}
                    <span className="leitor-membro-desde">
                      Leitor desde {formatarMesAno(leitor.data_criacao)}
                    </span>
                  </div>
                </div>

                <div className="leitor-metricas">
                  <div className="leitor-metrica">
                    <strong>{leitor.total_lidos}</strong>
                    <span>{leitor.total_lidos === 1 ? "lido" : "lidos"}</span>
                  </div>
                  <div className="leitor-metrica">
                    <strong>{leitor.total_livros}</strong>
                    <span>na estante</span>
                  </div>
                  <div className="leitor-metrica">
                    <strong>{leitor.total_resenhas}</strong>
                    <span>
                      {leitor.total_resenhas === 1 ? "resenha" : "resenhas"}
                    </span>
                  </div>
                </div>

                <Link to={`/perfis/${leitor.id}`} className="botao-ver-perfil">
                  Ver perfil
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Leitores;
