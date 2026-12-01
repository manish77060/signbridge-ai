# ==============================================================================
# Stage 1: Build React + TypeScript + Tailwind frontend
# ==============================================================================
FROM node:22-slim AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ==============================================================================
# Stage 2: Slim Python FastAPI + ML Runtime
# ==============================================================================
FROM python:3.14-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

COPY backend/requirements-prod.txt ./backend/requirements-prod.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r backend/requirements-prod.txt

COPY backend/app ./backend/app
COPY backend/artifacts ./backend/artifacts
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Verify ML artifacts deserialize cleanly in container environment
RUN python -c "from backend.app.services.model_service import model_service; assert model_service.is_loaded, 'Model failed to load'"

EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
