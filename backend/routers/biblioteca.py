from fastapi import APIRouter, Depends, HTTPException, Query, status

from core.dependencies import (
    get_avaliacao_service,
    get_biblioteca_service,
    get_usuario_atual,
)
from core.exceptions import (
    LivroJaNaBibliotecaError,
    LivroNaoEncontradoNaBibliotecaError,
    LivroNaoLidoError,
    NotaInvalidaError,
    StatusLeituraInvalidoError,
)
from models.usuario import Usuario
from models.usuario_livro import StatusLeitura
from schemas.avaliacao import AvaliacaoResponse, AvaliarLivroRequest
from schemas.biblioteca import (
    AdicionarLivroBibliotecaRequest,
    AtualizarStatusBibliotecaRequest,
    ItemBibliotecaResponse,
)
from services.avaliacao_service import AvaliacaoService
from services.biblioteca_service import BibliotecaService

router = APIRouter(
    prefix="/biblioteca",
    tags=["Biblioteca"],
)


@router.post(
    "",
    response_model=ItemBibliotecaResponse,
    status_code=status.HTTP_201_CREATED,
)
def adicionar_livro_biblioteca(
    dados: AdicionarLivroBibliotecaRequest,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    biblioteca_service: BibliotecaService = Depends(get_biblioteca_service),
):
    try:
        item = biblioteca_service.adicionar_livro(
            usuario_id=usuario_atual.id,
            google_books_id=dados.google_books_id,
            titulo=dados.titulo,
            autores=dados.autores,
            editora=dados.editora,
            data_publicacao=dados.data_publicacao,
            isbn=dados.isbn,
            descricao=dados.descricao,
            capa=dados.capa,
        )
    except LivroJaNaBibliotecaError as erro:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=erro.mensagem,
        )

    return ItemBibliotecaResponse.from_entity(item)


@router.get(
    "",
    response_model=list[ItemBibliotecaResponse],
    status_code=status.HTTP_200_OK,
)
def listar_biblioteca(
    status_leitura: StatusLeitura | None = Query(default=None, alias="status"),
    usuario_atual: Usuario = Depends(get_usuario_atual),
    biblioteca_service: BibliotecaService = Depends(get_biblioteca_service),
):
    itens = biblioteca_service.listar_biblioteca(
        usuario_id=usuario_atual.id,
        status=status_leitura,
    )
    return [ItemBibliotecaResponse.from_entity(item) for item in itens]


@router.patch(
    "/{usuario_livro_id}/status",
    response_model=ItemBibliotecaResponse,
    status_code=status.HTTP_200_OK,
)
def atualizar_status_livro_biblioteca(
    usuario_livro_id: int,
    dados: AtualizarStatusBibliotecaRequest,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    biblioteca_service: BibliotecaService = Depends(get_biblioteca_service),
):
    try:
        item = biblioteca_service.atualizar_status(
            usuario_id=usuario_atual.id,
            usuario_livro_id=usuario_livro_id,
            novo_status=dados.status,
        )
    except LivroNaoEncontradoNaBibliotecaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )
    except StatusLeituraInvalidoError as erro:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=erro.mensagem,
        )

    return ItemBibliotecaResponse.from_entity(item)


@router.put(
    "/{usuario_livro_id}/avaliacao",
    response_model=AvaliacaoResponse,
    status_code=status.HTTP_200_OK,
)
def avaliar_livro_biblioteca(
    usuario_livro_id: int,
    dados: AvaliarLivroRequest,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    avaliacao_service: AvaliacaoService = Depends(get_avaliacao_service),
):
    try:
        return avaliacao_service.avaliar_livro(
            usuario_id=usuario_atual.id,
            usuario_livro_id=usuario_livro_id,
            nota=dados.nota,
            data_inicio=dados.data_inicio,
            data_termino=dados.data_termino,
        )
    except LivroNaoEncontradoNaBibliotecaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )
    except (LivroNaoLidoError, NotaInvalidaError) as erro:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=erro.mensagem,
        )


@router.get(
    "/{usuario_livro_id}/avaliacoes",
    response_model=list[AvaliacaoResponse],
    status_code=status.HTTP_200_OK,
)
def listar_avaliacoes_livro(
    usuario_livro_id: int,
    usuario_atual: Usuario = Depends(get_usuario_atual),
    avaliacao_service: AvaliacaoService = Depends(get_avaliacao_service),
):
    try:
        return avaliacao_service.listar_avaliacoes_livro(
            usuario_id=usuario_atual.id,
            usuario_livro_id=usuario_livro_id,
        )
    except LivroNaoEncontradoNaBibliotecaError as erro:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=erro.mensagem,
        )
