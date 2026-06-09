import db from './db/index.js';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const plans = [
  { id: uuid(), name: 'Dirt', ram: 1, cpu: 1, disk: 5, price: 2.99, description: 'Perfect for 2-3 players' },
  { id: uuid(), name: 'Stone', ram: 2, cpu: 2, disk: 10, price: 5.99, description: 'Great for small groups' },
  { id: uuid(), name: 'Iron', ram: 4, cpu: 3, disk: 20, price: 11.99, description: 'Ideal for medium communities' },
  { id: uuid(), name: 'Gold', ram: 6, cpu: 4, disk: 40, price: 17.99, description: 'For growing servers' },
  { id: uuid(), name: 'Diamond', ram: 8, cpu: 6, disk: 80, price: 24.99, description: 'Large communities' },
  { id: uuid(), name: 'Netherite', ram: 16, cpu: 8, disk: 160, price: 42.99, description: 'Enterprise grade' },
];

const insertPlan = db.prepare(`INSERT OR IGNORE INTO plans (id, name, ram, cpu, disk, price, description) VALUES (?, ?, ?, ?, ?, ?, ?)`);
for (const p of plans) {
  insertPlan.run(p.id, p.name, p.ram, p.cpu, p.disk, p.price, p.description);
}

const existing = db.prepare('SELECT COUNT(*) as count FROM plans').get();
console.log(`Seeded ${existing.count} plans.`);

const adminEmail = process.env.ADMIN_EMAIL || 'admin@mchost.com';
const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
if (!adminUser) {
  const hash = bcrypt.hashSync(adminPass, 10);
  db.prepare('INSERT INTO users (id, email, password, username, role) VALUES (?, ?, ?, ?, ?)')
    .run(uuid(), adminEmail, hash, 'admin', 'admin');
  console.log(`Admin user created: ${adminEmail} / ${adminPass}`);
}

console.log('Setup complete.');
process.exit(0);
