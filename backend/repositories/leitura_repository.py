from sqlalchemy.orm import Session

from models.leitura import Leitura


class LeituraRepository:
    """Encapsula as operações de persistência da entidade Leitura."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def buscar_ultima_por_usuario_livro(
        self,
        usuario_livro_id: int,
    ) -> Leitura | None:
        return (
            self._db.query(Leitura)
            .filter(Leitura.usuario_livro_id == usuario_livro_id)
            .order_by(Leitura.data_criacao.desc(), Leitura.id.desc())
            .first()
        )

    def listar_por_usuario_livro(self, usuario_livro_id: int) -> list[Leitura]:
        return (
            self._db.query(Leitura)
            .filter(Leitura.usuario_livro_id == usuario_livro_id)
            .order_by(Leitura.data_criacao.desc(), Leitura.id.desc())
            .all()
        )

    def criar(self, leitura: Leitura) -> Leitura:
        self._db.add(leitura)
        self._db.commit()
        self._db.refresh(leitura)
        return leitura

    def atualizar(self, leitura: Leitura) -> Leitura:
        self._db.add(leitura)
        self._db.commit()
        self._db.refresh(leitura)
        return leitura
