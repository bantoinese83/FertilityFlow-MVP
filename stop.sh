#!/bin/bash

echo "🛑 Stopping FertilityFlow Application..."
echo ""

# Define the main application ports
MAIN_PORTS=(8080 3001)  # Client: 8080, Server: 3001
OTHER_PORTS=(3000 5000 5432)  # Additional development ports

# Kill processes on main application ports first
echo "🔍 Stopping processes on main application ports..."
for PORT in "${MAIN_PORTS[@]}"; do
    if lsof -ti:$PORT >/dev/null 2>&1; then
        echo "⚠️  Stopping processes on port $PORT..."
        kill -9 $(lsof -t -i:$PORT) 2>/dev/null || fuser -k $PORT/tcp 2>/dev/null
        echo "✅ Port $PORT cleared"
        sleep 1
    else
        echo "✅ Port $PORT was already free"
    fi
done

# Kill processes on other development ports
echo "🔍 Stopping processes on additional development ports..."
for PORT in "${OTHER_PORTS[@]}"; do
    if lsof -ti:$PORT >/dev/null 2>&1; then
        echo "⚠️  Stopping processes on port $PORT..."
        kill -9 $(lsof -t -i:$PORT) 2>/dev/null || fuser -k $PORT/tcp 2>/dev/null
        echo "✅ Port $PORT cleared"
        sleep 1
    fi
done

# Kill any Vite processes
echo "🔍 Looking for Vite processes..."
if pgrep -f "vite" >/dev/null; then
    echo "⚠️  Stopping Vite processes..."
    killall vite 2>/dev/null || pkill -f vite
    echo "✅ Vite processes stopped"
fi

# Kill any Node processes related to FertilityFlow
echo "🔍 Looking for FertilityFlow Node processes..."
if pgrep -f "node.*standalone-server" >/dev/null; then
    echo "⚠️  Stopping FertilityFlow server processes..."
    pkill -f "node.*standalone-server" 2>/dev/null
    echo "✅ FertilityFlow server processes stopped"
fi

echo ""
echo "🎯 FertilityFlow application has been stopped!"
echo "📋 Ports cleared:"
echo "   - Port 8080 (Client): ✅ Cleared"
echo "   - Port 3001 (Server): ✅ Cleared"
echo "   - Additional ports: ✅ Checked"
echo ""
echo "💡 You can now run ./start.sh to restart the application"
