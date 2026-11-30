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


def _adicionar_livro(
    client,
    headers: dict,
    google_books_id: str = "gb_duna",
    titulo: str = "Duna",
    marcar_como_lido: bool = False,
) -> dict:
    criado = client.post(
        "/biblioteca",
        json={
            "google_books_id": google_books_id,
            "titulo": titulo,
            "autores": ["Frank Herbert"],
            "capa": "https://exemplo.com/duna.jpg",
        },
        headers=headers,
    ).json()

    if marcar_como_lido:
        criado = client.patch(
            f"/biblioteca/{criado['id']}/status",
            json={"status": "LIDO"},
            headers=headers,
        ).json()

    return criado


def test_resenhas_privadas_exigem_autenticacao(client):
    resp_post = client.post(
        "/resenhas/biblioteca/1",
        json={"texto": "Uma resenha válida com mais de dez caracteres."},
    )
    resp_minhas = client.get("/resenhas/minhas")

    assert resp_post.status_code in (401, 403)
    assert resp_minhas.status_code in (401, 403)


def test_criar_listar_editar_e_excluir_resenha_com_sucesso(client):
    headers = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    item = _adicionar_livro(client, headers, marcar_como_lido=True)

    client.put(
        f"/biblioteca/{item['id']}/avaliacao",
        json={"nota": 4.5},
        headers=headers,
    )

    criada = client.post(
        f"/resenhas/biblioteca/{item['id']}",
        json={
            "texto": "Um clássico da ficção científica com política e ecologia impecáveis.",
            "contem_spoiler": False,
        },
        headers=headers,
    )

    assert criada.status_code == 201
    dados = criada.json()
    assert dados["livro_titulo"] == "Duna"
    assert dados["autor_usuario_nome"] == "Ana Silva"
    assert dados["nota"] == 4.5
    assert dados["contem_spoiler"] is False

    minhas = client.get("/resenhas/minhas", headers=headers)
    assert minhas.status_code == 200
    assert len(minhas.json()) == 1

    do_item = client.get(f"/resenhas/biblioteca/{item['id']}", headers=headers)
    assert do_item.status_code == 200
    assert len(do_item.json()) == 1

    publicas = client.get(f"/resenhas/livro/{item['livro']['id']}")
    assert publicas.status_code == 200
    assert len(publicas.json()) == 1
    assert publicas.json()[0]["autor_usuario_nome"] == "Ana Silva"

    editada = client.put(
        f"/resenhas/{dados['id']}",
        json={
            "texto": "Relendo percebi ainda mais camadas sobre poder e ecologia.",
            "contem_spoiler": True,
        },
        headers=headers,
    )
    assert editada.status_code == 200
    assert editada.json()["contem_spoiler"] is True
    assert "camadas" in editada.json()["texto"]

    exclusao = client.delete(f"/resenhas/{dados['id']}", headers=headers)
    assert exclusao.status_code == 204

    assert client.get("/resenhas/minhas", headers=headers).json() == []


def test_criar_resenha_em_livro_nao_lido_retorna_400(client):
    headers = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    item = _adicionar_livro(client, headers, marcar_como_lido=False)

    resposta = client.post(
        f"/resenhas/biblioteca/{item['id']}",
        json={"texto": "Tentando escrever resenha antes de marcar como lido."},
        headers=headers,
    )

    assert resposta.status_code == 400
    assert resposta.json()["detail"] == (
        "Apenas livros com status 'Lido' podem receber resenhas."
    )


def test_criar_resenha_com_texto_curto_retorna_422(client):
    headers = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    item = _adicionar_livro(client, headers, marcar_como_lido=True)

    resposta = client.post(
        f"/resenhas/biblioteca/{item['id']}",
        json={"texto": "Curto"},
        headers=headers,
    )

    assert resposta.status_code == 422


def test_outro_usuario_nao_pode_editar_ou_excluir_resenha(client):
    headers_ana = _criar_usuario_e_obter_headers(client, "Ana Silva", "ana@exemplo.com")
    headers_bruno = _criar_usuario_e_obter_headers(client, "Bruno Lima", "bruno@exemplo.com")

    item_ana = _adicionar_livro(client, headers_ana, marcar_como_lido=True)
    resenha = client.post(
        f"/resenhas/biblioteca/{item_ana['id']}",
        json={"texto": "Resenha original escrita pela Ana Silva."},
        headers=headers_ana,
    ).json()

    resp_edit = client.put(
        f"/resenhas/{resenha['id']}",
        json={"texto": "Bruno tentando alterar a resenha da Ana."},
        headers=headers_bruno,
    )
    resp_del = client.delete(f"/resenhas/{resenha['id']}", headers=headers_bruno)

    assert resp_edit.status_code == 404
    assert resp_del.status_code == 404
