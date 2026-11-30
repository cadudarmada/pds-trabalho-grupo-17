from sqlalchemy import or_
from sqlalchemy.orm import Session

from models.usuario import Usuario


class UsuarioRepository:
    """Encapsula as operações de persistência da entidade Usuario."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def buscar_por_id(self, usuario_id: int) -> Usuario | None:
        return (
            self._db.query(Usuario)
            .filter(Usuario.id == usuario_id)
            .first()
        )

    def buscar_por_email(self, email: str) -> Usuario | None:
        email_normalizado = email.strip().lower()
        return (
            self._db.query(Usuario)
            .filter(Usuario.email == email_normalizado)
            .first()
        )

    def buscar_por_username(self, username: str) -> Usuario | None:
        username_normalizado = username.strip().lstrip("@").lower()
        if not username_normalizado:
            return None
        return (
            self._db.query(Usuario)
            .filter(Usuario.username == username_normalizado)
            .first()
        )

    def criar(self, usuario: Usuario) -> Usuario:
        self._db.add(usuario)
        self._db.commit()
        self._db.refresh(usuario)
        return usuario

    def atualizar(self, usuario: Usuario) -> Usuario:
        self._db.add(usuario)
        self._db.commit()
        self._db.refresh(usuario)
        return usuario

    def buscar_leitores(
        self,
        termo: str | None = None,
        limite: int = 20,
    ) -> list[Usuario]:
        consulta = self._db.query(Usuario)

        if termo is not None and termo.strip():
            termo_limpo = termo.strip()
            termo_sem_arroba = termo_limpo.lstrip("@")
            filtros = [Usuario.nome.ilike(f"%{termo_limpo}%")]
            if termo_sem_arroba:
                filtros.append(Usuario.username.ilike(f"%{termo_sem_arroba}%"))
            consulta = consulta.filter(or_(*filtros))

        return (
            consulta
            .order_by(Usuario.data_criacao.desc(), Usuario.id.desc())
            .limit(limite)
            .all()
        )
