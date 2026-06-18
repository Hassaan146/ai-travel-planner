"""Password hashing — stdlib only, no app imports (avoids circular deps).

PBKDF2-HMAC-SHA256 with a per-password salt and 200k iterations. Never plaintext
(security doc §4). bcrypt/argon2 can replace this behind the same two functions.
"""

from __future__ import annotations

import hashlib
import hmac
import os

_ITERATIONS = 200_000
_ALGO = "sha256"


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac(_ALGO, password.encode(), salt, _ITERATIONS)
    return f"pbkdf2_{_ALGO}${_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iterations, salt_hex, digest_hex = stored.split("$")
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
        iterations_int = int(iterations)
    except (ValueError, AttributeError):
        return False
    candidate = hashlib.pbkdf2_hmac(_ALGO, password.encode(), salt, iterations_int)
    return hmac.compare_digest(candidate, expected)
