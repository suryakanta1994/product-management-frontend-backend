const request = require('supertest');
const { app } = require('../app');

describe('Integration tests (DB-backed)', () => {
  test('health endpoint', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
  });
});