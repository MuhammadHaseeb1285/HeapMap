import React from 'react';

const ProjectOverview = () => {
    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>🎯</span>
                Project Overview & Business Problem
            </h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '20px' }}>
                <div className="overview-text">
                    <div className="overview-item">
                        <div className="overview-icon">🎯</div>
                        <div>
                            <h3 className="overview-heading">Objective</h3>
                            <p className="overview-desc">
                                Build complete Business Density Heat Maps for Riyadh to visualize competitive landscape and market opportunities.
                            </p>
                        </div>
                    </div>
                    
                    <div className="overview-item">
                        <div className="overview-icon">📋</div>
                        <div>
                            <h3 className="overview-heading">Business Need</h3>
                            <p className="overview-desc">
                                Accurate, complete, geo-precise business listings for 10 strategic niches across Riyadh city.
                            </p>
                        </div>
                    </div>
                    
                    <div className="overview-item">
                        <div className="overview-icon">⚠️</div>
                        <div>
                            <h3 className="overview-heading">Pain Points</h3>
                            <p className="overview-desc">
                                Incomplete coverage, limited search results, missing coordinates, duplicate data, and no strict city boundaries.
                            </p>
                        </div>
                    </div>
                    
                    <div className="overview-item">
                        <div className="overview-icon">📈</div>
                        <div>
                            <h3 className="overview-heading">Outcome</h3>
                            <p className="overview-desc">
                                Reliable dataset for site selection, market analysis, operations planning, and strategic decision-making.
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="overview-diagram">
                    <div className="diagram-center">
                        <div className="center-circle">
                            <div className="center-icon">🏢</div>
                            <div className="center-text">Riyadh Businesses</div>
                        </div>
                    </div>
                    <div className="diagram-nodes">
                        <div className="node node-top">
                            <div className="node-icon">🗺️</div>
                            <div className="node-text">Heat Maps</div>
                        </div>
                        <div className="node node-right">
                            <div className="node-icon">📊</div>
                            <div className="node-text">Analytics</div>
                        </div>
                        <div className="node node-bottom">
                            <div className="node-icon">🧭</div>
                            <div className="node-text">Geo-Precision</div>
                        </div>
                        <div className="node node-left">
                            <div className="node-icon">💰</div>
                            <div className="node-text">Complete Data</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProjectOverview;
