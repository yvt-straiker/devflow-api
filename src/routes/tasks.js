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

function buildTaskFilters(query) {
  const { status, priority, created_after, created_before } = query;
  let where = ' WHERE 1=1';
  const params = [];

  if (status) {
    where += ' AND status = ?';
    params.push(status);
  }
  if (priority) {
    where += ' AND priority = ?';
    params.push(priority);
  }
  if (created_after) {
    where += ' AND created_at >= ?';
    params.push(created_after);
  }
  if (created_before) {
    where += ' AND created_at <= ?';
    params.push(created_before);
  }

  return { where, params };
}

router.get('/', (req, res) => {
  const db = getDb();
  const limit = Number(req.query.limit) || 50;
  const offset = Number(req.query.offset) || 0;
  const { where, params } = buildTaskFilters(req.query);

  const total = db.prepare(`SELECT COUNT(*) as count FROM tasks${where}`).get(...params).count;
  const tasks = db
    .prepare(`SELECT * FROM tasks${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  res.json({
    tasks,
    pagination: {
      total,
      limit,
      offset,
      hasMore: offset + tasks.length < total,
    },
  });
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

let updateTask;

router.patch('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Task not found' });

  const updates = { ...existing, ...req.body };
  const result = TaskSchema.safeParse(updates);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }

  if (!updateTask) {
    updateTask = db.transaction((id, fields) => {
      db.prepare(
        'UPDATE tasks SET title=?, description=?, status=?, priority=?, due_date=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
      ).run(fields.title, fields.description, fields.status, fields.priority, fields.due_date, id);
      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    });
  }

  const task = updateTask(req.params.id, result.data);
  res.json(task);
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});

module.exports = router;
