from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import uvicorn
import os
import glob
import pandas as pd
import threading
import sys
import math

# Ensure backend directory is in python path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

try:
    from riyadh_maps_scraper import RiyadhScraper
except ImportError as e:
    print(f"Import Error: {e}")
    # Fallback/Debug: Define dummy if import fails so app doesn't crash, but logs error
    class RiyadhScraper: 
        def run(self, *args, **kwargs): raise Exception(f"Scraper import failed: {e}")


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global status tracker
SCAN_STATUS = {
    "is_running": False, 
    "progress": "Idle", 
    "last_run": None,
    "current_op": 0,
    "total_ops": 0,
    "current_categories": []
}

# Load config
try:
    from config import RIYADH_BOUNDS, CATEGORIES, GRID_RADIUS_KM, DELAY_RANGE
    CURRENT_CONFIG = {
        "bounds": RIYADH_BOUNDS,
        "grid_radius": GRID_RADIUS_KM,
        "delay_range": list(DELAY_RANGE),
        "categories": CATEGORIES
    }
except:
    CURRENT_CONFIG = {
        "bounds": {"north": 24.9, "south": 24.4, "east": 46.9, "west": 46.4},
        "grid_radius": 2.0,
        "delay_range": [2, 5],
        "categories": {}
    }

from fastapi import FastAPI, HTTPException, BackgroundTasks, Query

# ... (Imports preserved by tool usage above, just adding Query to imports line isn't cleanly possible with replace_file_content unless I replace the whole block. I will just replace the import line separately or handle it here if range covers it. The range I selected is endpoint logic.)

def run_scraper_task(categories=None, config_overrides=None):
    """Refactored background task runner"""
    global SCAN_STATUS
    
    # Status should already be set by /start-scan endpoint, but ensure it's correct
    SCAN_STATUS["is_running"] = True
    cat_display = ", ".join(categories) if categories else "All Categories"
    SCAN_STATUS["progress"] = f"Initializing scan for {cat_display}..."
    SCAN_STATUS["current_op"] = 0
    SCAN_STATUS["total_ops"] = 0
    SCAN_STATUS["current_categories"] = categories if categories else []
    SCAN_STATUS["current_category"] = cat_display
    
    # Update status file immediately
    try:
        import json
        status_file = "scraper_status.json"
        with open(status_file, "w") as f:
            json.dump({
                "progress": SCAN_STATUS["progress"],
                "current_op": 0,
                "total_ops": 0
            }, f)
    except:
        pass
    
    try:
        # Create scraper - Clear results for new session as per user request
        # This ensures the map only shows the current scan's data
        scraper = RiyadhScraper(clear_results=True)
        
        # Apply overrides for accurate total ops calculation
        bounds = None
        radius = None
        if config_overrides:
            if "bounds" in config_overrides: bounds = config_overrides["bounds"]
            if "radius_km" in config_overrides: radius = float(config_overrides["radius_km"])
        
        # Calculate total operations for progress tracking
        grid_cells = scraper.generate_grid(bounds=bounds, radius_km=radius)
        
        # Reload config to ensure we have latest
        try:
            import importlib
            import config
            importlib.reload(config)
            config_categories = config.CATEGORIES
        except:
            from config import CATEGORIES
            config_categories = CATEGORIES
        
        if categories:
            # Logic now handled inside scraper.run, just pass the list if not None/Empty
            # But here we calculate Ops for progress bar estimation beforehand
            target_cats = []
            for cat in categories:
                # Check against loaded config map
                if cat in config_categories: 
                    target_cats.append((cat, config_categories[cat]))
                else:
                    target_cats.append((cat, [cat]))
        else:
            target_cats = list(config_categories.items())
        
        total_ops = len(grid_cells) * sum(len(keywords) for _, keywords in target_cats)
        SCAN_STATUS["total_ops"] = total_ops
        SCAN_STATUS["progress"] = f"Starting scan: {total_ops} operations estimated..."
        
        # Update status file with total ops
        try:
            import json
            status_file = "scraper_status.json"
            with open(status_file, "w") as f:
                json.dump({
                    "progress": SCAN_STATUS["progress"],
                    "current_op": 0,
                    "total_ops": total_ops
                }, f)
        except:
            pass
        
        # Run the scraper with overrides
        scraper.run(specific_categories=categories, config_overrides=config_overrides) 
        
        # Only mark as completed if we actually finished
        SCAN_STATUS["progress"] = "✅ Scan completed successfully!"
        SCAN_STATUS["last_run"] = "Success"
        SCAN_STATUS["current_op"] = SCAN_STATUS["total_ops"]
        
        # Update final status file
        try:
            import json
            status_file = "scraper_status.json"
            with open(status_file, "w") as f:
                json.dump({
                    "progress": SCAN_STATUS["progress"],
                    "current_op": SCAN_STATUS["total_ops"],
                    "total_ops": SCAN_STATUS["total_ops"]
                }, f)
        except:
            pass
            
    except Exception as e:
        error_msg = str(e)
        SCAN_STATUS["progress"] = f"❌ Failed: {error_msg}"
        print(f"[ERROR] Scrape task failed: {error_msg}")
        import traceback
        traceback.print_exc()
        
        # Update status file with error
        try:
            import json
            status_file = "scraper_status.json"
            with open(status_file, "w") as f:
                json.dump({
                    "progress": SCAN_STATUS["progress"],
                    "current_op": SCAN_STATUS["current_op"],
                    "total_ops": SCAN_STATUS["total_ops"]
                }, f)
        except:
            pass
    finally:
        SCAN_STATUS["is_running"] = False

