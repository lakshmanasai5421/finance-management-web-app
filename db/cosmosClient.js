/**
 * db/cosmosClient.js — Azure Cosmos DB connection & initialisation
 *
 * Reads credentials from environment variables (never hardcoded).
 * Creates the database and container on first run if they don't exist.
 */

const { CosmosClient } = require('@azure/cosmos');

// ─── Config ───────────────────────────────────────────────────────────────────
const ENDPOINT  = process.env.COSMOS_ENDPOINT;
const KEY       = process.env.COSMOS_KEY;
const DB_NAME   = process.env.COSMOS_DATABASE  || 'ExpenseTrackerDB';
const CONTAINER = process.env.COSMOS_CONTAINER || 'expenses';

if (!ENDPOINT || !KEY) {
  throw new Error(
    'Missing COSMOS_ENDPOINT or COSMOS_KEY in environment variables.'
  );
}

// ─── Singleton Client ─────────────────────────────────────────────────────────
const client = new CosmosClient({ endpoint: ENDPOINT, key: KEY });

/** Lazily cached container reference after initializeDatabase() is called */
let _container = null;

/**
 * initializeDatabase
 * Creates the Cosmos DB database and container if they don't already exist.
 * Called once at server startup.
 */
async function initializeDatabase() {
  console.log('🔌  Connecting to Azure Cosmos DB…');

  // Create database if it doesn't exist
  const { database } = await client.databases.createIfNotExists({ id: DB_NAME });

  // Create container with /category as the partition key
  const { container } = await database.containers.createIfNotExists({
    id: CONTAINER,
    partitionKey: { kind: 'Hash', paths: ['/category'] },
  });

  _container = container;
  console.log(`✅  Cosmos DB ready — database: "${DB_NAME}", container: "${CONTAINER}"`);
}

/**
 * getContainer
 * Returns the initialised container reference.
 * Throws if called before initializeDatabase().
 */
function getContainer() {
  if (!_container) {
    throw new Error('Cosmos DB not initialised. Call initializeDatabase() first.');
  }
  return _container;
}

// ─── Data Access Helpers ──────────────────────────────────────────────────────

/**
 * createExpense — Inserts a new expense document
 * @param {object} item  Plain JS object to persist
 * @returns {object}     The created resource from Cosmos DB
 */
async function createExpense(item) {
  const container = getContainer();
  const { resource } = await container.items.create(item);
  return resource;
}

/**
 * queryExpenses — Returns all expense documents ordered by date descending
 * @returns {Array}  Array of expense documents
 */
async function queryExpenses() {
  const container = getContainer();
  const query = {
    query: 'SELECT * FROM c ORDER BY c.date DESC',
  };
  const { resources } = await container.items.query(query).fetchAll();
  return resources;
}

/**
 * deleteExpense — Removes a single expense by id + category (partition key)
 * @param {string} id        Document id
 * @param {string} category  Partition key value
 */
async function deleteExpense(id, category) {
  const container = getContainer();
  await container.item(id, category).delete();
}

module.exports = {
  initializeDatabase,
  getContainer,
  createExpense,
  queryExpenses,
  deleteExpense,
};
