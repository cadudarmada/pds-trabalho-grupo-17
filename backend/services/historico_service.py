from models.historico_leitura import EventoHistorico, TipoEventoHistorico
from models.usuario_livro import StatusLeitura, UsuarioLivro
from repositories.historico_repository import HistoricoRepository


class HistoricoService:
    """Orquestra o registro automático e a consulta do histórico de leitura."""

    DESCRICAO_POR_STATUS = {
        StatusLeitura.QUERO_LER.value: "Marcou como Quero ler",
        StatusLeitura.LENDO.value: "Começou a ler",
        StatusLeitura.LIDO.value: "Concluiu a leitura",
        StatusLeitura.ABANDONADO.value: "Marcou como Abandonado",
    }

    def __init__(self, historico_repository: HistoricoRepository) -> None:
        self._historico_repository = historico_repository

    def registrar_adicao(self, item: UsuarioLivro) -> EventoHistorico:
        evento = EventoHistorico.criar(
            usuario_id=item.usuario_id,
            usuario_livro_id=item.id,
            livro_id=item.livro_id,
            tipo_evento=TipoEventoHistorico.ADICIONADO,
            status_novo=item.status,
            descricao="Adicionou à biblioteca",
        )
        return self._historico_repository.criar(evento)

    def registrar_mudanca_status(self, item: UsuarioLivro) -> EventoHistorico:
        descricao = self.DESCRICAO_POR_STATUS.get(
            item.status,
            f"Atualizou o status para {item.status}",
        )
        evento = EventoHistorico.criar(
            usuario_id=item.usuario_id,
            usuario_livro_id=item.id,
            livro_id=item.livro_id,
            tipo_evento=TipoEventoHistorico.STATUS_ALTERADO,
            status_novo=item.status,
            descricao=descricao,
        )
        return self._historico_repository.criar(evento)

    def registrar_avaliacao(
        self,
        item: UsuarioLivro,
        nota: float,
    ) -> EventoHistorico:
        nota_formatada = f"{nota:.1f}".replace(".", ",")
        evento = EventoHistorico.criar(
            usuario_id=item.usuario_id,
            usuario_livro_id=item.id,
            livro_id=item.livro_id,
            tipo_evento=TipoEventoHistorico.AVALIADO,
            nota=nota,
            descricao=f"Avaliou com {nota_formatada} estrelas",
        )
        return self._historico_repository.criar(evento)

    def registrar_resenha(self, item: UsuarioLivro) -> EventoHistorico:
        evento = EventoHistorico.criar(
            usuario_id=item.usuario_id,
            usuario_livro_id=item.id,
            livro_id=item.livro_id,
            tipo_evento=TipoEventoHistorico.RESENHADO,
            descricao="Publicou uma resenha",
        )
        return self._historico_repository.criar(evento)

    def listar_historico(
        self,
        usuario_id: int,
        tipo_evento: TipoEventoHistorico | None = None,
        limite: int = 100,
    ) -> list[EventoHistorico]:
        return self._historico_repository.listar_por_usuario(
            usuario_id=usuario_id,
            tipo_evento=tipo_evento,
            limite=limite,
        )
