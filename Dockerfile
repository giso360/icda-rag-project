# Stage 1: Build Python environment
FROM python:3.12-alpine AS python-builder

WORKDIR /build

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt


# Stage 2: n8n + Python
FROM docker.n8n.io/n8nio/n8n:latest

USER root

COPY --from=python-builder /usr/local /usr/local
COPY --from=python-builder /opt/venv /opt/venv

COPY --chown=node:node scripts/ /opt/scripts/
COPY --chown=node:node workflows/ /opt/workflows/
COPY --chown=node:node docker-entrypoint.sh /opt/docker-entrypoint.sh

USER root
RUN sed -i 's/\r$//' /opt/docker-entrypoint.sh
USER node

ENV PATH="/opt/venv/bin:/usr/local/bin:${PATH}"
ENV PYTHONUNBUFFERED=1

USER node

ENTRYPOINT ["/bin/sh", "/opt/docker-entrypoint.sh"]