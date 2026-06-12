FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency files first for layer caching
COPY pyproject.toml ./

# Install dependencies
RUN pip install --no-cache-dir \
    fastapi==0.111.0 \
    uvicorn[standard]==0.29.0 \
    sqlalchemy==2.0.30 \
    alembic==1.13.1 \
    asyncpg==0.29.0 \
    authlib==1.3.0 \
    httpx==0.27.0 \
    pyjwt[crypto]==2.8.0 \
    cryptography==42.0.5 \
    pydantic-settings==2.2.1 \
    python-multipart==0.0.9 \
    itsdangerous==2.2.0 \
    psycopg2-binary==2.9.9

# Copy application code
COPY . .

# Expose port
EXPOSE 8000

# Run migrations then start the server
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
