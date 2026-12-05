#!/bin/bash
cd "$(dirname "$0")"

if [ -d "release/mac-arm64/Meredian.app" ]; then
  open "release/mac-arm64/Meredian.app"
  exit 0
elif [ -d "release/mac/Meredian.app" ]; then
  open "release/mac/Meredian.app"
  exit 0
fi

if [ ! -f "dist/index.html" ]; then
  npm run build:ui
fi

if [ ! -d "node_modules/electron" ]; then
  echo "Installing Meredian..."
  npm install
  npm run build:ui
fi

npx electron .
