#!/usr/bin/env python3
"""Actualizador automático de precios y enlaces directos por ISBN-13.

Consulta:
- API pública de Mercado Libre (price, currency_id, permalink)
- Web scraping limpio de Buscalibre (precio y URL directa del producto /p/)
- Amazon PA-API 5.0 (firmado AWS Signature v4 mediante variables de entorno)
"""

from __future__ import annotations

import datetime
import hashlib
import hmac
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent
PUBLIC_MANGAS_PATH = ROOT_DIR / "public" / "mangas.json"
FALLBACK_MANGAS_PATH = ROOT_DIR / "mangas.json"

ML_SITE = os.environ.get("ML_SITE", "MLM").strip() or "MLM"
BUSCALIBRE_BASE_URL = (
    os.environ.get("BUSCALIBRE_BASE_URL", "https://www.buscalibre.com.mx")
    .strip()
    .rstrip("/")
)

AMAZON_ACCESS_KEY = os.environ.get("AMAZON_ACCESS_KEY", "").strip()
AMAZON_SECRET_KEY = os.environ.get("AMAZON_SECRET_KEY", "").strip()
AMAZON_PARTNER_TAG = os.environ.get("AMAZON_PARTNER_TAG", "").strip()
AMAZON_HOST = os.environ.get("AMAZON_HOST", "webservices.amazon.com.mx").strip()
AMAZON_REGION = os.environ.get("AMAZON_REGION", "us-east-1").strip()

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "es-ES,es;q=0.9",
}


def resolve_mangas_path() -> Path:
    if PUBLIC_MANGAS_PATH.exists():
        return PUBLIC_MANGAS_PATH
    return FALLBACK_MANGAS_PATH


def fetch_mercadolibre_by_isbn(isbn: str) -> dict[str, Any] | None:
    url = (
        f"https://api.mercadolibre.com/sites/{urllib.parse.quote(ML_SITE)}"
        f"/search?q={urllib.parse.quote(isbn)}&limit=5"
    )
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "TenkaiVaultUpdater/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        print(f"[MercadoLibre] Error ISBN {isbn}: {exc}")
        return None

    results = data.get("results") or []
    candidates = [
        item
        for item in results
        if isinstance(item, dict)
        and isinstance(item.get("price"), (int, float))
        and item.get("permalink")
        and "/listado." not in str(item.get("permalink"))
    ]
    if not candidates:
        return None

    new_items = [item for item in candidates if item.get("condition") == "new"]
    pool = new_items if new_items else candidates
    pool.sort(key=lambda x: float(x["price"]))
    best = pool[0]

    return {
        "precio": float(best["price"]),
        "moneda": best.get("currency_id") or "MXN",
        "url": str(best["permalink"]),
        "disponible": True,
    }


def _extract_buscalibre_price(html: str, default_currency: str) -> tuple[float | None, str]:
    currency = default_currency

    ld_blocks = re.findall(
        r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
        html,
        flags=re.IGNORECASE | re.DOTALL,
    )
    for block in ld_blocks:
        try:
            parsed = json.loads(block.strip())
        except json.JSONDecodeError:
            continue
        nodes = parsed if isinstance(parsed, list) else [parsed]
        for node in nodes:
            if not isinstance(node, dict):
                continue
            if node.get("@type") == "Product" and node.get("offers"):
                offers = node["offers"]
                offer = offers[0] if isinstance(offers, list) and offers else offers
                if isinstance(offer, dict) and offer.get("price") is not None:
                    try:
                        val = float(str(offer["price"]).replace(",", ""))
                        if val > 0:
                            if offer.get("priceCurrency"):
                                currency = str(offer["priceCurrency"])
                            return val, currency
                    except ValueError:
                        pass

    price_meta = re.search(
        r'property=["\']product:price:amount["\']\s+content=["\']([\d.,]+)["\']',
        html,
        flags=re.IGNORECASE,
    )
    curr_meta = re.search(
        r'property=["\']product:price:currency["\']\s+content=["\']([A-Z]{3})["\']',
        html,
        flags=re.IGNORECASE,
    )
    if curr_meta:
        currency = curr_meta.group(1)
    if price_meta:
        try:
            val = float(price_meta.group(1).replace(",", ""))
            if val > 0:
                return val, currency
        except ValueError:
            pass

    return None, currency


