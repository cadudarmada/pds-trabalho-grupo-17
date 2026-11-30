from datetime import date

from models.leitura import Leitura


def _cadastrar_e_logar(client, nome: str, email: str) -> dict:
    resp_cad = client.post(
        "/usuarios/cadastro",
        json={"nome": nome, "email": email, "senha": "senha123"},
    )
    assert resp_cad.status_code == 201

    resp_login = client.post(
        "/usuarios/login",
        json={"email": email, "senha": "senha123"},
    )
    assert resp_login.status_code == 200
    token = resp_login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_historico_exige_autenticacao(client):
    resposta = client.get("/historico")
    assert resposta.status_code in (401, 403)


def test_historico_registra_eventos_automaticamente_e_datas_de_leitura(
    client, db_session
):
    headers = _cadastrar_e_logar(client, "Leitor Diario", "diario@email.com")

    # 1. Adicionar livro
    resp_add = client.post(
        "/biblioteca",
        headers=headers,
        json={
            "google_books_id": "gb-nome-do-vento",
            "titulo": "O Nome do Vento",
            "autores": ["Patrick Rothfuss"],
        },
    )
    assert resp_add.status_code == 201
    item_id = resp_add.json()["id"]

    # 2. Começar a ler (LENDO) -> registra data_inicio
    resp_lendo = client.patch(
        f"/biblioteca/{item_id}/status",
        headers=headers,
        json={"status": "LENDO"},
    )
    assert resp_lendo.status_code == 200

    # 3. Concluir leitura (LIDO) -> registra data_termino
    resp_lido = client.patch(
        f"/biblioteca/{item_id}/status",
        headers=headers,
        json={"status": "LIDO"},
    )
    assert resp_lido.status_code == 200

    # Repetir LIDO não deve duplicar evento de mudança de status
    resp_lido_repetido = client.patch(
        f"/biblioteca/{item_id}/status",
        headers=headers,
        json={"status": "LIDO"},
    )
    assert resp_lido_repetido.status_code == 200

    leitura = (
        db_session.query(Leitura)
        .filter(Leitura.usuario_livro_id == item_id)
        .first()
    )
    assert leitura is not None
    assert leitura.data_inicio == date.today()
    assert leitura.data_termino == date.today()

    # 4. Avaliar
    resp_aval = client.put(
        f"/biblioteca/{item_id}/avaliacao",
        headers=headers,
        json={"nota": 4.5},
    )
    assert resp_aval.status_code == 200

    # 5. Escrever resenha
    resp_resenha = client.post(
        f"/resenhas/biblioteca/{item_id}",
        headers=headers,
        json={
            "texto": "Fantasia incrível com uma narrativa envolvente do início ao fim.",
            "contem_spoiler": False,
        },
    )
    assert resp_resenha.status_code == 201

    # Consultar histórico completo (ordem cronológica decrescente)
    resp_hist = client.get("/historico", headers=headers)
    assert resp_hist.status_code == 200
    eventos = resp_hist.json()

    assert len(eventos) == 5
    assert [e["tipo_evento"] for e in eventos] == [
        "RESENHADO",
        "AVALIADO",
        "STATUS_ALTERADO",
        "STATUS_ALTERADO",
        "ADICIONADO",
    ]
    assert eventos[0]["descricao"] == "Publicou uma resenha"
    assert eventos[1]["nota"] == 4.5
    assert eventos[1]["descricao"] == "Avaliou com 4,5 estrelas"
    assert eventos[2]["status_novo"] == "LIDO"
    assert eventos[2]["descricao"] == "Concluiu a leitura"
    assert eventos[3]["status_novo"] == "LENDO"
    assert eventos[3]["descricao"] == "Começou a ler"
    assert eventos[4]["descricao"] == "Adicionou à biblioteca"
    assert eventos[0]["livro"]["titulo"] == "O Nome do Vento"


def test_historico_filtra_por_tipo_e_isola_usuarios(client):
    headers_a = _cadastrar_e_logar(client, "Usuario Um", "um@email.com")
    headers_b = _cadastrar_e_logar(client, "Usuario Dois", "dois@email.com")

    resp_add = client.post(
        "/biblioteca",
        headers=headers_a,
        json={
            "google_books_id": "gb-hobbit",
            "titulo": "O Hobbit",
            "autores": ["J. R. R. Tolkien"],
        },
    )
    item_id = resp_add.json()["id"]
    client.patch(
        f"/biblioteca/{item_id}/status",
        headers=headers_a,
        json={"status": "LIDO"},
    )
    client.put(
        f"/biblioteca/{item_id}/avaliacao",
        headers=headers_a,
        json={"nota": 5.0},
    )

    resp_filtro = client.get(
        "/historico?tipo_evento=AVALIADO",
        headers=headers_a,
    )
    assert resp_filtro.status_code == 200
    eventos_a = resp_filtro.json()
    assert len(eventos_a) == 1
    assert eventos_a[0]["tipo_evento"] == "AVALIADO"
    assert eventos_a[0]["nota"] == 5.0

    # Usuário B não vê eventos do usuário A
    resp_b = client.get("/historico", headers=headers_b)
    assert resp_b.status_code == 200
    assert resp_b.json() == []
