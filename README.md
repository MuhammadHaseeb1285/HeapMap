# Riyadh Business Density Scraper

## 📦 Project Overview
A production-grade, grid-based scraping engine designed to map business density across Riyadh. Features strict geo-fencing, bilingual search (English/Arabic), and high-precision data extraction.

## 🚀 Quick Start

### 1. Install
**Windows**: Run `setup.bat`  
**Mac/Linux**: Run `./setup.sh`

### 2. Run Scraper
**Dashboard Mode**:  
Run `start_app.bat` -> Open `http://localhost:5173` -> Click "Run Scraper".

**CLI Mode**:  
```bash
python backend/riyadh_maps_scraper.py
```

### 3. Output
Data is saved to `data/` folder in both CSV and Excel formats.
- **CSV**: UTF-8-SIG encoded (Excel compatible).
- **Excel**: Standard .xlsx.

---

## ⚙️ Configuration
Edit `backend/config.py` to customize:
- **Grid Radius**: Default 2.0km.
- **Boundaries**: Adjust Riyadh N/S/E/W limits.
- **Categories**: Modify keyword lists.
- **Delays**: Adjust safety (anti-blocking) timers.

## 📊 Features
- **7-Layer Architecture**: Robust retry logic and logging.
- **10 Data Fields**: Name, Category, Lat/Lng, Reviews, Ratings, Status, etc.
- **Validation**: Automatically discards closed businesses and out-of-bounds points.
- **Visualization**: Generate heatmaps using `backend/visualize_map.py`.

## 📁 Key Files
- `backend/riyadh_maps_scraper.py`: Main Engine.
- `backend/config.py`: Settings.
- `backend/visualize_map.py`: Heatmap Generator.
- `start_app.bat`: Launcher.
