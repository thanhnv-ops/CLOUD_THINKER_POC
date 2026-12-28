#!/bin/bash

set -e

echo "🚀 Bắt đầu setup project..."

# ===== Install server dependencies =====

echo "📦 Cài dependencies cho server..."
cd ./server

yarn install

cd ..

# ===== Build & run Docker =====

echo "🐳 Build và chạy Docker (backup compose)..."
docker compose -f docker-compose.backup.yml up --build -d

echo "🎉 Done! Project đã chạy."
