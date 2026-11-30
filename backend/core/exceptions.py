class ErroDominio(Exception):
    """Classe base para exceções de negócio e integração da aplicação."""

    def __init__(self, mensagem: str) -> None:
        super().__init__(mensagem)
        self.mensagem = mensagem


class EmailJaCadastradoError(ErroDominio):
    def __init__(self, mensagem: str = "Este e-mail já está cadastrado.") -> None:
        super().__init__(mensagem)


class UsernameJaEmUsoError(ErroDominio):
    def __init__(self, mensagem: str = "Este @username já está em uso.") -> None:
        super().__init__(mensagem)


class DadosPerfilInvalidosError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Os dados informados para o perfil são inválidos.",
    ) -> None:
        super().__init__(mensagem)


class CredenciaisInvalidasError(ErroDominio):
    def __init__(self, mensagem: str = "E-mail ou senha incorretos.") -> None:
        super().__init__(mensagem)


class TokenInvalidoError(ErroDominio):
    def __init__(self, mensagem: str = "Token inválido ou expirado.") -> None:
        super().__init__(mensagem)


class UsuarioNaoEncontradoError(ErroDominio):
    def __init__(self, mensagem: str = "Usuário não encontrado.") -> None:
        super().__init__(mensagem)


class ErroIntegracaoExternaError(ErroDominio):
    """Erro ao se comunicar com uma API externa (ex.: Google Books)."""


class LivroJaNaBibliotecaError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Este livro já está na sua biblioteca.",
    ) -> None:
        super().__init__(mensagem)


class LivroNaoEncontradoNaBibliotecaError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Livro não encontrado na sua biblioteca.",
    ) -> None:
        super().__init__(mensagem)


class StatusLeituraInvalidoError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Status de leitura inválido.",
    ) -> None:
        super().__init__(mensagem)


class NotaInvalidaError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "A nota deve estar entre 0,5 e 5,0 em intervalos de 0,5.",
    ) -> None:
        super().__init__(mensagem)


class LivroNaoLidoError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Apenas livros com status 'Lido' podem ser avaliados.",
    ) -> None:
        super().__init__(mensagem)


class ResenhaInvalidaError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Os dados da resenha são inválidos.",
    ) -> None:
        super().__init__(mensagem)


class ResenhaNaoEncontradaError(ErroDominio):
    def __init__(
        self,
        mensagem: str = "Resenha não encontrada.",
    ) -> None:
        super().__init__(mensagem)
