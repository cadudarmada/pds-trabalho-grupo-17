from enum import Enum

from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, String, func
from sqlalchemy.orm import relationship

from core.database import Base
from models.leitura import Leitura
from models.usuario_livro import StatusLeitura, UsuarioLivro


class TipoEventoHistorico(str, Enum):
    ADICIONADO = "ADICIONADO"
    STATUS_ALTERADO = "STATUS_ALTERADO"
    AVALIADO = "AVALIADO"
    RESENHADO = "RESENHADO"


class EventoHistorico(Base):
    __tablename__ = "historico_leitura"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(
        Integer,
        ForeignKey("usuarios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    usuario_livro_id = Column(
        Integer,
        ForeignKey("usuarios_livros.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    livro_id = Column(
        Integer,
        ForeignKey("livros.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    tipo_evento = Column(String(30), nullable=False, index=True)
    status_novo = Column(String(20), nullable=True)
    nota = Column(Numeric(2, 1, asdecimal=False), nullable=True)
    descricao = Column(String(255), nullable=False)
    data_evento = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    usuario = relationship("Usuario")
    usuario_livro = relationship("UsuarioLivro", back_populates="eventos_historico")
    livro = relationship("Livro")

    @staticmethod
    def validar_tipo_evento(
        tipo_evento: TipoEventoHistorico | str,
    ) -> TipoEventoHistorico:
        if isinstance(tipo_evento, TipoEventoHistorico):
            return tipo_evento

        try:
            return TipoEventoHistorico(tipo_evento.strip().upper())
        except (AttributeError, ValueError) as erro:
            raise ValueError("Tipo de evento de histórico inválido.") from erro

    @classmethod
    def criar(
        cls,
        usuario_id: int,
        usuario_livro_id: int,
        livro_id: int,
        tipo_evento: TipoEventoHistorico | str,
        descricao: str,
        status_novo: StatusLeitura | str | None = None,
        nota: float | None = None,
    ) -> "EventoHistorico":
        if usuario_id <= 0:
            raise ValueError("O identificador do usuário deve ser válido.")

        if usuario_livro_id <= 0:
            raise ValueError("O identificador do item da biblioteca deve ser válido.")

        if livro_id <= 0:
            raise ValueError("O identificador do livro deve ser válido.")

        tipo_validado = cls.validar_tipo_evento(tipo_evento)

        descricao_limpa = (descricao or "").strip()
        if not descricao_limpa:
            raise ValueError("A descrição do evento não pode estar vazia.")
        if len(descricao_limpa) > 255:
            raise ValueError("A descrição do evento deve ter no máximo 255 caracteres.")

        status_validado = (
            UsuarioLivro.validar_status(status_novo).value
            if status_novo is not None
            else None
        )
        nota_validada = Leitura.validar_nota(nota) if nota is not None else None

        return cls(
            usuario_id=usuario_id,
            usuario_livro_id=usuario_livro_id,
            livro_id=livro_id,
            tipo_evento=tipo_validado.value,
            status_novo=status_validado,
            nota=nota_validada,
            descricao=descricao_limpa,
        )
