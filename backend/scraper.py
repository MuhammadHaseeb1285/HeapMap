from playwright.sync_api import sync_playwright
import math
import time

# Riyadh Boundaries (Approximate based on city limits)
RIYADH_BOUNDS = {
    "north": 24.98,
    "south": 24.45,
    "west": 46.52,
    "east": 46.95
}

# Grid step size in degrees (approx 2km)
lat_step = 0.015 
lng_step = 0.015

def generate_search_points():
    points = []
    lat = RIYADH_BOUNDS["south"]
    while lat <= RIYADH_BOUNDS["north"]:
        lng = RIYADH_BOUNDS["west"]
        while lng <= RIYADH_BOUNDS["east"]:
            points.append((lat, lng))
            lng += lng_step
        lat += lat_step
    return points

def run_search(query: str):
    """
    Performs a robust grid search over Riyadh.
    """
    print(f"[SCRAPER] Starting COMPREHENSIVE search for '{query}'...")
    
    # Covering major sectors of Riyadh (Center, N, S, E, W, and diagonals)
    # This provides better coverage than just one point, without taking hours.
    search_sectors = [
        (24.7136, 46.6753), # Center (Olaya)
        (24.7743, 46.6851), # North (Yasmin/Malqa)
        (24.6333, 46.7167), # South (Aziziyah)
        (24.7100, 46.8000), # East (Naseem)
        (24.7000, 46.5500), # West (Labn)
        (24.8000, 46.6000), # North-West
        (24.6500, 46.8000), # South-East
    ]
    
    unique_results = {}
    
    with sync_playwright() as p:
        print("[SCRAPER] Launching Headless Browser...")
        # Headless = True for background execution
        browser = p.chromium.launch(headless=True) 
        
        context = browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            locale='en-US',
            geolocation={'latitude': 24.7136, 'longitude': 46.6753},
            permissions=['geolocation']
        )
        
        page = context.new_page()

        total_sectors = len(search_sectors)
        for idx, (lat, lng) in enumerate(search_sectors):
            print(f"[SEARCH] Scanning Sector {idx+1}/{total_sectors} at {lat}, {lng}...")
            
            # Zoom level 14 is good for neighborhood level finding
            url = f"https://www.google.com/maps/search/{query}/@{lat},{lng},14.5z"
            
            try:
                page.goto(url, timeout=45000)
                
                # Check if Google found anything ("No results found")
                # Selector might vary, but usually we just check for the feed.
                try:
                    page.wait_for_selector('div[role="feed"]', timeout=8000)
                except:
                    print(f"   -> No results in this sector or layout changed.")
                    continue

                # DEEP SCROLLING STRATEGY
                # Scroll until end of list or max attempts
                # The feed is usually the div with role="feed"
                print("   -> Scrolling for more results...")
                previous_count = 0
                same_count_retries = 0
                
                for i in range(15): # Max 15 scrolls per sector
                    page.keyboard.press("End")
                    # Also try JS scroll
                    page.evaluate("document.querySelector('div[role=\"feed\"]').scrollBy(0, 5000)")
                    time.sleep(1.5) # Wait for lazy load
                    
                    # Check count
                    count = page.locator('div[role="article"]').count()
                    if count == previous_count:
                         same_count_retries += 1
                         if same_count_retries > 3: # Stop if no new items appear
                             break
                    else:
                        same_count_retries = 0
                    previous_count = count
                
                # Extraction
                listings = page.locator('div[role="article"]').all()
                print(f"   -> Found {len(listings)} items in this sector.")
                
                for listing in listings:
                    try:
                        # Fast text extraction
                        text = listing.inner_text()
                        if not text: continue
                        name = text.split('\n')[0]
                        
                        # Coordinate Extraction (Crucial for Heatmap)
                        # We try to get the 'href' from the anchor
                        r_lat, r_lng = lat, lng # Fallback to sector center
                        
                        link_node = listing.locator("a").first
                        if link_node.count() > 0:
                            href = link_node.get_attribute("href")
                            if href and "!3d" in href:
                                import re
                                match = re.search(r'!3d([\d.]+)!4d([\d.]+)', href)
                                if match:
                                    r_lat = float(match.group(1))
                                    r_lng = float(match.group(2))
                        
                        # Add to results if unique
                        # Using name+lat+lng as key to avoid exact duplicates
                        key = f"{name}-{r_lat:.4f}-{r_lng:.4f}"
                        if key not in unique_results:
                            unique_results[key] = {
                                "name": name,
                                "lat": r_lat,
                                "lng": r_lng,
                                "density": 1
                            }
                    except:
                        continue
                        
            except Exception as e:
                print(f"[WARN] Sector scan issues: {e}")
                continue

        browser.close()
    
    results = list(unique_results.values())
    print(f"[DONE] Total Unique Locations Found: {len(results)}")
    return results
