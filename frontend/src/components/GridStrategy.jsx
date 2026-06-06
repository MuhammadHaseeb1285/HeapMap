import React from 'react';

const GridStrategy = () => {
    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>🔍</span>
                Our Solution – Grid-Based Search Strategy
            </h2>
            <p className="section-subtitle">
                100% coverage through systematic grid-based search with bilingual keywords and smart de-duplication
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '30px' }}>
                <div className="grid-visual">
                    <h3 style={{ color: 'var(--primary-green)', marginBottom: '15px' }}>Riyadh Grid Division</h3>
                    <div className="grid-display">
                        {Array.from({ length: 64 }).map((_, i) => (
                            <div
                                key={i}
                                className={`grid-cell ${i % 8 < 3 ? 'active' : i % 8 < 6 ? 'medium' : ''}`}
                            />
                        ))}
                    </div>
                    <div style={{ marginTop: '15px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <div>60-100 Grid Cells</div>
                        <div>2km radius per cell with 0% overlap (Independent)</div>
                    </div>
                </div>

                <div className="process-steps">
                    <div className="process-step">
                        <div className="step-number">1</div>
                        <div className="step-content">
                            <div className="step-icon">⚏</div>
                            <div className="step-text">
                                <strong>Grid Generation</strong>
                                <p>Divide Riyadh into ~60 independent 2km radius cells</p>
                                <span className="step-keywords">EN • AR</span>
                            </div>
                        </div>
                    </div>

                    <div className="process-step">
                        <div className="step-number">2</div>
                        <div className="step-content">
                            <div className="step-icon">🔤</div>
                            <div className="step-text">
                                <strong>Bilingual Search</strong>
                                <p>Run English + Arabic keywords per cell (e.g., "Coffee" + "قهوة")</p>
                                <span className="step-keywords">العربية • EN</span>
                            </div>
                        </div>
                    </div>

                    <div className="process-step">
                        <div className="step-number">3</div>
                        <div className="step-content">
                            <div className="step-icon">⬇️</div>
                            <div className="step-text">
                                <strong>Data Extraction</strong>
                                <p>Parse name, category, coordinates, reviews, rating, address, Place ID</p>
                            </div>
                        </div>
                    </div>

                    <div className="process-step">
                        <div className="step-number">4</div>
                        <div className="step-content">
                            <div className="step-icon">🔽</div>
                            <div className="step-text">
                                <strong>De-duplication by Place ID</strong>
                                <p>Remove duplicates using unique Google Place ID identifier</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="anti-blocking-banner">
                <div className="banner-icon">🛡️</div>
                <div className="banner-text">
                    Anti-blocking measures: Random delays (2-5s), human-like scrolling, rate limiting for safe scraping
                </div>
            </div>
        </div>
    );
};

export default GridStrategy;
