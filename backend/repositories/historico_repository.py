from sqlalchemy.orm import Session, joinedload

from models.historico_leitura import EventoHistorico, TipoEventoHistorico


class HistoricoRepository:
    """Encapsula o acesso a dados dos eventos de histórico de leitura."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def criar(self, evento: EventoHistorico) -> EventoHistorico:
        self._db.add(evento)
        self._db.commit()
        self._db.refresh(evento)
        return evento

    def listar_por_usuario(
        self,
        usuario_id: int,
        tipo_evento: TipoEventoHistorico | None = None,
        limite: int = 100,
    ) -> list[EventoHistorico]:
        consulta = (
            self._db.query(EventoHistorico)
            .options(joinedload(EventoHistorico.livro))
            .filter(EventoHistorico.usuario_id == usuario_id)
        )

        if tipo_evento is not None:
            consulta = consulta.filter(EventoHistorico.tipo_evento == tipo_evento.value)

        return (
            consulta.order_by(
                EventoHistorico.data_evento.desc(),
                EventoHistorico.id.desc(),
            )
            .limit(limite)
            .all()
        )
