/**
 * routes/expenses.js — Expense CRUD + Insights API
 *
 * All routes are protected by JWT middleware.
 *
 * POST   /expenses        — Create expense
 * GET    /expenses        — List all expenses
 * DELETE /expenses/:id    — Delete expense
 * GET    /insights        — Financial insights for current month
 */

const express  = require('express');
const { v4: uuidv4 } = require('uuid');

const { verifyToken }                          = require('../middleware/auth');
const { createExpense, queryExpenses, deleteExpense } = require('../db/cosmosClient');
const { computeInsights }                      = require('../utils/insights');

const router = express.Router();

// ── Apply JWT guard to all routes in this file ────────────────────────────────
router.use(verifyToken);

// ─────────────────────────────────────────────────────────────────────────────
// POST /expenses
// Body: { amount, category, date, description? }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { amount, category, date, description } = req.body;

    // ── Input validation ──────────────────────────────────────────────────────
    const errors = [];
    if (amount === undefined || amount === null || amount === '') {
      errors.push('amount is required');
    } else if (isNaN(Number(amount)) || Number(amount) <= 0) {
      errors.push('amount must be a positive number');
    }
    if (!category || typeof category !== 'string' || !category.trim()) {
      errors.push('category is required');
    }
    if (!date) {
      errors.push('date is required');
    } else if (isNaN(Date.parse(date))) {
      errors.push('date must be a valid ISO date string');
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    // ── Build document ────────────────────────────────────────────────────────
    const expense = {
      id:          uuidv4(),
      amount:      Number(amount),
      category:    category.trim().toLowerCase(),
      date:        new Date(date).toISOString().split('T')[0], // YYYY-MM-DD
      description: description ? description.trim() : '',
      createdAt:   new Date().toISOString(),
      createdBy:   req.user.username,
    };

    const created = await createExpense(expense);

    res.status(201).json({ message: 'Expense created', expense: created });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /expenses
// Returns all expenses ordered by date descending
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (_req, res, next) => {
  try {
    const expenses = await queryExpenses();
    res.json({ count: expenses.length, expenses });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /expenses/:id?category=<category>
// Requires category as query param (Cosmos DB partition key)
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const { id }       = req.params;
    const { category } = req.query;

    if (!category) {
      return res.status(400).json({ error: 'category query parameter is required' });
    }

    await deleteExpense(id, category);
    res.json({ message: 'Expense deleted', id });
  } catch (err) {
    // Cosmos throws 404 if item not found
    if (err.code === 404) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /insights
// Returns financial insights for the current calendar month
// ─────────────────────────────────────────────────────────────────────────────
router.get('/insights', async (_req, res, next) => {
  try {
    const expenses = await queryExpenses();
    const insights = computeInsights(expenses);
    res.json(insights);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
