def _criar_usuario_e_obter_headers(client, nome: str, email: str) -> dict:
    client.post(
        "/usuarios/cadastro",
        json={"nome": nome, "email": email, "senha": "SenhaSegura123"},
    )
    login = client.post(
        "/usuarios/login",
        json={"email": email, "senha": "SenhaSegura123"},
    )
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _adicionar_livro(client, headers: dict, marcar_como_lido: bool = False) -> int:
    criado = client.post(
        "/biblioteca",
        json={
            "google_books_id": "gb_duna",
            "titulo": "Duna",
            "autores": ["Frank Herbert"],
        },
        headers=headers,
    ).json()

    if marcar_como_lido:
        client.patch(
            f"/biblioteca/{criado['id']}/status",
            json={"status": "LIDO"},
            headers=headers,
        )

    return criado["id"]


def test_avaliar_livro_exige_autenticacao(client):
    resp_put = client.put("/biblioteca/1/avaliacao", json={"nota": 4.5})
    resp_get = client.get("/biblioteca/1/avaliacoes")

    assert resp_put.status_code in (401, 403)
    assert resp_get.status_code in (401, 403)


def test_avaliar_livro_lido_e_atualizar_nota_com_sucesso(client):
    headers = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    item_id = _adicionar_livro(client, headers, marcar_como_lido=True)

    primeira = client.put(
        f"/biblioteca/{item_id}/avaliacao",
        json={"nota": 3.5},
        headers=headers,
    )
    assert primeira.status_code == 200
    assert primeira.json()["nota"] == 3.5

    segunda = client.put(
        f"/biblioteca/{item_id}/avaliacao",
        json={"nota": 5.0},
        headers=headers,
    )
    assert segunda.status_code == 200
    assert segunda.json()["nota"] == 5.0
    assert segunda.json()["id"] == primeira.json()["id"]

    biblioteca = client.get("/biblioteca", headers=headers).json()
    assert biblioteca[0]["nota"] == 5.0

    avaliacoes = client.get(
        f"/biblioteca/{item_id}/avaliacoes",
        headers=headers,
    )
    assert avaliacoes.status_code == 200
    assert len(avaliacoes.json()) == 1
    assert avaliacoes.json()[0]["nota"] == 5.0


def test_avaliar_livro_nao_lido_retorna_400(client):
    headers = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    item_id = _adicionar_livro(client, headers, marcar_como_lido=False)

    resposta = client.put(
        f"/biblioteca/{item_id}/avaliacao",
        json={"nota": 4.0},
        headers=headers,
    )

    assert resposta.status_code == 400
    assert resposta.json()["detail"] == (
        "Apenas livros com status 'Lido' podem ser avaliados."
    )


def test_avaliar_livro_com_nota_invalida_retorna_422(client):
    headers = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    item_id = _adicionar_livro(client, headers, marcar_como_lido=True)

    for nota_invalida in (0.0, 2.3, 5.5, -1.0):
        resposta = client.put(
            f"/biblioteca/{item_id}/avaliacao",
            json={"nota": nota_invalida},
            headers=headers,
        )
        assert resposta.status_code == 422


def test_usuario_nao_pode_avaliar_livro_de_outro_usuario(client):
    headers_ana = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    headers_bruno = _criar_usuario_e_obter_headers(client, "Bruno Lima", "bruno@exemplo.com")
    item_ana = _adicionar_livro(client, headers_ana, marcar_como_lido=True)

    resposta = client.put(
        f"/biblioteca/{item_ana}/avaliacao",
        json={"nota": 4.5},
        headers=headers_bruno,
    )

    assert resposta.status_code == 404
    assert resposta.json()["detail"] == "Livro não encontrado na sua biblioteca."
