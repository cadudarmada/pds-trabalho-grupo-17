from datetime import date

import pytest

from models.leitura import Leitura
from models.livro import Livro
from models.usuario import Usuario
from models.usuario_livro import StatusLeitura, UsuarioLivro


@pytest.mark.parametrize(
    "nota_valida",
    [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0],
)
def test_leitura_aceita_todas_as_notas_validas(nota_valida):
    leitura = Leitura.criar(usuario_livro_id=1, nota=nota_valida)

    assert leitura.nota == nota_valida


@pytest.mark.parametrize(
    "nota_invalida",
    [0.0, -0.5, 0.3, 2.7, 5.5, 6.0, True, "4.5"],
)
def test_leitura_rejeita_notas_invalidas(nota_invalida):
    with pytest.raises(ValueError):
        Leitura.criar(usuario_livro_id=1, nota=nota_invalida)


def test_leitura_atualizar_nota_valida_e_rejeita_invalida():
    leitura = Leitura.criar(usuario_livro_id=1, nota=3.5)

    leitura.atualizar_nota(5.0)
    assert leitura.nota == 5.0

    with pytest.raises(ValueError):
        leitura.atualizar_nota(4.2)


def test_leitura_valida_datas_opcionais():
    leitura = Leitura.criar(
        usuario_livro_id=1,
        nota=4.5,
        data_inicio=date(2026, 10, 1),
        data_termino=date(2026, 10, 15),
    )

    assert leitura.data_inicio == date(2026, 10, 1)
    assert leitura.data_termino == date(2026, 10, 15)

    with pytest.raises(ValueError):
        Leitura.criar(
            usuario_livro_id=1,
            nota=4.0,
            data_inicio=date(2026, 10, 15),
            data_termino=date(2026, 10, 1),
        )


def test_leitura_rejeita_usuario_livro_id_invalido():
    with pytest.raises(ValueError):
        Leitura.criar(usuario_livro_id=0, nota=4.0)


def test_multiplas_leituras_para_mesmo_livro_no_banco(db_session):
    usuario = Usuario.criar("Ana Silva", "ana@exemplo.com", "hash1")
    livro = Livro.criar(google_books_id="gb_duna", titulo="Duna")
    db_session.add_all([usuario, livro])
    db_session.commit()

    item = UsuarioLivro.criar(usuario.id, livro.id, status=StatusLeitura.LIDO)
    db_session.add(item)
    db_session.commit()

    leitura_1 = Leitura.criar(usuario_livro_id=item.id, nota=4.0)
    leitura_2 = Leitura.criar(usuario_livro_id=item.id, nota=5.0)
    db_session.add_all([leitura_1, leitura_2])
    db_session.commit()

    db_session.refresh(item)
    assert len(item.leituras) == 2
    assert [l.nota for l in item.leituras] == [4.0, 5.0]
