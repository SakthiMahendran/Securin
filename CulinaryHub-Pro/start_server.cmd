@echo off
echo ========================================
echo      CulinaryHub Pro - Backend Server
echo ========================================
echo.
echo Starting FastAPI server...
echo Server will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo Frontend: Open index.html in frontend folder with Live Server
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
