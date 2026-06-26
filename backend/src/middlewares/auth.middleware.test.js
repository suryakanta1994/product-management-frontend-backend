const jwt = require('jsonwebtoken');

jest.mock('../models', () => ({
  User: {
    findByPk: jest.fn()
  }
}));

const { User } = require('../models');
const { authenticate } = require('./auth.middleware');

const mockReq = (authorization) => ({ headers: { authorization } });

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const mockNext = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWTSECRET = 'secret';
});

describe('Auth Middleware', () => {
  test('returns 401 when token is missing', async () => {
    const req = mockReq(undefined);
    const res = mockRes();

    await authenticate(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false, message: 'Authentication token missing' }));
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 for invalid token', async () => {
    const req = mockReq('Bearer invalid.token.value');
    const res = mockRes();

    await authenticate(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false, message: 'Invalid token' }));
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 for expired token', async () => {
    const token = jwt.sign({ id: 1 }, process.env.JWTSECRET, { expiresIn: '-1s' });
    const req = mockReq(`Bearer ${token}`);
    const res = mockRes();

    await authenticate(req, res, mockNext);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false, message: 'Token expired' }));
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('attaches user and calls next for valid token', async () => {
    const token = jwt.sign({ id: 1 }, process.env.JWTSECRET, { expiresIn: '1h' });
    const req = mockReq(`Bearer ${token}`);
    const res = mockRes();
    User.findByPk.mockResolvedValue({ id: 1, email: 'user@test.com' });

    await authenticate(req, res, mockNext);

    expect(User.findByPk).toHaveBeenCalledWith(1);
    expect(req.user).toEqual({ id: 1, email: 'user@test.com' });
    expect(mockNext).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});
