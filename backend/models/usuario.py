import re

from sqlalchemy import Column, DateTime, Integer, String, Text, func
from sqlalchemy.orm import relationship

from core.database import Base
from core.security import PasswordHasher

PADRAO_USERNAME = re.compile(r"^[a-z0-9._-]{3,30}$")
PADRAO_FOTO_DATA_URL = re.compile(
    r"^data:image/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$"
)
TAMANHO_MAXIMO_FOTO = 700_000


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(100), nullable=False)
    username = Column(String(30), unique=True, nullable=True, index=True)
    foto_perfil = Column(Text, nullable=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    senha_hash = Column(String(255), nullable=False)
    data_criacao = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    livros_biblioteca = relationship(
        "UsuarioLivro",
        back_populates="usuario",
        cascade="all, delete-orphan",
    )

    @staticmethod
    def normalizar_nome(nome: str) -> str:
        nome_limpo = nome.strip()
        if len(nome_limpo) < 3:
            raise ValueError("O nome precisa ter pelo menos 3 caracteres.")
        if len(nome_limpo) > 100:
            raise ValueError("O nome deve ter no máximo 100 caracteres.")
        return nome_limpo

    @staticmethod
    def normalizar_email(email: str) -> str:
        email_limpo = email.strip().lower()
        if not email_limpo or "@" not in email_limpo:
            raise ValueError("E-mail inválido.")
        return email_limpo

    @staticmethod
    def normalizar_username(username: str | None) -> str | None:
        if username is None:
            return None

        limpo = username.strip().lstrip("@").lower()
        if not limpo:
            return None

        if not PADRAO_USERNAME.match(limpo):
            raise ValueError(
                "O username deve ter entre 3 e 30 caracteres e usar apenas letras, números, ponto, hífen ou underline."
            )

        return limpo

    @staticmethod
    def normalizar_foto_perfil(foto_perfil: str | None) -> str | None:
        if foto_perfil is None:
            return None

        limpa = foto_perfil.strip()
        if not limpa:
            return None

        if len(limpa) > TAMANHO_MAXIMO_FOTO:
            raise ValueError("A imagem escolhida é muito grande. Use uma foto menor.")

        if limpa.startswith(("http://", "https://")):
            return limpa

        if PADRAO_FOTO_DATA_URL.match(limpa):
            return limpa

        raise ValueError(
            "A foto de perfil deve ser uma URL válida (http/https) ou uma imagem enviada pelo dispositivo."
        )

    @classmethod
    def criar(
        cls,
        nome: str,
        email: str,
        senha_hash: str,
        username: str | None = None,
    ) -> "Usuario":
        if not senha_hash:
            raise ValueError("O hash da senha não pode estar vazio.")

        return cls(
            nome=cls.normalizar_nome(nome),
            username=cls.normalizar_username(username),
            email=cls.normalizar_email(email),
            senha_hash=senha_hash,
        )

    def atualizar_perfil(
        self,
        *,
        nome: str | None = None,
        atualizar_username: bool = False,
        username: str | None = None,
        atualizar_foto: bool = False,
        foto_perfil: str | None = None,
    ) -> None:
        if nome is not None:
            self.nome = self.normalizar_nome(nome)

        if atualizar_username:
            self.username = self.normalizar_username(username)

        if atualizar_foto:
            self.foto_perfil = self.normalizar_foto_perfil(foto_perfil)

    def verificar_senha(
        self,
        senha: str,
        password_hasher: PasswordHasher,
    ) -> bool:
        return password_hasher.verificar(senha, self.senha_hash)
