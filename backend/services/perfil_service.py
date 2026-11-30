from core.exceptions import UsuarioNaoEncontradoError
from models.usuario_livro import StatusLeitura, UsuarioLivro
from repositories.resenha_repository import ResenhaRepository
from repositories.usuario_livro_repository import UsuarioLivroRepository
from repositories.usuario_repository import UsuarioRepository


class PerfilService:
    """Orquestra descoberta de leitores e consulta de perfis públicos."""

    MAX_DESTAQUES = 4

    def __init__(
        self,
        usuario_repository: UsuarioRepository,
        usuario_livro_repository: UsuarioLivroRepository,
        resenha_repository: ResenhaRepository,
    ) -> None:
        self._usuario_repository = usuario_repository
        self._usuario_livro_repository = usuario_livro_repository
        self._resenha_repository = resenha_repository

    @staticmethod
    def _obter_nota_atual(item: UsuarioLivro) -> float | None:
        leituras_avaliadas = [
            leitura for leitura in (item.leituras or []) if leitura.nota is not None
        ]
        if not leituras_avaliadas:
            return None

        ultima = max(
            leituras_avaliadas,
            key=lambda leitura: (leitura.data_criacao, leitura.id),
        )
        return ultima.nota

    def buscar_leitores(
        self,
        termo: str | None = None,
        limite: int = 20,
    ) -> list[dict]:
        usuarios = self._usuario_repository.buscar_leitores(
            termo=termo,
            limite=limite,
        )

        resultado = []
        for usuario in usuarios:
            biblioteca = self._usuario_livro_repository.listar_por_usuario(usuario.id)
            resenhas = self._resenha_repository.listar_por_usuario(usuario.id)
            total_lidos = sum(
                1 for item in biblioteca if item.status == StatusLeitura.LIDO.value
            )

            resultado.append(
                {
                    "usuario": usuario,
                    "total_livros": len(biblioteca),
                    "total_lidos": total_lidos,
                    "total_resenhas": len(resenhas),
                }
            )

        return resultado

    def obter_perfil_publico(self, usuario_id: int) -> dict:
        usuario = self._usuario_repository.buscar_por_id(usuario_id)

        if usuario is None:
            raise UsuarioNaoEncontradoError()

        biblioteca = self._usuario_livro_repository.listar_por_usuario(usuario.id)
        resenhas = self._resenha_repository.listar_por_usuario(usuario.id)

        notas_itens: list[tuple[float, UsuarioLivro]] = []
        total_lidos = 0
        total_lendo = 0
        total_quero_ler = 0
        total_abandonados = 0

        for item in biblioteca:
            if item.status == StatusLeitura.LIDO.value:
                total_lidos += 1
            elif item.status == StatusLeitura.LENDO.value:
                total_lendo += 1
            elif item.status == StatusLeitura.QUERO_LER.value:
                total_quero_ler += 1
            elif item.status == StatusLeitura.ABANDONADO.value:
                total_abandonados += 1

            nota = self._obter_nota_atual(item)
            if nota is not None:
                notas_itens.append((nota, item))

        media_notas = (
            round(sum(nota for nota, _ in notas_itens) / len(notas_itens), 1)
            if notas_itens
            else None
        )

        notas_itens.sort(
            key=lambda par: (par[0], par[1].id),
            reverse=True,
        )
        destaques = [item for _, item in notas_itens[: self.MAX_DESTAQUES]]

        estatisticas = {
            "total_livros": len(biblioteca),
            "total_lidos": total_lidos,
            "total_lendo": total_lendo,
            "total_quero_ler": total_quero_ler,
            "total_abandonados": total_abandonados,
            "total_resenhas": len(resenhas),
            "media_notas": media_notas,
        }

        return {
            "usuario": usuario,
            "estatisticas": estatisticas,
            "destaques": destaques,
            "biblioteca": biblioteca,
            "resenhas_recentes": resenhas,
        }
