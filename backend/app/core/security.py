import hashlib
import hmac
import base64
import json
import time
import secrets
from typing import Optional, Dict, Any
from backend.app.core.config import settings

def hash_password(password: str) -> str:
    """
    Hashes a password securely using PBKDF2-HMAC-SHA256 with a unique random 16-byte salt
    and 100,000 iterations.
    Format stored: pbkdf2_sha256$iterations$salt_hex$hash_hex
    """
    salt = secrets.token_bytes(16)
    iterations = 100000
    derived_key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt,
        iterations
    )
    salt_hex = salt.hex()
    hash_hex = derived_key.hex()
    return f"pbkdf2_sha256${iterations}${salt_hex}${hash_hex}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifies a plain-text password against a stored PBKDF2 hash using constant-time comparison.
    """
    try:
        parts = hashed_password.split('$')
        if len(parts) != 4 or parts[0] != 'pbkdf2_sha256':
            return False
        iterations = int(parts[1])
        salt = bytes.fromhex(parts[2])
        stored_hash = parts[3]
        
        computed_key = hashlib.pbkdf2_hmac(
            'sha256',
            plain_password.encode('utf-8'),
            salt,
            iterations
        )
        return hmac.compare_digest(computed_key.hex(), stored_hash)
    except Exception:
        return False

def _b64_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def _b64_decode(data: str) -> bytes:
    padding = '=' * (4 - (len(data) % 4)) if (len(data) % 4) != 0 else ''
    return base64.urlsafe_b64decode(data + padding)

def create_access_token(payload: Dict[str, Any], expires_delta_seconds: Optional[int] = None) -> str:
    """
    Generates a secure HMAC-SHA256 signed JSON Web Token.
    """
    header = {"alg": "HS256", "typ": "JWT"}
    header_json = json.dumps(header, separators=(',', ':')).encode('utf-8')
    header_b64 = _b64_encode(header_json)

    claims = payload.copy()
    now = int(time.time())
    claims["iat"] = now
    if expires_delta_seconds:
        claims["exp"] = now + expires_delta_seconds
    else:
        claims["exp"] = now + (settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)

    claims_json = json.dumps(claims, separators=(',', ':')).encode('utf-8')
    claims_b64 = _b64_encode(claims_json)

    signing_input = f"{header_b64}.{claims_b64}".encode('utf-8')
    signature = hmac.new(settings.SECRET_KEY.encode('utf-8'), signing_input, hashlib.sha256).digest()
    sig_b64 = _b64_encode(signature)

    return f"{header_b64}.{claims_b64}.{sig_b64}"

def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """
    Validates and decodes an HMAC-SHA256 JWT, checking signature and expiration timestamp.
    """
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        header_b64, claims_b64, sig_b64 = parts

        signing_input = f"{header_b64}.{claims_b64}".encode('utf-8')
        expected_sig = hmac.new(settings.SECRET_KEY.encode('utf-8'), signing_input, hashlib.sha256).digest()
        provided_sig = _b64_decode(sig_b64)

        if not hmac.compare_digest(expected_sig, provided_sig):
            return None

        claims_raw = _b64_decode(claims_b64).decode('utf-8')
        claims = json.loads(claims_raw)

        # Check expiration
        now = int(time.time())
        if "exp" in claims and claims["exp"] < now:
            return None

        return claims
    except Exception:
        return None
