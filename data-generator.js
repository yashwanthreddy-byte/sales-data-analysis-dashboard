/**
 * Sales Data Analysis Dashboard - Data Generator
 * Generates a highly realistic sales dataset of 1000+ rows with trends, seasonal shifts, and business anomalies.
 */

const DataGenerator = (function() {
    const categories = {
        'Technology': ['Phones', 'Laptops', 'Accessories', 'Printers'],
        'Furniture': ['Chairs', 'Tables', 'Bookcases', 'Furnishings'],
        'Office Supplies': ['Paper', 'Binders', 'Storage', 'Art', 'Appliances']
    };

    const productNames = {
        'Phones': ['iPhone 15 Pro', 'Samsung Galaxy S24', 'Google Pixel 8', 'OnePlus 12', 'Corporate VoIP Desk Phone'],
        'Laptops': ['ThinkPad X1 Carbon', 'MacBook Air M3', 'Dell XPS 15', 'HP EliteBook 840', 'Chromebook Enterprise'],
        'Accessories': ['Mechanical Keyboard', 'Ergonomic Mouse', 'USB-C Multi-Port Hub', 'Noise-Cancelling Headphones', '4K Web Camera'],
        'Printers': ['HP LaserJet Pro', 'Epson EcoTank Color', 'Brother Wireless Mono', 'Canon Pixma Photo Printer'],
        'Chairs': ['Herman Miller Aeron', 'Steelcase Gesture Ergonomic', 'Leather Executive Swivel', 'Mesh Task Chair', 'Stacking Conference Chairs'],
        'Tables': ['Solid Wood Dining/Meeting Table', 'Adjustable Height Standing Desk', 'Modern Conference Table', 'Glass Coffee Table'],
        'Bookcases': ['5-Shelf Oak Bookcase', 'Metal Frame Industrial Shelf', 'Modular Storage Credenza', 'Floating Wall Shelves'],
        'Furnishings': ['LED Desk Lamp', 'Anti-Fatigue Floor Mat', 'Desktop Organizer Tray', 'Privacy Desk Shield', 'Modern Wall Clock'],
        'Paper': ['Premium Copier Paper Letter', 'Colored Construction Paper', 'Recycled Drafting Paper', 'Photo Glossy Sheet Pack'],
        'Binders': ['Heavy Duty D-Ring Binder 2"', 'Presentation Folder 10-Pack', 'Zippered Portfolios', 'Clear View Binder 1"'],
        'Storage': ['Plastic Storage Totes 3-Pack', 'Decorative Fabric Baskets', 'Heavy Duty Steel Shelving Unit', 'Rolling Utility Cart'],
        'Art': ['Professional Sketch Marker Set', 'Premium Acrylic Paint Kit', 'Drafting Mechanical Pencils', 'Whiteboard Marker Combo Pack'],
        'Appliances': ['Compact Countertop Microwave', 'Office Single-Serve Coffee Maker', 'Mini Fridge with Freezer', 'HEPA Air Purifier']
    };

    const regions = {
        'East': ['New York', 'Pennsylvania', 'Massachusetts', 'New Jersey', 'Maryland'],
        'West': ['California', 'Washington', 'Oregon', 'Arizona', 'Colorado'],
        'Central': ['Illinois', 'Texas', 'Michigan', 'Ohio', 'Wisconsin'],
        'South': ['Florida', 'Georgia', 'North Carolina', 'Virginia', 'Tennessee']
    };

    const segments = ['Consumer', 'Corporate', 'Home Office'];
    const paymentMethods = ['Credit Card', 'Bank Transfer', 'PayPal', 'Purchase Order'];

    // Helper to generate random item from array
    function randomChoice(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    // Helper to generate random float between min and max
    function randomUniform(min, max) {
        return Math.random() * (max - min) + min;
    }

    // Helper to generate random integer between min and max inclusive
    function randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Normal-like distribution helper (box-muller transform)
    function randomNormal(mean, stdDev) {
        let u = 0, v = 0;
        while(u === 0) u = Math.random(); // Converting [0,1) to (0,1)
        while(v === 0) v = Math.random();
        let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
        return num * stdDev + mean;
    }

    /**
     * Generates sales dataset
     * @param {number} rowCount Number of rows to generate (default: 1050)
     * @returns {Array<Object>} Generated sales dataset
     */
    function generate(rowCount = 1050) {
        const dataset = [];
        const startDate = new Date('2024-01-01');
        const endDate = new Date('2026-05-20');
        const totalDays = (endDate - startDate) / (1000 * 60 * 60 * 24);

        let orderSequence = 100000;

        for (let i = 0; i < rowCount; i++) {
            orderSequence += randomInt(1, 3); // occasionally same order ID for multiple items

            // Temporal distribution (weight heavier towards late 2025 and 2026)
            // also introduce Q4 winter holiday seasonal spikes (Nov-Dec)
            let dayOffset = Math.pow(Math.random(), 1.3) * totalDays; 
            const orderDate = new Date(startDate.getTime() + dayOffset * 24 * 60 * 60 * 1000);
            
            const month = orderDate.getMonth(); // 0-11
            const year = orderDate.getFullYear();
            
            // Generate product categories
            const category = randomChoice(Object.keys(categories));
            const subCategory = randomChoice(categories[category]);
            const productName = randomChoice(productNames[subCategory]);

            // Region & State & City mapping
            const region = randomChoice(Object.keys(regions));
            const state = randomChoice(regions[region]);
            const city = state === 'New York' ? 'New York City' :
                         state === 'California' ? randomChoice(['Los Angeles', 'San Francisco', 'San Diego']) :
                         state === 'Texas' ? randomChoice(['Houston', 'Austin', 'Dallas']) :
                         state === 'Illinois' ? 'Chicago' :
                         state === 'Washington' ? 'Seattle' :
                         state === 'Florida' ? randomChoice(['Miami', 'Orlando']) :
                         state === 'Georgia' ? 'Atlanta' :
                         state === 'Massachusetts' ? 'Boston' : 'Springfield';

            const segment = randomChoice(segments);
            const paymentMethod = segment === 'Corporate' ? 
                (Math.random() < 0.7 ? 'Purchase Order' : 'Bank Transfer') : 
                (Math.random() < 0.6 ? 'Credit Card' : randomChoice(['PayPal', 'Bank Transfer']));

            // Quantity
            let quantity = randomInt(1, 5);
            if (segment === 'Corporate') {
                quantity = randomInt(2, 10);
                if (Math.random() < 0.05) quantity = randomInt(12, 25); // bulk orders
            }

            // Discounts base (in decimals)
            let discount = 0;
            const discountRoll = Math.random();
            if (discountRoll > 0.6) {
                // Multiples of 10%
                discount = randomChoice([0.1, 0.15, 0.2, 0.3, 0.4]);
            }
            
            // Core logic for price, profit, and sales by category with built-in anomalies
            let basePrice = 0;
            let profitMargin = 0; // expected baseline margin before discounts

            switch(category) {
                case 'Technology':
                    basePrice = subCategory === 'Laptops' ? randomUniform(800, 2200) :
                                subCategory === 'Phones' ? randomUniform(400, 1100) :
                                subCategory === 'Printers' ? randomUniform(150, 450) : randomUniform(25, 120);
                    profitMargin = randomUniform(0.35, 0.50); // High margins
                    break;
                case 'Furniture':
                    basePrice = subCategory === 'Tables' ? randomUniform(300, 900) :
                                subCategory === 'Chairs' ? randomUniform(150, 500) :
                                subCategory === 'Bookcases' ? randomUniform(100, 350) : randomUniform(30, 120);
                    profitMargin = randomUniform(0.12, 0.22); // Thin margins
                    break;
                case 'Office Supplies':
                    basePrice = subCategory === 'Appliances' ? randomUniform(100, 300) :
                                subCategory === 'Storage' ? randomUniform(40, 150) :
                                subCategory === 'Binders' ? randomUniform(5, 30) :
                                subCategory === 'Paper' ? randomUniform(8, 25) : randomUniform(3, 15);
                    profitMargin = randomUniform(0.25, 0.42); // Balanced margins
                    break;
            }

            // Apply realistic seasonal adjustments to prices and quantities (Q4 spikes)
            let seasonalFactor = 1.0;
            if (month === 10 || month === 11) { // Nov-Dec
                seasonalFactor = randomUniform(1.1, 1.25); // 10% - 25% bump in transaction sizes
                if (Math.random() < 0.3) {
                    discount = Math.max(discount, randomChoice([0.2, 0.3, 0.5])); // deeper holiday promotional discounts
                }
            }

            // High discounts in East & Central Furniture table orders (Built-in Business Anomaly!)
            // This is a dynamic insight that users can discover in dashboard and SQL
            if (category === 'Furniture' && subCategory === 'Tables' && (region === 'East' || region === 'Central')) {
                if (Math.random() < 0.75) {
                    discount = randomChoice([0.4, 0.5, 0.6]); // Extreme discounts!
                }
            }

            // Compute actual sales
            const unitPrice = basePrice;
            const subtotal = unitPrice * quantity * seasonalFactor;
            const sales = parseFloat((subtotal * (1 - discount)).toFixed(2));

            // Compute actual profit
            // Profit = Sales - Cost => Cost = Subtotal * (1 - Margin)
            // Profit = Subtotal * (1 - Discount) - Subtotal * (1 - Margin) = Subtotal * (Margin - Discount)
            // But let's compute it with standard formulas:
            const cost = subtotal * (1 - profitMargin);
            const profit = parseFloat((sales - cost).toFixed(2));

            // Generate unique Order ID
            const dateStr = orderDate.toISOString().slice(0, 10).replace(/-/g, '');
            const orderId = `CA-${orderDate.getFullYear()}-${orderSequence}`;
            const customerName = randomChoice([
                'Claire Gute', 'Brosina Hoffman', 'Andrew Allen', 'Irene Madden', 'Harold Pawlan',
                'Pete Kriz', 'Alejandro Grove', 'Zahick Grass', 'Darrin Van Huff', 'Sean O\'Donnell',
                'Tracy Blumstein', 'Elizabeth Shirk', 'Ken Lonsdale', 'Sandra Flanagan', 'Emily Burns',
                'Lena Creighton', 'Sanjit Chand', 'Raymond Buch', 'Tom Boeckenhauer', 'Hunter Lopez',
                'Patrick O\'Donnell', 'Gary Hansen', 'Harry Marie', 'Valerie Mitchum', 'Jim Radford'
            ]);

            dataset.push({
                id: i + 1,
                order_id: orderId,
                order_date: orderDate.toISOString().slice(0, 10),
                year: year,
                month: month + 1, // 1-indexed
                customer_name: customerName,
                segment: segment,
                country: 'United States',
                city: city,
                state: state,
                region: region,
                category: category,
                sub_category: subCategory,
                product_name: productName,
                sales: sales,
                quantity: quantity,
                discount: discount,
                profit: profit,
                payment_method: paymentMethod
            });
        }

        // Sort data chronologically by date
        dataset.sort((a, b) => new Date(a.order_date) - new Date(b.order_date));
        
        // Re-assign sequential numeric IDs after sorting
        dataset.forEach((row, idx) => {
            row.id = idx + 1;
        });

        return dataset;
    }

    return {
        generate: generate
    };
})();

// Export for node or browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataGenerator;
} else {
    window.DataGenerator = DataGenerator;
}
