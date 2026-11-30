import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL, estrelasSimbolos, formatarNota } from "../utils/formatadores";
import "./HistoricoLeitura.css";

const FILTROS_HISTORICO = [
  { valor: "TODOS", rotulo: "Todas atividades" },
  { valor: "STATUS_ALTERADO", rotulo: "Status" },
  { valor: "AVALIADO", rotulo: "Avaliações" },
  { valor: "RESENHADO", rotulo: "Resenhas" },
  { valor: "ADICIONADO", rotulo: "Adições" },
];

const ROTULO_TIPO = {
  ADICIONADO: "Adicionado",
  STATUS_ALTERADO: "Status",
  AVALIADO: "Avaliação",
  RESENHADO: "Resenha",
};

function obterChaveMesAno(dataIso) {
  const data = new Date(dataIso);
  const texto = data.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function obterDia(dataIso) {
  return String(new Date(dataIso).getDate()).padStart(2, "0");
}

function obterMesAbreviado(dataIso) {
  return new Date(dataIso)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "")
    .toUpperCase();
}

function obterHora(dataIso) {
  return new Date(dataIso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function agruparPorMes(eventos) {
  const grupos = [];
  const mapa = new Map();

  for (const evento of eventos) {
    const mesAno = obterChaveMesAno(evento.data_evento);
    if (!mapa.has(mesAno)) {
      const novoGrupo = { mesAno, eventos: [] };
      mapa.set(mesAno, novoGrupo);
      grupos.push(novoGrupo);
    }
    mapa.get(mesAno).eventos.push(evento);
  }

  return grupos;
}

function HistoricoLeitura() {
  const navigate = useNavigate();
  const [eventos, setEventos] = useState([]);
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarHistorico() {
      const token = sessionStorage.getItem("access_token");
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setCarregando(true);
      setErro("");

      const url =
        filtroTipo === "TODOS"
          ? `${API_URL}/historico`
          : `${API_URL}/historico?tipo_evento=${encodeURIComponent(filtroTipo)}`;

      try {
        const resposta = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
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
          throw new Error("Não foi possível carregar seu histórico de leitura.");
        }

        const dados = await resposta.json();
        setEventos(dados);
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

    carregarHistorico();

    return () => {
      ativo = false;
    };
  }, [filtroTipo, navigate]);

  const grupos = agruparPorMes(eventos);

  return (
    <main className="pagina-historico">
      <section className="cabecalho-historico">
        <div>
          <h1>Diário de leitura</h1>
          <p>
            Acompanhe em ordem cronológica cada livro adicionado, avanço de
            status, avaliação e resenha.
          </p>
        </div>

        <Link to="/biblioteca" className="botao-ir-biblioteca">
          Minha biblioteca
        </Link>
      </section>

      <section
        className="filtros-historico"
        aria-label="Filtrar histórico por tipo"
      >
        {FILTROS_HISTORICO.map((opcao) => (
          <button
            key={opcao.valor}
            type="button"
            className={`filtro-historico-botao ${
              filtroTipo === opcao.valor ? "ativo" : ""
            }`}
            onClick={() => setFiltroTipo(opcao.valor)}
          >
            {opcao.rotulo}
          </button>
        ))}
      </section>

      {erro && <p className="mensagem-historico-erro">{erro}</p>}

      {carregando && (
        <p className="mensagem-historico-estado">
          Carregando histórico de leitura...
        </p>
      )}

      {!carregando && !erro && eventos.length === 0 && (
        <section className="historico-vazio">
          <h2>Nenhuma atividade registrada</h2>
          <p>
            {filtroTipo === "TODOS"
              ? "Adicione livros à sua biblioteca, atualize status, avalie ou escreva resenhas para montar seu diário."
              : "Ainda não há registros desse tipo no seu histórico."}
          </p>
          <div className="historico-vazio-acoes">
            {filtroTipo !== "TODOS" ? (
              <button
                type="button"
                className="botao-ir-biblioteca"
                onClick={() => setFiltroTipo("TODOS")}
              >
                Ver todas as atividades
              </button>
            ) : (
              <Link to="/" className="botao-ir-biblioteca">
                Pesquisar livros
              </Link>
            )}
          </div>
        </section>
      )}

      {!carregando && !erro && grupos.length > 0 && (
        <div className="grupos-diario">
          {grupos.map((grupo) => (
            <section key={grupo.mesAno} className="grupo-mes">
              <div className="grupo-mes-cabecalho">
                <h2>{grupo.mesAno}</h2>
                <span>
                  {grupo.eventos.length}{" "}
                  {grupo.eventos.length === 1 ? "registro" : "registros"}
                </span>
              </div>

              <ul className="lista-diario">
                {grupo.eventos.map((evento) => (
                  <li key={evento.id} className="item-diario">
                    <div className="diario-data" aria-label="Data do evento">
                      <span className="diario-dia">
                        {obterDia(evento.data_evento)}
                      </span>
                      <span className="diario-mes">
                        {obterMesAbreviado(evento.data_evento)}
                      </span>
                    </div>

                    {evento.livro.capa ? (
                      <img
                        src={evento.livro.capa}
                        alt={`Capa de ${evento.livro.titulo}`}
                        className="diario-capa"
                      />
                    ) : (
                      <div className="diario-capa sem-capa-mini">
                        <span>Sem capa</span>
                      </div>
                    )}

                    <div className="diario-conteudo">
                      <div className="diario-titulo-linha">
                        <h3>{evento.livro.titulo}</h3>
                        <span
                          className={`badge-evento tipo-${evento.tipo_evento.toLowerCase()}`}
                        >
                          {ROTULO_TIPO[evento.tipo_evento] || evento.tipo_evento}
                        </span>
                      </div>

                      {evento.livro.autores?.length > 0 && (
                        <p className="diario-autores">
                          {evento.livro.autores.join(", ")}
                        </p>
                      )}

                      <div className="diario-acao">
                        <span>{evento.descricao}</span>
                        {evento.nota !== null && (
                          <span
                            className="diario-estrelas"
                            title={`Nota ${formatarNota(evento.nota)} de 5`}
                          >
                            {estrelasSimbolos(evento.nota)}
                          </span>
                        )}
                      </div>
                    </div>

                    <time
                      className="diario-hora"
                      dateTime={evento.data_evento}
                    >
                      {obterHora(evento.data_evento)}
                    </time>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default HistoricoLeitura;
