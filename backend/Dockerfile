# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Spentra API - FastAPI + SQLAlchemy 2 + PostgreSQL (psycopg2)
#
#   runtime image : docker build -t spentra-api ./backend
#   test image    : docker build --target test -t spentra-api:test ./backend
#
# Both targets share the `base` stage so the dependency layer is cached.
# ---------------------------------------------------------------------------
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PORT=8000 \
    APP_HOME=/app

WORKDIR ${APP_HOME}

# psycopg2-binary (and every other dependency) ships manylinux wheels, so no
# compiler, libpq headers or build toolchain are required in the image.
COPY requirements.txt ./
RUN pip install --requirement requirements.txt

# The entrypoint waits for PostgreSQL, then `exec`s the container command.
COPY docker-entrypoint.sh ./
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod 0755 docker-entrypoint.sh

# Unprivileged runtime user; the application never writes to disk.
RUN useradd --system --create-home --uid 10001 --shell /usr/sbin/nologin appuser \
    && chown -R appuser:appuser "${APP_HOME}"

# ---------------------------------------------------------------------------
# test - adds the dev requirements (pytest, httpx) and the test suite.
# Runs against SQLite (see tests/conftest.py) so no database is needed.
# ---------------------------------------------------------------------------
FROM base AS test

COPY requirements-dev.txt ./
RUN pip install --requirement requirements-dev.txt

COPY pytest.ini ./
COPY tests ./tests
COPY app ./app

USER appuser
CMD ["python", "-m", "pytest", "-q"]

# ---------------------------------------------------------------------------
# runtime - the production image
# ---------------------------------------------------------------------------
FROM base AS runtime

COPY app ./app

USER appuser
EXPOSE 8000

# Liveness probe hits the same endpoint the README documents (<prefix>/health).
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=5 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ.get('PORT', '8000') + os.environ.get('API_PREFIX', '/api') + '/health', timeout=4)"

ENTRYPOINT ["/app/docker-entrypoint.sh"]
# ${PORT} needs a shell; the exec-form CMD would not interpolate it.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port \"${PORT:-8000}\" --proxy-headers --forwarded-allow-ips '*'"]
