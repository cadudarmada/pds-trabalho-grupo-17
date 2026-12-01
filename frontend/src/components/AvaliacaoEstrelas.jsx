import { useId, useState } from "react";
import "./AvaliacaoEstrelas.css";

const ESTRELAS = [1, 2, 3, 4, 5];

function formatarNota(valor) {
  return valor.toFixed(1).replace(".", ",");
}

function AvaliacaoEstrelas({ nota, desabilitado = false, onAvaliar }) {
  const idBase = useId();
  const [notaHover, setNotaHover] = useState(null);

  const valorExibido = notaHover !== null ? notaHover : nota ?? 0;

  function obterTipoPreenchimento(indiceEstrela) {
    if (valorExibido >= indiceEstrela) {
      return "cheia";
    }
    if (valorExibido >= indiceEstrela - 0.5) {
      return "meia";
    }
    return "vazia";
  }

  function handleSelecionar(valor) {
    if (desabilitado) {
      return;
    }
    onAvaliar(valor);
  }

  return (
    <div
      className={`avaliacao-estrelas ${desabilitado ? "desabilitada" : ""}`}
      onMouseLeave={() => setNotaHover(null)}
    >
      <div className="estrelas-grupo" role="group" aria-label="Avaliação em estrelas">
        {ESTRELAS.map((indice) => {
          const valorMeia = indice - 0.5;
          const valorCheia = indice;
          const tipo = obterTipoPreenchimento(indice);
          const gradienteId = `${idBase}-meia-${indice}`;

          let corPreenchimento = "#d7dfe8";
          if (tipo === "cheia") {
            corPreenchimento = "#d99b26";
          } else if (tipo === "meia") {
            corPreenchimento = `url(#${gradienteId})`;
          }

          return (
            <span className="estrela-item" key={indice}>
              <svg
                className="estrela-svg"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {tipo === "meia" && (
                  <defs>
                    <linearGradient id={gradienteId} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="50%" stopColor="#d99b26" />
                      <stop offset="50%" stopColor="#d7dfe8" />
                    </linearGradient>
                  </defs>
                )}
                <path
                  d="M12 2.25l2.92 5.92 6.53.95-4.72 4.6 1.11 6.51L12 17.15l-5.84 3.08 1.11-6.51-4.72-4.6 6.53-.95L12 2.25z"
                  fill={corPreenchimento}
                  stroke={tipo === "vazia" ? "#9dabbf" : "#c4881b"}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </svg>

              <button
                type="button"
                className="estrela-alvo meia-esquerda"
                disabled={desabilitado}
                aria-label={`Avaliar com ${formatarNota(valorMeia)} estrelas`}
                title={`${formatarNota(valorMeia)} estrelas`}
                onMouseEnter={() => !desabilitado && setNotaHover(valorMeia)}
                onFocus={() => !desabilitado && setNotaHover(valorMeia)}
                onBlur={() => setNotaHover(null)}
                onClick={() => handleSelecionar(valorMeia)}
              />

              <button
                type="button"
                className="estrela-alvo meia-direita"
                disabled={desabilitado}
                aria-label={`Avaliar com ${formatarNota(valorCheia)} estrelas`}
                title={`${formatarNota(valorCheia)} estrelas`}
                onMouseEnter={() => !desabilitado && setNotaHover(valorCheia)}
                onFocus={() => !desabilitado && setNotaHover(valorCheia)}
                onBlur={() => setNotaHover(null)}
                onClick={() => handleSelecionar(valorCheia)}
              />
            </span>
          );
        })}
      </div>

      <span className="avaliacao-valor">
        {valorExibido > 0 ? `${formatarNota(valorExibido)} / 5` : "Sem avaliação"}
      </span>
    </div>
  );
}

export default AvaliacaoEstrelas;
