<p align="center">
  <img src="frontend/public/principal.svg" alt="Logo Páginas" width="180" />
</p>

<h1 align="center">Páginas</h1>

<p align="center">
  Aplicação web para registro, organização, avaliação e compartilhamento de experiências de leitura.
</p>

<p align="center">
  <a href="https://github.com/cadudarmada/pds-trabalho-grupo-17/wiki">📚 Documentação Completa (Wiki)</a>
  ·
  <a href="#como-rodar-no-seu-computador">🚀 Como Rodar</a>
  ·
  <a href="#como-usar-a-aplicação">📖 Como Usar</a>
  ·
  <a href="#executando-os-testes">🧪 Testes</a>
</p>

---

## Sobre o Projeto

O **Páginas** (`pds-trabalho-grupo-17`) é uma plataforma web inspirada no conceito do *Letterboxd* voltada para leitores. A proposta é oferecer um ambiente simples, limpo e focado na experiência literária — sem excesso de gamificação ou anúncios — onde é fácil guardar o que você já leu, acompanhar suas leituras, atribuir notas, escrever resenhas e explorar as estantes de outros leitores.

### Principais Funcionalidades

- **Busca de livros com sugestões instantâneas:** integração com a **Google Books API** com autocomplete para títulos e autores e modal de detalhes (capa, sinopse, editora, ano e ISBN).
- **Minha Biblioteca:** estante pessoal com organização por status (*Quero ler*, *Lendo*, *Lido* e *Abandonado*), filtros rápidos e resumo de estatísticas.
- **Avaliação em meias estrelas:** notas de **0,5 a 5,0** (em intervalos de 0,5) para livros marcados como *Lido*.
- **Resenhas com proteção de spoilers:** criação, edição e exclusão de resenhas com opção de ocultar texto com aviso de *spoiler*.
- **Diário de Leitura (Histórico):** linha do tempo cronológica agrupada por mês, gerada automaticamente a cada livro adicionado, mudança de status, avaliação ou resenha.
- **Comunidade e Perfis Públicos:** busca de leitores por nome ou `@username`, visualização de perfis públicos (estatísticas, nota média, top 4 livros em destaque, estante e resenhas) e edição do próprio perfil (nome, `@username` e foto de perfil).

---

## Tecnologias Utilizadas

| Camada | Stack |
|---|---|
| **Frontend** | React 19, JavaScript, React Router DOM, Vite, CSS |
| **Backend** | Python, FastAPI, Uvicorn, SQLAlchemy, Pydantic, Alembic |
| **Banco de Dados** | PostgreSQL (`psycopg`) |
| **Segurança** | JWT (`PyJWT` / HS256) e Argon2 (`pwdlib` / `argon2-cffi`) |
| **Integração Externa** | Google Books API (`httpx`) |
| **Testes** | `pytest`, FastAPI `TestClient` e SQLite em memória |

---

## Estrutura do Projeto

```text
pds-trabalho-grupo-17/
├── backend/
│   ├── core/            # Configurações, banco de dados, segurança (Argon2/JWT), exceções e DI
│   ├── integrations/    # Cliente HTTP da Google Books API
│   ├── migrations/      # Migrações de banco gerenciadas pelo Alembic
│   ├── models/          # Entidades ORM de domínio rico (Usuario, Livro, UsuarioLivro, Leitura, Resenha, EventoHistorico)
│   ├── repositories/    # Camada de persistência (consultas SQLAlchemy)
│   ├── routers/         # Endpoints REST FastAPI
│   ├── schemas/         # Contratos de entrada e saída (Pydantic)
│   ├── services/        # Regras de negócio e casos de uso
│   ├── tests/           # Suíte de testes automatizados (pytest)
│   ├── .env.example     # Modelo de variáveis de ambiente
│   ├── alembic.ini
│   ├── main.py
│   └── requirements.txt
└── frontend/
    ├── public/          # Logo (principal.svg) e favicon
    ├── src/
    │   ├── components/  # Cabecalho, AvaliacaoEstrelas, SecaoResenhasLivro
    │   ├── pages/       # PesquisaLivros, MinhaBiblioteca, HistoricoLeitura, Leitores, PerfilPublico, Login, Cadastro
    │   ├── utils/       # URL da API e formatadores
    │   └── App.jsx
    ├── package.json
    └── vite.config.js
```

---

## Como Rodar no Seu Computador

### Pré-requisitos

Certifique-se de ter instalado em sua máquina:

