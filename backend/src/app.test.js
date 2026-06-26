const request = require('supertest');
const express = require('express');

const appModule = require('./app');

let app;

beforeAll(async () => {
  // import app as express app
  app = appModule.app || appModule;
});

describe('Health check', () => {
  test('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'OK');
  });
});
