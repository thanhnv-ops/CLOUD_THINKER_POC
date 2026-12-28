#!/bin/bash

set -e

echo "👉 Updating system..."
sudo apt update
sudo apt install -y ca-certificates curl gnupg lsb-release

echo "👉 Adding Docker GPG key..."
sudo mkdir -p /etc/apt/keyrings

curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo "👉 Adding Docker repository..."
echo \
"deb [arch=$(dpkg --print-architecture) \
signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/ubuntu \
jammy stable" | \
sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

echo "👉 Updating package list..."
sudo apt update

echo "👉 Installing Docker 28.3.3 + Compose 2.39.2..."

sudo apt install -y \
docker-ce=5:28.3.3-1~ubuntu.22.04~jammy \
docker-ce-cli=5:28.3.3-1~ubuntu.22.04~jammy \
containerd.io \
docker-buildx-plugin \
docker-compose-plugin=2.39.2-1~ubuntu.22.04~jammy

echo "👉 Starting Docker..."
sudo systemctl enable docker
sudo systemctl start docker

echo "👉 Adding user to docker group..."
sudo usermod -aG docker $USER

echo "👉 Done! Checking version..."
docker -v
docker compose version

echo "✅ Docker installed successfully!"
