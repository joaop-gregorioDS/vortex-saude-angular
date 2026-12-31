#!/bin/sh
# Atualiza o ambiente: baixa o código, reconstrói as imagens e reinicia sem perder o banco (volume).
set -e
cd "$(dirname "$0")/.."
git pull --ff-only
docker compose up -d --build --remove-orphans
docker image prune -f >/dev/null
docker compose ps
