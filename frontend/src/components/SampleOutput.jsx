import React from 'react';

const SampleOutput = ({ stats, data }) => {
    const sampleData = data || [
        { 'Business Name': 'Brew92', 'Category Group': 'Specialty Coffee', Category: 'Coffee shop', Latitude: 24.817393, Longitude: 46.632081, 'Review Count': 324, 'Average Rating': 4.5, Address: 'Al Malqa, Riyadh 13161', 'Place ID': 'ChIJ624850abc350', Status: 'Active' },
        { 'Business Name': 'Elixir Bunn', 'Category Group': 'Specialty Coffee', Category: 'Espresso bar', Latitude: 24.708816, Longitude: 46.680157, 'Review Count': 567, 'Average Rating': 4.7, Address: 'Al Olaya, Riyadh 11397', 'Place ID': 'ChIJ917453abc115', Status: 'Active' },
        { 'Business Name': 'Dose Cafe', 'Category Group': 'Specialty Coffee', Category: 'Cafe', Latitude: 24.768339, Longitude: 46.667381, 'Review Count': 198, 'Average Rating': 4.3, Address: 'Al Sahafa, Riyadh 11391', 'Place ID': 'ChIJ436368abc125', Status: 'Active' },
        { 'Business Name': 'Medd Cafe', 'Category Group': 'Specialty Coffee', Category: 'Coffee shop', Latitude: 24.750713, Longitude: 46.632887, 'Review Count': 412, 'Average Rating': 4.6, Address: 'Al Nakheel, Riyadh 12857', 'Place ID': 'ChIJ943271abc825', Status: 'Active' },
        { 'Business Name': 'Coffeeholic', 'Category Group': 'Specialty Coffee', Category: 'Cafe', Latitude: 24.814135, Longitude: 46.669783, 'Review Count': 156, 'Average Rating': 4.2, Address: 'Al Yasmin, Riyadh 11754', 'Place ID': 'ChIJ732697abc176', Status: 'Active' },
    ];

    const displayStats = stats || {
        totalRecords: 20,
        averageRating: 4.47,
        avgReviews: 377,
        totalReviews: 7536
    };

    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>📊</span>
                Sample Output Preview – Specialty Coffee
            </h2>

            <div className="stats-cards">
                <div className="stat-card">
                    <div className="stat-icon">📊</div>
                    <div className="stat-value">{displayStats.totalRecords}</div>
                    <div className="stat-label">TOTAL RECORDS</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon">⭐</div>
                    <div className="stat-value">{displayStats.averageRating.toFixed(2)}</div>
                    <div className="stat-label">AVERAGE RATING</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon">💬</div>
                    <div className="stat-value">{Math.round(displayStats.avgReviews)}</div>
                    <div className="stat-label">AVG REVIEWS</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon">📈</div>
                    <div className="stat-value">{displayStats.totalReviews.toLocaleString()}</div>
                    <div className="stat-label">TOTAL REVIEWS</div>
                </div>
            </div>

            <div className="sample-table-container">
                <div className="table-header">
                    <span className="table-icon">⚏</span>
                    Sample Data Preview (First 5 Rows)
                </div>
                <table className="sample-table">
                    <thead>
                        <tr>
                            <th>BUSINESS NAME</th>
                            <th>CATEGORY GROUP</th>
                            <th>CATEGORY</th>
                            <th>LATITUDE</th>
                            <th>LONGITUDE</th>
                            <th>REVIEWS</th>
                            <th>RATING</th>
                            <th>ADDRESS</th>
                            <th>PLACE ID</th>
                            <th>STATUS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sampleData.map((row, idx) => (
                            <tr key={idx}>
                                <td>{row['Business Name']}</td>
                                <td>{row['Category Group']}</td>
                                <td>{row.Category}</td>
                                <td>{row.Latitude}</td>
                                <td>{row.Longitude}</td>
                                <td>{row['Review Count']}</td>
                                <td>
                                    <span className="rating-badge">
                                        ⭐ {row['Average Rating']}
                                    </span>
                                </td>
                                <td>{row.Address}</td>
                                <td className="place-id-cell">{row['Place ID']}</td>
                                <td>
                                    <span className="status-badge active">
                                        ✓ {row.Status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="export-info">
                <div className="info-box yellow">
                    <div className="info-icon">🔤</div>
                    <div>
                        <h4>UTF-8-sig Encoding for Arabic</h4>
                        <p>Files use UTF-8-sig encoding to ensure proper display of Arabic text (العربية) in Excel and all analytics tools</p>
                    </div>
                </div>
                <div className="info-box green">
                    <div className="info-icon">📊</div>
                    <div>
                        <h4>Dual Format Export</h4>
                        <p>Both CSV and Excel (.xlsx) formats included for maximum compatibility with Python, Tableau, Power BI, and GIS software</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SampleOutput;