- **Python 3.11+**
- **Node.js 18+** (com `npm`)
- **PostgreSQL 14+** em execução local
- Uma **chave da Google Books API** (gratuita no [Google Cloud Console](https://console.cloud.google.com/) habilitando a *Books API*)

---

### 1. Clone o repositório

```bash
git clone https://github.com/cadudarmada/pds-trabalho-grupo-17.git
cd pds-trabalho-grupo-17
```

---

### 2. Crie o banco de dados no PostgreSQL

Com o PostgreSQL rodando na porta `5432`, conecte-se como superusuário (`postgres`) via `psql` ou pgAdmin e crie o usuário e o banco:

```sql
CREATE USER pds_app WITH PASSWORD 'sua_senha_aqui';
CREATE DATABASE pds_grupo17 OWNER pds_app;
```

---

### 3. Configure as variáveis de ambiente do Backend

Dentro da pasta `backend/`, copie o arquivo de exemplo `.env.example` para `.env`:

**Windows (PowerShell):**
```powershell
cd backend
Copy-Item .env.example .env
```

**Linux / macOS:**
```bash
cd backend
cp .env.example .env
```

Abra `backend/.env` e preencha os valores conforme seu ambiente:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pds_grupo17
DB_USER=pds_app
DB_PASSWORD=sua_senha_aqui
JWT_SECRET_KEY=coloque_aqui_uma_chave_secreta_forte_com_32_ou_mais_caracteres
GOOGLE_BOOKS_API_KEY=sua_chave_da_google_books_api
```

> **Dica:** para gerar uma `JWT_SECRET_KEY` segura rapidamente com Python:
> ```bash
> python -c "import secrets; print(secrets.token_urlsafe(32))"
> ```

---

### 4. Instale e inicie o Backend (FastAPI)

Ainda dentro da pasta `backend/`:

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

alembic upgrade head
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

alembic upgrade head
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

> **Importante:** execute `alembic` e `uvicorn` sempre a partir da pasta `backend/`, pois a aplicação lê o arquivo `.env` do diretório atual.

Quando subir com sucesso:
- API disponível em: `http://127.0.0.1:8000`
- Documentação interativa (Swagger): `http://127.0.0.1:8000/docs`

---

### 5. Instale e inicie o Frontend (React + Vite)

Em um **segundo terminal**, acesse a pasta `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

Acesse a aplicação no navegador em: **`http://localhost:5173`**

---

## Como Usar a Aplicação

1. **Pesquisar livros (página inicial `/`):**
   - Digite pelo menos 3 caracteres (título ou autor) para ver **sugestões instantâneas**, ou clique em **Pesquisar** para listar os resultados em grade.
   - Clique em qualquer capa para abrir a sinopse e os detalhes do livro.
2. **Criar conta e entrar (`/cadastro` e `/login`):**
   - Crie sua conta com nome, e-mail, senha (mínimo de 8 caracteres) e, opcionalmente, um `@username`.
   - Após o login, você terá acesso à sua estante pessoal, ao diário e à edição do seu perfil.
3. **Montar e gerenciar sua estante (`/biblioteca`):**
   - Na pesquisa, clique em **+ Adicionar à biblioteca** dentro dos detalhes de um livro (ele entra inicialmente como *Quero ler*).
   - Em **Minha Biblioteca**, filtre os livros por status e clique em qualquer capa para:
     - **Alterar o status** (*Quero ler*, *Lendo*, *Lido* ou *Abandonado*);
     - **Avaliar em estrelas** (de `0,5` a `5,0` — liberado quando o status for *Lido*);
     - **Escrever, editar ou excluir resenhas**, podendo marcar a caixa **Contém spoilers** para ocultar o texto até o clique do leitor.
4. **Acompanhar seu Diário de Leitura (`/historico`):**
   - Consulte em ordem cronológica (agrupada por mês) todas as adições, trocas de status, avaliações e resenhas, filtrando pelo tipo de atividade.
5. **Explorar leitores e editar seu perfil (`/leitores` e `/perfis/:id`):**
   - Acesse **Leitores** no menu para descobrir outros usuários ou pesquisar por nome / `@username`.
   - Clique em **Ver perfil** para conferir estatísticas, nota média, livros em destaque, estante e resenhas públicas.
   - No seu próprio perfil (**Meu Perfil**), clique em **Editar perfil** para atualizar nome, `@username` ou enviar/colar uma foto de perfil.

---

## Executando os Testes

A suíte de testes automatizados do backend usa **SQLite em memória** e *mocks* para a Google Books API, portanto **não exige PostgreSQL em execução nem acesso à internet**.

Com o ambiente virtual ativado dentro de `backend/`:

```bash
pytest -v
```

Os testes cobrem:
- Cadastro, validação e autenticação JWT (`test_usuarios.py`)
- Pesquisa de livros e tratamento de erros da integração externa (`test_livros.py`)
- Biblioteca pessoal, duplicidade e atualização/filtro de status (`test_biblioteca.py`)
- Avaliações em meias estrelas e restrições de domínio (`test_avaliacoes.py`)
- CRUD de resenhas, spoilers e permissões (`test_resenhas.py`)
- Registro automático e filtragem do histórico de leitura (`test_historico.py`)
- Busca de leitores, privacidade do perfil público e edição de perfil (`test_perfis.py`)

---

## Documentação (Wiki)

Para detalhes completos sobre requisitos, gestão do projeto (Scrum/Jira), arquitetura, diagramas UML, propriedades de projeto e lições aprendidas, acesse a **[Wiki do repositório](https://github.com/cadudarmada/pds-trabalho-grupo-17/wiki)**.

---

## Autor

Desenvolvido por **Carlos Eduardo d'Armada** — Projeto da disciplina de Projeto e Desenvolvimento de Software (Grupo 17).