from typing import List

class ScanRequest(BaseModel):
    category: Optional[str] = None # Deprecated, kept for backward compat
    categories: Optional[List[str]] = None # New list support
    config_overrides: Optional[dict] = None # For session-specific config

@app.get("/")
def read_root():
    return {"status": "HeapMap API Ready", "scan_status": SCAN_STATUS}

@app.post("/start-scan")
def start_scan(request: ScanRequest, background_tasks: BackgroundTasks):
    if SCAN_STATUS["is_running"]:
        raise HTTPException(status_code=400, detail="A scan is already in progress.")
    
    # Handle both old 'category' and new 'categories' inputs
    target_categories = []
    
    # If list provided, use it
    if request.categories and len(request.categories) > 0:
        target_categories = request.categories
    # Fallback to old single field if provided
    elif request.category and request.category.strip():
         target_categories = [request.category.strip()]
    
    # Filter empty strings
    target_categories = [c for c in target_categories if c and c.strip()]
    
    # Reset status
    SCAN_STATUS["is_running"] = True
    cat_display = ", ".join(target_categories) if target_categories else "All Categories"
    SCAN_STATUS["progress"] = f"Initializing scan for {cat_display}..."
    SCAN_STATUS["current_op"] = 0
    SCAN_STATUS["total_ops"] = 0
    SCAN_STATUS["current_categories"] = target_categories
    SCAN_STATUS["current_category"] = cat_display
    SCAN_STATUS["last_run"] = None
    
    # Clear old status file
    try:
        import json
        status_file = "scraper_status.json"
        with open(status_file, "w") as f:
            json.dump({
                "progress": SCAN_STATUS["progress"],
                "current_op": 0,
                "total_ops": 0
            }, f)
    except:
        pass
    
    print(f"[API] Starting scan for: {cat_display}")
    # Pass overridden config to background task
    background_tasks.add_task(run_scraper_task, target_categories, request.config_overrides)
    return {"status": "started", "message": f"Deep scan started for {cat_display}"}

@app.get("/status")
def get_status():
    # Only update from file if scan is actually running
    # This prevents showing old "completed" status from previous scans
    if SCAN_STATUS["is_running"]:
        try:
            import json
            status_file = "scraper_status.json"
            if os.path.exists(status_file):
                with open(status_file, "r") as f:
                    file_status = json.load(f)
                    # Only update if we have valid progress data
                    file_progress = file_status.get("progress", "")
                    # Don't overwrite with "completed" messages if scan is still running
                    if file_progress and "completed" not in file_progress.lower() and "failed" not in file_progress.lower():
                        SCAN_STATUS["progress"] = file_progress
                    SCAN_STATUS["current_op"] = file_status.get("current_op", SCAN_STATUS["current_op"])
                    SCAN_STATUS["total_ops"] = file_status.get("total_ops", SCAN_STATUS["total_ops"])
        except:
            pass
    return SCAN_STATUS

@app.get("/datasets")
def list_datasets():
    """Lists available CSV files in data/ folder."""
    if not os.path.exists("data"):
        return []
    files = glob.glob("data/*.csv")
    files.sort(key=os.path.getmtime, reverse=True)
    return [{"filename": os.path.basename(f), "path": f} for f in files]

