from datetime import date

import pytest

from models.historico_leitura import EventoHistorico, TipoEventoHistorico
from models.leitura import Leitura
from models.livro import Livro
from models.usuario import Usuario
from models.usuario_livro import StatusLeitura, UsuarioLivro


def test_evento_historico_criar_com_sucesso():
    evento = EventoHistorico.criar(
        usuario_id=1,
        usuario_livro_id=2,
        livro_id=3,
        tipo_evento=TipoEventoHistorico.AVALIADO,
        descricao="  Avaliou o livro com 4,5 estrelas  ",
        nota=4.5,
    )

    assert evento.tipo_evento == "AVALIADO"
    assert evento.descricao == "Avaliou o livro com 4,5 estrelas"
    assert evento.nota == 4.5
    assert evento.status_novo is None


def test_evento_historico_rejeita_dados_invalidos():
    with pytest.raises(ValueError, match="usuário"):
        EventoHistorico.criar(
            usuario_id=0,
            usuario_livro_id=1,
            livro_id=1,
            tipo_evento=TipoEventoHistorico.ADICIONADO,
            descricao="Adicionou",
        )

    with pytest.raises(ValueError, match="Tipo de evento"):
        EventoHistorico.criar(
            usuario_id=1,
            usuario_livro_id=1,
            livro_id=1,
            tipo_evento="INVALIDO",
            descricao="Adicionou",
        )

    with pytest.raises(ValueError, match="descrição"):
        EventoHistorico.criar(
            usuario_id=1,
            usuario_livro_id=1,
            livro_id=1,
            tipo_evento=TipoEventoHistorico.ADICIONADO,
            descricao="   ",
        )

    with pytest.raises(ValueError, match="nota"):
        EventoHistorico.criar(
            usuario_id=1,
            usuario_livro_id=1,
            livro_id=1,
            tipo_evento=TipoEventoHistorico.AVALIADO,
            descricao="Avaliou",
            nota=5.5,
        )


def test_evento_historico_persiste_no_banco_e_leitura_atualiza_datas(db_session):
    usuario = Usuario.criar("Maria Silva", "maria@email.com", "hash-seguro")
    livro = Livro.criar(google_books_id="gb-hist-1", titulo="Duna")
    db_session.add_all([usuario, livro])
    db_session.commit()

    item = UsuarioLivro.criar(usuario.id, livro.id, StatusLeitura.LENDO)
    db_session.add(item)
    db_session.commit()

    leitura = Leitura.criar(usuario_livro_id=item.id, data_inicio=date(2026, 11, 1))
    leitura.atualizar_datas(data_termino=date(2026, 11, 10))
    assert leitura.data_inicio == date(2026, 11, 1)
    assert leitura.data_termino == date(2026, 11, 10)

    evento = EventoHistorico.criar(
        usuario_id=usuario.id,
        usuario_livro_id=item.id,
        livro_id=livro.id,
        tipo_evento=TipoEventoHistorico.STATUS_ALTERADO,
        descricao="Marcou como Lido",
        status_novo=StatusLeitura.LIDO,
    )
    db_session.add_all([leitura, evento])
    db_session.commit()
    db_session.refresh(evento)

    assert evento.id is not None
    assert evento.data_evento is not None
    assert evento.livro.titulo == "Duna"
    assert evento.status_novo == "LIDO"
