import React from 'react';

const PerformanceMetrics = () => {
    const metrics = [
        { icon: '⚏', value: '60-100', label: 'Grid Points', desc: '2km radius cells covering Riyadh' },
        { icon: '🔍', value: '360-600', label: 'Searches/Category', desc: '6 keywords x 60-100 grid cells' },
        { icon: '🌐', value: '3,600-6,000', label: 'Total Searches', desc: 'All 10 categories combined' },
        { icon: '⏱️', value: '2.5-5 hrs', label: 'Runtime', desc: 'Complete data extraction time' },
        { icon: '📄', value: '150-500', label: 'Results/Category', desc: 'Unique businesses per category' },
        { icon: '💰', value: '1,500-5,000', label: 'Total Results', desc: 'Complete Riyadh dataset' },
    ];

    const categoryData = [
        { name: 'Coffee', value: 275 },
        { name: 'Car Wash', value: 320 },
        { name: 'Laundry', value: 235 },
        { name: 'Padel', value: 180 },
        { name: 'Barbers', value: 445 },
        { name: 'Fast Food', value: 380 },
        { name: 'Grocery', value: 345 },
        { name: 'Pharmacy', value: 180 },
        { name: 'Sweets', value: 160 },
        { name: 'Gyms', value: 310 },
    ];

    const maxValue = Math.max(...categoryData.map(d => d.value));

    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>📈</span>
                Expected Results & Performance Metrics
            </h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '30px' }}>
                <div>
                    <div className="metrics-grid">
                        {metrics.map((metric, idx) => (
                            <div key={idx} className="metric-box">
                                <div className="metric-icon">{metric.icon}</div>
                                <div className="metric-value">{metric.value}</div>
                                <div className="metric-label">{metric.label}</div>
                                <div className="metric-desc">{metric.desc}</div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="performance-advantage">
                        <div className="advantage-icon">📈</div>
                        <div className="advantage-text">
                            Grid-based search captures 5-10x more businesses than standard scraping methods by systematically covering entire city area instead of only top results.
                        </div>
                    </div>
                </div>
                
                <div>
                    <h3 style={{ color: 'var(--primary-green)', marginBottom: '20px' }}>
                        Expected Results by Category
                    </h3>
                    <div className="bar-chart">
                        {categoryData.map((item, idx) => (
                            <div key={idx} className="bar-item">
                                <div className="bar-label">{item.name}</div>
                                <div className="bar-container">
                                    <div 
                                        className="bar-fill"
                                        style={{ width: `${(item.value / maxValue) * 100}%` }}
                                    >
                                        <span className="bar-value">{item.value}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PerformanceMetrics;
