@echo off
echo ===================================================
echo   RIYADH MAPS SCRAPER - ONE CLICK SETUP
echo ===================================================

echo 1. Installing Python Libraries...
pip install -r backend/requirements.txt
pip install pandas openpyxl folium xlsxwriter

echo.
echo 2. Installing Browser Engine...
playwright install chromium



echo.
echo ===================================================
echo   SETUP COMPLETE!
echo ===================================================
echo.
echo To run the scraper:
echo    cd backend
echo    python riyadh_maps_scraper.py
echo.
echo To visualize valid data:
echo    cd backend
echo    python visualize_map.py
echo.
pause
