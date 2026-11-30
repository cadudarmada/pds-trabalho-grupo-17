from datetime import date

from core.exceptions import (
    LivroNaoEncontradoNaBibliotecaError,
    LivroNaoLidoError,
    NotaInvalidaError,
)
from models.leitura import Leitura
from models.usuario_livro import StatusLeitura
from repositories.leitura_repository import LeituraRepository
from repositories.usuario_livro_repository import UsuarioLivroRepository
from services.historico_service import HistoricoService


class AvaliacaoService:
    """Orquestra as regras de negócio de avaliação de livros lidos."""

    def __init__(
        self,
        usuario_livro_repository: UsuarioLivroRepository,
        leitura_repository: LeituraRepository,
        historico_service: HistoricoService | None = None,
    ) -> None:
        self._usuario_livro_repository = usuario_livro_repository
        self._leitura_repository = leitura_repository
        self._historico_service = historico_service

    def avaliar_livro(
        self,
        usuario_id: int,
        usuario_livro_id: int,
        nota: float,
        data_inicio: date | None = None,
        data_termino: date | None = None,
    ) -> Leitura:
        item = self._usuario_livro_repository.buscar_por_id_e_usuario(
            usuario_livro_id=usuario_livro_id,
            usuario_id=usuario_id,
        )

        if item is None:
            raise LivroNaoEncontradoNaBibliotecaError()

        if item.status != StatusLeitura.LIDO.value:
            raise LivroNaoLidoError()

        leitura_existente = self._leitura_repository.buscar_ultima_por_usuario_livro(
            item.id
        )

        try:
            if leitura_existente is not None:
                nova_data_inicio = (
                    data_inicio
                    if data_inicio is not None
                    else leitura_existente.data_inicio
                )
                nova_data_termino = (
                    data_termino
                    if data_termino is not None
                    else leitura_existente.data_termino
                )
                Leitura.validar_datas(nova_data_inicio, nova_data_termino)
                leitura_existente.atualizar_nota(nota)
                leitura_existente.data_inicio = nova_data_inicio
                leitura_existente.data_termino = nova_data_termino
                leitura_salva = self._leitura_repository.atualizar(leitura_existente)
            else:
                nova_leitura = Leitura.criar(
                    usuario_livro_id=item.id,
                    nota=nota,
                    data_inicio=data_inicio,
                    data_termino=data_termino,
                )
                leitura_salva = self._leitura_repository.criar(nova_leitura)
        except ValueError as erro:
            raise NotaInvalidaError(str(erro)) from erro

        if self._historico_service is not None and leitura_salva.nota is not None:
            self._historico_service.registrar_avaliacao(item, leitura_salva.nota)

        return leitura_salva

    def listar_avaliacoes_livro(
        self,
        usuario_id: int,
        usuario_livro_id: int,
    ) -> list[Leitura]:
        item = self._usuario_livro_repository.buscar_por_id_e_usuario(
            usuario_livro_id=usuario_livro_id,
            usuario_id=usuario_id,
        )

        if item is None:
            raise LivroNaoEncontradoNaBibliotecaError()

        return self._leitura_repository.listar_por_usuario_livro(item.id)
