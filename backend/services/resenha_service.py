from core.exceptions import (
    LivroNaoEncontradoNaBibliotecaError,
    LivroNaoLidoError,
    ResenhaInvalidaError,
    ResenhaNaoEncontradaError,
)
from models.resenha import Resenha
from models.usuario_livro import StatusLeitura
from repositories.leitura_repository import LeituraRepository
from repositories.resenha_repository import ResenhaRepository
from repositories.usuario_livro_repository import UsuarioLivroRepository
from services.historico_service import HistoricoService


class ResenhaService:
    """Orquestra as regras de negócio de criação, edição e consulta de resenhas."""

    def __init__(
        self,
        usuario_livro_repository: UsuarioLivroRepository,
        leitura_repository: LeituraRepository,
        resenha_repository: ResenhaRepository,
        historico_service: HistoricoService | None = None,
    ) -> None:
        self._usuario_livro_repository = usuario_livro_repository
        self._leitura_repository = leitura_repository
        self._resenha_repository = resenha_repository
        self._historico_service = historico_service

    def criar_resenha(
        self,
        usuario_id: int,
        usuario_livro_id: int,
        texto: str,
        contem_spoiler: bool = False,
    ) -> Resenha:
        item = self._usuario_livro_repository.buscar_por_id_e_usuario(
            usuario_livro_id=usuario_livro_id,
            usuario_id=usuario_id,
        )

        if item is None:
            raise LivroNaoEncontradoNaBibliotecaError()

        if item.status != StatusLeitura.LIDO.value:
            raise LivroNaoLidoError(
                "Apenas livros com status 'Lido' podem receber resenhas."
            )

        ultima_leitura = self._leitura_repository.buscar_ultima_por_usuario_livro(
            item.id
        )

        try:
            nova_resenha = Resenha.criar(
                usuario_livro_id=item.id,
                leitura_id=ultima_leitura.id if ultima_leitura else None,
                texto=texto,
                contem_spoiler=contem_spoiler,
            )
        except ValueError as erro:
            raise ResenhaInvalidaError(str(erro)) from erro

        resenha_salva = self._resenha_repository.criar(nova_resenha)

        if self._historico_service is not None:
            self._historico_service.registrar_resenha(item)

        return resenha_salva

    def atualizar_resenha(
        self,
        usuario_id: int,
        resenha_id: int,
        texto: str,
        contem_spoiler: bool | None = None,
    ) -> Resenha:
        resenha = self._resenha_repository.buscar_por_id_e_usuario(
            resenha_id=resenha_id,
            usuario_id=usuario_id,
        )

        if resenha is None:
            raise ResenhaNaoEncontradaError()

        try:
            resenha.atualizar(novo_texto=texto, contem_spoiler=contem_spoiler)
        except ValueError as erro:
            raise ResenhaInvalidaError(str(erro)) from erro

        return self._resenha_repository.atualizar(resenha)

    def excluir_resenha(self, usuario_id: int, resenha_id: int) -> None:
        resenha = self._resenha_repository.buscar_por_id_e_usuario(
            resenha_id=resenha_id,
            usuario_id=usuario_id,
        )

        if resenha is None:
            raise ResenhaNaoEncontradaError()

        self._resenha_repository.excluir(resenha)

    def listar_minhas_resenhas(self, usuario_id: int) -> list[Resenha]:
        return self._resenha_repository.listar_por_usuario(usuario_id)

    def listar_resenhas_do_item(
        self,
        usuario_id: int,
        usuario_livro_id: int,
    ) -> list[Resenha]:
        item = self._usuario_livro_repository.buscar_por_id_e_usuario(
            usuario_livro_id=usuario_livro_id,
            usuario_id=usuario_id,
        )

        if item is None:
            raise LivroNaoEncontradoNaBibliotecaError()

        return self._resenha_repository.listar_por_usuario_livro(item.id)

    def listar_resenhas_publicas_do_livro(self, livro_id: int) -> list[Resenha]:
        return self._resenha_repository.listar_por_livro(livro_id)
