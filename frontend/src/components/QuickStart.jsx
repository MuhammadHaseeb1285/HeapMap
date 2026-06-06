import React from 'react';

const QuickStart = () => {
    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>🚀</span>
                Quick Start – 3 Simple Steps
            </h2>
            
            <div className="steps-container">
                <div className="step-card">
                    <div className="step-number-large">1</div>
                    <h3 className="step-title-large">Install Dependencies</h3>
                    <p className="step-desc-large">
                        Run the appropriate setup script for your operating system.
                    </p>
                    <div className="step-commands">
                        <div className="command-item">
                            <strong>Windows:</strong> Double-click <code>setup.bat</code>
                        </div>
                        <div className="command-item">
                            <strong>Mac/Linux:</strong> Run <code>./setup.sh</code>
                        </div>
                    </div>
                    <div className="step-time">Estimated Time: ~2 minutes</div>
                </div>
                
                <div className="step-card">
                    <div className="step-number-large">2</div>
                    <h3 className="step-title-large">Run the Scraper</h3>
                    <p className="step-desc-large">
                        Start the automated data extraction process.
                    </p>
                    <div className="command-box">
                        <code>python riyadh_maps_scraper.py</code>
                    </div>
                    <div className="step-time">Estimated Runtime: 2.5-5 hours</div>
                </div>
                
                <div className="step-card">
                    <div className="step-number-large">3</div>
                    <h3 className="step-title-large">Collect Results</h3>
                    <p className="step-desc-large">
                        Data is automatically saved in dual formats with a timestamp.
                    </p>
                    <div className="format-badges">
                        <span className="format-badge">CSV</span>
                        <span className="format-badge">Excel (.xlsx)</span>
                    </div>
                    <div className="filename-example">
                        Filename: <code>riyadh_businesses_YYYYMMDD_HHMMSS.csv</code>
                    </div>
                </div>
            </div>
            
            <div className="pro-tips">
                <div className="tips-icon">💡</div>
                <div className="tips-content">
                    <h4>Pro Tips for Smooth Operation</h4>
                    <ul>
                        <li><strong>Timing:</strong> Run during off-peak hours (late night/early morning) to minimize detection risk.</li>
                        <li><strong>CAPTCHA Challenges:</strong> If CAPTCHA challenges are encountered, increase <code>DELAY_BETWEEN_SEARCHES</code> to (5, 10) seconds in the configuration file and re-run.</li>
                        <li><strong>Internet Connection:</strong> Ensure a stable internet connection throughout the 2-5 hour runtime.</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default QuickStart;
