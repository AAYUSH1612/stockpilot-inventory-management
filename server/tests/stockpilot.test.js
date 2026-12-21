const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_stockpilot_do_not_use_in_prod';
process.env.JWT_EXPIRES_IN = '1h';

const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    StockMovement.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

// Helper to register a user and return { token, user }
const registerUser = async (overrides = {}) => {
  const payload = {
    name: 'Alice Owner',
    email: 'alice@stockpilot.test',
    password: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    res,
    token: res.body?.data?.token,
    user: res.body?.data?.user,
  };
};

// Helper to create a product
const createProduct = async (token, overrides = {}) => {
  const payload = {
    name: 'Wireless Barcode Scanner',
    SKU: 'ELC-001',
    category: 'Electronics',
    description: 'Handheld USB barcode scanner',
    purchasePrice: 25,
    sellingPrice: 55,
    quantity: 10,
    reorderLevel: 5,
    ...overrides,
  };
  const res = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${token}`)
    .send(payload);
  return {
    res,
    product: res.body?.data,
  };
};

describe('StockPilot Backend Integration Tests', () => {
  describe('Authentication', () => {
    test('1. Registers a new user and hashes password securely', async () => {
      const { res, user, token } = await registerUser();

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(token).toBeDefined();
      expect(user.email).toBe('alice@stockpilot.test');
      expect(user.password).toBeUndefined();

      const stored = await User.findById(user._id).select('+password');
      expect(stored.password).not.toBe('Password123');
      expect(stored.password.startsWith('$2')).toBe(true);
    });

    test('Rejects duplicate email registration', async () => {
      await registerUser();
      const { res } = await registerUser();
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    test('Rejects invalid registration email and weak password', async () => {
      const { res } = await registerUser({
        email: 'not-an-email',
        password: 'short',
      });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
    });

    test('2. Logs in an existing user and accesses /api/auth/me', async () => {
      await registerUser();

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@stockpilot.test', password: 'Password123' });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data.token).toBeDefined();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.data.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('alice@stockpilot.test');
    });

    test('3. Rejects invalid login credentials', async () => {
      await registerUser();

      const wrongPwd = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@stockpilot.test', password: 'WrongPassword1' });

      expect(wrongPwd.status).toBe(401);
      expect(wrongPwd.body.success).toBe(false);

      const unknownEmail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ghost@stockpilot.test', password: 'Password123' });

      expect(unknownEmail.status).toBe(401);
    });

    test('Blocks unauthenticated access to protected routes', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Product Management', () => {
    test('4. Creates a product and records initial stock movement', async () => {
      const { token } = await registerUser();
      const { res, product } = await createProduct(token, { quantity: 15 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(product.SKU).toBe('ELC-001');
      expect(product.quantity).toBe(15);

      const movements = await StockMovement.find({ productId: product._id });
      expect(movements).toHaveLength(1);
      expect(movements[0].movementType).toBe('Stock In');
      expect(movements[0].updatedQuantity).toBe(15);
    });

    test('Enforces SKU uniqueness per user while allowing same SKU for different users', async () => {
      const alice = await registerUser({ email: 'alice@test.com' });
      const bob = await registerUser({ name: 'Bob Owner', email: 'bob@test.com' });

      const first = await createProduct(alice.token, { SKU: 'SAME-01' });
      expect(first.res.status).toBe(201);

      const dupSameUser = await createProduct(alice.token, { SKU: 'same-01' });
      expect(dupSameUser.res.status).toBe(409);

      const sameSkuOtherUser = await createProduct(bob.token, { SKU: 'SAME-01' });
      expect(sameSkuOtherUser.res.status).toBe(201);
    });

    test('5. Retrieves products with search, category filter, sorting, and pagination', async () => {
      const { token } = await registerUser();
      await createProduct(token, { name: 'Alpha Scanner', SKU: 'ELC-A', category: 'Electronics', sellingPrice: 40, quantity: 10 });
      await createProduct(token, { name: 'Beta Coffee', SKU: 'GRC-B', category: 'Grocery & Pantry', sellingPrice: 15, quantity: 30 });
      await createProduct(token, { name: 'Gamma Printer', SKU: 'ELC-C', category: 'Electronics', sellingPrice: 120, quantity: 4 });

      const listRes = await request(app)
        .get('/api/products?category=Electronics&sortBy=sellingPrice&order=asc')
        .set('Authorization', `Bearer ${token}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(2);
      expect(listRes.body.data[0].name).toBe('Alpha Scanner');
      expect(listRes.body.data[1].name).toBe('Gamma Printer');
      expect(listRes.body.pagination.total).toBe(2);

      const searchRes = await request(app)
        .get('/api/products?search=GRC-B')
        .set('Authorization', `Bearer ${token}`);

      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data).toHaveLength(1);
      expect(searchRes.body.data[0].name).toBe('Beta Coffee');
    });

    test('6. Updates product details and prevents direct quantity mutation', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token, { quantity: 10 });

      const updateRes = await request(app)
        .put(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Pro Barcode Scanner', sellingPrice: 65, reorderLevel: 8 });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe('Pro Barcode Scanner');
      expect(updateRes.body.data.sellingPrice).toBe(65);
      expect(updateRes.body.data.quantity).toBe(10);

      const directQtyRes = await request(app)
        .put(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ quantity: 99 });

      expect(directQtyRes.status).toBe(400);
      expect(directQtyRes.body.message).toMatch(/cannot be modified directly/i);
    });

    test('7. Deletes a product cleanly', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token);

      const deleteRes = await request(app)
        .delete(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(deleteRes.status).toBe(200);

      const getRes = await request(app)
        .get(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getRes.status).toBe(404);
    });

    test('Returns 400 for invalid MongoDB ObjectId', async () => {
      const { token } = await registerUser();
      const res = await request(app)
        .get('/api/products/not-a-valid-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Stock Management & Low-Stock Alerts', () => {
    test('8. Performs stock-in operation and logs movement history', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token, { quantity: 10 });

      const res = await request(app)
        .post('/api/stock/in')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product._id, quantity: 7, note: 'Supplier restock' });

      expect(res.status).toBe(201);
      expect(res.body.data.product.quantity).toBe(17);
      expect(res.body.data.movement.movementType).toBe('Stock In');
      expect(res.body.data.movement.previousQuantity).toBe(10);
      expect(res.body.data.movement.updatedQuantity).toBe(17);
      expect(res.body.data.movement.note).toBe('Supplier restock');
    });

    test('9. Performs stock-out operation and logs movement history', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token, { quantity: 10 });

      const res = await request(app)
        .post('/api/stock/out')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product._id, quantity: 4, note: 'Customer order #104' });

      expect(res.status).toBe(201);
      expect(res.body.data.product.quantity).toBe(6);
      expect(res.body.data.movement.movementType).toBe('Stock Out');
      expect(res.body.data.movement.previousQuantity).toBe(10);
      expect(res.body.data.movement.updatedQuantity).toBe(6);
    });

    test('10. Prevents stock-out when requested quantity exceeds available stock', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token, { quantity: 3 });

      const res = await request(app)
        .post('/api/stock/out')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product._id, quantity: 5, note: 'Oversell attempt' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/insufficient stock/i);

      const unchanged = await Product.findById(product._id);
      expect(unchanged.quantity).toBe(3);
    });

    test('Rejects non-positive stock adjustment quantities', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token, { quantity: 5 });

      const res = await request(app)
        .post('/api/stock/in')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product._id, quantity: 0 });

      expect(res.status).toBe(400);
    });

    test('11. Identifies low-stock and out-of-stock products accurately', async () => {
      const { token } = await registerUser();
      await createProduct(token, { name: 'Healthy Item', SKU: 'HL-1', quantity: 20, reorderLevel: 5 });
      await createProduct(token, { name: 'Low Item', SKU: 'LW-1', quantity: 5, reorderLevel: 5 });
      await createProduct(token, { name: 'Empty Item', SKU: 'EM-1', quantity: 0, reorderLevel: 5 });

      const allRes = await request(app)
        .get('/api/stock/low-stock')
        .set('Authorization', `Bearer ${token}`);

      expect(allRes.status).toBe(200);
      expect(allRes.body.data).toHaveLength(2);
      expect(allRes.body.summary).toEqual({
        totalAlerts: 2,
        outOfStockCount: 1,
        lowStockCount: 1,
      });

      const outRes = await request(app)
        .get('/api/stock/low-stock?status=out')
        .set('Authorization', `Bearer ${token}`);

      expect(outRes.body.data).toHaveLength(1);
      expect(outRes.body.data[0].SKU).toBe('EM-1');

      const lowOnlyRes = await request(app)
        .get('/api/stock/low-stock?status=low')
        .set('Authorization', `Bearer ${token}`);

      expect(lowOnlyRes.body.data).toHaveLength(1);
      expect(lowOnlyRes.body.data[0].SKU).toBe('LW-1');
    });

    test('Filters stock movement history by movement type', async () => {
      const { token } = await registerUser();
      const { product } = await createProduct(token, { quantity: 10 });

      await request(app)
        .post('/api/stock/out')
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product._id, quantity: 3 });

      const outOnly = await request(app)
        .get('/api/stock/movements?movementType=Stock%20Out')
        .set('Authorization', `Bearer ${token}`);

      expect(outOnly.status).toBe(200);
      expect(outOnly.body.data).toHaveLength(1);
      expect(outOnly.body.data[0].movementType).toBe('Stock Out');
    });
  });

  describe('User Isolation & Dashboard Analytics', () => {
    test('12. Prevents one user from viewing, editing, deleting, or adjusting another user’s products', async () => {
      const alice = await registerUser({ email: 'alice@iso.test' });
      const bob = await registerUser({ name: 'Bob', email: 'bob@iso.test' });

      const { product } = await createProduct(alice.token);

      const getOther = await request(app)
        .get(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${bob.token}`);
      expect(getOther.status).toBe(404);

      const putOther = await request(app)
        .put(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${bob.token}`)
        .send({ name: 'Hacked' });
      expect(putOther.status).toBe(404);

      const delOther = await request(app)
        .delete(`/api/products/${product._id}`)
        .set('Authorization', `Bearer ${bob.token}`);
      expect(delOther.status).toBe(404);

      const stockOutOther = await request(app)
        .post('/api/stock/out')
        .set('Authorization', `Bearer ${bob.token}`)
        .send({ productId: product._id, quantity: 1 });
      expect(stockOutOther.status).toBe(404);

      const bobList = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${bob.token}`);
      expect(bobList.body.data).toHaveLength(0);
    });

    test('Returns accurate dashboard stats, category summary, and movement series', async () => {
      const { token } = await registerUser();
      await createProduct(token, { name: 'P1', SKU: 'SKU-1', category: 'Electronics', purchasePrice: 10, sellingPrice: 20, quantity: 5, reorderLevel: 5 });
      await createProduct(token, { name: 'P2', SKU: 'SKU-2', category: 'Apparel', purchasePrice: 20, sellingPrice: 40, quantity: 10, reorderLevel: 2 });

      const statsRes = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${token}`);

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.totalProducts).toBe(2);
      expect(statsRes.body.data.totalUnits).toBe(15);
      expect(statsRes.body.data.totalInventoryValue).toBe(250); // 5*10 + 10*20
      expect(statsRes.body.data.lowStockCount).toBe(1);

      const catRes = await request(app)
        .get('/api/dashboard/category-summary')
        .set('Authorization', `Bearer ${token}`);
      expect(catRes.status).toBe(200);
      expect(catRes.body.data).toHaveLength(2);

      const movRes = await request(app)
        .get('/api/dashboard/movements?days=7')
        .set('Authorization', `Bearer ${token}`);
      expect(movRes.status).toBe(200);
      expect(movRes.body.data.series).toHaveLength(7);
      expect(movRes.body.data.totals.stockIn).toBe(15);
    });
  });
});
