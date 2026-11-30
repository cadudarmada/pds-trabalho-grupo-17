from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, Text, func, text
from sqlalchemy.orm import relationship

from core.database import Base


class Resenha(Base):
    __tablename__ = "resenhas"

    TAMANHO_MINIMO_TEXTO = 10
    TAMANHO_MAXIMO_TEXTO = 5000

    id = Column(Integer, primary_key=True, index=True)
    usuario_livro_id = Column(
        Integer,
        ForeignKey("usuarios_livros.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    leitura_id = Column(
        Integer,
        ForeignKey("leituras.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    texto = Column(Text, nullable=False)
    contem_spoiler = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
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

    usuario_livro = relationship("UsuarioLivro", back_populates="resenhas")
    leitura = relationship("Leitura", back_populates="resenhas")

    @classmethod
    def validar_texto(cls, texto: str) -> str:
        if not isinstance(texto, str):
            raise ValueError("O texto da resenha deve ser uma string.")

        texto_limpo = texto.strip()

        if len(texto_limpo) < cls.TAMANHO_MINIMO_TEXTO:
            raise ValueError(
                f"A resenha precisa ter pelo menos {cls.TAMANHO_MINIMO_TEXTO} caracteres."
            )

        if len(texto_limpo) > cls.TAMANHO_MAXIMO_TEXTO:
            raise ValueError(
                f"A resenha pode ter no máximo {cls.TAMANHO_MAXIMO_TEXTO} caracteres."
            )

        return texto_limpo

    @classmethod
    def criar(
        cls,
        usuario_livro_id: int,
        texto: str,
        contem_spoiler: bool = False,
        leitura_id: int | None = None,
    ) -> "Resenha":
        if usuario_livro_id <= 0:
            raise ValueError("O identificador do item da biblioteca deve ser válido.")

        if leitura_id is not None and leitura_id <= 0:
            raise ValueError("O identificador da leitura deve ser válido.")

        return cls(
            usuario_livro_id=usuario_livro_id,
            leitura_id=leitura_id,
            texto=cls.validar_texto(texto),
            contem_spoiler=bool(contem_spoiler),
        )

    def atualizar(
        self,
        novo_texto: str,
        contem_spoiler: bool | None = None,
    ) -> None:
        self.texto = self.validar_texto(novo_texto)
        if contem_spoiler is not None:
            self.contem_spoiler = bool(contem_spoiler)
