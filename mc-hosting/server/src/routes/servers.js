import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { authRequired } from '../middleware/auth.js';
import {
  createServerContainer,
  startServer,
  stopServer,
  restartServer,
  deleteServerContainer,
  getServerLogs,
  executeCommand,
  getServerStats,
} from '../services/docker.js';

const router = Router();

router.get('/', authRequired, (req, res) => {
  const servers = db.prepare('SELECT s.*, p.name as plan_name, p.ram, p.cpu, p.disk FROM servers s JOIN plans p ON s.plan_id = p.id WHERE s.user_id = ? ORDER BY s.created_at DESC').all(req.user.id);
  res.json({ servers });
});

router.get('/:id', authRequired, (req, res) => {
  const server = db.prepare('SELECT s.*, p.name as plan_name, p.ram, p.cpu, p.disk FROM servers s JOIN plans p ON s.plan_id = p.id WHERE s.id = ? AND s.user_id = ?').get(req.params.id, req.user.id);
  if (!server) return res.status(404).json({ error: 'Server not found' });
  res.json({ server });
});

router.post('/', authRequired, (req, res) => {
  const { name, plan_id, version } = req.body;
  if (!name || !plan_id) return res.status(400).json({ error: 'Name and plan required' });

  const plan = db.prepare('SELECT * FROM plans WHERE id = ? AND active = 1').get(plan_id);
  if (!plan) return res.status(400).json({ error: 'Invalid plan' });

  const id = uuid();
  db.prepare('INSERT INTO servers (id, user_id, name, plan_id, version) VALUES (?, ?, ?, ?, ?)')
    .run(id, req.user.id, name, plan_id, version || 'LATEST');

  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(id);
  res.status(201).json({ server });
});

router.post('/:id/deploy', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT s.*, p.ram, p.cpu FROM servers s JOIN plans p ON s.plan_id = p.id WHERE s.id = ? AND s.user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    if (server.docker_id) return res.status(400).json({ error: 'Already deployed' });

    const result = await createServerContainer(server);
    res.json({ message: 'Server deployed', ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/start', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    await startServer(req.params.id);
    res.json({ message: 'Server started', status: 'running' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/stop', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    await stopServer(req.params.id);
    res.json({ message: 'Server stopped', status: 'stopped' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/restart', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    await restartServer(req.params.id);
    res.json({ message: 'Server restarted', status: 'running' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    await deleteServerContainer(req.params.id);
    db.prepare('DELETE FROM servers WHERE id = ?').run(req.params.id);
    res.json({ message: 'Server deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/logs', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const tail = parseInt(req.query.tail) || 100;
    const logs = await getServerLogs(req.params.id, tail);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/command', authRequired, async (req, res) => {
  try {
    const { command } = req.body;
    if (!command) return res.status(400).json({ error: 'Command required' });
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const output = await executeCommand(req.params.id, command);
    res.json({ output });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/stats', authRequired, async (req, res) => {
  try {
    const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!server) return res.status(404).json({ error: 'Server not found' });
    const stats = await getServerStats(req.params.id);
    res.json({ stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/settings', authRequired, (req, res) => {
  const server = db.prepare('SELECT * FROM servers WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!server) return res.status(404).json({ error: 'Server not found' });

  const { name, motd, difficulty, whitelist, version } = req.body;
  const updates = [];
  const values = [];

  if (name) { updates.push('name = ?'); values.push(name); }
  if (motd) { updates.push('motd = ?'); values.push(motd); }
  if (difficulty) { updates.push('difficulty = ?'); values.push(difficulty); }
  if (whitelist !== undefined) { updates.push('whitelist = ?'); values.push(whitelist ? 1 : 0); }
  if (version) { updates.push('version = ?'); values.push(version); }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  updates.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE servers SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  const updated = db.prepare('SELECT * FROM servers WHERE id = ?').get(req.params.id);
  res.json({ server: updated });
});

export default router;
