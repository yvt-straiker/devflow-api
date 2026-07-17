const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/connection');

const router = express.Router();

const TaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  due_date: z.string().datetime().optional(),
});

router.get('/', (req, res) => {
  const db = getDb();
  const { status, priority, limit = 50, offset = 0 } = req.query;
  let query = 'SELECT * FROM tasks WHERE 1=1';
  const params = [];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  if (priority) {
    query += ' AND priority = ?';
    params.push(priority);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const tasks = db.prepare(query).all(...params);
  res.json({ tasks, total: tasks.length });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

router.post('/', (req, res) => {
  const result = TaskSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }

  const db = getDb();
  const { title, description, status, priority, due_date } = result.data;
  const stmt = db.prepare(
    'INSERT INTO tasks (title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?)'
  );
  const info = stmt.run(title, description || null, status, priority, due_date || null);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(task);
});

router.patch('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Task not found' });

  const updates = { ...existing, ...req.body };
  const result = TaskSchema.safeParse(updates);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }

  const { title, description, status, priority, due_date } = result.data;
  db.prepare(
    'UPDATE tasks SET title=?, description=?, status=?, priority=?, due_date=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
  ).run(title, description, status, priority, due_date, req.params.id);

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(task);
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});

module.exports = router;
