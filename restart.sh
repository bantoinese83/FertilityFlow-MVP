#!/bin/bash

echo "🔄 Restarting FertilityFlow Application..."
echo "📍 This will stop any running instances and start fresh"
echo ""

# Stop the application first
echo "🛑 Stopping existing application..."
./stop.sh >/dev/null 2>&1

# Wait a moment for processes to fully stop
sleep 2

# Start the application
echo "🚀 Starting fresh application..."
./start.sh
