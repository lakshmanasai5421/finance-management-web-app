/**
 * server.js — Entry point for the Expense Tracker API
 * Configures Express, middleware, routes, and bootstraps Cosmos DB
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const expenseRoutes = require('./routes/expenses');
const authRoutes    = require('./routes/auth');
const { initializeDatabase } = require('./db/cosmosClient');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Security Middleware ───────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false })); // Enable CSP in production
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || '*',
  methods: ['GET', 'POST', 'DELETE'],
}));

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Static Frontend ──────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/auth',     authRoutes);     // Public  — POST /auth/login
app.use('/expenses', expenseRoutes);  // Protected — CRUD + insights

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// ─── Global Error Handler ─────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// ─── Bootstrap ────────────────────────────────────────────────────────────────
(async () => {
  try {
    await initializeDatabase();
    app.listen(PORT, () =>
      console.log(`✅  Server running → http://localhost:${PORT}`)
    );
  } catch (err) {
    console.error('❌  Failed to start:', err.message);
    process.exit(1);
  }
})();
