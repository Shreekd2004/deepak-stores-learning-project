"""Simple load test for the catalogue and order paths (Phase 6).

No external dependencies beyond ``httpx`` (already a backend dependency).

Usage (from the backend directory, with the stack running):

    uv run python ../scripts/load_test.py --base-url http://localhost:8000 --users 10 --duration 30

The test mixes read-heavy catalogue browsing with a small number of order
creations, roughly modelling expected traffic for a neighbourhood shop. It
prints throughput, error rate, and latency percentiles. Run it against
staging or a local stack; do not point it at production without the owner's
consent.
"""

from __future__ import annotations

import argparse
import statistics
import threading
import time
import uuid

import httpx

STOP = threading.Event()
RESULTS: list[tuple[str, float, int]] = []
LOCK = threading.Lock()


def record(name: str, elapsed: float, status: int) -> None:
    with LOCK:
        RESULTS.append((name, elapsed, status))


def browse_catalogue(client: httpx.Client, base_url: str) -> None:
    for path in (
        "/api/v1/categories",
        "/api/v1/products?page=1&page_size=12",
        "/api/v1/products?search=pen",
    ):
        start = time.perf_counter()
        try:
            resp = client.get(f"{base_url}{path}", timeout=10)
            record(path, time.perf_counter() - start, resp.status_code)
        except httpx.HTTPError:
            record(path, time.perf_counter() - start, 0)


def create_order(client: httpx.Client, base_url: str) -> None:
    # Register a throwaway user, then create a small order for the first
    # available product. Order creation is the critical integrity path.
    email = f"loadtest-{uuid.uuid4().hex[:12]}@example.com"
    start = time.perf_counter()
    try:
        resp = client.post(
            f"{base_url}/api/v1/auth/register",
            json={"full_name": "Load Test", "email": email, "password": "loadtest-pass-123"},
            timeout=10,
        )
        record("register", time.perf_counter() - start, resp.status_code)
        if resp.status_code >= 400:
            return
        token = resp.json().get("access_token")
        headers = {"Authorization": f"Bearer {token}"}

        start = time.perf_counter()
        resp = client.get(f"{base_url}/api/v1/products?page=1&page_size=1", timeout=10)
        record("products-for-order", time.perf_counter() - start, resp.status_code)
        items = resp.json().get("items") or resp.json().get("products") or []
        if not items:
            return
        product_id = items[0]["id"] if isinstance(items[0], dict) else None
        if product_id is None:
            return

        start = time.perf_counter()
        resp = client.post(
            f"{base_url}/api/v1/orders",
            json={"items": [{"product_id": product_id, "quantity": 1}]},
            headers=headers,
            timeout=10,
        )
        record("create-order", time.perf_counter() - start, resp.status_code)
    except httpx.HTTPError:
        record("order-flow", time.perf_counter() - start, 0)


def worker(base_url: str, duration: float, order_ratio: float) -> None:
    del duration  # threads stop when STOP is set after the test duration
    with httpx.Client() as client:
        while not STOP.is_set():
            if order_ratio > 0 and (int(time.time() * 10) % int(100 / order_ratio) == 0):
                create_order(client, base_url)
            else:
                browse_catalogue(client, base_url)
            STOP.wait(timeout=0.1)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--users", type=int, default=10, help="concurrent clients")
    parser.add_argument("--duration", type=float, default=30, help="seconds")
    parser.add_argument(
        "--order-ratio",
        type=float,
        default=5.0,
        help="percent of iterations that create an order (default 5%%)",
    )
    args = parser.parse_args()

    threads = [
        threading.Thread(target=worker, args=(args.base_url, args.duration, args.order_ratio))
        for _ in range(args.users)
    ]
    for t in threads:
        t.start()
    time.sleep(args.duration)
    STOP.set()
    for t in threads:
        t.join()

    total = len(RESULTS)
    errors = sum(1 for _, _, status in RESULTS if status == 0 or status >= 400)
    latencies = sorted(elapsed for _, elapsed, _ in RESULTS)

    def pct(p: float) -> float:
        return latencies[min(int(len(latencies) * p), len(latencies) - 1)] if latencies else 0.0

    print(f"\nRequests:   {total}")
    print(f"Errors:     {errors} ({(errors / total * 100) if total else 0:.1f}%)")
    print(f"Throughput: {total / args.duration:.1f} req/s")
    if latencies:
        print(f"Latency:    mean {statistics.mean(latencies) * 1000:.0f}ms  "
              f"p50 {pct(0.5) * 1000:.0f}ms  p95 {pct(0.95) * 1000:.0f}ms  "
              f"p99 {pct(0.99) * 1000:.0f}ms")

    by_endpoint: dict[str, list[float]] = {}
    for name, elapsed, _ in RESULTS:
        by_endpoint.setdefault(name, []).append(elapsed)
    print("\nBy endpoint:")
    for name, values in sorted(by_endpoint.items()):
        print(f"  {name:32s} n={len(values):4d}  mean={statistics.mean(values) * 1000:6.0f}ms")

    if args.duration >= 10 and total and errors / total > 0.01:
        print("\nFAIL: error rate above 1%")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
