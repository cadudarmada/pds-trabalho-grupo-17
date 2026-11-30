import pytest

from models.leitura import Leitura
from models.livro import Livro
from models.resenha import Resenha
from models.usuario import Usuario
from models.usuario_livro import StatusLeitura, UsuarioLivro


def test_resenha_criar_normaliza_texto_e_spoiler():
    resenha = Resenha.criar(
        usuario_livro_id=1,
        texto="   Uma história envolvente com personagens marcantes.   ",
        contem_spoiler=True,
    )

    assert resenha.texto == "Uma história envolvente com personagens marcantes."
    assert resenha.contem_spoiler is True
    assert resenha.leitura_id is None


def test_resenha_rejeita_texto_vazio_curto_ou_muito_longo():
    with pytest.raises(ValueError):
        Resenha.criar(usuario_livro_id=1, texto="   ")

    with pytest.raises(ValueError):
        Resenha.criar(usuario_livro_id=1, texto="Muito bom")

    with pytest.raises(ValueError):
        Resenha.criar(usuario_livro_id=1, texto="A" * 5001)


def test_resenha_rejeita_ids_invalidos():
    with pytest.raises(ValueError):
        Resenha.criar(usuario_livro_id=0, texto="Texto válido com mais de dez caracteres.")

    with pytest.raises(ValueError):
        Resenha.criar(
            usuario_livro_id=1,
            leitura_id=0,
            texto="Texto válido com mais de dez caracteres.",
        )


def test_resenha_atualizar_texto_e_spoiler():
    resenha = Resenha.criar(
        usuario_livro_id=1,
        texto="Primeira impressão sobre o livro lido.",
        contem_spoiler=False,
    )

    resenha.atualizar(
        novo_texto="  Segunda impressão ainda melhor após refletir.  ",
        contem_spoiler=True,
    )

    assert resenha.texto == "Segunda impressão ainda melhor após refletir."
    assert resenha.contem_spoiler is True


def test_resenha_persiste_com_relacionamentos_no_banco(db_session):
    usuario = Usuario.criar("Ana Silva", "ana@exemplo.com", "hash1")
    livro = Livro.criar(google_books_id="gb_duna", titulo="Duna")
    db_session.add_all([usuario, livro])
    db_session.commit()

    item = UsuarioLivro.criar(usuario.id, livro.id, status=StatusLeitura.LIDO)
    db_session.add(item)
    db_session.commit()

    leitura = Leitura.criar(usuario_livro_id=item.id, nota=5.0)
    db_session.add(leitura)
    db_session.commit()

    resenha = Resenha.criar(
        usuario_livro_id=item.id,
        leitura_id=leitura.id,
        texto="Construção de mundo impressionante do início ao fim.",
        contem_spoiler=False,
    )
    db_session.add(resenha)
    db_session.commit()

    db_session.refresh(item)
    assert len(item.resenhas) == 1
    assert item.resenhas[0].texto == "Construção de mundo impressionante do início ao fim."
    assert item.resenhas[0].leitura.nota == 5.0
