import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'db.json');
let db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

// Mock users for authentication
const users = [
  {
    id: 1,
    email: 'admin@bookstore.com',
    password: 'admin123',
    name: 'Admin User',
    role: 'admin'
  },
  {
    id: 2,
    email: 'user@bookstore.com',
    password: 'user123',
    name: 'Regular User',
    role: 'user'
  }
];

const saveDb = () => {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
};

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);

  if (user) {
    const { password: _, ...userWithoutPassword } = user;
    res.json({
      success: true,
      user: userWithoutPassword,
      token: `mock-jwt-token-${user.id}-${Date.now()}`
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

const createCrudEndpoints = (resource) => {
  app.get(`/api/${resource}`, (req, res) => {
    res.json(db[resource]);
  });

  app.get(`/api/${resource}/:id`, (req, res) => {
    const item = db[resource].find(i => i.id === parseInt(req.params.id));
    if (item) {
      res.json(item);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.post(`/api/${resource}`, (req, res) => {
    const newItem = {
      id: Math.max(...db[resource].map(i => i.id), 0) + 1,
      ...req.body
    };
    db[resource].push(newItem);
    saveDb();
    res.status(201).json(newItem);
  });

  app.put(`/api/${resource}/:id`, (req, res) => {
    const index = db[resource].findIndex(i => i.id === parseInt(req.params.id));
    if (index !== -1) {
      db[resource][index] = { ...db[resource][index], ...req.body };
      saveDb();
      res.json(db[resource][index]);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.delete(`/api/${resource}/:id`, (req, res) => {
    const index = db[resource].findIndex(i => i.id === parseInt(req.params.id));
    if (index !== -1) {
      const deleted = db[resource].splice(index, 1);
      saveDb();
      res.json(deleted[0]);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });
};

createCrudEndpoints('books');
createCrudEndpoints('authors');
createCrudEndpoints('stores');
createCrudEndpoints('inventory');

app.listen(PORT, () => {
  console.log(`\n🚀 Mock server is running on http://localhost:${PORT}`);
});
