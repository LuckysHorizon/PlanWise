import httpx
import base64
from fastapi import HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from config import get_settings
from jose import jwt, JWTError, ExpiredSignatureError
from functools import lru_cache

settings = get_settings()
security = HTTPBearer(auto_error=False)


def _derive_jwks_url() -> str:
    """Derive Clerk JWKS URL from publishable key (pk_test_<base64> or pk_live_<base64>)."""
    try:
        parts = settings.CLERK_PUBLISHABLE_KEY.split("_")
        b64 = parts[2]
        b64 += "=" * (4 - len(b64) % 4)
        frontend_api = base64.b64decode(b64).decode("utf-8").rstrip("$")
        return f"https://{frontend_api}/.well-known/jwks.json"
    except Exception:
        # Fallback to generic Clerk JWKS endpoint (requires Authorization header)
        return "https://api.clerk.com/v1/jwks"


JWKS_URL = _derive_jwks_url()


@lru_cache(maxsize=1)
def _fetch_jwks() -> list:
    """Fetch and cache Clerk JWKS public keys synchronously at startup."""
    try:
        response = httpx.get(JWKS_URL, timeout=10)
        return response.json().get("keys", [])
    except Exception:
        return []


def _refresh_jwks() -> list:
    """Force refresh JWKS cache."""
    _fetch_jwks.cache_clear()
    return _fetch_jwks()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(security),
) -> dict:
    """Verify Clerk JWT using JWKS (local verification) with API fallback."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Authorization header missing")

    token = credentials.credentials

    # --- Path 1: Local JWKS verification (fast, no Clerk API call per request) ---
    keys = _fetch_jwks()
    if keys:
        for key_data in keys:
            try:
                payload = jwt.decode(
                    token,
                    key_data,
                    algorithms=["RS256"],
                    options={"verify_aud": False},
                )
                return _build_user(payload)
            except ExpiredSignatureError:
                raise HTTPException(status_code=401, detail="Token has expired. Please sign in again.")
            except JWTError:
                continue  # try next key

        # Keys didn't work — refresh once and retry
        keys = _refresh_jwks()
        for key_data in keys:
            try:
                payload = jwt.decode(
                    token, key_data, algorithms=["RS256"],
                    options={"verify_aud": False},
                )
                return _build_user(payload)
            except (JWTError, ExpiredSignatureError):
                continue

    # --- Path 2: Clerk API fallback ---
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                "https://api.clerk.com/v1/tokens/verify",
                headers={
                    "Authorization": f"Bearer {settings.CLERK_SECRET_KEY}",
                    "Content-Type": "application/json",
                },
                json={"token": token},
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid or expired token")
            return _build_user(resp.json())
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")


def _build_user(payload: dict) -> dict:
    """Extract standardized user dict from JWT payload."""
    user_id = payload.get("sub") or payload.get("user_id") or payload.get("userId")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token: missing user ID")
    return {
        "clerk_user_id": user_id,
        "email": payload.get("email", ""),
        "name": f"{payload.get('first_name', '')} {payload.get('last_name', '')}".strip(),
        "session_id": payload.get("sid", ""),
    }
