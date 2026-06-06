@echo off
echo Killing existing servers...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1
echo.

start cmd /k "cd backend && python run.py"
start cmd /k "cd frontend && npm run dev"
echo Application starting with FIXES...
echo Backend running on http://localhost:8000
echo Frontend running on http://localhost:5173
echo.
pause
