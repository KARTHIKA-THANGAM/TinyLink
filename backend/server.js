// server.js - Express backend with simple JWT auth (email/password)
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/bitly',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

const JWT_SECRET = process.env.JWT_SECRET || '5945b2440eca7942e6d46c79e4c900fb8690162b9d33a01d99cedc7beccfb276762e1f8c34e8fe06bfda4f18f112b7708c42efd2974c26dbb859edef9e622ab4';

// Helpers
function generateSlug(len = 6) {
  return crypto.randomBytes(Math.ceil(len * 3/4)).toString('base64url').slice(0, len);
}

function authMiddleware(req, res, next) {
  const auth = req.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'missing token' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'invalid token' });
  }
}

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 6) return res.status(400).json({ error: 'email and password(min 6) required' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const q = 'INSERT INTO users (email, password_hash) VALUES ($1,$2) RETURNING id, email, created_at';
    const r = await pool.query(q, [email, hash]);
    const user = r.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ user: { id: user.id, email: user.email }, token });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'email already taken' });
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const q = 'SELECT id, email, password_hash FROM users WHERE email=$1';
  const r = await pool.query(q, [email]);
  if (!r.rows.length) return res.status(401).json({ error: 'invalid credentials' });
  const user = r.rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ user: { id: user.id, email: user.email }, token });
});

// Link creation now associates with authenticated user (optional)
app.post('/api/links', authMiddleware, async (req, res) => {
  const { target, slug: requestedSlug, title, is_public } = req.body;
  if (!target || typeof target !== 'string') return res.status(400).json({ error: 'target required' });
  let slug = requestedSlug && requestedSlug.trim() ? requestedSlug.trim() : generateSlug(6);

  try {
    for (let attempt=0; attempt<6; attempt++) {
      try {
        const q = `INSERT INTO links (user_id, slug, target, title, is_public) VALUES ($1,$2,$3,$4,$5) RETURNING id, slug, target, created_at, user_id`;
        const r = await pool.query(q, [req.user.id, slug, target, title || null, is_public === false ? false : true]);
        return res.json(r.rows[0]);
      } catch (err) {
        if (err.code === '23505') {
          if (requestedSlug) return res.status(409).json({ error: 'slug already taken' });
          slug = generateSlug(6 + attempt);
        } else {
          throw err;
        }
      }
    }
    return res.status(500).json({ error: 'Could not create unique slug' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Public info about a slug (no auth)
app.get('/api/links/:slug', async (req, res) => {
  const { slug } = req.params;
  const q = 'SELECT id, slug, target, title, created_at, user_id FROM links WHERE slug=$1';
  const { rows } = await pool.query(q, [slug]);
  if (!rows.length) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

// redirect route (public)
app.get('/s/:slug', async (req, res) => {
  const { slug } = req.params;
  const q = 'SELECT id, target FROM links WHERE slug=$1';
  const { rows } = await pool.query(q, [slug]);
  if (!rows.length) return res.status(404).send('Not found');

  const link = rows[0];
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
  const referer = req.get('referer') || null;
  const ua = req.get('user-agent') || null;
  try {
    await pool.query('INSERT INTO clicks (link_id, referer, user_agent, ip) VALUES ($1,$2,$3,$4)', [link.id, referer, ua, ip]);
  } catch (err) {
    console.error('click insert err', err);
  }
  res.redirect(302, link.target);
});

// List links for the authenticated user
app.get('/api/links', authMiddleware, async (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  const q = `SELECT l.*, COALESCE(c.clicks,0) as clicks
             FROM links l
             LEFT JOIN (
               SELECT link_id, COUNT(*) as clicks FROM clicks GROUP BY link_id
             ) c ON c.link_id = l.id
             WHERE l.user_id = $3
             ORDER BY created_at DESC
             LIMIT $1 OFFSET $2`;
  const { rows } = await pool.query(q, [limit, offset, req.user.id]);
  res.json(rows);
});

// Adminish endpoint to list public links (no auth)
app.get('/api/public-links', async (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  const q = `SELECT l.*, COALESCE(c.clicks,0) as clicks
             FROM links l
             LEFT JOIN (
               SELECT link_id, COUNT(*) as clicks FROM clicks GROUP BY link_id
             ) c ON c.link_id = l.id
             WHERE l.is_public = true
             ORDER BY created_at DESC
             LIMIT $1 OFFSET $2`;
  const { rows } = await pool.query(q, [limit, offset]);
  res.json(rows);
});

// get clicks for a link id (must own the link)
app.get('/api/links/id/:id/clicks', authMiddleware, async (req, res) => {
  const { id } = req.params;
  // ensure ownership
  const ownerQ = 'SELECT user_id FROM links WHERE id=$1';
  const ownerR = await pool.query(ownerQ, [id]);
  if (!ownerR.rows.length) return res.status(404).json({ error: 'not found' });
  if (ownerR.rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });

  const clicksQ = 'SELECT id, created_at, referer, user_agent FROM clicks WHERE link_id=$1 ORDER BY created_at DESC LIMIT 200';
  const aggQ = `SELECT date_trunc('day', created_at) as day, count(*) as clicks
                FROM clicks WHERE link_id=$1 GROUP BY 1 ORDER BY 1`;
  const [clicks, agg] = await Promise.all([pool.query(clicksQ, [id]), pool.query(aggQ, [id])]);
  res.json({ clicks: clicks.rows, daily: agg.rows });
});

// delete link (must own)
app.delete('/api/links/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const ownerQ = 'SELECT user_id FROM links WHERE id=$1';
  const ownerR = await pool.query(ownerQ, [id]);
  if (!ownerR.rows.length) return res.status(404).json({ error: 'not found' });
  if (ownerR.rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });
  await pool.query('DELETE FROM links WHERE id=$1', [id]);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, ()=> console.log('listening on', PORT));