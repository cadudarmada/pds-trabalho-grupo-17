from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from models.leitura import Leitura


class AvaliarLivroRequest(BaseModel):
    nota: float
    data_inicio: date | None = None
    data_termino: date | None = None

    @field_validator("nota")
    @classmethod
    def validar_nota(cls, valor: float) -> float:
        return Leitura.validar_nota(valor)

    @model_validator(mode="after")
    def validar_datas(self) -> "AvaliarLivroRequest":
        Leitura.validar_datas(self.data_inicio, self.data_termino)
        return self


class AvaliacaoResponse(BaseModel):
    id: int
    usuario_livro_id: int
    nota: float | None = None
    data_inicio: date | None = None
    data_termino: date | None = None
    data_criacao: datetime
    data_atualizacao: datetime

    model_config = ConfigDict(from_attributes=True)
