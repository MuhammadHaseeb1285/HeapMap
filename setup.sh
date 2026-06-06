#!/bin/bash
echo "Setting up Riyadh Maps Scraper Environment..."

# Create Virtual Environment if not exists
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "Virtual environment created."
fi

# Activate
source venv/bin/activate

# Install Dependencies
pip install -r backend/requirements.txt
playwright install chromium

echo "Setup Complete. Run ./start_app.sh or python backend/riyadh_maps_scraper.py"
