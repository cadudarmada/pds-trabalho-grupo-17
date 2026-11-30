import pytest

from core.exceptions import (
    LivroNaoEncontradoNaBibliotecaError,
    LivroNaoLidoError,
    NotaInvalidaError,
)
from models.leitura import Leitura
from models.usuario_livro import StatusLeitura, UsuarioLivro
from services.avaliacao_service import AvaliacaoService


class FakeUsuarioLivroRepo:
    def __init__(self, itens: list[UsuarioLivro]) -> None:
        self._itens = itens

    def buscar_por_id_e_usuario(
        self,
        usuario_livro_id: int,
        usuario_id: int,
    ) -> UsuarioLivro | None:
        return next(
            (
                item
                for item in self._itens
                if item.id == usuario_livro_id and item.usuario_id == usuario_id
            ),
            None,
        )


class FakeLeituraRepo:
    def __init__(self) -> None:
        self._leituras: list[Leitura] = []
        self._proximo_id = 1

    def buscar_ultima_por_usuario_livro(
        self,
        usuario_livro_id: int,
    ) -> Leitura | None:
        filtradas = [
            leitura
            for leitura in self._leituras
            if leitura.usuario_livro_id == usuario_livro_id
        ]
        return filtradas[-1] if filtradas else None

    def listar_por_usuario_livro(self, usuario_livro_id: int) -> list[Leitura]:
        return [
            leitura
            for leitura in reversed(self._leituras)
            if leitura.usuario_livro_id == usuario_livro_id
        ]

    def criar(self, leitura: Leitura) -> Leitura:
        leitura.id = self._proximo_id
        self._proximo_id += 1
        self._leituras.append(leitura)
        return leitura

    def atualizar(self, leitura: Leitura) -> Leitura:
        return leitura


def _criar_item(item_id: int, usuario_id: int, status: StatusLeitura) -> UsuarioLivro:
    item = UsuarioLivro.criar(usuario_id=usuario_id, livro_id=10, status=status)
    item.id = item_id
    return item


def test_avaliar_livro_lido_cria_e_depois_atualiza_nota():
    item_lido = _criar_item(item_id=1, usuario_id=1, status=StatusLeitura.LIDO)
    leitura_repo = FakeLeituraRepo()
    service = AvaliacaoService(FakeUsuarioLivroRepo([item_lido]), leitura_repo)

    primeira = service.avaliar_livro(usuario_id=1, usuario_livro_id=1, nota=4.0)
    segunda = service.avaliar_livro(usuario_id=1, usuario_livro_id=1, nota=4.5)

    assert primeira.id == segunda.id
    assert segunda.nota == 4.5
    assert len(service.listar_avaliacoes_livro(usuario_id=1, usuario_livro_id=1)) == 1


def test_avaliar_livro_nao_lido_lanca_excecao():
    item_lendo = _criar_item(item_id=1, usuario_id=1, status=StatusLeitura.LENDO)
    service = AvaliacaoService(FakeUsuarioLivroRepo([item_lendo]), FakeLeituraRepo())

    with pytest.raises(LivroNaoLidoError):
        service.avaliar_livro(usuario_id=1, usuario_livro_id=1, nota=4.0)


def test_avaliar_livro_inexistente_ou_de_outro_usuario_lanca_excecao():
    item_ana = _criar_item(item_id=1, usuario_id=1, status=StatusLeitura.LIDO)
    service = AvaliacaoService(FakeUsuarioLivroRepo([item_ana]), FakeLeituraRepo())

    with pytest.raises(LivroNaoEncontradoNaBibliotecaError):
        service.avaliar_livro(usuario_id=1, usuario_livro_id=999, nota=5.0)

    with pytest.raises(LivroNaoEncontradoNaBibliotecaError):
        service.avaliar_livro(usuario_id=2, usuario_livro_id=1, nota=5.0)


def test_avaliar_livro_com_nota_invalida_lanca_excecao():
    item_lido = _criar_item(item_id=1, usuario_id=1, status=StatusLeitura.LIDO)
    service = AvaliacaoService(FakeUsuarioLivroRepo([item_lido]), FakeLeituraRepo())

    with pytest.raises(NotaInvalidaError):
        service.avaliar_livro(usuario_id=1, usuario_livro_id=1, nota=3.3)
