#!/bin/bash
# Start Pingaura — run both backend and frontend

echo "Starting Pingaura AI Backend..."
cd backend
source venv/bin/activate 2>/dev/null || python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt -q
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

echo "Starting Pingaura Frontend..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo ""
echo "Pingaura is running:"
echo "  Frontend → http://localhost:3000"
echo "  Backend  → http://localhost:8000"
echo ""
echo "Press Ctrl+C to stop both servers."

trap "kill $BACKEND_PID $FRONTEND_PID" INT
wait
