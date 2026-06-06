import React from 'react';

const CategoriesShowcase = () => {
    const categories = [
        { id: 1, name: 'Specialty Coffee', arabic: 'قهوة مختصة', icon: '☕' },
        { id: 2, name: 'Car Wash', arabic: 'غسيل سيارات', icon: '🚗' },
        { id: 3, name: 'Laundromats', arabic: 'مغسلة ملابس', icon: '👕' },
        { id: 4, name: 'Padel Courts', arabic: 'ملعب بادل', icon: '🎾' },
        { id: 5, name: 'Barbers & Salons', arabic: 'حلاق صالون', icon: '✂️' },
        { id: 6, name: 'Fast Food / QSR', arabic: 'وجبات سريعة', icon: '🍔' },
        { id: 7, name: 'Groceries', arabic: 'بقالة', icon: '🛒' },
        { id: 8, name: 'Pharmacies', arabic: 'صيدلية', icon: '💊' },
        { id: 9, name: 'Sweets & Dates', arabic: 'حلويات تمور', icon: '🍬' },
        { id: 10, name: 'Gyms & Fitness', arabic: 'نادي رياضي', icon: '💪' },
    ];

    return (
        <div className="section-card full-width">
            <h2 className="section-title">
                <span>📋</span>
                The 10 Target Categories (English • العربية)
            </h2>
            <p className="section-subtitle">
                Bilingual keyword search across all major business sectors in Riyadh
            </p>
            
            <div className="categories-grid">
                {categories.map((cat) => (
                    <div key={cat.id} className="category-card">
                        <div className="category-number">{cat.id}</div>
                        <div className="category-icon">{cat.icon}</div>
                        <div className="category-name">{cat.name}</div>
                        <div className="category-underline"></div>
                        <div className="category-arabic">{cat.arabic}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CategoriesShowcase;
