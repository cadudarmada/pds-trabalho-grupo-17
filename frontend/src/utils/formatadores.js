export const API_URL = "http://127.0.0.1:8000";

export function obterIniciais(nome) {
  if (!nome) {
    return "?";
  }

  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase();
  }

  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

export function formatarData(dataIso) {
  if (!dataIso) {
    return "";
  }

  return new Date(dataIso).toLocaleDateString("pt-BR");
}

export function formatarMesAno(dataIso) {
  if (!dataIso) {
    return "";
  }

  return new Date(dataIso).toLocaleDateString("pt-BR", {
    month: "short",
    year: "numeric",
  });
}

export function formatarNota(nota) {
  return nota.toFixed(1).replace(".", ",");
}

export function estrelasSimbolos(nota) {
  if (nota === null || nota === undefined) {
    return "";
  }

  const cheias = Math.floor(nota);
  const temMeia = nota % 1 !== 0;
  return "★".repeat(cheias) + (temMeia ? "½" : "");
}
