from app.models.service import Service


def create_service(db_session, *, flow_type: str, slug: str):
    service = Service(
        name=slug,
        slug=slug,
        flow_type=flow_type,
        description="Test service",
        instructions="Test instructions",
        starting_price=100,
        is_active=True,
    )

    db_session.add(service)
    db_session.flush()

    return service


def base_payload(service_id: int, **service_details):
    payload = {
        "service_id": service_id,
        "customer_name": "Test Customer",
        "phone": "9876543210",
        "requirements": "See attached details.",
    }

    if service_details:
        payload["service_details"] = service_details

    return payload


# --- Printing -----------------------------------------------------------


def test_valid_printing_request(client, db_session):
    service = create_service(db_session, flow_type="printing", slug="printing-v")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            document_type="assignment",
            paper_size="A4",
            colour_mode="black_and_white",
            sides="double",
            copies=5,
            finishing="stapled",
        ),
    )

    assert response.status_code == 201
    assert response.json()["service_details"]["copies"] == 5


def test_printing_request_missing_fields_rejected(client, db_session):
    service = create_service(db_session, flow_type="printing", slug="printing-invalid")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(service.id, paper_size="A4"),
    )

    assert response.status_code == 400


def test_printing_request_missing_details_entirely_rejected(client, db_session):
    service = create_service(db_session, flow_type="printing", slug="printing-none")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(service.id),
    )

    assert response.status_code == 400
    assert "service_details is required" in response.json()["detail"]


# --- Binding --------------------------------------------------------------


def test_valid_binding_request(client, db_session):
    service = create_service(db_session, flow_type="binding", slug="binding-v")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            binding_type="spiral",
            page_count=120,
            copies=2,
            cover_preference="matte",
        ),
    )

    assert response.status_code == 201


def test_binding_request_invalid_page_count_rejected(client, db_session):
    service = create_service(db_session, flow_type="binding", slug="binding-invalid")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            binding_type="spiral",
            page_count=0,
            copies=2,
            cover_preference="matte",
        ),
    )

    assert response.status_code == 400


# --- Photocopying -----------------------------------------------------------


def test_valid_photocopying_request(client, db_session):
    service = create_service(db_session, flow_type="photocopying", slug="photocopy-v")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            paper_size="A4",
            colour_mode="colour",
            sides="single",
            copies=3,
            originals_brought_to_shop=True,
        ),
    )

    assert response.status_code == 201


def test_photocopying_request_wrong_type_rejected(client, db_session):
    service = create_service(
        db_session, flow_type="photocopying", slug="photocopy-invalid"
    )

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            paper_size="A4",
            colour_mode="colour",
            sides="single",
            copies=3,
            originals_brought_to_shop="yes",  # not a bool
        ),
    )

    assert response.status_code == 400


# --- T-shirt ----------------------------------------------------------------


def test_valid_tshirt_request(client, db_session):
    service = create_service(db_session, flow_type="tshirt", slug="tshirt-v")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            shirt_colour="black",
            size="L",
            quantity=10,
            print_placement="front",
        ),
    )

    assert response.status_code == 201


def test_tshirt_request_invalid_quantity_rejected(client, db_session):
    service = create_service(db_session, flow_type="tshirt", slug="tshirt-invalid")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(
            service.id,
            shirt_colour="black",
            size="L",
            quantity=-1,
            print_placement="front",
        ),
    )

    assert response.status_code == 400


# --- Backwards compatibility with the existing "quote" flow_type ------------


def test_generic_quote_flow_does_not_require_service_details(client, db_session):
    service = create_service(db_session, flow_type="quote", slug="quote-flow")

    response = client.post(
        "/api/v1/services/requests",
        json=base_payload(service.id),
    )

    assert response.status_code == 201
    assert response.json()["service_details"] is None
