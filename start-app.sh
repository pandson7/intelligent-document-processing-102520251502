#!/bin/bash

echo "Starting Intelligent Document Processing Application..."

# Kill any existing processes
pkill -f "node src/server.js" 2>/dev/null
pkill -f "react-scripts start" 2>/dev/null

# Wait a moment for processes to stop
sleep 2

# Start backend server
echo "Starting backend server on port 3001..."
cd /home/pandson/echo-architect-artifacts/intelligent-document-processing-102520251502
nohup node src/server.js > backend.log 2>&1 &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Check if backend is running
if curl -s http://localhost:3001/health > /dev/null; then
    echo "✓ Backend server started successfully"
else
    echo "✗ Backend server failed to start"
    exit 1
fi

# Start frontend server
echo "Starting frontend server on port 3000..."
cd frontend
nohup npm start > frontend.log 2>&1 &
FRONTEND_PID=$!

# Wait for frontend to start
echo "Waiting for frontend to start..."
sleep 15

# Check if frontend is running
if curl -s http://localhost:3000 > /dev/null; then
    echo "✓ Frontend server started successfully"
else
    echo "✗ Frontend server failed to start"
    exit 1
fi

echo ""
echo "🚀 Application is now running!"
echo "📊 Backend API: http://localhost:3001"
echo "🌐 Frontend UI: http://localhost:3000"
echo ""
echo "Sample test files available at: /home/pandson/ea_sample_docs/images/"
echo "- VitaminTabs.jpeg (JPEG image)"
echo "- vitamin-label.png (PNG image)"
echo ""
echo "To stop the application, run: pkill -f 'node src/server.js' && pkill -f 'react-scripts start'"
echo ""

# Open the web application in browser (if available)
if command -v xdg-open > /dev/null; then
    echo "Opening web application in browser..."
    xdg-open http://localhost:3000
elif command -v open > /dev/null; then
    echo "Opening web application in browser..."
    open http://localhost:3000
else
    echo "Please open http://localhost:3000 in your web browser"
fi
