from datetime import datetime, timezone

import pytest

from core.exceptions import UsuarioNaoEncontradoError
from models.leitura import Leitura
from models.usuario import Usuario
from models.usuario_livro import StatusLeitura, UsuarioLivro
from services.perfil_service import PerfilService


class FakeUsuarioRepo:
    def __init__(self, usuarios: list[Usuario]) -> None:
        self._usuarios = usuarios

    def buscar_por_id(self, usuario_id: int) -> Usuario | None:
        return next((u for u in self._usuarios if u.id == usuario_id), None)

    def buscar_leitores(
        self,
        termo: str | None = None,
        limite: int = 20,
    ) -> list[Usuario]:
        lista = self._usuarios
        if termo and termo.strip():
            termo_lower = termo.strip().lower()
            lista = [u for u in lista if termo_lower in u.nome.lower()]
        return lista[:limite]


class FakeBibliotecaRepo:
    def __init__(self, itens: list[UsuarioLivro]) -> None:
        self._itens = itens

    def listar_por_usuario(self, usuario_id: int) -> list[UsuarioLivro]:
        return [item for item in self._itens if item.usuario_id == usuario_id]


class FakeResenhaRepo:
    def __init__(self, resenhas_por_usuario: dict[int, list] | None = None) -> None:
        self._resenhas_por_usuario = resenhas_por_usuario or {}

    def listar_por_usuario(self, usuario_id: int) -> list:
        return self._resenhas_por_usuario.get(usuario_id, [])


def _criar_item(item_id: int, usuario_id: int, status: StatusLeitura, nota: float | None = None):
    item = UsuarioLivro.criar(usuario_id=usuario_id, livro_id=item_id, status=status)
    item.id = item_id
    if nota is not None:
        leitura = Leitura.criar(usuario_livro_id=item_id, nota=nota)
        leitura.id = item_id
        leitura.data_criacao = datetime.now(timezone.utc)
        item.leituras = [leitura]
    else:
        item.leituras = []
    return item


def test_obter_perfil_publico_calcula_estatisticas_e_top_4_destaques():
    ana = Usuario.criar("Ana Silva", "ana@exemplo.com", "hash1")
    ana.id = 1

    itens = [
        _criar_item(1, 1, StatusLeitura.LIDO, nota=3.5),
        _criar_item(2, 1, StatusLeitura.LIDO, nota=5.0),
        _criar_item(3, 1, StatusLeitura.LIDO, nota=4.5),
        _criar_item(4, 1, StatusLeitura.LIDO, nota=4.0),
        _criar_item(5, 1, StatusLeitura.LIDO, nota=2.0),
        _criar_item(6, 1, StatusLeitura.LENDO),
    ]

    service = PerfilService(
        FakeUsuarioRepo([ana]),
        FakeBibliotecaRepo(itens),
        FakeResenhaRepo({1: ["r1", "r2"]}),
    )

    perfil = service.obter_perfil_publico(1)

    assert perfil["estatisticas"]["total_livros"] == 6
    assert perfil["estatisticas"]["total_lidos"] == 5
    assert perfil["estatisticas"]["total_lendo"] == 1
    assert perfil["estatisticas"]["total_resenhas"] == 2
    assert perfil["estatisticas"]["media_notas"] == 3.8
    assert [item.id for item in perfil["destaques"]] == [2, 3, 4, 1]


def test_obter_perfil_publico_inexistente_lanca_excecao():
    service = PerfilService(FakeUsuarioRepo([]), FakeBibliotecaRepo([]), FakeResenhaRepo())

    with pytest.raises(UsuarioNaoEncontradoError):
        service.obter_perfil_publico(999)
