from datetime import datetime

from pydantic import BaseModel, Field

from models.historico_leitura import EventoHistorico, TipoEventoHistorico
from models.usuario_livro import StatusLeitura


class LivroHistoricoResponse(BaseModel):
    id: int
    titulo: str
    autores: list[str] = Field(default_factory=list)
    capa: str | None = None


class EventoHistoricoResponse(BaseModel):
    id: int
    usuario_livro_id: int
    tipo_evento: TipoEventoHistorico
    status_novo: StatusLeitura | None = None
    nota: float | None = None
    descricao: str
    data_evento: datetime
    livro: LivroHistoricoResponse

    @classmethod
    def from_entity(cls, evento: EventoHistorico) -> "EventoHistoricoResponse":
        livro = evento.livro
        return cls(
            id=evento.id,
            usuario_livro_id=evento.usuario_livro_id,
            tipo_evento=TipoEventoHistorico(evento.tipo_evento),
            status_novo=(
                StatusLeitura(evento.status_novo)
                if evento.status_novo is not None
                else None
            ),
            nota=evento.nota,
            descricao=evento.descricao,
            data_evento=evento.data_evento,
            livro=LivroHistoricoResponse(
                id=livro.id,
                titulo=livro.titulo,
                autores=livro.lista_autores(),
                capa=livro.capa,
            ),
        )
