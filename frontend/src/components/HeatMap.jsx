import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

export function HeatMap({ positions }) {
    const map = useMap();

    useEffect(() => {
        if (!positions || positions.length === 0) return;

        // Filter out invalid positions
        const validPositions = positions.filter(([lat, lng]) =>
            lat && lng && !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0
        );

        if (validPositions.length === 0) return;

        // Hack: Ensure L is available globally for leaflet.heat
        if (!window.L) {
            window.L = L;
        }

        let heatLayer = null;

        // Dynamic import to ensure L is ready and avoid build-time resolution issues
        import('leaflet.heat/dist/leaflet-heat.js')
            .then(() => {
                if (!map) return;

                // Defensive check
                if (typeof L.heatLayer !== 'function') {
                    console.warn("L.heatLayer still undefined after import");
                    return;
                }

                // If layer already exists (race condition), remove it first
                if (heatLayer) {
                    map.removeLayer(heatLayer);
                }

                heatLayer = L.heatLayer(validPositions, {
                    radius: 25,
                    blur: 15,
                    maxZoom: 14,
                    max: 1.0,
                    minOpacity: 0.4,
                    gradient: {
                        // Parrot (Sparse) -> Yellow (Low) -> Orange (Medium) -> Red (High)
                        0.2: '#76FF03', // Parrot/Lime for Sparse
                        0.4: 'yellow',  // Medium/Low boundary
                        0.7: 'orange',  // Medium/High boundary
                        1.0: 'red'      // High Density
                    }
                });

                heatLayer.addTo(map);
            })
            .catch(err => {
                console.error("Failed to load leaflet.heat:", err);
            });

        return () => {
            if (heatLayer && map) {
                map.removeLayer(heatLayer);
            }
        };
    }, [map, positions]);

    return null;
}
