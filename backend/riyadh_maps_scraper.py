import time
import random
import math
import pandas as pd
from playwright.sync_api import sync_playwright
from datetime import datetime
import os
import re
import logging

"""
RIYADH MAPS SCRAPER — PRODUCTION ENGINE
=======================================
A specialized grid-based scraper designed for high-precision business data reference.
Implements a 7-Layer Architecture:
1. Orchestrator: Scheduling
2. Grid Gen: Spatial plotting
3. Search Runner: Browser automation
4. Parser: Data extraction
5. Deduplicator: Filter duplicates
6. Exporter: Multi-format saving
7. Logging: Audit trails

Key Differentiators:
- Strict Geo-Fencing (Riyadh Only)
- Bilingual Search (EN + AR)
- Anti-Blocking (Human Simulation)
"""

# Configure Logging (Layer 7)
logging.basicConfig(
    filename='scraper_execution.log',
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

# Import Configuration
try:
    from config import RIYADH_BOUNDS, CATEGORIES, GRID_RADIUS_KM, DELAY_RANGE, SCROLL_ATTEMPTS, HEADLESS
except ImportError:
    # Fallback configuration for standalone testing
    RIYADH_BOUNDS = {"north": 25.2, "south": 24.3, "east": 47.0, "west": 46.2}
    GRID_RADIUS_KM = 2.0
    CATEGORIES = {"Test": ["Coffee"]}
    DELAY_RANGE = (2, 5)
    SCROLL_ATTEMPTS = 5
    HEADLESS = True

class RiyadhScraper:
    """
    Main Scraper Class.
    Initializes grid logic and manages the Playwright browser session.
    """
    def __init__(self, clear_results=False):
        self.results = {} 
        self.seen_ids = set()
        self.results_file = "current_scan_results.json"
        
        # Only clear previous results file if explicitly requested (new scan session)
        # Otherwise, append to existing results
        if clear_results:
            try:
                with open(self.results_file, "w", encoding="utf-8") as f:
                    json.dump([], f)
                logging.info("[INIT] Cleared results file for new scan session")
            except Exception as e:
                logging.warning(f"Could not clear results file: {e}")
        else:
            # Load existing results to maintain seen_ids and avoid duplicates
            # This allows appending during retries/restarts
            try:
                if os.path.exists(self.results_file):
                    with open(self.results_file, "r", encoding="utf-8") as f:
                        existing_results = json.load(f)
                        if isinstance(existing_results, list) and len(existing_results) > 0:
                            # Rebuild seen_ids from existing results to avoid duplicates
                            loaded_count = 0
                            for item in existing_results:
                                try:
                                    name = item.get("Business Name", "")
                                    lat = item.get("Latitude", 0)
                                    lng = item.get("Longitude", 0)
                                    if name and lat and lng:
                                        unique_key = f"{name}_{round(float(lat), 6)}_{round(float(lng), 6)}"
                                        self.seen_ids.add(unique_key)
                                        # Also add to results dict
                                        self.results[unique_key] = item
                                        loaded_count += 1
                                except Exception as item_error:
                                    # Skip invalid items
                                    continue
                            if loaded_count > 0:
                                logging.info(f"[INIT] Loaded {loaded_count} existing results to prevent duplicates")
            except Exception as e:
                # If we can't load existing, start fresh but don't clear the file
                logging.warning(f"Could not load existing results: {e}")
                pass
        
    def generate_grid(self, bounds=None, radius_km=None):
        """
        Generates overlapping grid points covering Riyadh.
        Uses a GeoJSON shapefile for precise boundary filtering if available.
        Targeting 60-100 cells as per strategy.
        Algorithm: Step size should be Radius * 2.0 (0% overlap, independent grids).
        """
        # Determine config to use
        use_bounds = bounds if bounds else RIYADH_BOUNDS
        use_radius = radius_km if radius_km is not None else GRID_RADIUS_KM
        
        try:
            from shapely.geometry import shape, Point
            import json
        except ImportError:
            # logging.error("Shapely not installed. Running 'pip install shapely' is required for shapefile filtering.")
            # print("[ERROR] Shapely library missing. Grid will be rectangular.")
            # Fallback to standard grid generation without filtering
            return self._generate_rectangular_grid(use_bounds, use_radius)

        step_km = use_radius * 2.0 
        
        # Avoid division by zero
        if step_km <= 0: step_km = 4.0

        lat_step = step_km / 111
        lng_step = step_km / (111 * math.cos(math.radians(24.7)))
        
        # 1. Generate Rectangular Candidates
        points = []
        lat = use_bounds["south"]
        while lat <= use_bounds["north"]:
            lng = use_bounds["west"]
            while lng <= use_bounds["east"]:
                points.append((lat, lng))
                lng += lng_step
            lat += lat_step
            
        initial_count = len(points)
        
        # 2. Load Shapefile & Filter
        shapefile_path = "riyadh_boundary.geojson"
        if os.path.exists(shapefile_path):
            try:
                with open(shapefile_path, "r", encoding="utf-8") as f:
                    geo_data = json.load(f)
                
                # Assume first feature is the boundary
                # Handle FeatureCollection or single Geometry
                if geo_data.get("type") == "FeatureCollection":
                    geom = geo_data["features"][0]["geometry"]
                elif geo_data.get("type") == "Feature":
                    geom = geo_data["geometry"]
                else:
                    geom = geo_data # Raw geometry keys
                
                polygon = shape(geom)
                
                # Filter points
                filtered_points = []
                for (lat, lng) in points:
                    # Shapely uses (x, y) = (lng, lat)
                    if polygon.contains(Point(lng, lat)):
                        filtered_points.append((lat, lng))
                
                points = filtered_points
                msg = f"[GRID] Shapefile loaded. Filtered {initial_count} -> {len(points)} points inside boundary."
            except Exception as e:
                msg = f"[GRID] Error loading shapefile: {e}. Using rectangular grid."
        else:
            msg = f"[GRID] No shapefile found at {shapefile_path}. Using rectangular grid ({len(points)} points)."
        
        print(msg)
        logging.info(msg)
        return points

    def _generate_rectangular_grid(self, bounds, radius_km):
        # Fallback method
        step_km = radius_km * 2.0 
        if step_km <= 0: step_km = 4.0
        
        lat_step = step_km / 111
        lng_step = step_km / (111 * math.cos(math.radians(24.7)))
        points = []
        lat = bounds["south"]
        while lat <= bounds["north"]:
            lng = bounds["west"]
            while lng <= bounds["east"]:
                points.append((lat, lng))
                lng += lng_step
            lat += lat_step
        return points

    def random_sleep(self, min_s=None, max_s=None):
        if min_s is None: min_s, max_s = DELAY_RANGE
        time.sleep(random.uniform(min_s, max_s))
    
    def parse_coordinates(self, url):
        """
        Extracts lat/lng from Google Maps URL (!3d... !4d...).
        """
        if not url: return None, None
        match = re.search(r'!3d([-]?\d+\.\d+)!4d([-]?\d+\.\d+)', url)
        if match:
            return float(match.group(1)), float(match.group(2))
        return None, None

    def update_status(self, message, current_op=None, total_ops=None):
        """Update status file for API to read"""
        try:
            import json
            status_file = "scraper_status.json"
            status = {
                "progress": message,
                "current_op": current_op or 0,
                "total_ops": total_ops or 0
            }
            with open(status_file, "w") as f:
                json.dump(status, f)
        except:
            pass  # Fail silently if status update fails

    def save_result_incrementally(self, business_data):
        """Save a single result to JSON file for real-time map updates - APPENDS, never clears"""
        try:
            import json
            # Read existing results - always append, never clear
            try:
                with open(self.results_file, "r", encoding="utf-8") as f:
                    results_list = json.load(f)
                    if not isinstance(results_list, list):
                        results_list = []
            except:
                results_list = []
            
            # Check if this result already exists (by Place ID or coordinates)
            place_id = business_data.get("Place ID", "")
            lat = business_data.get("Latitude", 0)
            lng = business_data.get("Longitude", 0)
            
            # Only add if it's truly new
            is_duplicate = False
            for existing in results_list:
                existing_place_id = existing.get("Place ID", "")
                existing_lat = existing.get("Latitude", 0)
                existing_lng = existing.get("Longitude", 0)
                
                # Match by Place ID if available
                if place_id and existing_place_id and place_id == existing_place_id:
                    is_duplicate = True
                    break
                # Or by coordinates (within small tolerance)
                if lat and lng and existing_lat and existing_lng:
                    if abs(float(lat) - float(existing_lat)) < 0.0001 and abs(float(lng) - float(existing_lng)) < 0.0001:
                        # Same location, check name
                        if business_data.get("Business Name", "") == existing.get("Business Name", ""):
                            is_duplicate = True
                            break
            
            # Only append if not duplicate
            if not is_duplicate:
                results_list.append(business_data)
                
                # Write back - APPEND mode, never clear
                with open(self.results_file, "w", encoding="utf-8") as f:
                    json.dump(results_list, f, indent=2, ensure_ascii=False)
        except Exception as e:
            # Fail silently - don't break scraping if file write fails
            logging.debug(f"Error saving incrementally: {e}")
            pass

    def run(self, specific_categories=None, config_overrides=None):
        print("=================================================")
        print("   RIYADH MAPS SCRAPER - PRODUCTION ENGINE       ")
        print("=================================================")
        logging.info("Starting Scraper Engine Session")
        
        # Apply Config Overrides
        bounds = RIYADH_BOUNDS
        radius_km = GRID_RADIUS_KM
        
        if config_overrides:
            if "bounds" in config_overrides and config_overrides["bounds"]:
                bounds = config_overrides["bounds"]
                print("[INFO] Applying session-specific boundaries override")
            if "radius_km" in config_overrides and config_overrides["radius_km"]:
                radius_km = float(config_overrides["radius_km"])
                print(f"[INFO] Applying session-specific grid radius: {radius_km} km")

        # Reload config to ensure we have latest categories
        try:
            import importlib
            import config
            importlib.reload(config)
            categories = config.CATEGORIES
            print(f"[INFO] Loaded {len(categories)} categories from config")
        except Exception as e:
            # print(f"[WARN] Could not reload config, using cached: {e}")
            categories = CATEGORIES
        
        # Pass dynamic config to grid generation
        grid_cells = self.generate_grid(bounds=bounds, radius_km=radius_km)
        self.update_status("Grid generated, starting scan...")
        
        # Determine what to scan
        if specific_categories and len(specific_categories) > 0:
            target_schedule = []
            print(f"[INFO] Processing {len(specific_categories)} requested categories...")
            
            for cat_input in specific_categories:
                # Normalize category name (strip whitespace)
                cat_name = cat_input.strip()
                if not cat_name: continue
                
                # Check if it's a predefined formatted category
                if cat_name in categories:
                    # It's a known category configuration
                    target_schedule.append((cat_name, categories[cat_name]))
                    print(f"   + Added Predefined: '{cat_name}' ({len(categories[cat_name])} keywords)")
                else:
                    # It's a custom category/keyword from user input
                    # Treat the input itself as the keyword
                    target_schedule.append((cat_name, [cat_name]))
                    print(f"   + Added Custom: '{cat_name}' (1 keyword)")
            
            if not target_schedule:
                error_msg = "No valid categories selected."
                print(f"[ERROR] {error_msg}")
                raise ValueError(error_msg)
        else:
            target_schedule = list(categories.items())
            print(f"[INFO] Scanning ALL {len(target_schedule)} categories (Full Scan)")
        
        with sync_playwright() as p:
            print(f"[ENGINE] Launching Browser (Headless={HEADLESS})...")
            browser = p.chromium.launch(headless=HEADLESS)
            context = browser.new_context(
                viewport={'width': 1920, 'height': 1080},
                locale='en-US',
                geolocation={'latitude': 24.7136, 'longitude': 46.6753}, # Center of Riyadh
                permissions=['geolocation']
            )
            page = context.new_page()

            total_operations = len(grid_cells) * sum(len(keywords) for _, keywords in target_schedule)
            
            # Runtime Estimation (Metric Alignment)
            avg_delay = (DELAY_RANGE[0] + DELAY_RANGE[1]) / 2
            est_seconds = total_operations * (avg_delay + 4) # +4s buffer for load/scroll
            est_hours = est_seconds / 3600
            
            msg_metrics = (
                f"\n[METRICS PREDICTION]\n"
                f"   - Grid Cells:      {len(grid_cells)} (Target: 60-100)\n"
                f"   - Total Searches:  {total_operations} (Target: 3,600+)\n"
                f"   - Est. Runtime:    {est_hours:.1f} Hours (Target: 2.5-5 hrs)\n"
            )
            print(msg_metrics)
            logging.info(msg_metrics)
            
            self.update_status(f"Starting scan: {total_operations} operations", 0, total_operations)
            
            current_op = 0
            
            for cat_name, keywords in target_schedule:
                print(f"\n[ORCHESTRATOR] Starting Category: {cat_name}")
                logging.info(f"Starting Category: {cat_name}")
                
                for cell_idx, (lat, lng) in enumerate(grid_cells):
                    for keyword in keywords:
                        current_op += 1
                        msg = f"[{current_op}/{total_operations}] Scanning {cat_name} ('{keyword}') at Sector {cell_idx}..."
                        print(msg)
                        logging.info(msg)
                        self.update_status(msg, current_op, total_operations)
                        
                        # LAYER 7: RETRY LOGIC (3 Attempts)
                        MAX_RETRIES = 3
                        for attempt in range(MAX_RETRIES):
                            try:
                                search_url = f"https://www.google.com/maps/search/{keyword}/@{lat},{lng},14.5z"
                                page.goto(search_url, timeout=45000)
                                
                                try:
                                    page.wait_for_selector('div[role="feed"]', timeout=6000)
                                except:
                                    # No results is not a failure of system
                                    logging.warning(f"No results for {keyword} at {cell_idx}")
                                    pass # Continue to extract (might be single result fallback?)
                                    # Actually if no feed, maybe single result or zero.
                                    # We will just proceed to extract whatever is there.
                                
                                self.scroll_feed(page)
                                self.extract_from_page(page, cat_name)
                                self.random_sleep()
                                break # SUCCESS - Exit Retry Loop
                                
                            except Exception as e:
                                err = f"   [RETRY] Attempt {attempt+1}/{MAX_RETRIES} failed: {e}"
                                print(err)
                                logging.error(err)
                                time.sleep(5)
                                if attempt == MAX_RETRIES - 1:
                                    logging.critical(f"Sector {cell_idx} failed permanently.")

            browser.close()
            
        self.export_data()

    def scroll_feed(self, page):
        """Scrolls with human-like behavior."""
        previous_count = 0
        same_count_retries = 0
        
        for i in range(SCROLL_ATTEMPTS):
            scroll_y = random.randint(3000, 6000)
            try:
                page.evaluate(f"document.querySelector('div[role=\"feed\"]').scrollBy(0, {scroll_y})")
            except: 
                pass # Feed might be missing
            
            if i % 3 == 0:
                page.keyboard.press("End")
            
            self.random_sleep(1.5, 3.0)
            
            count = page.locator('div[role="article"]').count()
            if count == previous_count and count > 0:
                same_count_retries += 1
                if same_count_retries > 3: 
                    break
            else:
                same_count_retries = 0
            previous_count = count

    def extract_from_page(self, page, category_group):
        # Wait a bit for dynamic content to load
        try:
            page.wait_for_timeout(1000)  # 1 second for content to render
        except:
            pass
        
        listings = page.locator('div[role="article"]').all()
        
        for listing in listings:
            try:
                # Wait for listing to be visible
                try:
                    listing.wait_for(state="visible", timeout=2000)
                except:
                    pass
                
                # 1. Get Basic Text
                text = listing.inner_text()
                if not text: continue
                lines = text.split('\n')
                name = lines[0] if lines else ""
                if not name: continue
                
                # 2. Extract Rating and Reviews - Direct HTML Element Approach
                rating = 0.0
                reviews = 0
                
                # Get full HTML content for better parsing
                html_content = listing.inner_html()
                aria = listing.get_attribute("aria-label") or ""
                full_text = text
                
                # Method 0: PRIORITY - Target specific Google Maps structure (span[role="img"])
                # This contains "3.9 stars 22 Reviews" in the aria-label
                try:
                    summary_elems = listing.locator('span[role="img"][aria-label*="stars"], span[role="img"][aria-label*="rating"]').all()
                    for elem in summary_elems:
                        aria = elem.get_attribute("aria-label") or ""
                        # Extract Rating like "3.9"
                        r_match = re.search(r'(\d+\.?\d*)\s*(?:stars?|rating)', aria, re.IGNORECASE)
                        if r_match:
                            try:
                                r_val = float(r_match.group(1))
                                if 0.0 < r_val <= 5.0:
                                    rating = r_val
                            except: pass
                        
                        # Extract Reviews like "22 Reviews" or just "22" at the end
                        rev_match = re.search(r'([\d,]+)\s*Reviews?', aria, re.IGNORECASE)
                        if rev_match:
                            try:
                                reviews = int(rev_match.group(1).replace(',', ''))
                            except: pass
                        
                        if rating > 0 and reviews > 0:
                            break
                except:
                    pass

                # Method 1: Try to find rating in button/span with aria-label containing star rating
                try:
                    # Look for button or span with rating info
                    rating_elements = listing.locator('button[aria-label*="star"], span[aria-label*="star"], button[aria-label*="rating"], span[aria-label*="rating"]').all()
                    for elem in rating_elements:
                        aria_label = elem.get_attribute("aria-label") or ""
                        # Pattern: "4.5 stars" or "4.5 out of 5 stars" or "Rated 4.5"
                        match = re.search(r'(\d+\.?\d*)\s*(?:out of|stars?|rating)', aria_label, re.IGNORECASE)
                        if match:
                            try:
                                rating = float(match.group(1))
                                # Also check for reviews in same element
                                # Support "25 reviews", "25", or "(25)"
                                review_match = re.search(r'(?:^|\s|\()([\d,]+)(?:\)|s)?\s*(?:reviews?)?', aria_label, re.IGNORECASE)
                                if review_match:
                                    # Ensure we captured digits found in the aria label, prioritizing ones that look like counts
                                    # This regex is a bit loose, so we rely on context
                                    # Better: look for specifically "X reviews" or just the number near the end
                                    try:
                                        # Specific check for "(25)" or "25 reviews"
                                        rev_m = re.search(r'\(?([\d,]+)\)?\s*reviews?', aria_label, re.IGNORECASE)
                                        if rev_m:
                                             reviews = int(rev_m.group(1).replace(',', ''))
                                    except:
                                        pass
                                break
                            except:
                                pass
                except:
                    pass
                
                # Method 2: Parse from text content - Google Maps format: "4.5 (123 reviews)" or "4.5(123)"
                if rating == 0 or reviews == 0:
                    # Check text across lines (joined) for "4.5 \n (123)" pattern
                    # Use full_text (the inner_text joined)
                    joined_text = full_text.replace('\n', ' ')
                    
                    # Global search on full text for "4.5 (25)" pattern
                    if rating == 0 or reviews == 0:
                        match = re.search(r'(\d+\.?\d*)\s*(?:stars)?\s*\(*\s*([\d,]+)\s*\)*', joined_text)
                        if match:
                             try:
                                r_cand = float(match.group(1))
                                rev_cand = int(match.group(2).replace(',', ''))
                                if 0.0 < r_cand <= 5.0 and rev_cand > 0:
                                    if rating == 0: rating = r_cand
                                    if reviews == 0: reviews = rev_cand
                             except: pass

                    # Check all text lines individually
                    for line in lines:
                        # Pattern 1: "4.5 (123)" or "4.5(123)"
                        # Pattern 1: "4.5 (123)", "4.5(123)", or "4.5 ***** (123)" - allow intervening chars
                        match = re.search(r'(\d+\.?\d*).*?\(([\d,]+)\)', line)
                        if match:
                            try:
                                r_val = float(match.group(1))
                                # Quality check: rating must be 0-5
                                if 0.0 <= r_val <= 5.0:
                                    rating = r_val
                                    reviews = int(match.group(2).replace(',', ''))
                                    break
                            except:
                                pass
                        
                        # Pattern 2: "4.5 stars (123 reviews)"
                        match = re.search(r'(\d+\.?\d*)\s*stars?\s*\(([\d,]+)\s*reviews?\)', line, re.IGNORECASE)
                        if match:
                            try:
                                rating = float(match.group(1))
                                reviews = int(match.group(2).replace(',', ''))
                                break
                            except:
                                pass
                        
                        # Pattern 3: Just rating "4.5"
                        if rating == 0:
                            match = re.search(r'^(\d+\.?\d*)$', line.strip())
                            if match and 0 < float(match.group(1)) <= 5:
                                try:
                                    rating = float(match.group(1))
                                except:
                                    pass
                        
                        # Pattern 4: Just reviews "(123 reviews)" or "123 reviews"
                        if reviews == 0:
                            match = re.search(r'\(?([\d,]+)\s*reviews?\)?', line, re.IGNORECASE)
                            if match:
                                try:
                                    reviews = int(match.group(1).replace(',', ''))
                                except:
                                    pass

                        # Pattern 5: Just "(123)" - strictly digits in parentheses
                        # This catches cases where rating is on previous line or just "(25)" is shown
                        if reviews == 0:
                            match = re.search(r'^\s*\(([\d,]+)\)\s*$', line)
                            if match:
                                try:
                                    reviews = int(match.group(1).replace(',', ''))
                                except:
                                    pass
                
                # Method 3: Search in HTML content for data attributes
                if rating == 0 or reviews == 0:
                    # Look for data attributes or specific classes
                    try:
                        # Google Maps often uses specific patterns in HTML
                        rating_match = re.search(r'(\d+\.?\d*)\s*(?:star|rating)', html_content, re.IGNORECASE)
                        if rating_match and rating == 0:
                            try:
                                rating = float(rating_match.group(1))
                            except:
                                pass
                        
                        review_match = re.search(r'([\d,]+)\s*reviews?', html_content, re.IGNORECASE)
                        if review_match and reviews == 0:
                            try:
                                reviews = int(review_match.group(1).replace(',', ''))
                            except:
                                pass
                    except:
                        pass
                
                # Method 4: Check aria-label one more time with comprehensive patterns
                if rating == 0 or reviews == 0:
                    combined_text = aria + " " + full_text
                    # Comprehensive pattern: "4.5 stars (123 reviews)"
                    match = re.search(r'(\d+\.?\d*)\s*(?:stars?|rating).*?\(?([\d,]+)\s*reviews?\)?', combined_text, re.IGNORECASE)
                    if match:
                        try:
                            if rating == 0:
                                rating = float(match.group(1))
                            if rating == 0:
                                rating = float(match.group(1))
                            if reviews == 0:
                                reviews = int(match.group(2).replace(',', ''))
                        except:
                            pass
                    
                    # Method 5: Fallback - if we have rating but no reviews, look for (N) pattern in full text again
                    if rating > 0 and reviews == 0:
                         match = re.search(r'\(([\d,]+)\)', full_text)
                         if match:
                             try:
                                 reviews = int(match.group(1).replace(',', ''))
                             except: 
                                 pass

                # 3. Coordinate extraction
                link_node = listing.locator("a").first
                href = link_node.get_attribute("href") if link_node.count() > 0 else ""
                lat, lng = self.parse_coordinates(href)
                
                if not lat or not lng: continue
                    
                # 4. Geo-Fence (Strict Riyadh) - ENFORCE STRICT BOUNDARIES
                if not (RIYADH_BOUNDS['south'] <= lat <= RIYADH_BOUNDS['north'] and 
                        RIYADH_BOUNDS['west'] <= lng <= RIYADH_BOUNDS['east']):
                    # logging.warning(f"Discarded out-of-bounds: {name} at {lat}, {lng}")
                    # DEBUG: Print why it failed
                    print(f"[DEBUG] Discarded {name}: {lat}, {lng} (Bounds: {RIYADH_BOUNDS})")
                    continue
                
                # Status Check (Filter Step 4)
                # Slide requires removing "Permanently closed" locations entirely.
                status = "Active"
                
                # Get all text content for status detection
                text_lower = text.lower()
                aria_lower = aria.lower()
                html_lower = html_content.lower()
                combined_status_text = text_lower + " " + aria_lower + " " + html_lower
                
                # Check for permanently closed - SKIP these entirely
                permanent_closed_patterns = [
                    "permanently closed",
                    "permanently shut",
                    "closed permanently",
                    "no longer operating"
                ]
                skip_business = False
                for pattern in permanent_closed_patterns:
                    if pattern in combined_status_text:
                        skip_business = True
                        break
                
                if skip_business:
                    continue  # Skip this business entirely
                
                # Check for temporarily closed
                temp_closed_patterns = [
                    "temporarily closed",
                    "temporarily shut",
                    "closed temporarily",
                    "temporarily unavailable"
                ]
                for pattern in temp_closed_patterns:
                    if pattern in combined_status_text:
                        status = "Temporarily Closed"
                        break
                
                # Check for closed (but not permanently or temporarily)
                if status == "Active":
                    closed_patterns = [
                        "closed",
                        "shut down",
                        "not operating"
                    ]
                    for pattern in closed_patterns:
                        if pattern in combined_status_text:
                            # Make sure it's not about hours
                            if "hours" not in combined_status_text and "open" not in combined_status_text:
                                status = "Closed"
                                break
                
                # Verify it's actually open (not just default)
                if status == "Active":
                    open_indicators = ["open", "operating", "available", "active"]
                    has_open_indicator = any(indicator in combined_status_text for indicator in open_indicators)
                    # For user clarity, if we explicitly found "Open", we can note it, 
                    # but keeping it standardized as "Active" for the system is usually safer.
                    # However, if "Closes" is present, it's definitely Active/Open.
                    if "closes" in combined_status_text or "closing" in combined_status_text:
                        status = "Active" # User request: "Open" -> "Active"
                    elif "open 24 hours" in combined_status_text:
                        status = "Active"
                    elif "open" in combined_status_text:
                        status = "Active"
                
                
                # Google Category Parsing
                google_category = ""
                # Try to find the line with the category (usually line 1 or 2)
                # Structure is often: Name \n Rating . Category . Address \n Status
                # Or: Name \n Category . Address \n Status
                found_category_line = False
                
                for line in lines[1:3]: # Check first couple lines after name
                    if '·' in line:
                        parts = line.split('·')
                        for part in parts:
                            clean_part = part.strip()
                            # It's a category if it's NOT a rating/review count and NOT an address (heuristic)
                            # Check if it looks like rating "4.5 (22)"
                            if re.search(r'\d+\.\d+', clean_part) or re.search(r'\(\d+\)', clean_part):
                                continue
                            # Check if it looks like distance/address
                            if "min" in clean_part or "km" in clean_part or "Road" in clean_part or "St" in clean_part:
                                continue
                            
                            # If we survived checks, it's likely the category
                            google_category = clean_part
                            found_category_line = True
                            break
                    if found_category_line:
                        break
                
                # Fallback if no dot separator found
                if not google_category and len(lines) > 1:
                    clean_line = re.sub(r'[\d\.\(\)]+', '', lines[1]).replace('·', '').strip()
                    if len(clean_line) > 2 and "Road" not in clean_line and "St" not in clean_line:
                        google_category = clean_line

                # 5. Deduplicate
                unique_key = f"{name}_{round(lat, 6)}_{round(lng, 6)}" 
                
                if unique_key not in self.seen_ids:
                    self.seen_ids.add(unique_key)
                    
                    # Try to get more detailed info by checking for rating/review elements
                    try:
                        # Look for star rating elements - multiple selectors
                        rating_selectors = [
                            'span[aria-label*="star"]',
                            'span[aria-label*="rating"]',
                            'div[aria-label*="star"]',
                            'button[aria-label*="star"]',
                            '[class*="rating"]',
                            '[class*="star"]'
                        ]
                        for selector in rating_selectors:
                            try:
                                star_elements = listing.locator(selector).all()
                                for star_elem in star_elements:
                                    star_aria = star_elem.get_attribute("aria-label") or ""
                                    star_text = star_elem.inner_text() or ""
                                    star_match = re.search(r'(\d\.\d)', star_aria + " " + star_text)
                                    if star_match and rating == 0:
                                        rating = float(star_match.group(1))
                                        break
                                if rating > 0:
                                    break
                            except:
                                continue
                        
                        # Look for review count elements - multiple selectors
                        review_selectors = [
                            'span:has-text("review")',
                            'button:has-text("review")',
                            '[class*="review"]',
                            'span[aria-label*="review"]'
                        ]
                        for selector in review_selectors:
                            try:
                                review_elements = listing.locator(selector).all()
                                for review_elem in review_elements:
                                    review_text = review_elem.inner_text() or ""
                                    review_aria = review_elem.get_attribute("aria-label") or ""
                                    review_match = re.search(r'([\d,]+)\s*reviews?', review_text + " " + review_aria, re.IGNORECASE)
                                    if review_match and reviews == 0:
                                        reviews = int(review_match.group(1).replace(',', ''))
                                        break
                                if reviews > 0:
                                    break
                            except:
                                continue
                    except Exception as e:
                        logging.debug(f"Error extracting detailed rating/reviews: {e}")
                        pass  # Fallback to already extracted values
                    
                    business_data = {
                        "Business Name": name,
                        "Category": google_category or category_group,
                        "Category Group": category_group, 
                        "Latitude": round(lat, 6),
                        "Longitude": round(lng, 6),
                        "Review Count": reviews,
                        "Average Rating": round(rating, 1) if rating > 0 else 0.0,
                        "Address": lines[2] if len(lines) > 2 else "",
                        "Status": status,
                        "Place ID": href.split("!1s")[-1].split("!")[0] if "!1s" in href else f"pid_{len(self.seen_ids)}",
                        "Operations Status": status,
                        "Google Maps URL": href,
                        "Scraped At": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                    }
                    self.results[unique_key] = business_data
                    
                    # Save incrementally to JSON file for real-time updates
                    self.save_result_incrementally(business_data)
                    
                    # Debug output with all extracted data
                    debug_info = f"   + Found: {name}"
                    if rating > 0:
                        debug_info += f" | Rating: {rating}"
                    else:
                        debug_info += f" | Rating: N/A"
                    if reviews > 0:
                        debug_info += f" | Reviews: {reviews}"
                    else:
                        debug_info += f" | Reviews: N/A"
                    debug_info += f" | Status: {status}"
                    print(debug_info)
                    logging.info(f"Extracted: {name} | Rating: {rating} | Reviews: {reviews} | Status: {status}")
                
            except Exception as e:
                continue

    def export_data(self):
        # Load ALL results from the JSON file (not just self.results dict)
        # This ensures we export everything that was incrementally saved
        all_results = []
        try:
            import json
            if os.path.exists(self.results_file):
                with open(self.results_file, "r", encoding="utf-8") as f:
                    all_results = json.load(f)
                    if not isinstance(all_results, list):
                        all_results = []
        except:
            pass
        
        # Also include any in-memory results that might not be in file yet
        for key, value in self.results.items():
            # Check if already in all_results
            found = False
            for existing in all_results:
                if (existing.get("Business Name") == value.get("Business Name") and
                    existing.get("Latitude") == value.get("Latitude") and
                    existing.get("Longitude") == value.get("Longitude")):
                    found = True
                    break
            if not found:
                all_results.append(value)
        
        print(f"\n[EXPORT] Saving {len(all_results)} total records (from incremental saves)...")
        logging.info(f"Exporting {len(all_results)} records")
        
        if not all_results:
            print("No data found to export.")
            return

        df = pd.DataFrame(all_results)
        
        # PRE-EXPORT VALIDATION - STRICT GEO-FENCING
        initial_count = len(df)
        df = df[
            (df['Latitude'] >= RIYADH_BOUNDS['south']) & 
            (df['Latitude'] <= RIYADH_BOUNDS['north']) & 
            (df['Longitude'] >= RIYADH_BOUNDS['west']) & 
            (df['Longitude'] <= RIYADH_BOUNDS['east'])
        ]
        
        if len(df) < initial_count:
            msg = f"[GEO-FENCE VALIDATION] Removed {initial_count - len(df)} out-of-bounds records. Only Riyadh businesses exported."
            print(msg)
            logging.warning(msg)
        
        # Remove duplicates based on Place ID or coordinates
        df = df.drop_duplicates(subset=['Place ID'], keep='last')
        df = df.drop_duplicates(subset=['Latitude', 'Longitude', 'Business Name'], keep='last')
        
        # ---------------------------------------------------------
        # GENERATE SESSION STATISTICS (Slide Compliance)
        # ---------------------------------------------------------
        try:
            total_recs = len(df)
            avg_rating = df['Average Rating'].mean() if not df.empty else 0
            avg_reviews = df['Review Count'].mean() if not df.empty else 0
            total_reviews = df['Review Count'].sum() if not df.empty else 0
            
            stats_msg = (
                f"\n[SESSION SUMMARY — {datetime.now().strftime('%H:%M')}]\n"
                f"---------------------------------------\n"
                f"   Total Records:   {total_recs}\n"
                f"   Average Rating:  {avg_rating:.2f} \u2605\n"
                f"   Avg Reviews:     {int(avg_reviews)}\n"
                f"   Total Reviews:   {int(total_reviews):,}\n"
                f"---------------------------------------\n"
            )
            print(stats_msg)
            logging.info(f"Session Stats: Recs={total_recs}, Rating={avg_rating:.2f}")
        except Exception as e:
            print(f"[WARN] Could not calc stats: {e}")

        os.makedirs("data", exist_ok=True)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # Save with timestamp - each scan session gets its own file
        # But the JSON file accumulates all results for real-time viewing
        csv_filename = f"data/riyadh_businesses_{timestamp}.csv"
        df.to_csv(csv_filename, index=False, encoding='utf-8-sig')
        print(f"   -> Saved CSV: {csv_filename} (UTF-8-SIG) with {len(df)} records")
        
        try:
            xlsx_filename = f"data/riyadh_businesses_{timestamp}.xlsx"
            df.to_excel(xlsx_filename, index=False, engine='openpyxl')
            print(f"   -> Saved Excel: {xlsx_filename} with {len(df)} records")
        except Exception as e:
            print(f"Excel export failed (CSV is safe): {e}")

if __name__ == "__main__":
    scraper = RiyadhScraper()
    # Default behavior if run directly: Scan Sample
    scraper.run(specific_category="Specialty Coffee")
