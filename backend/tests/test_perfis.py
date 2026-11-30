def _criar_usuario_e_obter_dados(client, nome: str, email: str) -> tuple[int, dict]:
    cadastro = client.post(
        "/usuarios/cadastro",
        json={"nome": nome, "email": email, "senha": "SenhaSegura123"},
    ).json()

    login = client.post(
        "/usuarios/login",
        json={"email": email, "senha": "SenhaSegura123"},
    ).json()

    return cadastro["id"], {"Authorization": f"Bearer {login['access_token']}"}


def _adicionar_livro_e_avaliar(
    client,
    headers: dict,
    google_books_id: str,
    titulo: str,
    status: str = "QUERO_LER",
    nota: float | None = None,
    resenha: str | None = None,
) -> dict:
    item = client.post(
        "/biblioteca",
        json={
            "google_books_id": google_books_id,
            "titulo": titulo,
            "autores": ["Autor Exemplo"],
        },
        headers=headers,
    ).json()

    if status != "QUERO_LER":
        item = client.patch(
            f"/biblioteca/{item['id']}/status",
            json={"status": status},
            headers=headers,
        ).json()

    if nota is not None:
        client.put(
            f"/biblioteca/{item['id']}/avaliacao",
            json={"nota": nota},
            headers=headers,
        )

    if resenha is not None:
        client.post(
            f"/resenhas/biblioteca/{item['id']}",
            json={"texto": resenha, "contem_spoiler": False},
            headers=headers,
        )

    return item


def test_buscar_leitores_sem_autenticacao_e_sem_vazar_email(client):
    ana_id, headers_ana = _criar_usuario_e_obter_dados(
        client, "Ana Silva", "ana@exemplo.com"
    )
    _criar_usuario_e_obter_dados(client, "Bruno Costa", "bruno@exemplo.com")

    _adicionar_livro_e_avaliar(
        client,
        headers_ana,
        "gb_1",
        "Duna",
        status="LIDO",
        nota=5.0,
        resenha="Uma obra-prima da ficção científica moderna.",
    )

    todos = client.get("/perfis")
    assert todos.status_code == 200
    assert len(todos.json()) == 2
    for leitor in todos.json():
        assert "email" not in leitor
        assert "senha_hash" not in leitor

    busca_ana = client.get("/perfis", params={"termo": "ana"})
    assert busca_ana.status_code == 200
    lista = busca_ana.json()
    assert len(lista) == 1
    assert lista[0]["id"] == ana_id
    assert lista[0]["nome"] == "Ana Silva"
    assert lista[0]["total_livros"] == 1
    assert lista[0]["total_lidos"] == 1
    assert lista[0]["total_resenhas"] == 1


def test_obter_perfil_publico_completo_e_404_inexistente(client):
    ana_id, headers_ana = _criar_usuario_e_obter_dados(
        client, "Ana Silva", "ana@exemplo.com"
    )

    _adicionar_livro_e_avaliar(
        client, headers_ana, "gb_1", "Duna", status="LIDO", nota=5.0,
        resenha="Excelente construção de universo e personagens.",
    )
    _adicionar_livro_e_avaliar(
        client, headers_ana, "gb_2", "Fundação", status="LIDO", nota=4.0
    )
    _adicionar_livro_e_avaliar(
        client, headers_ana, "gb_3", "O Hobbit", status="LENDO"
    )

    resposta = client.get(f"/perfis/{ana_id}")
    assert resposta.status_code == 200
    perfil = resposta.json()

    assert perfil["id"] == ana_id
    assert perfil["nome"] == "Ana Silva"
    assert "email" not in perfil
    assert "senha_hash" not in perfil

    assert perfil["estatisticas"]["total_livros"] == 3
    assert perfil["estatisticas"]["total_lidos"] == 2
    assert perfil["estatisticas"]["total_lendo"] == 1
    assert perfil["estatisticas"]["total_resenhas"] == 1
    assert perfil["estatisticas"]["media_notas"] == 4.5

    assert [item["livro"]["titulo"] for item in perfil["destaques"]] == [
        "Duna",
        "Fundação",
    ]
    assert len(perfil["biblioteca"]) == 3
    assert len(perfil["resenhas_recentes"]) == 1

    inexistente = client.get("/perfis/9999")
    assert inexistente.status_code == 404
    assert inexistente.json()["detail"] == "Usuário não encontrado."
