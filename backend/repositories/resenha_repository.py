from sqlalchemy.orm import Session, joinedload

from models.resenha import Resenha
from models.usuario_livro import UsuarioLivro


class ResenhaRepository:
    """Encapsula as operações de persistência da entidade Resenha."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def _consulta_com_relacoes(self):
        return self._db.query(Resenha).options(
            joinedload(Resenha.leitura),
            joinedload(Resenha.usuario_livro).joinedload(UsuarioLivro.usuario),
            joinedload(Resenha.usuario_livro).joinedload(UsuarioLivro.livro),
        )

    def buscar_por_id(self, resenha_id: int) -> Resenha | None:
        return (
            self._consulta_com_relacoes()
            .filter(Resenha.id == resenha_id)
            .first()
        )

    def buscar_por_id_e_usuario(
        self,
        resenha_id: int,
        usuario_id: int,
    ) -> Resenha | None:
        return (
            self._consulta_com_relacoes()
            .join(Resenha.usuario_livro)
            .filter(
                Resenha.id == resenha_id,
                UsuarioLivro.usuario_id == usuario_id,
            )
            .first()
        )

    def listar_por_usuario_livro(self, usuario_livro_id: int) -> list[Resenha]:
        return (
            self._consulta_com_relacoes()
            .filter(Resenha.usuario_livro_id == usuario_livro_id)
            .order_by(Resenha.data_criacao.desc(), Resenha.id.desc())
            .all()
        )

    def listar_por_usuario(self, usuario_id: int) -> list[Resenha]:
        return (
            self._consulta_com_relacoes()
            .join(Resenha.usuario_livro)
            .filter(UsuarioLivro.usuario_id == usuario_id)
            .order_by(Resenha.data_criacao.desc(), Resenha.id.desc())
            .all()
        )

    def listar_por_livro(self, livro_id: int) -> list[Resenha]:
        return (
            self._consulta_com_relacoes()
            .join(Resenha.usuario_livro)
            .filter(UsuarioLivro.livro_id == livro_id)
            .order_by(Resenha.data_criacao.desc(), Resenha.id.desc())
            .all()
        )

    def criar(self, resenha: Resenha) -> Resenha:
        self._db.add(resenha)
        self._db.commit()
        self._db.refresh(resenha)
        return self.buscar_por_id(resenha.id)

    def atualizar(self, resenha: Resenha) -> Resenha:
        self._db.add(resenha)
        self._db.commit()
        self._db.refresh(resenha)
        return self.buscar_por_id(resenha.id)

    def excluir(self, resenha: Resenha) -> None:
        self._db.delete(resenha)
        self._db.commit()
