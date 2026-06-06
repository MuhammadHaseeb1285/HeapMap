import React from 'react';

const KeyFeatures = () => {
    const features = [
        {
            title: 'Grid-Based Coverage',
            desc: 'Not limited to top 60-100 results. Systematic grid search ensures ALL businesses are found, including less popular ones.',
            highlight: '100% Geographic Coverage',
            icon: '⚏'
        },
        {
            title: 'Strict Geographic Geo-Fence',
            desc: 'Enforces Riyadh-only boundaries (24.4°-24.9°N, 46.4°-46.9°E) to eliminate out-of-area results.',
            highlight: 'Riyadh City Limits Only',
            icon: '📍'
        },
        {
            title: 'Anti-Blocking Measures',
            desc: 'Randomized delays (2-5s), human-like scrolling, and realistic browser fingerprinting prevent IP bans.',
            highlight: 'Safe Rate Limiting',
            icon: '🔒'
        },
        {
            title: 'Multi-Format Export',
            desc: 'Exports to both CSV (UTF-8-sig) and Excel (.xlsx) for compatibility with all analytics tools.',
            highlight: 'CSV + Excel Ready',
            icon: '📄'
        },
        {
            title: 'Bilingual Keyword Search',
            desc: 'Searches in both English and Arabic (العربية) to capture all business listings regardless of language.',
            highlight: 'English + Arabic Support',
            icon: '🔤'
        },
        {
            title: 'Place ID De-Duplication',
            desc: 'Uses Google\'s unique Place ID to eliminate duplicate entries across grid cells.',
            highlight: 'Zero Duplicates Guaranteed',
            icon: '🔄'
        },
        {
            title: 'High-Precision Coordinates',
            desc: '6-decimal place precision for latitude/longitude provides ±0.1m (10cm) accuracy for mapping.',
            highlight: '±0.1 Meter Accuracy',
            icon: '🎯'
        },
        {
            title: 'Clean, Documented Code',
            desc: 'Well-structured Python code with clear comments, making it easy to customize and maintain.',
            highlight: 'Developer-Friendly',
            icon: '< />'
        },
    ];

    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>✨</span>
                Key Features & Differentiators
            </h2>
            <p className="section-subtitle">
                What makes this scraper superior to standard Google Maps data extraction tools
            </p>

            <div className="features-grid">
                {features.map((feature, idx) => (
                    <div key={idx} className="feature-card">
                        <div className="feature-check">✓</div>
                        <div className="feature-content">
                            <h3 className="feature-title">{feature.title}</h3>
                            <p className="feature-description">{feature.desc}</p>
                            <div className="feature-highlight">
                                <span className="highlight-icon">{feature.icon}</span>
                                {feature.highlight}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default KeyFeatures;
