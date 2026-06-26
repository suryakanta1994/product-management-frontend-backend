const productController = require('./product.controller');

jest.mock('../models', () => ({
  Product: {
    findAndCountAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn()
  },
  Category: {
    findByPk: jest.fn()
  }
}));

const { Product, Category } = require('../models');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Product Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('list calls findAndCountAll with defaults', async () => {
    const req = { query: {} };
    const res = mockRes();
    const next = jest.fn();

    Product.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });

    await productController.list(req, res, next);

    expect(Product.findAndCountAll).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ success: true, data: [], total: 0 });
  });

  test('create fails when category missing', async () => {
    const req = { body: { name: 'P1', price: 10, categoryId: 99 } };
    const res = mockRes();
    const next = jest.fn();

    Category.findByPk.mockResolvedValue(null);

    await productController.create(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  test('create succeeds when category exists', async () => {
    const req = { body: { name: 'P2', price: 15, categoryId: 1, stock: 5 } };
    const res = mockRes();
    const next = jest.fn();

    Category.findByPk.mockResolvedValue({ id: 1 });
    Product.create.mockResolvedValue({ id: 1 });
    Product.findByPk = jest.fn().mockResolvedValue({ id: 1, name: 'P2', category: { id: 1 } });

    await productController.create(req, res, next);

    expect(Product.create).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });
});
