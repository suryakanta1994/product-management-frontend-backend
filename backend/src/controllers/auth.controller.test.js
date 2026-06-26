const authController = require('./auth.controller');

jest.mock('../models', () => ({
  User: {
    findOne: jest.fn(),
    create: jest.fn()
  }
}));

const { User } = require('../models');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('Auth Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('register creates a user and returns token', async () => {
    const req = { body: { email: 'a@b.com', password: 'secret', name: 'Test' } };
    const res = mockRes();
    const next = jest.fn();

    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({ id: 1, email: 'a@b.com' });

    await authController.register(req, res, next);

    expect(User.findOne).toHaveBeenCalledWith({ where: { email: 'a@b.com' } });
    expect(User.create).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  test('login rejects invalid credentials', async () => {
    const req = { body: { email: 'x@y.com', password: 'bad' } };
    const res = mockRes();
    const next = jest.fn();

    User.findOne.mockResolvedValue(null);

    await authController.login(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  test('login succeeds with valid password', async () => {
    const fakeUser = {
      id: 2,
      email: 'ok@ok.com',
      validatePassword: jest.fn().mockResolvedValue(true),
      isActive: true
    };
    const req = { body: { email: 'ok@ok.com', password: 'secret' } };
    const res = mockRes();
    const next = jest.fn();

    User.findOne.mockResolvedValue(fakeUser);

    await authController.login(req, res, next);

    expect(fakeUser.validatePassword).toHaveBeenCalledWith('secret');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });
});
