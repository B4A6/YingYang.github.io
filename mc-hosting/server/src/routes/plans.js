import { Router } from 'express';
import db from '../db/index.js';
import { adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/', (req, res) => {
  const plans = db.prepare('SELECT * FROM plans WHERE active = 1 ORDER BY price ASC').all();
  res.json({ plans });
});

export default router;
