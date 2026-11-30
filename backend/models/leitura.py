from datetime import date

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    func,
)
from sqlalchemy.orm import relationship

from core.database import Base


class Leitura(Base):
    __tablename__ = "leituras"
    __table_args__ = (
        CheckConstraint(
            "nota IS NULL OR (nota >= 0.5 AND nota <= 5.0)",
            name="ck_leituras_nota_intervalo",
        ),
    )

    NOTA_MINIMA = 0.5
    NOTA_MAXIMA = 5.0

    id = Column(Integer, primary_key=True, index=True)
    usuario_livro_id = Column(
        Integer,
        ForeignKey("usuarios_livros.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    nota = Column(Numeric(2, 1, asdecimal=False), nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_termino = Column(Date, nullable=True)
    data_criacao = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    data_atualizacao = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    usuario_livro = relationship("UsuarioLivro", back_populates="leituras")
    resenhas = relationship("Resenha", back_populates="leitura")

    @classmethod
    def validar_nota(cls, nota: float) -> float:
        if isinstance(nota, bool) or not isinstance(nota, (int, float)):
            raise ValueError("A nota deve ser um número entre 0,5 e 5,0.")

        nota_float = float(nota)

        if nota_float < cls.NOTA_MINIMA or nota_float > cls.NOTA_MAXIMA:
            raise ValueError("A nota deve estar entre 0,5 e 5,0.")

        if not (nota_float * 2).is_integer():
            raise ValueError("A nota deve variar em intervalos de 0,5.")

        return nota_float

    @staticmethod
    def validar_datas(
        data_inicio: date | None,
        data_termino: date | None,
    ) -> None:
        if (
            data_inicio is not None
            and data_termino is not None
            and data_termino < data_inicio
        ):
            raise ValueError(
                "A data de término não pode ser anterior à data de início."
            )

    @classmethod
    def criar(
        cls,
        usuario_livro_id: int,
        nota: float | None = None,
        data_inicio: date | None = None,
        data_termino: date | None = None,
    ) -> "Leitura":
        if usuario_livro_id <= 0:
            raise ValueError("O identificador do item da biblioteca deve ser válido.")

        nota_validada = cls.validar_nota(nota) if nota is not None else None
        cls.validar_datas(data_inicio, data_termino)

        return cls(
            usuario_livro_id=usuario_livro_id,
            nota=nota_validada,
            data_inicio=data_inicio,
            data_termino=data_termino,
        )

    def atualizar_nota(self, nova_nota: float) -> None:
        self.nota = self.validar_nota(nova_nota)

    def atualizar_datas(
        self,
        data_inicio: date | None = None,
        data_termino: date | None = None,
    ) -> None:
        novo_inicio = data_inicio if data_inicio is not None else self.data_inicio
        novo_termino = data_termino if data_termino is not None else self.data_termino
        self.validar_datas(novo_inicio, novo_termino)
        self.data_inicio = novo_inicio
        self.data_termino = novo_termino
