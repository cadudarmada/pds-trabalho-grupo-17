from datetime import date

from core.exceptions import (
    LivroJaNaBibliotecaError,
    LivroNaoEncontradoNaBibliotecaError,
    StatusLeituraInvalidoError,
)
from models.leitura import Leitura
from models.livro import Livro
from models.usuario_livro import StatusLeitura, UsuarioLivro
from repositories.leitura_repository import LeituraRepository
from repositories.livro_repository import LivroRepository
from repositories.usuario_livro_repository import UsuarioLivroRepository
from services.historico_service import HistoricoService


class BibliotecaService:
    """Orquestra os casos de uso da biblioteca pessoal do usuário."""

    def __init__(
        self,
        livro_repository: LivroRepository,
        usuario_livro_repository: UsuarioLivroRepository,
        leitura_repository: LeituraRepository | None = None,
        historico_service: HistoricoService | None = None,
    ) -> None:
        self._livro_repository = livro_repository
        self._usuario_livro_repository = usuario_livro_repository
        self._leitura_repository = leitura_repository
        self._historico_service = historico_service

    def adicionar_livro(
        self,
        usuario_id: int,
        google_books_id: str,
        titulo: str,
        autores: list[str] | str | None = None,
        editora: str | None = None,
        data_publicacao: str | None = None,
        isbn: str | None = None,
        descricao: str | None = None,
        capa: str | None = None,
    ) -> UsuarioLivro:
        livro = self._livro_repository.buscar_por_google_books_id(google_books_id)

        if livro is None:
            novo_livro = Livro.criar(
                google_books_id=google_books_id,
                titulo=titulo,
                autores=autores,
                editora=editora,
                data_publicacao=data_publicacao,
                isbn=isbn,
                descricao=descricao,
                capa=capa,
            )
            livro = self._livro_repository.criar(novo_livro)

        item_existente = self._usuario_livro_repository.buscar_por_usuario_e_livro(
            usuario_id=usuario_id,
            livro_id=livro.id,
        )

        if item_existente is not None:
            raise LivroJaNaBibliotecaError()

        novo_item = UsuarioLivro.criar(
            usuario_id=usuario_id,
            livro_id=livro.id,
        )

        item_salvo = self._usuario_livro_repository.criar(novo_item)

        if self._historico_service is not None:
            self._historico_service.registrar_adicao(item_salvo)

        return item_salvo

    def listar_biblioteca(
        self,
        usuario_id: int,
        status: StatusLeitura | None = None,
    ) -> list[UsuarioLivro]:
        return self._usuario_livro_repository.listar_por_usuario(
            usuario_id=usuario_id,
            status=status,
        )

    def atualizar_status(
        self,
        usuario_id: int,
        usuario_livro_id: int,
        novo_status: StatusLeitura | str,
    ) -> UsuarioLivro:
        item = self._usuario_livro_repository.buscar_por_id_e_usuario(
            usuario_livro_id=usuario_livro_id,
            usuario_id=usuario_id,
        )

        if item is None:
            raise LivroNaoEncontradoNaBibliotecaError()

        status_anterior = item.status

        try:
            item.atualizar_status(novo_status)
        except ValueError as erro:
            raise StatusLeituraInvalidoError(str(erro)) from erro

        item_atualizado = self._usuario_livro_repository.atualizar(item)

        if item_atualizado.status != status_anterior:
            self._registrar_datas_leitura(item_atualizado)
            if self._historico_service is not None:
                self._historico_service.registrar_mudanca_status(item_atualizado)

        return item_atualizado

    def _registrar_datas_leitura(self, item: UsuarioLivro) -> None:
        if self._leitura_repository is None:
            return

        hoje = date.today()

        if item.status == StatusLeitura.LENDO.value:
            leitura = self._leitura_repository.buscar_ultima_por_usuario_livro(item.id)
            if leitura is None:
                self._leitura_repository.criar(
                    Leitura.criar(usuario_livro_id=item.id, data_inicio=hoje)
                )
            elif leitura.data_inicio is None:
                leitura.atualizar_datas(data_inicio=hoje)
                self._leitura_repository.atualizar(leitura)
        elif item.status == StatusLeitura.LIDO.value:
            leitura = self._leitura_repository.buscar_ultima_por_usuario_livro(item.id)
            if leitura is None:
                self._leitura_repository.criar(
                    Leitura.criar(usuario_livro_id=item.id, data_termino=hoje)
                )
            elif leitura.data_termino is None and (
                leitura.data_inicio is None or hoje >= leitura.data_inicio
            ):
                leitura.atualizar_datas(data_termino=hoje)
                self._leitura_repository.atualizar(leitura)
