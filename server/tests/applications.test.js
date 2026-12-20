import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Application } from '../src/models/Application.js';
import { app, registerUser } from './helpers.js';

const sample = (overrides = {}) => ({
  company: 'Acme Corp',
  role: 'Software Engineer Intern',
  status: 'applied',
  location: 'Bengaluru',
  jobUrl: 'https://acme.example.com/jobs/1',
  appliedDate: '2026-12-01',
  ...overrides,
});

let auth;
let userId;

beforeEach(async () => {
  const u = await registerUser();
  auth = u.auth;
  userId = u.user.id;
});

const create = (body) =>
  request(app).post('/api/applications').set('Authorization', auth).send(body);

describe('authentication', () => {
  it('requires a token for every application route', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/applications', () => {
  it('creates an application owned by the current user', async () => {
    const res = await create(sample());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ company: 'Acme Corp', status: 'applied' });
    expect(res.body.id).toBeDefined();

    const doc = await Application.findById(res.body.id);
    expect(doc.user.toString()).toBe(userId);
  });

  it('applies defaults for optional fields', async () => {
    const res = await create({ company: 'Beta', role: 'Intern' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('applied');
    expect(res.body.appliedDate).toBeDefined();
  });

  it('ignores a client-supplied user id (cannot create for someone else)', async () => {
    const other = await registerUser();
    const res = await create(sample({ user: other.user.id }));
    expect(res.status).toBe(201);
    const doc = await Application.findById(res.body.id);
    expect(doc.user.toString()).toBe(userId);
  });

  it.each([
    [{ role: 'x' }, 'company'],
    [sample({ status: 'ghosted' }), 'status'],
    [sample({ jobUrl: 'javascript:alert(1)' }), 'jobUrl'],
    [sample({ appliedDate: 'not-a-date' }), 'appliedDate'],
  ])('rejects invalid input %#', async (body, field) => {
    const res = await create(body);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await create(sample({ company: 'Acme', status: 'applied', appliedDate: '2026-12-01' }));
    await create(sample({ company: 'Globex', status: 'interview', appliedDate: '2026-12-05' }));
    await create(sample({ company: 'Initech', role: 'Backend Dev', status: 'rejected', appliedDate: '2026-11-20' }));
  });

  it('lists only my applications, newest first by default', async () => {
    const other = await registerUser();
    await request(app).post('/api/applications').set('Authorization', other.auth).send(sample());

    const res = await request(app).get('/api/applications').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.items.map((a) => a.company)).toEqual(['Globex', 'Acme', 'Initech']);
    expect(res.body.pagination).toMatchObject({ total: 3, page: 1, pages: 1 });
  });

  it('filters by status', async () => {
    const res = await request(app).get('/api/applications?status=interview').set('Authorization', auth);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].company).toBe('Globex');
  });

  it('searches company/role case-insensitively and safely escapes regex characters', async () => {
    const res = await request(app).get('/api/applications?search=backend').set('Authorization', auth);
    expect(res.body.items.map((a) => a.company)).toEqual(['Initech']);

    const weird = await request(app).get('/api/applications?search=.*(').set('Authorization', auth);
    expect(weird.status).toBe(200);
    expect(weird.body.items).toHaveLength(0);
  });

  it('paginates and sorts', async () => {
    const res = await request(app)
      .get('/api/applications?sort=company&limit=2&page=2')
      .set('Authorization', auth);
    expect(res.body.items.map((a) => a.company)).toEqual(['Initech']);
    expect(res.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, pages: 2 });
  });

  it('rejects invalid query params', async () => {
    const res = await request(app).get('/api/applications?limit=1000').set('Authorization', auth);
    expect(res.status).toBe(400);
  });
});

describe('GET/PATCH/DELETE /api/applications/:id', () => {
  it('gets, updates and deletes my application', async () => {
    const { body: created } = await create(sample());
    const url = `/api/applications/${created.id}`;

    const got = await request(app).get(url).set('Authorization', auth);
    expect(got.status).toBe(200);

    const patched = await request(app).patch(url).set('Authorization', auth).send({ status: 'offer', notes: 'Yay' });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({ status: 'offer', notes: 'Yay', company: 'Acme Corp' });

    const del = await request(app).delete(url).set('Authorization', auth);
    expect(del.status).toBe(204);
    expect(await Application.findById(created.id)).toBeNull();
  });

  it("returns 404 for another user's application (no data leak)", async () => {
    const other = await registerUser();
    const { body: theirs } = await request(app)
      .post('/api/applications')
      .set('Authorization', other.auth)
      .send(sample());
    const url = `/api/applications/${theirs.id}`;

    expect((await request(app).get(url).set('Authorization', auth)).status).toBe(404);
    expect((await request(app).patch(url).set('Authorization', auth).send({ status: 'offer' })).status).toBe(404);
    expect((await request(app).delete(url).set('Authorization', auth)).status).toBe(404);
    expect(await Application.findById(theirs.id)).not.toBeNull();
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/123').set('Authorization', auth);
    expect(res.status).toBe(400);
  });

  it('rejects empty and unknown-field updates', async () => {
    const { body: created } = await create(sample());
    const url = `/api/applications/${created.id}`;
    expect((await request(app).patch(url).set('Authorization', auth).send({})).status).toBe(400);
    expect((await request(app).patch(url).set('Authorization', auth).send({ user: 'x' })).status).toBe(400);
  });
});

describe('GET /api/applications/stats', () => {
  it('returns counts for every status and a response rate', async () => {
    await create(sample({ status: 'wishlist' }));
    await create(sample({ status: 'applied' }));
    await create(sample({ status: 'interview' }));
    await create(sample({ status: 'rejected' }));

    const res = await request(app).get('/api/applications/stats').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      total: 4,
      byStatus: { wishlist: 1, applied: 1, interview: 1, offer: 0, rejected: 1 },
      responseRate: 67, // 2 responses out of 3 submitted
    });
  });

  it('returns zeros for a new user', async () => {
    const res = await request(app).get('/api/applications/stats').set('Authorization', auth);
    expect(res.body.total).toBe(0);
    expect(res.body.responseRate).toBe(0);
  });
});

describe('misc', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });
});
