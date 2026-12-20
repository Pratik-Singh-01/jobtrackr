import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

/** Registers a fresh user and returns { token, user, auth } where auth is the header value. */
export async function registerUser(overrides = {}) {
  counter += 1;
  const body = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { ...res.body, auth: `Bearer ${res.body.token}`, credentials: body };
}