def fetch_buscalibre_by_isbn(isbn: str) -> dict[str, Any] | None:
    search_url = f"{BUSCALIBRE_BASE_URL}/libros/search?q={urllib.parse.quote(isbn)}"
    req = urllib.request.Request(
        search_url,
        headers={**DEFAULT_HEADERS, "Accept": "text/html,application/xhtml+xml"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            final_url = resp.geturl()
            html = resp.read().decode("utf-8", errors="ignore")
    except Exception as exc:
        print(f"[Buscalibre] Error ISBN {isbn}: {exc}")
        return None

    product_url: str | None = None
    if final_url and re.search(r"/p/\d+", final_url):
        product_url = final_url

    if not product_url:
        match = re.search(
            r'href=["\'](https?://[^"\']*buscalibre[^"\']*/libro-[^"\']+/p/\d+[^"\']*|/libro-[^"\']+/p/\d+[^"\']*)["\']',
            html,
            flags=re.IGNORECASE,
        )
        if match:
            href = match.group(1)
            product_url = href if href.startswith("http") else f"{BUSCALIBRE_BASE_URL}{href}"

    if not product_url:
        return None

    detail_html = html
    if not final_url or not re.search(r"/p/\d+", final_url):
        try:
            detail_req = urllib.request.Request(
                product_url,
                headers={**DEFAULT_HEADERS, "Accept": "text/html,application/xhtml+xml"},
            )
            with urllib.request.urlopen(detail_req, timeout=20) as detail_resp:
                detail_html = detail_resp.read().decode("utf-8", errors="ignore")
        except Exception:
            pass

    default_curr = "EUR" if BUSCALIBRE_BASE_URL.endswith(".es") else "MXN"
    price, currency = _extract_buscalibre_price(detail_html, default_curr)

    return {
        "precio": price,
        "moneda": currency,
        "url": product_url,
        "disponible": price is not None and price > 0,
    }


def _sign(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()


def _get_signature_key(secret_key: str, date_stamp: str, region: str, service: str) -> bytes:
    k_date = _sign(("AWS4" + secret_key).encode("utf-8"), date_stamp)
    k_region = _sign(k_date, region)
    k_service = _sign(k_region, service)
    return _sign(k_service, "aws4_request")


def fetch_amazon_by_isbn(isbn: str) -> dict[str, Any] | None:
    if not (AMAZON_ACCESS_KEY and AMAZON_SECRET_KEY and AMAZON_PARTNER_TAG):
        return None

    endpoint_path = "/paapi5/searchitems"
    service = "ProductAdvertisingAPI"
    target = "com.amazon.paapi5.v1.ProductAdvertisingAPIv1.SearchItems"

    payload_obj = {
        "Keywords": isbn,
        "SearchIndex": "Books",
        "ItemCount": 3,
        "PartnerTag": AMAZON_PARTNER_TAG,
        "PartnerType": "Associates",
        "Resources": ["Offers.Listings.Price", "ItemInfo.Title"],
    }
    payload = json.dumps(payload_obj, separators=(",", ":"))

    now = datetime.datetime.now(datetime.timezone.utc)
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date_stamp = now.strftime("%Y%m%d")

    canonical_headers = (
        f"content-encoding:amz-1.0\n"
        f"content-type:application/json; charset=utf-8\n"
        f"host:{AMAZON_HOST}\n"
        f"x-amz-date:{amz_date}\n"
        f"x-amz-target:{target}\n"
    )
    signed_headers = "content-encoding;content-type;host;x-amz-date;x-amz-target"
    payload_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()

    canonical_request = "\n".join(
        ["POST", endpoint_path, "", canonical_headers, signed_headers, payload_hash]
    )

    credential_scope = f"{date_stamp}/{AMAZON_REGION}/{service}/aws4_request"
    string_to_sign = "\n".join(
        [
            "AWS4-HMAC-SHA256",
            amz_date,
            credential_scope,
            hashlib.sha256(canonical_request.encode("utf-8")).hexdigest(),
        ]
    )

    signing_key = _get_signature_key(AMAZON_SECRET_KEY, date_stamp, AMAZON_REGION, service)
    signature = hmac.new(
        signing_key, string_to_sign.encode("utf-8"), hashlib.sha256
    ).hexdigest()

    authorization = (
        f"AWS4-HMAC-SHA256 Credential={AMAZON_ACCESS_KEY}/{credential_scope}, "
        f"SignedHeaders={signed_headers}, Signature={signature}"
    )

    req = urllib.request.Request(
        f"https://{AMAZON_HOST}{endpoint_path}",
        data=payload.encode("utf-8"),
        method="POST",
        headers={
            "Content-Encoding": "amz-1.0",
            "Content-Type": "application/json; charset=utf-8",
            "Host": AMAZON_HOST,
            "X-Amz-Date": amz_date,
            "X-Amz-Target": target,
            "Authorization": authorization,
        },
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        print(f"[Amazon PA-API] HTTP {exc.code} ISBN {isbn}")
        return None
    except Exception as exc:
        print(f"[Amazon PA-API] Error ISBN {isbn}: {exc}")
        return None

    items = (data.get("SearchResult") or {}).get("Items") or []
    if not items:
        return None

    item = items[0]
    detail_url = item.get("DetailPageURL")
    if not detail_url:
        return None

    listings = ((item.get("Offers") or {}).get("Listings")) or []
    price_info = (listings[0].get("Price") or {}) if listings else {}
    amount = price_info.get("Amount")
    currency = price_info.get("Currency") or "MXN"

    return {
        "precio": float(amount) if isinstance(amount, (int, float)) else None,
        "moneda": str(currency),
        "url": str(detail_url),
        "disponible": isinstance(amount, (int, float)),
    }


def main() -> None:
    mangas_path = resolve_mangas_path()
    db = json.loads(mangas_path.read_text(encoding="utf-8"))
    mangas: dict[str, Any] = db.get("mangas") or {}

    print(f"Actualizando {len(mangas)} ISBN(s) en {mangas_path}...")
    any_updated = False
    for isbn, entry in mangas.items():
        tiendas = entry.setdefault("tiendas", {})

        ml = fetch_mercadolibre_by_isbn(isbn)
        if ml:
            tiendas["mercadolibre"] = ml
            any_updated = True

        bl = fetch_buscalibre_by_isbn(isbn)
        if bl:
            tiendas["buscalibre"] = bl
            any_updated = True

        amz = fetch_amazon_by_isbn(isbn)
        if amz:
            tiendas["amazon"] = amz
            any_updated = True

        print(f"OK {isbn} ({entry.get('titulo', 'Manga')})")
        time.sleep(0.6)

    if any_updated:
        db["updatedAt"] = (
            datetime.datetime.now(datetime.timezone.utc)
            .isoformat()
            .replace("+00:00", "Z")
        )
        mangas_path.write_text(
            json.dumps(db, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
        print("Actualización completada con nuevos datos.")
    else:
        print("Sin datos nuevos en esta ejecución; mangas.json no fue modificado.")


if __name__ == "__main__":
    main()
