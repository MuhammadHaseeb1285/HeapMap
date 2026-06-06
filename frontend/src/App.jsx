import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Circle, Rectangle, Tooltip } from "react-leaflet";
import LivePerformanceMetrics from "./components/LivePerformanceMetrics";
import LiveDataTable from "./components/LiveDataTable";
import "leaflet/dist/leaflet.css";
import "./App.css";

function App() {
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [datasets, setDatasets] = useState([]);
    const [scanStatus, setScanStatus] = useState({ is_running: false, progress: "Idle", current_op: 0, total_ops: 0 });
    const [activeView, setActiveView] = useState("visualize");
    const [selectedDataset, setSelectedDataset] = useState(null);
    const [stats, setStats] = useState(null);
    const [config, setConfig] = useState(null);
    const [realTimeProgress, setRealTimeProgress] = useState("");
    const [realTimeLocations, setRealTimeLocations] = useState([]);
    const [isWatchingScan, setIsWatchingScan] = useState(false);
    const [showGridCells, setShowGridCells] = useState(false);
    const [gridCells, setGridCells] = useState([]);
    const [showSidebar, setShowSidebar] = useState(false);
    const [riyadhBounds, setRiyadhBounds] = useState({
        north: 24.9,
        south: 24.4,
        east: 46.9,
        west: 46.4
    });

    // Multi-select state
    const PREDEFINED_CATEGORIES = [
        "Specialty Coffee", "Car Wash", "Laundromats", "Padel Courts",
        "Barbers & Salons", "Fast Food / QSR", "Groceries",
        "Pharmacies", "Sweets & Dates", "Gyms & Fitness"
    ];
    const [selectedHubCategories, setSelectedHubCategories] = useState([]);
    const [customCategories, setCustomCategories] = useState([]);
    const [customInput, setCustomInput] = useState("");

    useEffect(() => {

        fetchStatus();
        fetchConfig();
        const interval = setInterval(() => {
            fetchStatus();

            // If watching a scan, fetch real-time results
            if (isWatchingScan && scanStatus.is_running) {
                fetchCurrentResults();
            } else if (isWatchingScan && !scanStatus.is_running) {
                // Scan completed, fetch final results once
                fetchCurrentResults();
                // Optionally stop watching after a delay
                setTimeout(() => {
                    setIsWatchingScan(false);
                }, 5000);
            }
        }, 2000); // Poll every 2 seconds for faster updates
        return () => clearInterval(interval);
    }, [isWatchingScan, scanStatus.is_running]);

    const fetchCurrentResults = async () => {
        try {
            const res = await fetch("http://localhost:8000/current-results");
            const json = await res.json();
            if (json.data && json.data.length > 0) {
                // Show ALL real-time results, do not filter strictly by bounds
                // This ensures points near edges are visible
                setRealTimeLocations(json.data);

                // Update stats
                const data = json.data;
                const totalRecs = data.length;
                const avgRating = data.reduce((sum, d) => sum + (parseFloat(d['Average Rating']) || 0), 0) / totalRecs || 0;
                const avgReviews = data.reduce((sum, d) => sum + (parseInt(d['Review Count']) || 0), 0) / totalRecs || 0;
                const totalReviews = data.reduce((sum, d) => sum + (parseInt(d['Review Count']) || 0), 0);

                setStats({
                    totalRecords: totalRecs,
                    averageRating: avgRating,
                    avgReviews: avgReviews,
                    totalReviews: totalReviews
                });
            }
        } catch (e) {
            console.error("Failed to fetch current results", e);
        }
    };

    const fetchGridCells = async () => {
        try {
            // Use current local config state if available
            let url = "http://localhost:8000/grid-cells";
            if (config) {
                const params = new URLSearchParams();
                if (config.grid_radius) params.append("radius_km", config.grid_radius);
                if (config.bounds) {
                    params.append("north", config.bounds.north);
                    params.append("south", config.bounds.south);
                    params.append("east", config.bounds.east);
                    params.append("west", config.bounds.west);
                }
                url += "?" + params.toString();
            }

            const res = await fetch(url);
            const json = await res.json();
            if (json.cells) {
                setGridCells(json.cells);
            }
        } catch (e) {
            console.error("Failed to fetch grid cells", e);
        }
    };

    const fetchConfig = async () => {
        try {
            const res = await fetch("http://localhost:8000/config");
            if (res.ok) {
                const data = await res.json();
                // Only set if we don't have local overrides? 
                // Actually, on first load/refresh we want the defaults.
                setConfig(data);
                if (data.bounds) {
                    setRiyadhBounds(data.bounds);
                }
            }
        } catch (e) {
            console.error("Failed to fetch config", e);
        }
    };

    // Filter businesses to only show those within active grid cells
    const filterLocationsByGrid = (locations, cells) => {
        if (!cells || cells.length === 0) return locations;
        return locations.filter(loc => {
            const lat = parseFloat(loc.lat || loc.Latitude || loc.latitude);
            const lng = parseFloat(loc.lng || loc.Longitude || loc.longitude);
            if (!lat || !lng) return false;

            // Check if point is in ANY grid cell
            return cells.some(cell => {
                const latOffset = cell.radius_km / 111.12;
                const lngOffset = cell.radius_km / (111.12 * Math.cos(cell.center_lat * Math.PI / 180));
                return (
                    lat >= cell.center_lat - latOffset &&
                    lat <= cell.center_lat + latOffset &&
                    lng >= cell.center_lng - lngOffset &&
                    lng <= cell.center_lng + lngOffset
                );
            });
        });
    };

    const fetchDatasets = async () => {
        /* Datasets removed from UI */
    };

    const fetchStatus = async () => {
        try {
            const res = await fetch("http://localhost:8000/status");
            const data = await res.json();
            setScanStatus(data);
            if (data.progress && data.progress !== "Idle") {
                setRealTimeProgress(data.progress);
            }
            // If scan is not running but status says it is, reset it
            if (!data.is_running && scanStatus.is_running) {
                console.log("Scan status mismatch detected, resetting...");
                setScanStatus({ ...data, is_running: false });
            }
        } catch (e) {
            console.error("Failed to fetch status", e);
            // On error, reset status to allow button to work
            setScanStatus({ is_running: false, progress: "Idle", current_op: 0, total_ops: 0 });
        }
    };

    const loadDataset = async (filename) => {
        setLoading(true);
        // Stop watching live scan when loading a dataset manually
        setIsWatchingScan(false);
        setRealTimeLocations([]);

        try {
            const res = await fetch(`http://localhost:8000/load-dataset/${filename}`);
            const json = await res.json();
            if (json.data) {
                // Show ALL data from the file, do not filter by current bounds
                // This prevents "dummy data" (zero results) if bounds have changed
                setLocations(json.data);
                setSelectedDataset(filename);
                // Stats will be calculated dynamically below
            }
        } catch (e) {
            alert("Error loading dataset: " + e.message);
        } finally {
            setLoading(false);
        }
    };

    const startDeepScan = async () => {
        // Force check current status first
        await fetchStatus();

        // Double-check after fetching status
        const currentStatus = scanStatus;
        if (currentStatus.is_running) {
            alert("A scan is already in progress! Please wait for it to complete.");
            return;
        }

        // Combine categories
        let finalCategories = [...selectedHubCategories, ...customCategories];

        // If nothing selected, it implies ALL CATEGORIES (Backend defaults to all if empty list)
        // But let's be explicit in UI logs
        console.log("Starting scan with categories:", finalCategories.length > 0 ? finalCategories : "ALL CATEGORIES");

        // Immediately set status to prevent double-clicks
        setScanStatus(prev => ({ ...prev, is_running: true, progress: "Starting..." }));

        try {
            // Prepare overrides
            const overrides = {};
            if (config) {
                overrides.radius_km = config.grid_radius;
                overrides.bounds = config.bounds;
            }

            const res = await fetch("http://localhost:8000/start-scan", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    categories: finalCategories,
                    config_overrides: overrides
                }),
            });

            console.log("Response status:", res.status);

            if (res.ok) {
                const result = await res.json();
                console.log("Scan started:", result);
                // Clear previous real-time results for NEW scan
                setRealTimeLocations([]);
                setIsWatchingScan(true);
                setActiveView("visualize"); // Switch to visualize to watch points appear
                // Immediately fetch status to update UI
                setTimeout(() => fetchStatus(), 500);
                // Start polling for results
                setTimeout(() => fetchCurrentResults(), 1000);
            } else {
                const err = await res.json().catch(() => ({ detail: "Unknown error" }));
                console.error("Error starting scan:", err);
                // Reset status on error
                setScanStatus({ is_running: false, progress: "Idle", current_op: 0, total_ops: 0 });
                alert("Error: " + (err.detail || "Failed to start scan"));
            }
        } catch (e) {
            console.error("Failed to start scan:", e);
            // Reset status on error
            setScanStatus({ is_running: false, progress: "Idle", current_op: 0, total_ops: 0 });
            alert("Failed to start scan: " + e.message + "\n\nMake sure the backend server is running on http://localhost:8000");
        }
    };

    const updateConfig = async (newConfig) => {
        // Ephemeral Update Only - Do not save to backend

        // Update local boundary state immediately so the map rectangle moves
        if (newConfig && newConfig.bounds) {
            setRiyadhBounds(newConfig.bounds);
        }

        // Switch to visualize view to show changes immediately
        setActiveView("visualize");
        setShowSidebar(false);
        setShowGridCells(true);

        // Force refresh grid visualization with new local config
        setTimeout(() => fetchGridCells(), 100);
    };

    // CALCULATE FILTERED DATA FOR RENDER
    const rawData = isWatchingScan ? realTimeLocations : locations;
    const filteredData = (showGridCells && gridCells.length > 0)
        ? filterLocationsByGrid(rawData, gridCells)
        : rawData;

    // CALCULATE STATS ON THE FLY
    const calculateStats = (data) => {
        const totalRecs = data.length;
        if (totalRecs === 0) return { totalRecords: 0, averageRating: 0, avgReviews: 0, totalReviews: 0 };

        const avgRating = data.reduce((sum, d) => sum + (parseFloat(d['Average Rating'] || d.rating) || 0), 0) / totalRecs || 0;
        const avgReviews = data.reduce((sum, d) => sum + (parseInt(d['Review Count'] || d.reviews) || 0), 0) / totalRecs || 0;
        const totalReviews = data.reduce((sum, d) => sum + (parseInt(d['Review Count'] || d.reviews) || 0), 0);

        return {
            totalRecords: totalRecs,
            averageRating: avgRating,
            avgReviews: avgReviews,
            totalReviews: totalReviews
        };
    };

    const displayStats = calculateStats(filteredData);

    return (
        <div className="app-container">
            <div className="nav-header">
                <div className="nav-content">
                    <h1 className="logo-text">HeatMap - Riyadh Business Scraper</h1>
                    <div className="nav-buttons">
                        <button
                            className={`nav-btn ${activeView === 'visualize' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveView('visualize');
                                setShowSidebar(false);
                            }}
                        >
                            📊 Visualize Data
                        </button>
                        <button
                            className={`nav-btn ${activeView === 'scan' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveView('scan');
                                setShowSidebar(false);
                            }}
                        >
                            🔍 Run Scraper
                        </button>
                        <button
                            className={`nav-btn ${activeView === 'config' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveView('config');
                                setShowSidebar(false);
                            }}
                        >
                            ⚙️ Configuration
                        </button>
                        <button
                            className={`nav-btn ${activeView === 'metrics' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveView('metrics');
                                setShowSidebar(false);
                            }}
                        >
                            📊 Performance Metrics
                        </button>
                        <button
                            className={`nav-btn ${activeView === 'data' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveView('data');
                                setShowSidebar(false);
                            }}
                        >
                            📋 Data Table
                        </button>
                    </div>
                </div>
            </div>

            {activeView === 'visualize' && (
                <div className="visualize-container" onClick={(e) => {
                    // Close sidebar if clicking outside
                    if (e.target === e.currentTarget && showSidebar) {
                        setShowSidebar(false);
                    }
                }}>
                    <div className="map-layer">
                        <MapContainer
                            center={[24.7136, 46.6753]}
                            zoom={12}
                            style={{ height: "100%", width: "100%" }}
                        >
                            <TileLayer
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; OpenStreetMap contributors'
                            />
                            {/* Riyadh Boundary Box - Strict Geo-Fence */}
                            <Rectangle
                                bounds={[
                                    [riyadhBounds.south, riyadhBounds.west],
                                    [riyadhBounds.north, riyadhBounds.east]
                                ]}
                                pathOptions={{
                                    color: '#fbbf24',
                                    fillColor: 'transparent',
                                    weight: 3,
                                    opacity: 0.9,
                                    dashArray: '10, 5'
                                }}
                            />

                            {/* Grid Cells Visualization - Squares with Density Coloring */}
                            {showGridCells && gridCells.map((cell) => {
                                // Calculate square bounds based on radius
                                const latOffset = cell.radius_km / 111.12;
                                const lngOffset = cell.radius_km / (111.12 * Math.cos(cell.center_lat * Math.PI / 180));

                                const minLat = cell.center_lat - latOffset;
                                const maxLat = cell.center_lat + latOffset;
                                const minLng = cell.center_lng - lngOffset;
                                const maxLng = cell.center_lng + lngOffset;

                                const bounds = [
                                    [minLat, minLng], // South-West
                                    [maxLat, maxLng]  // North-East
                                ];

                                // Calculate Density for this cell
                                let count = 0;
                                let categoryCounts = {};

                                if (filteredData && filteredData.length > 0) {
                                    for (const loc of filteredData) {
                                        // Handle various key casing
                                        const lat = parseFloat(loc.lat || loc.Latitude || loc.latitude);
                                        const lng = parseFloat(loc.lng || loc.Longitude || loc.longitude);
                                        // Use Category Group first, then Category, then fallback
                                        const category = loc['Category Group'] || loc.Category || loc.category || 'Unknown';

                                        if (lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng) {
                                            count++;
                                            categoryCounts[category] = (categoryCounts[category] || 0) + 1;
                                        }
                                    }
                                }

                                const area = (cell.radius_km * 2) * (cell.radius_km * 2); // Area of square (2r * 2r)
                                const density = count / area;

                                // Color Rules - Based on Total Count per Grid
                                let color = '#76FF03'; // Parrot (Sparse < 50)
                                if (count >= 500) color = '#ff0000';      // Red
                                else if (count >= 200) color = '#ffa500'; // Orange
                                else if (count >= 50) color = '#ffff00';  // Yellow

                                return (
                                    <React.Fragment key={cell.id}>
                                        <Rectangle
                                            bounds={bounds}
                                            pathOptions={{
                                                color: '#ffffff',
                                                fillColor: color,
                                                fillOpacity: 0.6,
                                                weight: 2,
                                                opacity: 0.8
                                            }}
                                        >
                                            <Popup>
                                                <div className="popup-content">
                                                    <h3>Grid Sector #{cell.id}</h3>
                                                    <p><strong>Status:</strong> {
                                                        count >= 500 ? 'High' :
                                                            count >= 200 ? 'Medium' :
                                                                count >= 50 ? 'Low' : 'Sparse'
                                                    }</p>
                                                    <p><strong>Total Count:</strong> {count} businesses</p>

                                                    {Object.keys(categoryCounts).length > 0 && (
                                                        <div style={{ marginTop: '10px', borderTop: '1px solid #eee', paddingTop: '5px' }}>
                                                            <strong>By Category:</strong>
                                                            <ul style={{ margin: '5px 0', paddingLeft: '15px', fontSize: '12px' }}>
                                                                {Object.entries(categoryCounts).map(([cat, cnt]) => (
                                                                    <li key={cat}>{cat}: {cnt}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}

                                                    <p><strong>Density:</strong> {Math.round(density)} biz/km²</p>
                                                    <p><strong>Size:</strong> {(cell.radius_km).toFixed(1)} x {(cell.radius_km).toFixed(1)} km</p>
                                                </div>
                                            </Popup>
                                        </Rectangle>
                                        <CircleMarker
                                            center={[cell.center_lat, cell.center_lng]}
                                            radius={0}
                                            opacity={0}
                                            fillOpacity={0}
                                            eventHandlers={{ click: () => { /* propagate or handle if needed */ } }}
                                        >
                                            <Tooltip permanent direction="center" offset={[0, 0]} opacity={0.8} className="centered-tooltip">
                                                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{count}</span>
                                            </Tooltip>
                                        </CircleMarker>
                                    </React.Fragment>
                                );
                            })}
                            {/* Render markers - use filtered data */}
                            {filteredData.map((loc, idx) => {
                                const lat = parseFloat(loc.lat || loc.Latitude || loc.latitude);
                                const lng = parseFloat(loc.lng || loc.Longitude || loc.longitude);
                                if (!lat || !lng) return null;

                                return (
                                    <CircleMarker
                                        key={idx}
                                        center={[lat, lng]}
                                        radius={3}
                                        pathOptions={{
                                            color: '#ef4444',
                                            fillColor: '#ef4444',
                                            fillOpacity: 0.7,
                                            weight: 1
                                        }}
                                    >
                                        <Popup>
                                            <div className="popup-content">
                                                <h4>{loc.name || loc['Business Name']}</h4>
                                                <p><strong>Category:</strong> {loc.category || loc.Category || loc['Category Group']}</p>
                                                <p><strong>Rating:</strong> ⭐ {loc.rating || loc['Average Rating']}</p>
                                                <p><strong>Reviews:</strong> {loc.reviews || loc['Review Count']}</p>
                                            </div>
                                        </Popup>
                                    </CircleMarker>
                                );
                            })}

                        </MapContainer>
                    </div>

                    {/* Toggleable Sidebar */}
                    <button
                        className="sidebar-toggle"
                        onClick={() => setShowSidebar(!showSidebar)}
                    >
                        {showSidebar ? '◀' : '▶'}
                    </button>

                    {showSidebar && (
                        <div className="sidebar-panel">
                            <div className="panel-card">
                                <h2>⚙️ Controls</h2>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button
                                        onClick={() => {
                                            if (!showGridCells) {
                                                fetchGridCells();
                                            }
                                            setShowGridCells(!showGridCells);
                                        }}
                                        className={`btn-refresh ${showGridCells ? 'active' : ''}`}
                                        style={{ background: showGridCells ? 'var(--primary-green)' : 'rgba(255,255,255,0.1)' }}
                                    >
                                        {showGridCells ? '✓' : ''} Grid Cells
                                    </button>
                                </div>
                            </div>

                            <div className="stats-panel">
                                <h3>📊 {isWatchingScan && scanStatus.is_running ? 'Live Scan' : 'Dataset'} Statistics</h3>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <div className="stat-icon">📊</div>
                                        <div className="stat-value">{displayStats.totalRecords}</div>
                                        <div className="stat-label">Total Records</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-icon">⭐</div>
                                        <div className="stat-value">{displayStats.averageRating.toFixed(2)}</div>
                                        <div className="stat-label">Avg Rating</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-icon">💬</div>
                                        <div className="stat-value">{Math.round(displayStats.avgReviews)}</div>
                                        <div className="stat-label">Avg Reviews</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-icon">📈</div>
                                        <div className="stat-value">{displayStats.totalReviews.toLocaleString()}</div>
                                        <div className="stat-label">Total Reviews</div>
                                    </div>
                                </div>
                            </div>

                            {isWatchingScan && scanStatus.is_running && (
                                <div className="watching-banner">
                                    <div className="watching-icon">👁️</div>
                                    <div className="watching-text">
                                        <strong>Watching Live Scan</strong>
                                        <p>Points appearing in real-time...</p>
                                    </div>
                                    <button
                                        className="btn-stop-watch"
                                        onClick={() => {
                                            setIsWatchingScan(false);
                                            setRealTimeLocations([]);
                                        }}
                                    >
                                        Stop Watching
                                    </button>
                                </div>
                            )}

                            {showGridCells && gridCells.length > 0 && (
                                <div className="grid-info-box">
                                    <div className="grid-info-icon">⚏</div>
                                    <div className="grid-info-text">
                                        <strong>Grid: {gridCells.length} cells</strong>
                                        <p>{gridCells[0]?.radius_km || 2}km radius, 0% overlap (Independent)</p>
                                    </div>
                                </div>
                            )}

                            <div className="points-counter">
                                <span>Points on Map (Filtered):</span>
                                <span className="counter-value">
                                    {filteredData.length}
                                </span>
                            </div>
                            <div className="bounds-info">
                                <small>Boundaries: {riyadhBounds.south}°-{riyadhBounds.north}°N, {riyadhBounds.west}°-{riyadhBounds.east}°E</small>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {activeView === 'scan' && (
                <div className="scan-container">
                    <div className="scan-panel xp-full-width">
                        <div className="scan-header-section">
                            <h2>🔍 Start New Scan</h2>
                            <p className="scan-subtitle">Configure and launch a deep scrape of Riyadh business data</p>
                        </div>

                        <div className="scan-grid-layout">
                            {/* LEFT COLUMN: CONFIGURATION */}
                            <div className="scan-config-column">
                                <div className="warning-box">
                                    ⚠️ <strong>Warning:</strong> Full scans take 2-5 hours.<br />
                                    Do not close the backend terminal. Keep this window open.
                                </div>

                                <div className="form-group">
                                    <label>Quick Select (Predefined)</label>
                                    <div className="category-grid">
                                        {PREDEFINED_CATEGORIES.map(cat => (
                                            <button
                                                key={cat}
                                                className={`cat-chip ${selectedHubCategories.includes(cat) ? 'selected' : ''}`}
                                                onClick={() => {
                                                    if (selectedHubCategories.includes(cat)) {
                                                        setSelectedHubCategories(prev => prev.filter(c => c !== cat));
                                                    } else {
                                                        setSelectedHubCategories(prev => [...prev, cat]);
                                                    }
                                                }}
                                                disabled={scanStatus.is_running}
                                            >
                                                {cat} {selectedHubCategories.includes(cat) && '✓'}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="selection-actions">
                                        <button
                                            className="link-btn"
                                            onClick={() => setSelectedHubCategories([...PREDEFINED_CATEGORIES])}
                                            disabled={scanStatus.is_running}
                                        >
                                            Select All
                                        </button>
                                        <button
                                            className="link-btn"
                                            onClick={() => setSelectedHubCategories([])}
                                            disabled={scanStatus.is_running}
                                        >
                                            Clear Selection
                                        </button>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>Add Custom Category</label>
                                    <div className="custom-input-group">
                                        <input
                                            type="text"
                                            className="config-input"
                                            placeholder="e.g. 'Vegan Restaurants'"
                                            value={customInput}
                                            onChange={(e) => setCustomInput(e.target.value)}
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter') {
                                                    if (customInput.trim()) {
                                                        setCustomCategories(prev => [...prev, customInput.trim()]);
                                                        setCustomInput("");
                                                    }
                                                }
                                            }}
                                            disabled={scanStatus.is_running}
                                        />
                                        <button
                                            className="btn-add"
                                            onClick={() => {
                                                if (customInput.trim()) {
                                                    setCustomCategories(prev => [...prev, customInput.trim()]);
                                                    setCustomInput("");
                                                }
                                            }}
                                            disabled={scanStatus.is_running}
                                        >
                                            + Add
                                        </button>
                                    </div>
                                </div>

                                {customCategories.length > 0 && (
                                    <div className="custom-chips-area">
                                        {customCategories.map((cat, idx) => (
                                            <span key={idx} className="custom-chip">
                                                {cat}
                                                <button
                                                    onClick={() => setCustomCategories(prev => prev.filter((_, i) => i !== idx))}
                                                    disabled={scanStatus.is_running}
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className="scan-summary">
                                    Items to Scan: <strong>{selectedHubCategories.length + customCategories.length > 0 ? selectedHubCategories.length + customCategories.length : "ALL (Full Scan)"}</strong>
                                </div>

                                <button
                                    className="action-btn"
                                    disabled={scanStatus.is_running}
                                    onClick={() => {
                                        startDeepScan();
                                    }}
                                >
                                    {scanStatus.is_running ? "⏳ Scan in Progress..." : "🚀 Start Deep Scan"}
                                </button>
                            </div>

                            {/* RIGHT COLUMN: STATUS */}
                            <div className="scan-status-column">
                                <div className="status-section full-height">
                                    <h3>📡 Real-Time Status</h3>
                                    <div className="status-box large-status">
                                        <div className="status-line">
                                            <strong>Status:</strong> <span className={scanStatus.is_running ? "status-tag running" : "status-tag idle"}>
                                                {scanStatus.is_running ? "🟢 Running" : "⚪ Idle"}
                                            </span>
                                        </div>
                                        <div className="status-line large-text">
                                            <strong>Progress:</strong><br />
                                            {scanStatus.progress || "Idle"}
                                        </div>
                                        {realTimeProgress && (
                                            <div className="status-line">
                                                <strong>Current Action:</strong><br />
                                                <span className="console-text">{realTimeProgress}</span>
                                            </div>
                                        )}
                                        {scanStatus.current_op > 0 && scanStatus.total_ops > 0 && (
                                            <div className="status-line mt-4">
                                                <strong>Operations:</strong> {scanStatus.current_op} / {scanStatus.total_ops}
                                                <div className="progress-bar large-bar">
                                                    <div
                                                        className="progress-fill"
                                                        style={{ width: `${(scanStatus.current_op / scanStatus.total_ops) * 100}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {scanStatus.is_running && (
                                        <div className="info-box green mt-4">
                                            <div className="info-icon">ℹ️</div>
                                            <div>
                                                <h4>Scan Running</h4>
                                                <p>Switch to the <strong>Visualize</strong> tab to watch points appear on the map in real-time!</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeView === 'config' && (
                <div className="config-container">
                    <div className="config-panel">
                        <h2>⚙️ Configuration Settings</h2>
                        <p className="config-subtitle">Customize grid density, boundaries, delays, and categories</p>

                        {config && (
                            <div className="config-sections">
                                <div className="config-section">
                                    <h3>📍 Geographic Boundaries</h3>
                                    <div className="config-grid">
                                        <div className="config-item">
                                            <label>North</label>
                                            <input
                                                type="number"
                                                step="0.0001"
                                                value={config.bounds?.north || 24.9}
                                                onChange={(e) => setConfig({ ...config, bounds: { ...config.bounds, north: parseFloat(e.target.value) } })}
                                                className="config-input"
                                            />
                                        </div>
                                        <div className="config-item">
                                            <label>South</label>
                                            <input
                                                type="number"
                                                step="0.0001"
                                                value={config.bounds?.south || 24.4}
                                                onChange={(e) => setConfig({ ...config, bounds: { ...config.bounds, south: parseFloat(e.target.value) } })}
                                                className="config-input"
                                            />
                                        </div>
                                        <div className="config-item">
                                            <label>East</label>
                                            <input
                                                type="number"
                                                step="0.0001"
                                                value={config.bounds?.east || 46.9}
                                                onChange={(e) => setConfig({ ...config, bounds: { ...config.bounds, east: parseFloat(e.target.value) } })}
                                                className="config-input"
                                            />
                                        </div>
                                        <div className="config-item">
                                            <label>West</label>
                                            <input
                                                type="number"
                                                step="0.0001"
                                                value={config.bounds?.west || 46.4}
                                                onChange={(e) => setConfig({ ...config, bounds: { ...config.bounds, west: parseFloat(e.target.value) } })}
                                                className="config-input"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="config-section">
                                    <h3>⚏ Grid Settings</h3>
                                    <div className="config-item">
                                        <label>Grid Radius (km)</label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            value={config.grid_radius || 2.0}
                                            onChange={(e) => setConfig({ ...config, grid_radius: parseFloat(e.target.value) })}
                                            className="config-input"
                                        />
                                        <small>Smaller = finer coverage but slower (1.5km = ~150 cells, 2km = ~80 cells)</small>
                                    </div>
                                </div>

                                <div className="config-section">
                                    <h3>⏱️ Anti-Blocking Delays</h3>
                                    <div className="config-grid">
                                        <div className="config-item">
                                            <label>Min Delay (seconds)</label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={config.delay_range?.[0] || 2}
                                                onChange={(e) => setConfig({ ...config, delay_range: [parseFloat(e.target.value), config.delay_range?.[1] || 5] })}
                                                className="config-input"
                                            />
                                        </div>
                                        <div className="config-item">
                                            <label>Max Delay (seconds)</label>
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={config.delay_range?.[1] || 5}
                                                onChange={(e) => setConfig({ ...config, delay_range: [config.delay_range?.[0] || 2, parseFloat(e.target.value)] })}
                                                className="config-input"
                                            />
                                        </div>
                                    </div>
                                    <small>Higher delays = safer from IP blocking. Default: 2-5 seconds</small>
                                </div>

                                <button
                                    className="action-btn"
                                    onClick={() => updateConfig(config)}
                                >
                                    💾 Save Configuration
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeView === 'metrics' && (
                <div className="metrics-container">
                    <LivePerformanceMetrics
                        scanStatus={scanStatus}
                        datasets={datasets}
                        realTimeLocations={filteredData}
                        locations={filteredData}
                        config={config}
                    />
                </div>
            )}

            {activeView === 'data' && (
                <div className="data-table-container">
                    <LiveDataTable
                        scanStatus={scanStatus}
                        realTimeLocations={filteredData}
                        locations={filteredData}
                        isWatchingScan={isWatchingScan}
                    />
                </div>
            )}
        </div>
    );
}

export default App;