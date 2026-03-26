#!/bin/bash
# Happy Match - Launch Script

echo "Starting game server..."
echo "Please visit in your browser: http://localhost:8080"
echo "Press Ctrl+C to stop the server"
echo ""

cd "$(dirname "$0")"
python3 -m http.server 8080
