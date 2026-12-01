import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../utils/formatadores";
import "./Cabecalho.css";

function Cabecalho() {
  const navigate = useNavigate();
  const location = useLocation();

  const token = sessionStorage.getItem("access_token");
  const autenticado = Boolean(token);
  const idArmazenado = autenticado
    ? sessionStorage.getItem("usuario_id") || ""
    : "";
  const [usuarioIdBuscado, setUsuarioIdBuscado] = useState("");
  const usuarioId = autenticado ? idArmazenado || usuarioIdBuscado : "";

  useEffect(() => {
    if (!autenticado || idArmazenado) {
      return;
    }

    let ativo = true;
    fetch(`${API_URL}/usuarios/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((dados) => {
        if (ativo && dados?.usuario_id) {
          const idTexto = String(dados.usuario_id);
          sessionStorage.setItem("usuario_id", idTexto);
          setUsuarioIdBuscado(idTexto);
        }
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [autenticado, idArmazenado, token, location.pathname]);

  function handleSair() {
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("usuario_id");
    setUsuarioIdBuscado("");
    navigate("/login");
  }

  return (
    <header className="cabecalho">
      <Link
        to={autenticado ? "/biblioteca" : "/"}
        className="logo"
        aria-label="Páginas - Início"
      >
        <img src="/principal.svg" alt="Páginas" className="logo-imagem" />
      </Link>

      <nav className="navegacao">
        <Link to="/">Pesquisar livros</Link>
        <Link to="/leitores">Leitores</Link>

        {autenticado ? (
          <>
            <Link to="/biblioteca">Minha Biblioteca</Link>
            <Link to="/historico">Histórico</Link>
            {usuarioId && <Link to={`/perfis/${usuarioId}`}>Meu Perfil</Link>}
            <button
              type="button"
              className="botao-sair"
              onClick={handleSair}
            >
              Sair
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Entrar</Link>
            <Link to="/cadastro" className="botao-cadastro">
              Criar conta
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Cabecalho;
