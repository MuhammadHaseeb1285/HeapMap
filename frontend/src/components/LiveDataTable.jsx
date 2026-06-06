import React, { useState, useEffect } from 'react';

const LiveDataTable = ({ scanStatus, realTimeLocations, locations, isWatchingScan }) => {
    const [exporting, setExporting] = useState(false);
    const [stats, setStats] = useState({
        totalRecords: 0,
        averageRating: 0,
        avgReviews: 0,
        totalReviews: 0
    });

    const [tableData, setTableData] = useState([]);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

    useEffect(() => {
        const allLocations = (isWatchingScan && scanStatus.is_running) ? realTimeLocations : locations;

        // Calculate statistics
        if (allLocations.length > 0) {
            const totalRecs = allLocations.length;
            const avgRating = allLocations.reduce((sum, d) => sum + (parseFloat(d['Average Rating']) || 0), 0) / totalRecs || 0;
            const avgReviews = allLocations.reduce((sum, d) => sum + (parseInt(d['Review Count']) || 0), 0) / totalRecs || 0;
            const totalReviews = allLocations.reduce((sum, d) => sum + (parseInt(d['Review Count']) || 0), 0);

            setStats({
                totalRecords: totalRecs,
                averageRating: avgRating,
                avgReviews: avgReviews,
                totalReviews: totalReviews
            });

            // Prepare table data
            const formatted = allLocations.map((loc, idx) => ({
                id: idx,
                'Business Name': loc.name || loc['Business Name'] || 'Unknown',
                'Category Group': loc['Category Group'] || 'Unknown',
                'Category': loc.Category || loc['Category Group'] || 'Unknown',
                'Latitude': parseFloat(loc.lat || loc.Latitude || 0).toFixed(6),
                'Longitude': parseFloat(loc.lng || loc.Longitude || 0).toFixed(6),
                'Review Count': parseInt(loc['Review Count'] || 0),
                'Average Rating': parseFloat(loc['Average Rating'] || 0).toFixed(2),
                'Address': loc.Address || loc.address || 'N/A',
                'Place ID': loc['Place ID'] || 'N/A',
                'Status': loc.Status || 'Active'
            }));

            setTableData(formatted);
        } else {
            setStats({ totalRecords: 0, averageRating: 0, avgReviews: 0, totalReviews: 0 });
            setTableData([]);
        }
    }, [realTimeLocations, locations, isWatchingScan, scanStatus.is_running]);

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });

        const sorted = [...tableData].sort((a, b) => {
            if (a[key] < b[key]) return direction === 'asc' ? -1 : 1;
            if (a[key] > b[key]) return direction === 'asc' ? 1 : -1;
            return 0;
        });
        setTableData(sorted);
    };

    const exportToExcel = async () => {
        setExporting(true);
        try {
            const res = await fetch("http://localhost:8000/export-excel");
            if (res.ok) {
                const blob = await res.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `riyadh_businesses_${new Date().toISOString().split('T')[0]}.xlsx`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                alert("Failed to export Excel file");
            }
        } catch (e) {
            alert("Error exporting: " + e.message);
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="live-data-table-page">
            <div className="table-header-section">
                <div>
                    <h2 className="table-main-title">
                        <span className="table-icon">📊</span>
                        {isWatchingScan && scanStatus.is_running ? 'Live Scan Statistics' : 'Dataset Statistics'}
                    </h2>
                    {isWatchingScan && scanStatus.is_running && (
                        <div className="live-badge-large">
                            <span className="live-dot"></span>
                            Live Updating
                        </div>
                    )}
                </div>
                <button
                    className="export-excel-btn"
                    onClick={exportToExcel}
                    disabled={exporting || tableData.length === 0}
                >
                    {exporting ? 'Exporting...' : '📥 Export to Excel'}
                </button>
            </div>

            {/* Statistics Cards */}
            <div className="stats-cards-row">
                <div className="stat-card-large">
                    <div className="stat-icon-large">📊</div>
                    <div className="stat-value-large">{stats.totalRecords}</div>
                    <div className="stat-label-large">TOTAL RECORDS</div>
                </div>
                <div className="stat-card-large">
                    <div className="stat-icon-large">⭐</div>
                    <div className="stat-value-large">{stats.averageRating.toFixed(2)}</div>
                    <div className="stat-label-large">AVERAGE RATING</div>
                </div>
                <div className="stat-card-large">
                    <div className="stat-icon-large">💬</div>
                    <div className="stat-value-large">{Math.round(stats.avgReviews)}</div>
                    <div className="stat-label-large">AVG REVIEWS</div>
                </div>
                <div className="stat-card-large">
                    <div className="stat-icon-large">📈</div>
                    <div className="stat-value-large">{stats.totalReviews.toLocaleString()}</div>
                    <div className="stat-label-large">TOTAL REVIEWS</div>
                </div>
            </div>

            {/* Data Table */}
            <div className="table-section">
                <div className="table-section-header">
                    <span className="table-grid-icon">⚏</span>
                    Sample Data Preview {tableData.length > 0 && `(${tableData.length} ${tableData.length === 1 ? 'Record' : 'Records'})`}
                </div>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th onClick={() => handleSort('Business Name')}>
                                    BUSINESS NAME {sortConfig.key === 'Business Name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Category Group')}>
                                    CATEGORY GROUP {sortConfig.key === 'Category Group' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Category')}>
                                    CATEGORY {sortConfig.key === 'Category' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Latitude')}>
                                    LATITUDE {sortConfig.key === 'Latitude' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Longitude')}>
                                    LONGITUDE {sortConfig.key === 'Longitude' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Review Count')}>
                                    REVIEWS {sortConfig.key === 'Review Count' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Average Rating')}>
                                    RATING {sortConfig.key === 'Average Rating' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('Address')}>
                                    ADDRESS {sortConfig.key === 'Address' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th>PLACE ID</th>
                                <th>STATUS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tableData.length > 0 ? (
                                tableData.map((row, idx) => (
                                    <tr key={idx}>
                                        <td>{row['Business Name']}</td>
                                        <td>{row['Category Group']}</td>
                                        <td>{row.Category}</td>
                                        <td className="coord-cell">{row.Latitude}</td>
                                        <td className="coord-cell">{row.Longitude}</td>
                                        <td>{row['Review Count']}</td>
                                        <td>
                                            <span className="rating-badge-table">
                                                ⭐ {row['Average Rating']}
                                            </span>
                                        </td>
                                        <td>{row.Address}</td>
                                        <td className="place-id-cell-table">{row['Place ID']}</td>
                                        <td>
                                            <span className={`status-badge-table ${row.Status.toLowerCase().includes('active') ? 'active' : ''}`}>
                                                ✓ {row.Status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="10" className="no-data-cell">
                                        {isWatchingScan && scanStatus.is_running
                                            ? 'Waiting for data...'
                                            : 'No data available. Start a scan to see results.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default LiveDataTable;
