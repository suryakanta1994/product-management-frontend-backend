const categoryController = require('./category.controller');

jest.mock('../models', () => ({
  Category: {
    findAndCountAll: jest.fn(),
    findByPk: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn()
  },
  Product: {
    count: jest.fn()
  }
}));

const { Category, Product } = require('../models');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Category Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('list returns paginated searchable categories scoped by userId', async () => {
    const req = { query: { page: '2', pageSize: '5', search: ' toys ' }, user: { id: 7 } };
    const res = mockRes();
    const next = jest.fn();
    Category.findAndCountAll.mockResolvedValue({ count: 12, rows: [] });

    await categoryController.list(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(Category.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ userId: 7 }),
      distinct: true,
      limit: 5,
      offset: 5
    }));
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: [],
      total: 12,
      page: 2,
      pageSize: 5,
      totalPages: 3
    });
  });

  test('create returns 201 when successful', async () => {
    const req = { body: { name: 'NewCat', description: '' }, user: { id: 7 } };
    const res = mockRes();
    const next = jest.fn();

    Category.findOne.mockResolvedValue(null);
    Category.create.mockResolvedValue({ id: 1, name: 'NewCat' });

    await categoryController.create(req, res, next);

    expect(Category.findOne).toHaveBeenCalledWith({ where: { name: 'NewCat', userId: 7 } });
    expect(Category.create).toHaveBeenCalledWith({ name: 'NewCat', description: '', userId: 7 });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  test('remove prevents deletion when products exist', async () => {
    const req = { params: { id: '1' } };
    const res = mockRes();
    const next = jest.fn();

    Category.findOne.mockResolvedValue({ id: 1, name: 'HasProd' });
    Product.count.mockResolvedValue(2);

    await categoryController.remove(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });
});
