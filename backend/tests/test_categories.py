def test_list_categories(client):
    response = client.get("/api/v1/categories")

    assert response.status_code == 200

    data = response.json()

    assert len(data) >= 1
    assert data[0]["name"] == "Test Category"


def test_get_category(client):
    # Get the category created by the test fixture.
    list_response = client.get("/api/v1/categories")

    assert list_response.status_code == 200

    categories = list_response.json()
    category_id = categories[0]["id"]

    response = client.get(
        f"/api/v1/categories/{category_id}",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["name"] == "Test Category"
    assert data["slug"] == "test-category"


def test_get_category_not_found(client):
    response = client.get("/api/v1/categories/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Category not found"


def test_create_category_as_admin(admin_client):
    response = admin_client.post(
        "/api/v1/categories",
        json={
            "name": "Stationery",
            "slug": "stationery",
            "description": "Stationery products",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Stationery"
    assert data["slug"] == "stationery"
    assert data["description"] == "Stationery products"
    assert data["is_active"] is True


def test_create_category_as_customer(customer_client):
    response = customer_client.post(
        "/api/v1/categories",
        json={
            "name": "Food",
            "slug": "food",
            "description": "Food products",
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_create_category_duplicate_slug(admin_client):
    response = admin_client.post(
        "/api/v1/categories",
        json={
            "name": "Duplicate Category",
            "slug": "test-category",
            "description": "Duplicate slug test",
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Category slug already exists"


def test_update_category_as_admin(admin_client, client):
    # Find the fixture category instead of assuming its ID.
    list_response = client.get("/api/v1/categories")

    assert list_response.status_code == 200

    categories = list_response.json()
    category_id = categories[0]["id"]

    response = admin_client.patch(
        f"/api/v1/categories/{category_id}",
        json={
            "name": "Updated Category",
            "description": "Updated description",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["name"] == "Updated Category"
    assert data["description"] == "Updated description"


def test_update_category_duplicate_slug(admin_client):
    # Create another category first.
    create_response = admin_client.post(
        "/api/v1/categories",
        json={
            "name": "Another Category",
            "slug": "another-category",
            "description": "Another category",
        },
    )

    assert create_response.status_code == 201

    category_id = create_response.json()["id"]

    response = admin_client.patch(
        f"/api/v1/categories/{category_id}",
        json={
            "slug": "test-category",
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Category slug already exists"


def test_update_category_as_customer(customer_client, client):
    list_response = client.get("/api/v1/categories")

    assert list_response.status_code == 200

    categories = list_response.json()
    category_id = categories[0]["id"]

    response = customer_client.patch(
        f"/api/v1/categories/{category_id}",
        json={
            "name": "Customer Update",
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_delete_category_as_admin(admin_client, client):
    # Create a category specifically for deletion.
    create_response = admin_client.post(
        "/api/v1/categories",
        json={
            "name": "Delete Me",
            "slug": "delete-me",
            "description": "Category to delete",
        },
    )

    assert create_response.status_code == 201

    category_id = create_response.json()["id"]

    response = admin_client.delete(
        f"/api/v1/categories/{category_id}",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["is_active"] is False

    # Deleted category should no longer be accessible.
    get_response = client.get(
        f"/api/v1/categories/{category_id}",
    )

    assert get_response.status_code == 404


def test_delete_category_as_customer(customer_client, client):
    list_response = client.get("/api/v1/categories")

    assert list_response.status_code == 200

    categories = list_response.json()
    category_id = categories[0]["id"]

    response = customer_client.delete(
        f"/api/v1/categories/{category_id}",
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"
