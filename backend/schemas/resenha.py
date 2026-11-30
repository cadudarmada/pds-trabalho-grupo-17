from datetime import datetime

from pydantic import BaseModel, field_validator

from models.resenha import Resenha


class CriarResenhaRequest(BaseModel):
    texto: str
    contem_spoiler: bool = False

    @field_validator("texto")
    @classmethod
    def validar_texto(cls, valor: str) -> str:
        return Resenha.validar_texto(valor)


class AtualizarResenhaRequest(BaseModel):
    texto: str
    contem_spoiler: bool | None = None

    @field_validator("texto")
    @classmethod
    def validar_texto(cls, valor: str) -> str:
        return Resenha.validar_texto(valor)


class ResenhaResponse(BaseModel):
    id: int
    usuario_livro_id: int
    leitura_id: int | None = None
    livro_id: int
    livro_titulo: str
    livro_capa: str | None = None
    autor_usuario_id: int
    autor_usuario_nome: str
    nota: float | None = None
    texto: str
    contem_spoiler: bool
    data_criacao: datetime
    data_atualizacao: datetime

    @classmethod
    def from_entity(cls, resenha: Resenha) -> "ResenhaResponse":
        usuario_livro = resenha.usuario_livro
        livro = usuario_livro.livro
        usuario = usuario_livro.usuario
        nota = resenha.leitura.nota if resenha.leitura is not None else None

        return cls(
            id=resenha.id,
            usuario_livro_id=resenha.usuario_livro_id,
            leitura_id=resenha.leitura_id,
            livro_id=livro.id,
            livro_titulo=livro.titulo,
            livro_capa=livro.capa,
            autor_usuario_id=usuario.id,
            autor_usuario_nome=usuario.nome,
            nota=nota,
            texto=resenha.texto,
            contem_spoiler=resenha.contem_spoiler,
            data_criacao=resenha.data_criacao,
            data_atualizacao=resenha.data_atualizacao,
        )
