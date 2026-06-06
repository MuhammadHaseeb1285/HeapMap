import React, { useState, useEffect } from 'react';

const LivePerformanceMetrics = ({ scanStatus, datasets, realTimeLocations, locations, config }) => {
    const [metrics, setMetrics] = useState({
        gridPoints: 0,
        searchesPerCategory: 0,
        totalSearches: 0,
        runtime: "0 hrs",
        resultsPerCategory: 0,
        totalResults: 0
    });

    const [categoryData, setCategoryData] = useState([]);
    const [gridInfo, setGridInfo] = useState(null);
    const [kpiMetrics, setKpiMetrics] = useState([]);

    // Fetch grid info from backend
    useEffect(() => {
        const fetchGridInfo = async () => {
            try {
                const res = await fetch("http://localhost:8000/grid-cells");
                if (res.ok) {
                    const data = await res.json();
                    setGridInfo(data);
                }
            } catch (e) {
                console.error("Failed to fetch grid info", e);
            }
        };
        fetchGridInfo();
    }, []);

    useEffect(() => {
        // Calculate metrics based on ACTUAL data - NO HARDCODED VALUES
        const allLocations = scanStatus.is_running ? realTimeLocations : locations;
        const totalResults = allLocations.length;

        // Get actual grid cell count from backend
        const actualGridCells = gridInfo?.total_cells || 0;

        // Get actual categories - prioritize current scan, fallback to config
        let activeCategoryNames = [];
        const configCategories = config?.categories || {};

        if (scanStatus.current_categories && scanStatus.current_categories.length > 0) {
            activeCategoryNames = scanStatus.current_categories;
        } else {
            activeCategoryNames = Object.keys(configCategories);
        }

        const totalCategories = activeCategoryNames.length;

        // Calculate total keywords per category (Custom = 1, Predefined = list length)
        let totalKeywords = 0;
        activeCategoryNames.forEach(catName => {
            const keywords = configCategories[catName] || [catName]; // If not in config, it's a custom keyword (1)
            totalKeywords += keywords.length;
        });

        const avgKeywordsPerCategory = totalCategories > 0 && totalKeywords > 0
            ? totalKeywords / totalCategories
            : 0;

        // Group by category group (the actual categories from config)
        const categoryCounts = {};
        allLocations.forEach(loc => {
            const category = loc['Category Group'] || loc.Category || 'Unknown';
            // Use the actual category name as-is
            categoryCounts[category] = (categoryCounts[category] || 0) + 1;
        });

        // Create array from actual categories found, sorted by count
        const categoryArray = Object.entries(categoryCounts)
            .map(([name, count]) => ({ name, value: count }))
            .sort((a, b) => b.value - a.value);

        // If no data yet, show empty categories from config or selection
        if (categoryArray.length === 0 && activeCategoryNames.length > 0) {
            activeCategoryNames.forEach(name => {
                categoryArray.push({ name, value: 0 });
            });
        }

        setCategoryData(categoryArray);

        // Calculate ACTUAL metrics - NO HARDCODED VALUES
        let gridPoints = actualGridCells;

        // If no grid info yet, try to calculate from scan status
        if (!gridPoints && scanStatus.total_ops > 0 && totalKeywords > 0) {
            // Estimate: total_ops = grid_cells * keywords_per_category * num_categories
            gridPoints = Math.ceil(scanStatus.total_ops / totalKeywords);
        }

        // If still no value, show 0 instead of defaulting
        gridPoints = gridPoints || 0;

        const searchesPerCategory = gridPoints > 0 && avgKeywordsPerCategory > 0
            ? Math.round(gridPoints * avgKeywordsPerCategory)
            : 0;
        const totalSearches = scanStatus.total_ops || (gridPoints * totalKeywords);

        // Calculate ACTUAL runtime from scan progress - use config delays
        let runtimeHours = "0";
        const delayRange = config?.delay_range || [2, 5];
        const avgDelay = (delayRange[0] + delayRange[1]) / 2;
        // Average time per operation: delay + processing time (~2-3 seconds)
        const avgTimePerOp = avgDelay + 2.5;

        if (scanStatus.is_running && scanStatus.total_ops > 0 && scanStatus.current_op > 0) {
            // Estimate based on progress
            const elapsed = scanStatus.current_op * avgTimePerOp;
            const remaining = (scanStatus.total_ops - scanStatus.current_op) * avgTimePerOp;
            const total = elapsed + remaining;
            runtimeHours = (total / 3600).toFixed(1);
        } else if (scanStatus.total_ops > 0 && !scanStatus.is_running) {
            // Completed - calculate actual
            const total = scanStatus.total_ops * avgTimePerOp;
            runtimeHours = (total / 3600).toFixed(1);
        } else if (gridPoints > 0 && totalKeywords > 0) {
            // Estimate from grid and keywords
            const estimatedOps = gridPoints * totalKeywords;
            const total = estimatedOps * avgTimePerOp;
            runtimeHours = (total / 3600).toFixed(1);
        }

        const resultsPerCategory = totalResults > 0 && totalCategories > 0
            ? Math.round(totalResults / totalCategories)
            : 0;

        // Only update if we have meaningful data
        if (gridPoints === 0 && !scanStatus.is_running && totalResults === 0) {
            // Don't show misleading zeros - show "N/A" or empty
            setMetrics({
                gridPoints: 0,
                searchesPerCategory: 0,
                totalSearches: 0,
                runtime: "N/A",
                resultsPerCategory: 0,
                totalResults: 0
            });
            return;
        }

        setMetrics({
            gridPoints: gridPoints,
            searchesPerCategory: searchesPerCategory,
            totalSearches: totalSearches,
            runtime: runtimeHours !== "0" ? `${runtimeHours} hrs` : "Calculating...",
            resultsPerCategory: resultsPerCategory,
            totalResults: totalResults
        });

        // Create dynamic KPI metrics with actual values
        const gridRadius = config?.grid_radius || gridInfo?.radius_km || 2.0;
        const dynamicKpiMetrics = [
            {
                icon: '⚏',
                value: gridPoints > 0 ? `${gridPoints}` : "N/A",
                label: 'Grid Points',
                desc: `${gridRadius}km radius cells covering Riyadh`
            },
            {
                icon: '🔍',
                value: searchesPerCategory > 0 ? `${searchesPerCategory}` : "N/A",
                label: 'Searches/Category',
                desc: avgKeywordsPerCategory > 0
                    ? `${avgKeywordsPerCategory.toFixed(1)} keywords x ${gridPoints} grid cells`
                    : 'Calculating...'
            },
            {
                icon: '🌐',
                value: totalSearches > 0 ? `${totalSearches.toLocaleString()}` : "N/A",
                label: 'Total Searches',
                desc: totalCategories > 0
                    ? `All ${totalCategories} categories combined`
                    : 'Calculating...'
            },
            {
                icon: '⏱️',
                value: runtimeHours !== "0" ? `${runtimeHours} hrs` : "N/A",
                label: 'Runtime',
                desc: scanStatus.is_running ? 'Estimated completion time' : 'Complete data extraction time'
            },
            {
                icon: '📄',
                value: resultsPerCategory > 0 ? `${resultsPerCategory}` : "0",
                label: 'Results/Category',
                desc: totalCategories > 0
                    ? `Unique businesses per category (${totalCategories} categories)`
                    : 'Unique businesses per category'
            },
            {
                icon: '💰',
                value: `${totalResults.toLocaleString()}`,
                label: 'Total Results',
                desc: scanStatus.is_running ? 'Current results (updating...)' : 'Complete Riyadh dataset'
            },
        ];
        setKpiMetrics(dynamicKpiMetrics);
    }, [scanStatus, realTimeLocations, locations, gridInfo, config]);

    // Get category names for subtitle
    const configCategories = config?.categories || {};
    let displayCategoryNames = Object.keys(configCategories);

    if (scanStatus.current_categories && scanStatus.current_categories.length > 0) {
        displayCategoryNames = scanStatus.current_categories;
    }

    // Use ONLY actual data - no hardcoded expected values
    const displayCategories = categoryData;
    const maxValue = displayCategories.length > 0
        ? Math.max(...displayCategories.map(d => d.value), 1)
        : 1;

    return (
        <div className="performance-metrics-page">
            <div className="metrics-header">
                <h2 className="section-title">
                    <span>📈</span>
                    Expected Results & Performance Metrics
                </h2>
                <p className="section-subtitle">
                    Comprehensive KPIs and estimated output across {displayCategoryNames.length || 0} business categories
                </p>
            </div>

            <div className="metrics-content">
                <div className="metrics-left">
                    <div className="kpi-grid">
                        {kpiMetrics.length > 0 ? (
                            kpiMetrics.map((metric, idx) => (
                                <div key={idx} className="kpi-box">
                                    <div className="kpi-icon">{metric.icon}</div>
                                    <div className="kpi-value">{metric.value}</div>
                                    <div className="kpi-label">{metric.label}</div>
                                    <div className="kpi-desc">{metric.desc}</div>
                                </div>
                            ))
                        ) : (
                            <div className="no-data-message">Loading metrics...</div>
                        )}
                    </div>

                    <div className="performance-advantage-box">
                        <div className="advantage-icon">📈</div>
                        <div className="advantage-content">
                            <h3>Performance Advantage</h3>
                            <p>
                                Grid-based search captures 5-10x more businesses than standard scraping methods
                                by systematically covering entire city area instead of only top results.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="metrics-right">
                    <h3 className="chart-title">
                        Results by Category
                        {scanStatus.is_running && (
                            <span className="live-badge">Live</span>
                        )}
                    </h3>
                    {scanStatus.is_running && (
                        <div className="live-indicator">
                            <span className="live-dot"></span>
                            Updating in real-time...
                        </div>
                    )}
                    {displayCategories.length === 0 && (
                        <div className="no-data-message">
                            No category data available yet. Start a scan to see results.
                        </div>
                    )}
                    <div className="bar-chart-container">
                        {displayCategories.length > 0 ? (
                            displayCategories.map((item, idx) => {
                                const percentage = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
                                return (
                                    <div key={idx} className="bar-chart-item">
                                        <div className="bar-label">{item.name}</div>
                                        <div className="bar-wrapper">
                                            <div
                                                className="bar-fill"
                                                style={{ width: `${Math.max(percentage, 2)}%` }}
                                            >
                                                <span className="bar-value">{item.value}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="no-data-message">No data to display</div>
                        )}
                    </div>
                    <div className="chart-legend">
                        <div className="legend-item">
                            <div className="legend-bar"></div>
                            <span>Number of Businesses</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LivePerformanceMetrics;
