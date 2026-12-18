"""Measure bounded GET /health requests against a loopback demo server."""

from __future__ import annotations

import argparse
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from math import ceil
from time import perf_counter
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def benchmark(base_url: str, samples: int, concurrency: int) -> dict:
    target = urlsplit(base_url)
    if (
        target.scheme != "http"
        or target.hostname != "127.0.0.1"
        or not target.port
        or target.path not in {"", "/"}
        or target.username
        or target.password
        or target.query
        or target.fragment
    ):
        raise ValueError("Use the loopback mock API URL with an explicit port.")
    if not 1 <= samples <= 1000 or not 1 <= concurrency <= 20:
        raise ValueError("Use 1–1000 samples and 1–20 workers.")

    def request(_: int) -> tuple[str, float]:
        start = perf_counter()
        try:
            with build_opener(NoRedirects()).open(
                Request(base_url.rstrip("/") + "/health"), timeout=5
            ) as response:
                response.read(4096)
                status = str(response.status)
        except HTTPError as error:
            status = str(error.code)
            error.close()
        except (URLError, TimeoutError):
            status = "network_error"
        return status, (perf_counter() - start) * 1000

    start = perf_counter()
    with ThreadPoolExecutor(max_workers=concurrency) as pool:
        results = list(pool.map(request, range(samples)))
    elapsed = perf_counter() - start
    durations = sorted(duration for _, duration in results)
    return {
        "samples": samples,
        "concurrency": concurrency,
        "statuses": dict(Counter(status for status, _ in results)),
        "p50Ms": round(durations[ceil(samples * 0.50) - 1], 2),
        "p95Ms": round(durations[ceil(samples * 0.95) - 1], 2),
        "requestsPerSecond": round(samples / elapsed, 2),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--samples", type=int, default=100)
    parser.add_argument("--concurrency", type=int, default=4)
    args = parser.parse_args()
    result = benchmark(args.base_url, args.samples, args.concurrency)
    print(json.dumps(result, indent=2))
    raise SystemExit(int(result["statuses"] != {"200": args.samples}))
