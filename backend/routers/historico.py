from fastapi import APIRouter, Depends, Query

from core.dependencies import get_historico_service, get_usuario_atual
from models.historico_leitura import TipoEventoHistorico
from models.usuario import Usuario
from schemas.historico import EventoHistoricoResponse
from services.historico_service import HistoricoService

router = APIRouter(
    prefix="/historico",
    tags=["Histórico"],
)


@router.get("", response_model=list[EventoHistoricoResponse])
def listar_historico(
    tipo_evento: TipoEventoHistorico | None = Query(
        default=None,
        description="Filtra o histórico por tipo de evento.",
    ),
    limite: int = Query(
        default=100,
        ge=1,
        le=200,
        description="Quantidade máxima de eventos retornados.",
    ),
    usuario_atual: Usuario = Depends(get_usuario_atual),
    historico_service: HistoricoService = Depends(get_historico_service),
):
    eventos = historico_service.listar_historico(
        usuario_id=usuario_atual.id,
        tipo_evento=tipo_evento,
        limite=limite,
    )
    return [EventoHistoricoResponse.from_entity(evento) for evento in eventos]
