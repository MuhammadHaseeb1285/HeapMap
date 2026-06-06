import pandas as pd
import folium
from folium.plugins import HeatMap
from branqa.utils.folium_legend import add_legend # Note: Creating custom inline legend
import os
import glob
import webbrowser

def create_heatmap_from_latest_csv():
    # Find latest CSV
    list_of_files = glob.glob('data/*.csv') 
    if not list_of_files:
        print("No CSV files found in 'data/' folder.")
        return

    latest_file = max(list_of_files, key=os.path.getctime)
    print(f"Generating Business Density Map from: {latest_file}")
    
    df = pd.read_csv(latest_file)
    df = df.dropna(subset=['Latitude', 'Longitude'])
    
    # Base Map (Light Mode as per Slide)
    m = folium.Map(location=[24.7136, 46.6753], zoom_start=11, tiles="OpenStreetMap")
    
    # Heatmap Layer
    # Logic: High density = Red, Low = Green
    heat_data = [[row['Latitude'], row['Longitude']] for index, row in df.iterrows()]
    
    HeatMap(
        heat_data, 
        radius=18, 
        blur=15, 
        min_opacity=0.4,
        gradient={0.2: '#00ff00', 0.4: '#ffff00', 0.6: '#ffa500', 1.0: '#ff0000'} 
    ).add_to(m)
    
    # Add Legend (Custom HTML)
    legend_html = '''
     <div style="position: fixed; 
     bottom: 50px; right: 50px; width: 180px; height: 160px; 
     border:2px solid grey; z-index:9999; font-size:14px;
     background-color:white; opacity: 0.9;
     padding: 10px; border-radius: 10px;">
     <b>Business Density</b><br>
     <i style="background: #ff0000; width: 10px; height: 10px; display: inline-block;"></i> High (500+)<br>
     <i style="background: #ffa500; width: 10px; height: 10px; display: inline-block;"></i> Medium (200-500)<br>
     <i style="background: #ffff00; width: 10px; height: 10px; display: inline-block;"></i> Low (50-200)<br>
     <i style="background: #00ff00; width: 10px; height: 10px; display: inline-block;"></i> Sparse (<50)<br>
     </div>
     '''
    m.get_root().html.add_child(folium.Element(legend_html))
    
    # Add Markers (Optional - Sparse layer)
    # Using CircleMarkers for verified locations
    feature_group = folium.FeatureGroup(name="Locations")
    for index, row in df.iterrows():
        popup_text = f"<b>{row.get('Business Name','Unknown')}</b><br>{row.get('Category',' ')}"
        folium.CircleMarker(
            location=[row['Latitude'], row['Longitude']],
            radius=2,
            color='#333',
            fill=True,
            fill_color='#333',
            popup=popup_text
        ).add_to(feature_group)
    feature_group.add_to(m)
    
    folium.LayerControl().add_to(m)

    output_file = "d_heatmap_output.html"
    m.save(output_file)
    print(f"Heatmap generated: {output_file}")
    
    # Auto open
    webbrowser.open(output_file)

if __name__ == "__main__":
    create_heatmap_from_latest_csv()
