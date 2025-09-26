#!/bin/bash

echo "🚀 Starting FertilityFlow Application..."
echo "📍 Full-stack application with client and server"
echo "💡 Press Ctrl+C to stop both servers"
echo ""

# Kill any processes running on the configured ports
echo "🔍 Checking for processes on configured ports..."
PORTS=(8080 3001 5000 5432)  # Client: 8080, Server: 3001
for PORT in "${PORTS[@]}"; do
    if lsof -ti:$PORT >/dev/null 2>&1; then
        echo "⚠️  Port $PORT is in use. Killing processes..."
        kill -9 $(lsof -t -i:$PORT) 2>/dev/null || fuser -k $PORT/tcp 2>/dev/null
        echo "✅ Port $PORT cleared"
        sleep 2
    else
        echo "✅ Port $PORT is available"
    fi
done

# Check if .env exists, if not copy from .env.example
if [ ! -f .env ]; then
    echo "⚙️  Setting up environment configuration..."
    cp env.example .env
    echo "✅ Environment file created from template"
fi

# Clean up any existing SQLite database files if they exist
if [ -f "./dev.db" ]; then
    echo "🧹 Cleaning up existing development database..."
    rm -f ./dev.db
    echo "✅ Database cleaned"
fi

echo ""
echo "🎯 Starting FertilityFlow Backend Server..."

# Start the Express server on port 3001
echo "🚀 Starting Express server on port 3001..."
DATABASE_URL="postgresql://neondb_owner:npg_U3gfSyB6IOnr@ep-ancient-pine-aegjza6w-pooler.c-2.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require" PORT=3001 node server/standalone-server.js &
SERVER_PID=$!

echo "✅ Backend server starting..."
echo "🔧 API: http://localhost:3001/api"

sleep 3

echo ""
echo "🎨 Starting FertilityFlow Frontend..."

# Start Vite frontend server on port 8080
echo "🎨 Starting Vite frontend server on port 8080..."
npm run dev &
VITE_PID=$!

echo ""
echo "✅ Frontend starting..."
echo "📱 Frontend: http://localhost:8080"
echo "🔗 Client proxies API requests to server automatically"
echo "💡 Press Ctrl+C to stop both servers"
echo ""

# Function to cleanup processes on exit
cleanup() {
    echo ""
    echo "🛑 Stopping servers..."
    echo "  - Killing frontend server (PID: $VITE_PID)..."
    kill $VITE_PID 2>/dev/null || echo "  - Frontend already stopped"
    echo "  - Killing backend server (PID: $SERVER_PID)..."
    kill $SERVER_PID 2>/dev/null || echo "  - Backend already stopped"
    echo "✅ All servers stopped"
    exit 0
}

# Set trap to cleanup on exit
trap cleanup SIGINT SIGTERM

echo "⏳ Waiting for both servers to be ready..."
sleep 5

echo ""
echo "🎉 FertilityFlow Application Started Successfully!"
echo "📊 Access URLs:"
echo "   Frontend: http://localhost:8080"
echo "   API: http://localhost:3001/api"
echo "   Database: Neon PostgreSQL (Production)"
echo ""
echo "🔐 Test Credentials:"
echo "   Patient:  patient@test.com / password123"
echo "   Provider: provider@test.com / password123"
echo "   Admin:    admin@test.com / password123"
echo ""

# Wait for both processes
wait $VITE_PID $SERVER_PID