@app.get("/load-dataset/{filename}")
def load_dataset(filename: str):
    """Returns the content of a CSV for visualization."""
    filepath = os.path.join("data", filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        # Map CSV columns to Frontend expectations
        df = pd.read_csv(filepath)
        
        # Normalize columns (Handle 'Latitude' vs 'lat')
        if 'Latitude' in df.columns:
            df = df.rename(columns={'Latitude': 'lat', 'Longitude': 'lng', 'Business Name': 'name'})
        
        # Fill NaN
        df = df.fillna("")
        
        data = df.to_dict(orient="records")
        return {"count": len(data), "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/grid-cells")
def get_grid_cells(
    radius_km: Optional[float] = Query(None),
    north: Optional[float] = Query(None),
    south: Optional[float] = Query(None),
    east: Optional[float] = Query(None),
    west: Optional[float] = Query(None)
):
    """Returns grid cell boundaries for visualization."""
    try:
        from riyadh_maps_scraper import RiyadhScraper
        scraper = RiyadhScraper()
        
        # Construct bounds override if any coordinate is provided
        bounds = None
        if north or south or east or west:
            # Use current global bounds as base, override with provided
            base_bounds = CURRENT_CONFIG["bounds"].copy()
            if north: base_bounds["north"] = north
            if south: base_bounds["south"] = south
            if east: base_bounds["east"] = east
            if west: base_bounds["west"] = west
            bounds = base_bounds
            
        current_radius = radius_km if radius_km is not None else CURRENT_CONFIG["grid_radius"]
        
        grid_cells = scraper.generate_grid(bounds=bounds, radius_km=current_radius)
        
        # Convert to format for map visualization
        cells_data = []
        for idx, (lat, lng) in enumerate(grid_cells):
            # Calculate cell boundary (radius)
            radius_deg = current_radius / 111.0  # Approximate conversion
            
            cells_data.append({
                "id": idx + 1,  # Number from 1 to N
                "center_lat": lat,
                "center_lng": lng,
                "radius_km": current_radius,
                "bounds": {
                    "north": lat + radius_deg,
                    "south": lat - radius_deg,
                    "east": lng + radius_deg,
                    "west": lng - radius_deg
                }
            })
        
        return {"count": len(cells_data), "cells": cells_data}
    except Exception as e:
        return {"count": 0, "cells": [], "error": str(e)}

@app.get("/current-results")
def get_current_results():
    """Returns current scan results for real-time map updates."""
    try:
        import json
        results_file = "current_scan_results.json"
        if os.path.exists(results_file):
            with open(results_file, "r", encoding="utf-8") as f:
                results = json.load(f)
            # Normalize data format
            normalized = []
            for item in results:
                normalized.append({
                    "Business Name": item.get("Business Name", ""),
                    "Category": item.get("Category", ""),
                    "Category Group": item.get("Category Group", ""),
                    "Latitude": item.get("Latitude", 0),
                    "Longitude": item.get("Longitude", 0),
                    "Review Count": item.get("Review Count", 0),
                    "Average Rating": item.get("Average Rating", 0),
                    "Address": item.get("Address", ""),
                    "Status": item.get("Status", "Active"),
                    "Place ID": item.get("Place ID", ""),
                    "lat": item.get("Latitude", 0),
                    "lng": item.get("Longitude", 0),
                    "name": item.get("Business Name", ""),
                    "address": item.get("Address", "")
                })
            return {"count": len(normalized), "data": normalized}
        return {"count": 0, "data": []}
    except Exception as e:
        return {"count": 0, "data": [], "error": str(e)}

@app.get("/export-excel")
def export_current_to_excel(dataset: str = None):
    """Exports current scan results or a specific dataset to Excel file."""
    try:
        import json
        from datetime import datetime
        results = []
        
        # If dataset specified, load from that file
        if dataset:
            dataset_path = f"data/{dataset}"
            if os.path.exists(dataset_path):
                if dataset_path.endswith('.csv'):
                    df = pd.read_csv(dataset_path)
                    results = df.to_dict('records')
                elif dataset_path.endswith('.json'):
                    with open(dataset_path, "r", encoding="utf-8") as f:
                        results = json.load(f)
        else:
            # Otherwise, try current scan results
            results_file = "current_scan_results.json"
            if os.path.exists(results_file):
                with open(results_file, "r", encoding="utf-8") as f:
                    results = json.load(f)
            else:
                # Fallback: get latest dataset
                csv_files = glob.glob("data/*.csv")
                if csv_files:
                    latest = max(csv_files, key=os.path.getctime)
                    df = pd.read_csv(latest)
                    results = df.to_dict('records')
        
        if not results:
            raise HTTPException(status_code=404, detail="No data to export")
        
        df = pd.DataFrame(results)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        excel_filename = f"data/export_{timestamp}.xlsx"
        
        os.makedirs("data", exist_ok=True)
        df.to_excel(excel_filename, index=False, engine='openpyxl')
        
        return FileResponse(
            excel_filename,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            filename=f"riyadh_businesses_{timestamp}.xlsx"
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/config")
def get_config():
    """Returns current configuration."""
    return CURRENT_CONFIG

class ConfigUpdate(BaseModel):
    bounds: dict = None
    grid_radius: float = None
    delay_range: list = None
    categories: dict = None

@app.post("/config")
def update_config(config_update: ConfigUpdate):
    """Updates configuration IN MEMORY ONLY (Ephemeral)."""
    global CURRENT_CONFIG
    
    if config_update.bounds:
        CURRENT_CONFIG["bounds"].update(config_update.bounds)
    if config_update.grid_radius:
        CURRENT_CONFIG["grid_radius"] = config_update.grid_radius
    if config_update.delay_range:
        CURRENT_CONFIG["delay_range"] = config_update.delay_range
    if config_update.categories:
        CURRENT_CONFIG["categories"].update(config_update.categories)
    
    # NOTE: File writing removed to support ephemeral session config.
    # config.py remains untouched on disk.
    
    return {"status": "updated", "config": CURRENT_CONFIG}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
