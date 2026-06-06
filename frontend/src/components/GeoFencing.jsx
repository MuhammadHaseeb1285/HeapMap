import React from 'react';

const GeoFencing = () => {
    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>📍</span>
                Target Location & Geo-Fencing (Riyadh Only)
            </h2>
            <p className="section-subtitle">
                High-precision location data with strict geographic boundaries
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '30px' }}>
                <div className="geo-visual">
                    <div className="geo-grid">
                        <div className="geo-boundary">
                            <div className="boundary-corner corner-tl"></div>
                            <div className="boundary-corner corner-tr"></div>
                            <div className="boundary-corner corner-bl"></div>
                            <div className="boundary-corner corner-br"></div>
                            <div className="boundary-label">
                                <div className="boundary-icon">📍</div>
                                <div className="boundary-text">Riyadh</div>
                            </div>
                        </div>
                    </div>
                    <div className="geo-legend">
                        <div className="legend-item">
                            <div className="legend-color" style={{ background: '#fbbf24' }}></div>
                            <span>Gold Boundary: Riyadh City Limits</span>
                        </div>
                    </div>
                </div>
                
                <div className="geo-specs">
                    <div className="spec-box">
                        <div className="spec-icon">🏢</div>
                        <h3 className="spec-title">Geographic Boundaries</h3>
                        <div className="spec-grid">
                            <div className="spec-item">
                                <div className="spec-label">NORTH</div>
                                <div className="spec-value">24.9°N</div>
                            </div>
                            <div className="spec-item">
                                <div className="spec-label">SOUTH</div>
                                <div className="spec-value">24.4°N</div>
                            </div>
                            <div className="spec-item">
                                <div className="spec-label">EAST</div>
                                <div className="spec-value">46.9°E</div>
                            </div>
                            <div className="spec-item">
                                <div className="spec-label">WEST</div>
                                <div className="spec-value">46.4°E</div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="spec-box">
                        <div className="spec-icon">#️⃣</div>
                        <h3 className="spec-title">Coordinate Precision</h3>
                        <p className="spec-desc">6-decimal place precision for latitude and longitude</p>
                        <div className="precision-badge">
                            <span className="badge-icon">📏</span>
                            <span className="badge-text">Accuracy: ±0.1 meters (10 cm)</span>
                        </div>
                        <p className="spec-desc" style={{ marginTop: '10px' }}>
                            Perfect for high-resolution mapping and density analysis
                        </p>
                    </div>
                    
                    <div className="spec-box">
                        <div className="spec-icon">✅</div>
                        <h3 className="spec-title">Validation Rules</h3>
                        <ul className="validation-list">
                            <li>✓ Discard results outside boundary box</li>
                            <li>✓ Validate within city limits pre-export</li>
                            <li>✓ Adjustable boundaries for custom zones</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GeoFencing;
