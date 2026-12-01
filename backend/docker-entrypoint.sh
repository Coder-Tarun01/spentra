#!/bin/sh
# ---------------------------------------------------------------------------
# Spentra API entrypoint.
#
# Waits for the PostgreSQL server described by $DATABASE_URL before handing over
# to the container command. `docker compose` already gates startup on the
# database healthcheck, but this also covers plain `docker run`, database
# restarts and slow first-time volume initialisation.
#
#   WAIT_FOR_DB=false      skip the wait entirely
#   DB_WAIT_TIMEOUT=60     seconds to wait before giving up
# ---------------------------------------------------------------------------
set -eu

if [ -n "${DATABASE_URL:-}" ] && [ "${WAIT_FOR_DB:-true}" != "false" ]; then
    python - <<'PY'
import os
import sys
import time

from sqlalchemy import create_engine, text

url = os.environ.get("DATABASE_URL", "")
timeout = int(os.environ.get("DB_WAIT_TIMEOUT", "60"))
deadline = time.time() + timeout

while True:
    try:
        engine = create_engine(url, pool_pre_ping=True)
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        engine.dispose()
        print("[entrypoint] database is ready", flush=True)
        break
    except Exception as exc:  # noqa: BLE001 - any driver/connection error is retryable
        if time.time() >= deadline:
            print(
                f"[entrypoint] database not reachable after {timeout}s: {exc}",
                file=sys.stderr,
                flush=True,
            )
            sys.exit(1)
        print(f"[entrypoint] waiting for database ({exc.__class__.__name__})...", flush=True)
        time.sleep(2)
PY
fi

exec "$@"
