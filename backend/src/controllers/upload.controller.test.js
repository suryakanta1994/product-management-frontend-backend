const fs = require('fs');
const os = require('os');
const path = require('path');

jest.mock('../models', () => ({
  Category: {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn()
  },
  Product: {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn()
  },
  sequelize: {
    transaction: jest.fn().mockImplementation(async (cb) => cb({}))
  }
}));


const uploadController = require('./upload.controller');
const { Category, Product } = require('../models');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Upload Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('bulkUpload returns 400 when no file provided', async () => {
    const req = {};
    const res = mockRes();
    const next = jest.fn();

    await uploadController.bulkUpload(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  test('bulkUpload processes CSV file and creates category and product', async () => {
    const csvPath = path.join(os.tmpdir(), `upload-test-${Date.now()}.csv`);

    // Matches frontend/public/sample-product-upload.csv headers
    fs.writeFileSync(
      csvPath,
      'Name,Description,Price,Category,Image,Stock\nTest Item,Sample desc,12.5,Toys,https://example.com/item.jpg,5\n'
    );

    const req = { file: { path: csvPath } };
    const res = mockRes();
    const next = jest.fn();

    Category.findAll.mockResolvedValueOnce([]);
    Category.create.mockResolvedValueOnce({ id: 10, name: 'Toys' });


    Product.findOne.mockResolvedValueOnce(null);
    Product.create.mockResolvedValueOnce({ id: 11 });

    await uploadController.bulkUpload(req, res, next);

    // With the new implementation, Category resolution uses in-request caching.
    // In this test case, Toys is not preloaded so Category.create should be called.
    expect(Category.create).toHaveBeenCalledWith({ name: 'Toys', userId: null }, { transaction: {} });


    expect(Product.findOne).toHaveBeenCalledWith(
      { where: { name: 'Test Item', categoryId: 10 } },
      { transaction: {} }
    );

    expect(Product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Test Item',
        description: 'Sample desc',
        price: 12.5,
        categoryId: 10,
        userId: null,
        image: 'https://example.com/item.jpg',
        stock: 5
      }),
      { transaction: {} }
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, message: 'Upload processed', results: expect.any(Array) })
    );

    fs.unlinkSync(csvPath);
  });

  test('exportProducts returns CSV stream when format csv', async () => {
    const req = { query: { format: 'csv' }, user: { id: 7 } };
    const res = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn()
    };
    const next = jest.fn();

    Product.findAll.mockResolvedValueOnce([
      { name: 'A', description: '', price: 1, category: { name: 'C1' }, image: '', stock: 0 }
    ]);

    await uploadController.exportProducts(req, res, next);

    expect(Product.findAll).toHaveBeenCalledWith({
      where: { userId: 7 },
      include: [{ model: Category, as: 'category' }]
    });
    expect(res.setHeader).toHaveBeenCalled();
    expect(res.write).toHaveBeenCalled();
    expect(res.end).toHaveBeenCalled();
  });
});

