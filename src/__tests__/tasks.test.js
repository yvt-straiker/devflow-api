const request = require('supertest');
const app = require('../index');

describe('GET /health', () => {
  it('should return ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('POST /api/tasks', () => {
  it('should create a task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Test task', priority: 'high' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Test task');
  });

  it('should reject empty title', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: '' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/tasks', () => {
  it('should list tasks with pagination metadata', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.tasks)).toBe(true);
    expect(res.body.pagination).toMatchObject({
      total: expect.any(Number),
      limit: 50,
      offset: 0,
      hasMore: expect.any(Boolean),
    });
  });

  it('should filter tasks by date range', async () => {
    await request(app).post('/api/tasks').send({ title: 'Dated task' });

    const res = await request(app).get('/api/tasks?created_after=2020-01-01&created_before=2099-12-31');
    expect(res.status).toBe(200);
    expect(res.body.tasks.length).toBeGreaterThan(0);
  });
});

describe('PATCH /api/tasks/:id', () => {
  it('should return updated task state', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .send({ title: 'Patch me', status: 'todo' });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .patch(`/api/tasks/${created.body.id}`)
      .send({ status: 'done' });
    expect(updated.status).toBe(200);
    expect(updated.body.status).toBe('done');
  });
});
