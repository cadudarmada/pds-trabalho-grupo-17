
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import biblioteca, historico, livros, perfis, resenhas, usuarios

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(usuarios.router)
app.include_router(livros.router)
app.include_router(biblioteca.router)
app.include_router(historico.router)
app.include_router(resenhas.router)
app.include_router(perfis.router)


@app.get("/")
def inicio():
    return {"mensagem": "Bem-vindo ao nosso projeto!"}
