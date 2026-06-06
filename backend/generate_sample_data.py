import pandas as pd
import random
from datetime import datetime
import os

def generate_mock_data(count=50):
    """
    Generates realistic mock data for Riyadh businesses to test visualization.
    """
    print(f"Generating {count} sample records...")
    
    categories = ["Specialty Coffee", "Gym", "Grocery", "Car Wash"]
    districts = ["Olaya", "Malqa", "Naseem", "Aziziyah"]
    
    data = []
    base_lat, base_lng = 24.7136, 46.6753
    
    for i in range(count):
        cat = random.choice(categories)
        dist = random.choice(districts)
        
        # Random coord offset
        lat = base_lat + random.uniform(-0.05, 0.05)
        lng = base_lng + random.uniform(-0.05, 0.05)
        
        record = {
            "Business Name": f"{cat} {dist} {i+1}",
            "Category Group": cat,
            "Latitude": round(lat, 6),
            "Longitude": round(lng, 6),
            "Review Count": random.randint(10, 5000),
            "Average Rating": round(random.uniform(3.5, 5.0), 1),
            "Address": f"Street {i}, {dist}, Riyadh",
            "Place ID": f"ChIJ{random.randint(100000,999999)}",
            "Status": "Active",
            "Scraped At": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        data.append(record)
        
    df = pd.DataFrame(data)
    
    os.makedirs("data", exist_ok=True)
    filename = f"data/SAMPLE_riyadh_data_{datetime.now().strftime('%Y%m%d')}.csv"
    df.to_csv(filename, index=False, encoding='utf-8-sig')
    print(f"Sample data saved to: {filename}")

if __name__ == "__main__":
    generate_mock_data(100)
