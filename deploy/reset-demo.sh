#!/bin/sh
# Volta o banco de demonstração ao estado inicial (apaga o volume e recarrega os dados fictícios).
set -e
cd "$(dirname "$0")/.."
docker compose down -v
docker compose up -d
