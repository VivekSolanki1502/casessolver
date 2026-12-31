import logging
import re
import sys


class SecretRedactionFilter(logging.Filter):
    """Prevents accidental leakage of secrets, tokens, API keys, and passwords into logs."""

    _PATTERNS = [
        (re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE), r"\1[REDACTED]"),
        (re.compile(r"([?&](?:key|api_key|token|password|secret)=)[^&\s'\"]+", re.IGNORECASE), r"\1[REDACTED]"),
        (re.compile(r"(AIza[0-9A-Za-z\-_]{20,})"), "[REDACTED_API_KEY]"),
        (re.compile(r"((?:password|secret_key|smtp_password|gemini_api_key)\s*[:=]\s*)['\"]?[^\s,'\"]+", re.IGNORECASE), r"\1[REDACTED]"),
    ]

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            msg = record.getMessage()
            redacted = msg
            for pattern, replacement in self._PATTERNS:
                redacted = pattern.sub(replacement, redacted)
            if redacted != msg:
                record.msg = redacted
                record.args = ()
        except Exception:
            pass
        return True


def setup_logging():
    root_logger = logging.getLogger()
    if not root_logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] [%(name)s] %(message)s"))
        handler.addFilter(SecretRedactionFilter())
        root_logger.addHandler(handler)
        root_logger.setLevel(logging.INFO)
    else:
        for handler in root_logger.handlers:
            if not any(isinstance(f, SecretRedactionFilter) for f in handler.filters):
                handler.addFilter(SecretRedactionFilter())

    logger = logging.getLogger("nyayaflow")
    logger.setLevel(logging.INFO)
    return logger


logger = setup_logging()
