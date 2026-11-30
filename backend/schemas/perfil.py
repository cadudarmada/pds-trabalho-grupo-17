from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from schemas.biblioteca import ItemBibliotecaResponse
from schemas.resenha import ResenhaResponse


class LeitorResumoResponse(BaseModel):
    id: int
    nome: str
    username: str | None = None
    foto_perfil: str | None = None
    data_criacao: datetime
    total_livros: int
    total_lidos: int
    total_resenhas: int


class EstatisticasLeitorResponse(BaseModel):
    total_livros: int
    total_lidos: int
    total_lendo: int
    total_quero_ler: int
    total_abandonados: int
    total_resenhas: int
    media_notas: float | None = None


class PerfilPublicoResponse(BaseModel):
    id: int
    nome: str
    username: str | None = None
    foto_perfil: str | None = None
    data_criacao: datetime
    estatisticas: EstatisticasLeitorResponse
    destaques: list[ItemBibliotecaResponse]
    biblioteca: list[ItemBibliotecaResponse]
    resenhas_recentes: list[ResenhaResponse]


class AtualizarPerfilRequest(BaseModel):
    nome: str | None = Field(default=None, max_length=100)
    username: str | None = Field(default=None, max_length=31)
    foto_perfil: str | None = None


class PerfilEditadoResponse(BaseModel):
    id: int
    nome: str
    username: str | None = None
    foto_perfil: str | None = None
    data_criacao: datetime

    model_config = ConfigDict(from_attributes=True)
