import React from 'react';

const TechnicalArchitecture = () => {
    const layers = [
        { num: 1, icon: '✓', title: 'Orchestrator', desc: 'Category x grid scheduler managing overall scraping workflow.' },
        { num: 2, icon: '#', title: 'Grid Generator', desc: 'Creates 60-100 independent 2km radius cells covering all of Riyadh.' },
        { num: 3, icon: '🔍', title: 'Search Runner', desc: 'Executes bilingual queries (EN + العربية) with delays and anti-blocking.' },
        { num: 4, icon: '< />', title: 'Parser', desc: 'Extracts name, category, coordinates, rating, reviews, address, status, Place ID.' },
        { num: 5, icon: '🔽', title: 'De-duplication', desc: 'Removes duplicates using unique Google Place ID identifier.' },
        { num: 6, icon: '📦', title: 'Exporter', desc: 'Saves results to CSV (UTF-8-sig) and Excel (.xlsx) formats.' },
        { num: 7, icon: '🛡️', title: 'Logging & Retry', desc: 'Error handling, retry logic, and anti-blocking resilience layer.' },
    ];

    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>🏗️</span>
                Technical Architecture – Layered Stack
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '30px' }}>
                <div className="architecture-layers">
                    {layers.map((layer, idx) => (
                        <div key={idx} className="layer-item">
                            <div className="layer-arrow">↓</div>
                            <div className="layer-box">
                                <div className="layer-number">{layer.num}</div>
                                <div className="layer-icon">{layer.icon}</div>
                                <div className="layer-content">
                                    <h4 className="layer-title">{layer.title}</h4>
                                    <p className="layer-desc">{layer.desc}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="system-details">
                    <div className="detail-box">
                        <div className="detail-icon">⚙️</div>
                        <h3 className="detail-title">System Flow</h3>
                        <p className="detail-desc">
                            Data flows from top to bottom through each processing layer, with parallel execution for grid cells and automatic error recovery.
                        </p>
                        <ul className="detail-features">
                            <li>✓ Real-time progress tracking</li>
                            <li>✓ Automatic retry on failures</li>
                            <li>✓ Rate limiting protection</li>
                        </ul>
                    </div>

                    <div className="detail-box">
                        <div className="detail-icon">📊</div>
                        <h3 className="detail-title">Performance Metrics</h3>
                        <div className="metrics-grid-small">
                            <div className="metric-small">
                                <div className="metric-small-value">60-100</div>
                                <div className="metric-small-label">GRID CELLS</div>
                            </div>
                            <div className="metric-small">
                                <div className="metric-small-value">3,600+</div>
                                <div className="metric-small-label">TOTAL SEARCHES</div>
                            </div>
                            <div className="metric-small">
                                <div className="metric-small-value">2-5s</div>
                                <div className="metric-small-label">DELAY/SEARCH</div>
                            </div>
                            <div className="metric-small">
                                <div className="metric-small-value">2.5-5h</div>
                                <div className="metric-small-label">TOTAL RUNTIME</div>
                            </div>
                        </div>
                    </div>

                    <div className="detail-box">
                        <div className="detail-icon">💰</div>
                        <h3 className="detail-title">Output Format</h3>
                        <p className="detail-desc">
                            Dual export format ensures compatibility with Excel, Python, Tableau, Power BI, and GIS tools for heat map creation.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TechnicalArchitecture;
