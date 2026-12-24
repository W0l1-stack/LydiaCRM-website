import hashlib
import hmac
import os
import time


def is_genuine(raw_body: bytes, timestamp: str, signature: str) -> bool:
    if not timestamp.isdigit() or abs(time.time() - int(timestamp)) > 300:
        return False
    secret = os.environ["LYDIA_SIGNING_SECRET"].encode()
    digest = hmac.new(secret, timestamp.encode() + b"." + raw_body, hashlib.sha256)
    return hmac.compare_digest(("sha256=" + digest.hexdigest()).encode(), signature.encode())
