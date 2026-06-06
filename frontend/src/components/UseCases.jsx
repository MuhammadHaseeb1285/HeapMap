import React from 'react';

const UseCases = () => {
    const useCases = [
        {
            icon: '📍',
            title: 'Site Selection & Network Expansion',
            desc: 'Identify under-served areas with low business density for optimal new location placement. Maximize market coverage and minimize cannibalization.',
            keyword: 'Strategic Growth'
        },
        {
            icon: '👥',
            title: 'Competitive Landscape Analysis',
            desc: 'Visualize competitor concentration, identify saturated markets, and discover white-space opportunities for differentiation.',
            keyword: 'Market Intelligence'
        },
        {
            icon: '🎯',
            title: 'Marketing & Territory Planning',
            desc: 'Optimize sales territories based on business density, allocate marketing budgets geographically, and target high-opportunity zones.',
            keyword: 'Targeted Campaigns'
        },
        {
            icon: '🚚',
            title: 'Operations Coverage & Service Gaps',
            desc: 'Detect under-served neighborhoods for delivery services, identify service radius gaps, and improve operational efficiency.',
            keyword: 'Service Optimization'
        },
    ];

    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>💼</span>
                Use Cases - Business Density Heat Maps
            </h2>
            <p className="section-subtitle">
                Transform scraped data into actionable business intelligence using geographic visualization
            </p>
            
            <div className="use-cases-grid">
                {useCases.map((useCase, idx) => (
                    <div key={idx} className="use-case-card">
                        <div className="use-case-icon">{useCase.icon}</div>
                        <h3 className="use-case-title">{useCase.title}</h3>
                        <p className="use-case-desc">{useCase.desc}</p>
                        <div className="use-case-keyword">{useCase.keyword}</div>
                    </div>
                ))}
            </div>
            
            <div className="code-snippet">
                <div className="code-header">Python Code - Create Heat Map with Folium</div>
                <pre className="code-content">
{`import pandas as pd
import folium
from folium.plugins import HeatMap

# Load scraped data
df = pd.read_csv('riyadh_businesses.csv')`}
                </pre>
            </div>
        </div>
    );
};

export default UseCases;
