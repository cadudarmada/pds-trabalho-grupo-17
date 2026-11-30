import pytest

from core.exceptions import (
    LivroNaoEncontradoNaBibliotecaError,
    LivroNaoLidoError,
    ResenhaInvalidaError,
    ResenhaNaoEncontradaError,
)
from models.leitura import Leitura
from models.resenha import Resenha
from models.usuario_livro import StatusLeitura, UsuarioLivro
from services.resenha_service import ResenhaService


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
    def __init__(self, leituras: list[Leitura] | None = None) -> None:
        self._leituras = leituras or []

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


class FakeResenhaRepo:
    def __init__(self, itens_por_id: dict[int, UsuarioLivro]) -> None:
        self._itens_por_id = itens_por_id
        self._resenhas: list[Resenha] = []
        self._proximo_id = 1

    def buscar_por_id_e_usuario(
        self,
        resenha_id: int,
        usuario_id: int,
    ) -> Resenha | None:
        return next(
            (
                resenha
                for resenha in self._resenhas
                if resenha.id == resenha_id
                and self._itens_por_id[resenha.usuario_livro_id].usuario_id == usuario_id
            ),
            None,
        )

    def listar_por_usuario(self, usuario_id: int) -> list[Resenha]:
        return [
            resenha
            for resenha in reversed(self._resenhas)
            if self._itens_por_id[resenha.usuario_livro_id].usuario_id == usuario_id
        ]

    def listar_por_usuario_livro(self, usuario_livro_id: int) -> list[Resenha]:
        return [
            resenha
            for resenha in reversed(self._resenhas)
            if resenha.usuario_livro_id == usuario_livro_id
        ]

    def listar_por_livro(self, livro_id: int) -> list[Resenha]:
        return [
            resenha
            for resenha in reversed(self._resenhas)
            if self._itens_por_id[resenha.usuario_livro_id].livro_id == livro_id
        ]

    def criar(self, resenha: Resenha) -> Resenha:
        resenha.id = self._proximo_id
        self._proximo_id += 1
        self._resenhas.append(resenha)
        return resenha

    def atualizar(self, resenha: Resenha) -> Resenha:
        return resenha

    def excluir(self, resenha: Resenha) -> None:
        self._resenhas.remove(resenha)


def _criar_item(
    item_id: int,
    usuario_id: int,
    livro_id: int,
    status: StatusLeitura,
) -> UsuarioLivro:
    item = UsuarioLivro.criar(usuario_id=usuario_id, livro_id=livro_id, status=status)
    item.id = item_id
    return item


def test_criar_resenha_vincula_ultima_leitura_automaticamente():
    item_lido = _criar_item(1, usuario_id=1, livro_id=10, status=StatusLeitura.LIDO)
    leitura = Leitura.criar(usuario_livro_id=1, nota=4.5)
    leitura.id = 99

    service = ResenhaService(
        FakeUsuarioLivroRepo([item_lido]),
        FakeLeituraRepo([leitura]),
        FakeResenhaRepo({1: item_lido}),
    )

    resenha = service.criar_resenha(
        usuario_id=1,
        usuario_livro_id=1,
        texto="Excelente ritmo narrativo e final muito bem amarrado.",
        contem_spoiler=True,
    )

    assert resenha.id == 1
    assert resenha.leitura_id == 99
    assert resenha.contem_spoiler is True


def test_criar_resenha_em_livro_nao_lido_lanca_excecao():
    item_lendo = _criar_item(1, usuario_id=1, livro_id=10, status=StatusLeitura.LENDO)
    service = ResenhaService(
        FakeUsuarioLivroRepo([item_lendo]),
        FakeLeituraRepo(),
        FakeResenhaRepo({1: item_lendo}),
    )

    with pytest.raises(LivroNaoLidoError):
        service.criar_resenha(
            usuario_id=1,
            usuario_livro_id=1,
            texto="Ainda estou lendo mas já quero comentar.",
        )


def test_criar_resenha_texto_curto_ou_livro_de_outro_usuario():
    item_ana = _criar_item(1, usuario_id=1, livro_id=10, status=StatusLeitura.LIDO)
    service = ResenhaService(
        FakeUsuarioLivroRepo([item_ana]),
        FakeLeituraRepo(),
        FakeResenhaRepo({1: item_ana}),
    )

    with pytest.raises(ResenhaInvalidaError):
        service.criar_resenha(usuario_id=1, usuario_livro_id=1, texto="Curto")

    with pytest.raises(LivroNaoEncontradoNaBibliotecaError):
        service.criar_resenha(
            usuario_id=2,
            usuario_livro_id=1,
            texto="Tentando resenhar no item de outro usuário.",
        )


def test_atualizar_e_excluir_resenha_somente_pelo_dono():
    item_ana = _criar_item(1, usuario_id=1, livro_id=10, status=StatusLeitura.LIDO)
    service = ResenhaService(
        FakeUsuarioLivroRepo([item_ana]),
        FakeLeituraRepo(),
        FakeResenhaRepo({1: item_ana}),
    )

    resenha = service.criar_resenha(
        usuario_id=1,
        usuario_livro_id=1,
        texto="Primeira versão da minha resenha sobre o livro.",
    )

    with pytest.raises(ResenhaNaoEncontradaError):
        service.atualizar_resenha(
            usuario_id=2,
            resenha_id=resenha.id,
            texto="Outro usuário tentando editar a resenha.",
        )

    atualizada = service.atualizar_resenha(
        usuario_id=1,
        resenha_id=resenha.id,
        texto="Versão revisada e mais detalhada da minha resenha.",
        contem_spoiler=True,
    )
    assert atualizada.texto == "Versão revisada e mais detalhada da minha resenha."
    assert atualizada.contem_spoiler is True

    with pytest.raises(ResenhaNaoEncontradaError):
        service.excluir_resenha(usuario_id=2, resenha_id=resenha.id)

    service.excluir_resenha(usuario_id=1, resenha_id=resenha.id)
    assert service.listar_minhas_resenhas(usuario_id=1) == []
