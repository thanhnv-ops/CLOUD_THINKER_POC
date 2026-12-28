#!/bin/bash
set -e

echo "🚀 Cập nhật apt..."
sudo apt-get update -y

echo "📦 Cài Node.js 20 từ NodeSource..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

echo "✅ Kiểm tra Node & npm..."
node -v
npm -v

echo "📦 Cài Yarn..."
npm install -g yarn

# FIX QUAN TRỌNG
export PATH=$PATH:/usr/local/bin:/usr/bin
hash -r

echo "✅ Kiểm tra Yarn..."
yarn -v

echo "🎉 Hoàn tất cài đặt!"