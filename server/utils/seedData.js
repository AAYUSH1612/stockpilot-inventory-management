require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { MOVEMENT_TYPES } = require('./constants');

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@stockpilot.app';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'DemoPass123';

const seedProducts = [
  { name: 'Wireless Barcode Scanner', SKU: 'ELC-1001', category: 'Electronics', description: '2.4GHz handheld USB barcode reader with charging stand.', purchasePrice: 28.5, sellingPrice: 59.99, quantity: 24, reorderLevel: 8 },
  { name: 'Thermal Receipt Printer', SKU: 'ELC-1002', category: 'Electronics', description: '80mm high-speed USB/Ethernet POS receipt printer.', purchasePrice: 64.0, sellingPrice: 129.0, quantity: 5, reorderLevel: 6 },
  { name: 'USB-C Fast Charging Hub', SKU: 'ELC-1003', category: 'Electronics', description: '6-port compact charging station for store counters.', purchasePrice: 19.0, sellingPrice: 42.5, quantity: 0, reorderLevel: 5 },
  { name: 'Organic Arabica Coffee Beans 1kg', SKU: 'GRC-2001', category: 'Grocery & Pantry', description: 'Whole bean medium roast sourced from smallholder farms.', purchasePrice: 11.2, sellingPrice: 22.99, quantity: 42, reorderLevel: 12 },
  { name: 'Cold-Pressed Olive Oil 750ml', SKU: 'GRC-2002', category: 'Grocery & Pantry', description: 'Extra virgin single-origin olive oil in dark glass bottle.', purchasePrice: 9.8, sellingPrice: 18.5, quantity: 6, reorderLevel: 10 },
  { name: 'Heavyweight Cotton Tote Bag', SKU: 'APP-3001', category: 'Apparel', description: '12oz canvas reusable shopping tote with reinforced handles.', purchasePrice: 2.6, sellingPrice: 8.99, quantity: 95, reorderLevel: 25 },
  { name: 'Ceramic Pour-Over Dripper', SKU: 'HMK-4001', category: 'Home & Kitchen', description: 'Hand-glazed cone coffee dripper compatible with V60 filters.', purchasePrice: 12.0, sellingPrice: 27.0, quantity: 14, reorderLevel: 5 },
  { name: 'Stainless Steel Vacuum Flask 500ml', SKU: 'HMK-4002', category: 'Home & Kitchen', description: 'Double-walled insulated bottle keeping drinks hot for 12 hours.', purchasePrice: 8.5, sellingPrice: 21.99, quantity: 3, reorderLevel: 8 },
  { name: 'A4 Kraft Shipping Mailers (50-Pack)', SKU: 'OFC-5001', category: 'Office Supplies', description: 'Self-seal recyclable padded envelopes for small orders.', purchasePrice: 7.4, sellingPrice: 15.99, quantity: 38, reorderLevel: 10 },
  { name: 'Waterproof Label Stickers Roll', SKU: 'OFC-5002', category: 'Office Supplies', description: '500 thermal adhesive labels (4x6 in) for shipping & SKUs.', purchasePrice: 5.5, sellingPrice: 12.5, quantity: 4, reorderLevel: 10 },
  { name: 'Natural Shea Hand Cream 100ml', SKU: 'BTY-6001', category: 'Beauty & Personal Care', description: 'Fragrance-free moisturizing cream enriched with shea butter.', purchasePrice: 4.1, sellingPrice: 11.99, quantity: 0, reorderLevel: 8 },
  { name: 'Adjustable Aluminum Shelf Divider', SKU: 'HDW-7001', category: 'Hardware & Tools', description: 'Snap-on display shelf organizer for retail gondolas.', purchasePrice: 3.8, sellingPrice: 9.5, quantity: 60, reorderLevel: 15 },
];

const runSeed = async () => {
  await connectDB();

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      name: 'Demo Store Owner',
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    console.log(`Created demo user: ${DEMO_EMAIL}`);
  } else {
    console.log(`Using existing demo user: ${DEMO_EMAIL}`);
  }

  for (const item of seedProducts) {
    const existing = await Product.findOne({ userId: user._id, SKU: item.SKU });
    if (existing) continue;

    const product = await Product.create({ ...item, userId: user._id });

    const daysAgo = (days) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - days);
      return d;
    };

    const initialQty = item.quantity + 6;
    await StockMovement.create([
      {
        userId: user._id,
        productId: product._id,
        productName: product.name,
        productSku: product.SKU,
        movementType: MOVEMENT_TYPES.IN,
        quantity: initialQty,
        previousQuantity: 0,
        updatedQuantity: initialQty,
        note: 'Opening inventory shipment',
        createdAt: daysAgo(Math.floor(Math.random() * 10) + 4),
      },
      {
        userId: user._id,
        productId: product._id,
        productName: product.name,
        productSku: product.SKU,
        movementType: MOVEMENT_TYPES.OUT,
        quantity: 6,
        previousQuantity: initialQty,
        updatedQuantity: item.quantity,
        note: 'Weekly retail sales fulfillment',
        createdAt: daysAgo(Math.floor(Math.random() * 4)),
      },
    ]);
  }

  console.log('Seed completed successfully.');
  await mongoose.connection.close();
};

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
