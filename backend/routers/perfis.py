from fastapi import APIRouter, Depends, HTTPException, Query, status

from core.dependencies import get_perfil_service
from core.exceptions import UsuarioNaoEncontradoError
from schemas.biblioteca import ItemBibliotecaResponse
from schemas.perfil import (
    EstatisticasLeitorResponse,
    LeitorResumoResponse,
    PerfilPublicoResponse,
)
from schemas.resenha import ResenhaResponse
from services.perfil_service import PerfilService

router = APIRouter(
    prefix="/perfis",
    tags=["Perfis"],
)


@router.get(
    "",
    response_model=list[LeitorResumoResponse],
    status_code=status.HTTP_200_OK,
)
def buscar_leitores(
    termo: str | None = Query(
        default=None,
        max_length=100,
        description="Nome do leitor para buscar",
    ),
    limite: int = Query(default=20, ge=1, le=50),
    perfil_service: PerfilService = Depends(get_perfil_service),
):
    leitores = perfil_service.buscar_leitores(termo=termo, limite=limite)

    return [
        LeitorResumoResponse(
            id=entrada["usuario"].id,
            nome=entrada["usuario"].nome,
            data_criacao=entrada["usuario"].data_criacao,
            total_livros=entrada["total_livros"],
            total_lidos=entrada["total_lidos"],
            total_resenhas=entrada["total_resenhas"],
        )
        for entrada in leitores
    ]


@router.get(
    "/{usuario_id}",
    response_model=PerfilPublicoResponse,
    status_code=status.HTTP_200_OK,
)
def obter_perfil_publico(
    usuario_id: int,
    perfil_service: PerfilService = Depends(get_perfil_service),
):
    try:
        perfil = perfil_service.obter_perfil_publico(usuario_id)
    except UsuarioNaoEncontradoError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )

    usuario = perfil["usuario"]

    return PerfilPublicoResponse(
        id=usuario.id,
        nome=usuario.nome,
        data_criacao=usuario.data_criacao,
        estatisticas=EstatisticasLeitorResponse(**perfil["estatisticas"]),
        destaques=[
            ItemBibliotecaResponse.from_entity(item)
            for item in perfil["destaques"]
        ],
        biblioteca=[
            ItemBibliotecaResponse.from_entity(item)
            for item in perfil["biblioteca"]
        ],
        resenhas_recentes=[
            ResenhaResponse.from_entity(resenha)
            for resenha in perfil["resenhas_recentes"]
        ],
    )
