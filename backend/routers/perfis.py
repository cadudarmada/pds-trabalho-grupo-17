from fastapi import APIRouter, Depends, HTTPException, Query, status

from core.dependencies import get_perfil_service, get_usuario_atual
from core.exceptions import (
    DadosPerfilInvalidosError,
    UsernameJaEmUsoError,
    UsuarioNaoEncontradoError,
)
from models.usuario import Usuario
from schemas.biblioteca import ItemBibliotecaResponse
from schemas.perfil import (
    AtualizarPerfilRequest,
    EstatisticasLeitorResponse,
    LeitorResumoResponse,
    PerfilEditadoResponse,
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
        description="Nome ou @username do leitor para buscar",
    ),
    limite: int = Query(default=20, ge=1, le=50),
    perfil_service: PerfilService = Depends(get_perfil_service),
):
    leitores = perfil_service.buscar_leitores(termo=termo, limite=limite)

    return [
        LeitorResumoResponse(
            id=entrada["usuario"].id,
            nome=entrada["usuario"].nome,
            username=entrada["usuario"].username,
            foto_perfil=entrada["usuario"].foto_perfil,
            data_criacao=entrada["usuario"].data_criacao,
            total_livros=entrada["total_livros"],
            total_lidos=entrada["total_lidos"],
            total_resenhas=entrada["total_resenhas"],
        )
        for entrada in leitores
    ]


@router.patch(
    "/meu",
    response_model=PerfilEditadoResponse,
    status_code=status.HTTP_200_OK,
)
def atualizar_meu_perfil(
    dados: AtualizarPerfilRequest,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    perfil_service: PerfilService = Depends(get_perfil_service),
):
    campos_enviados = dados.model_fields_set

    try:
        return perfil_service.atualizar_perfil(
            usuario_id=usuario_atual.id,
            nome=dados.nome if "nome" in campos_enviados else None,
            atualizar_username="username" in campos_enviados,
            username=dados.username,
            atualizar_foto="foto_perfil" in campos_enviados,
            foto_perfil=dados.foto_perfil,
        )
    except UsernameJaEmUsoError as erro:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=erro.mensagem,
        )
    except DadosPerfilInvalidosError as erro:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=erro.mensagem,
        )
    except UsuarioNaoEncontradoError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )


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
        username=usuario.username,
        foto_perfil=usuario.foto_perfil,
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
