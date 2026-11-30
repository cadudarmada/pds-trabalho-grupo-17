from fastapi import APIRouter, Depends, HTTPException, Response, status

from core.dependencies import get_resenha_service, get_usuario_atual
from core.exceptions import (
    LivroNaoEncontradoNaBibliotecaError,
    LivroNaoLidoError,
    ResenhaInvalidaError,
    ResenhaNaoEncontradaError,
)
from models.usuario import Usuario
from schemas.resenha import (
    AtualizarResenhaRequest,
    CriarResenhaRequest,
    ResenhaResponse,
)
from services.resenha_service import ResenhaService

router = APIRouter(
    prefix="/resenhas",
    tags=["Resenhas"],
)


@router.post(
    "/biblioteca/{usuario_livro_id}",
    response_model=ResenhaResponse,
    status_code=status.HTTP_201_CREATED,
)
def criar_resenha(
    usuario_livro_id: int,
    dados: CriarResenhaRequest,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    resenha_service: ResenhaService = Depends(get_resenha_service),
):
    try:
        resenha = resenha_service.criar_resenha(
            usuario_id=usuario_atual.id,
            usuario_livro_id=usuario_livro_id,
            texto=dados.texto,
            contem_spoiler=dados.contem_spoiler,
        )
    except LivroNaoEncontradoNaBibliotecaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )
    except (LivroNaoLidoError, ResenhaInvalidaError) as erro:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=erro.mensagem,
        )

    return ResenhaResponse.from_entity(resenha)


@router.get(
    "/minhas",
    response_model=list[ResenhaResponse],
    status_code=status.HTTP_200_OK,
)
def listar_minhas_resenhas(
    usuario_atual: Usuario = Depends(get_usuario_atual),
    resenha_service: ResenhaService = Depends(get_resenha_service),
):
    resenhas = resenha_service.listar_minhas_resenhas(usuario_atual.id)
    return [ResenhaResponse.from_entity(resenha) for resenha in resenhas]


@router.get(
    "/biblioteca/{usuario_livro_id}",
    response_model=list[ResenhaResponse],
    status_code=status.HTTP_200_OK,
)
def listar_resenhas_do_item(
    usuario_livro_id: int,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    resenha_service: ResenhaService = Depends(get_resenha_service),
):
    try:
        resenhas = resenha_service.listar_resenhas_do_item(
            usuario_id=usuario_atual.id,
            usuario_livro_id=usuario_livro_id,
        )
    except LivroNaoEncontradoNaBibliotecaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )

    return [ResenhaResponse.from_entity(resenha) for resenha in resenhas]


@router.get(
    "/livro/{livro_id}",
    response_model=list[ResenhaResponse],
    status_code=status.HTTP_200_OK,
)
def listar_resenhas_publicas_do_livro(
    livro_id: int,
    resenha_service: ResenhaService = Depends(get_resenha_service),
):
    resenhas = resenha_service.listar_resenhas_publicas_do_livro(livro_id)
    return [ResenhaResponse.from_entity(resenha) for resenha in resenhas]


@router.put(
    "/{resenha_id}",
    response_model=ResenhaResponse,
    status_code=status.HTTP_200_OK,
)
def atualizar_resenha(
    resenha_id: int,
    dados: AtualizarResenhaRequest,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    resenha_service: ResenhaService = Depends(get_resenha_service),
):
    try:
        resenha = resenha_service.atualizar_resenha(
            usuario_id=usuario_atual.id,
            resenha_id=resenha_id,
            texto=dados.texto,
            contem_spoiler=dados.contem_spoiler,
        )
    except ResenhaNaoEncontradaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )
    except ResenhaInvalidaError as erro:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=erro.mensagem,
        )

    return ResenhaResponse.from_entity(resenha)


@router.delete(
    "/{resenha_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def excluir_resenha(
    resenha_id: int,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    resenha_service: ResenhaService = Depends(get_resenha_service),
):
    try:
        resenha_service.excluir_resenha(
            usuario_id=usuario_atual.id,
            resenha_id=resenha_id,
        )
    except ResenhaNaoEncontradaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )

    return Response(status_code=status.HTTP_204_NO_CONTENT)
