const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL environment variable. Add a Postgres database in Render and link it to this service.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      category TEXT,
      role TEXT,
      company TEXT,
      source TEXT,
      phone TEXT,
      requirements TEXT,
      status TEXT DEFAULT 'not_called',
      notes TEXT,
      added_by TEXT,
      created_at TIMESTAMPTZ DEFAULT now(),
      updated_at TIMESTAMPTZ DEFAULT now()
    );
  `);
}

function toApi(row) {
  return {
    id: row.id,
    category: row.category,
    role: row.role,
    company: row.company,
    source: row.source,
    phone: row.phone,
    requirements: row.requirements,
    status: row.status,
    notes: row.notes,
    addedBy: row.added_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function getAllLeads() {
  const { rows } = await pool.query('SELECT * FROM leads ORDER BY updated_at DESC');
  return rows.map(toApi);
}

async function broadcast() {
  const leads = await getAllLeads();
  io.emit('leads:changed', leads);
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/leads', async (req, res) => {
  try {
    res.json(await getAllLeads());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load leads' });
  }
});

app.post('/api/leads', async (req, res) => {
  try {
    const b = req.body || {};
    const id = crypto.randomUUID();
    const { rows } = await pool.query(
      `INSERT INTO leads (id, category, role, company, source, phone, requirements, status, notes, added_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [id, b.category || null, b.role || null, b.company || null, b.source || null,
       b.phone || null, b.requirements || null, b.status || 'not_called', b.notes || null, b.addedBy || null]
    );
    await broadcast();
    res.status(201).json(toApi(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create lead' });
  }
});

app.put('/api/leads/:id', async (req, res) => {
  try {
    const b = req.body || {};
    const { rows } = await pool.query(
      `UPDATE leads SET category=$1, role=$2, company=$3, source=$4, phone=$5,
       requirements=$6, status=$7, notes=$8, added_by=$9, updated_at=now()
       WHERE id=$10 RETURNING *`,
      [b.category || null, b.role || null, b.company || null, b.source || null, b.phone || null,
       b.requirements || null, b.status || 'not_called', b.notes || null, b.addedBy || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Lead not found' });
    await broadcast();
    res.json(toApi(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

app.patch('/api/leads/:id/status', async (req, res) => {
  try {
    const { status } = req.body || {};
    const { rows } = await pool.query(
      `UPDATE leads SET status=$1, updated_at=now() WHERE id=$2 RETURNING *`,
      [status, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Lead not found' });
    await broadcast();
    res.json(toApi(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

app.delete('/api/leads/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM leads WHERE id=$1', [req.params.id]);
    await broadcast();
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

io.on('connection', (socket) => {
  getAllLeads().then((leads) => socket.emit('leads:changed', leads)).catch(() => {});
});

initDb()
  .then(() => {
    server.listen(PORT, () => console.log('Call Sheet server listening on port ' + PORT));
  })
  .catch((err) => {
    console.error('Failed to initialize database', err);
    process.exit(1);
  });
