# Spendex — Expense Tracker

> A production-ready expense tracking application built with Node.js, Express, and Azure Cosmos DB. Features JWT authentication, a real-time financial dashboard, and a fully responsive UI.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER'S BROWSER                           │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │            Frontend (public/index.html)                  │   │
│   │   Dashboard · Add Form · Insights · Expense List         │   │
│   └────────────────────┬────────────────────────────────────┘   │
└────────────────────────│────────────────────────────────────────┘
                         │ HTTPS  (fetch API + JWT Bearer token)
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API GATEWAY  (Express.js)                     │
│                       server.js  · Port 3000                     │
│                                                                  │
│   ┌──────────────┐   ┌──────────────────────────────────────┐   │
│   │ routes/auth  │   │         routes/expenses               │   │
│   │ POST /login  │   │  POST /expenses   GET /expenses       │   │
│   └──────────────┘   │  DELETE /expenses/:id  GET /insights  │   │
│                      └──────────────────┬───────────────────┘   │
│                    middleware/auth.js    │  JWT Verification      │
└─────────────────────────────────────────│───────────────────────┘
                                          │
                         ┌────────────────▼───────────────┐
                         │      BACKEND LOGIC              │
                         │  utils/insights.js              │
                         │  Input validation · UUID gen    │
                         └────────────────┬───────────────┘
                                          │ @azure/cosmos SDK
                         ┌────────────────▼───────────────┐
                         │      db/cosmosClient.js         │
                         │  createExpense · queryExpenses  │
                         │  deleteExpense · initDB         │
                         └────────────────┬───────────────┘
                                          │ TLS / HTTPS
                         ┌────────────────▼───────────────┐
                         │      AZURE COSMOS DB            │
                         │   Database: ExpenseTrackerDB    │
                         │   Container: expenses           │
                         │   Partition Key: /category      │
                         └────────────────────────────────┘
```

---

## Sequence Flow

```
1. User → POST /auth/login
         ← JWT token (8h expiry)

2. User → GET  /expenses          [Authorization: Bearer <token>]
         → middleware verifies JWT
         → db/cosmosClient queries Cosmos DB
         ← JSON array of expenses

3. User → POST /expenses          [Authorization: Bearer <token>]
         → middleware verifies JWT
         → input validation
         → UUID + timestamp attached
         → db/cosmosClient creates item in Cosmos DB
         ← 201 Created + document

4. User → GET  /insights          [Authorization: Bearer <token>]
         → queries all expenses
         → utils/insights computes totals, daily avg, projection
         ← insight summary JSON

5. User → DELETE /expenses/:id    [Authorization: Bearer <token>]
         → middleware verifies JWT
         → db/cosmosClient deletes by id + category (partition key)
         ← 200 OK
```

---

## Tech Stack

| Layer       | Technology                        |
|-------------|-----------------------------------|
| Frontend    | HTML5, CSS3, Vanilla JavaScript   |
| Backend     | Node.js 18+, Express.js 4         |
| Auth        | JSON Web Tokens (jsonwebtoken)    |
| Database    | Azure Cosmos DB (SQL API)         |
| SDK         | @azure/cosmos v4                  |
| Security    | Helmet.js, CORS, dotenv           |

---

## Project Structure

```
expense-tracker/
├── server.js                # Entry point — Express app setup
├── package.json
├── .env.example             # Environment variable template
│
├── routes/
│   ├── auth.js              # POST /auth/login
│   └── expenses.js          # CRUD + /insights
│
├── middleware/
│   └── auth.js              # JWT verification middleware
│
├── db/
│   └── cosmosClient.js      # Cosmos DB connection + helpers
│
├── utils/
│   └── insights.js          # Financial computation (pure functions)
│
└── public/
    └── index.html           # Full SPA frontend
```

---

## Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/yourname/expense-tracker.git
cd expense-tracker
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` and fill in your Azure Cosmos DB credentials and a strong JWT secret (see Cosmos DB Setup below).

### 4. Run the backend
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### 5. Open the frontend
Navigate to [http://localhost:3000](http://localhost:3000) in your browser.  
Default credentials: **admin / admin123** (change via `.env`).

---

## Cosmos DB Setup Guide

### Step 1 — Create an Azure Cosmos DB account
1. Go to [portal.azure.com](https://portal.azure.com)
2. Search for **Azure Cosmos DB** → Create
3. Select **Azure Cosmos DB for NoSQL** (SQL API)
4. Choose a resource group, account name, and region
5. Click **Review + Create** → Create

### Step 2 — Get your Endpoint and Key
1. Open your Cosmos DB account
2. Go to **Keys** (left sidebar)
3. Copy:
   - **URI** → `COSMOS_ENDPOINT`
   - **PRIMARY KEY** → `COSMOS_KEY`

### Step 3 — Database and Container
The app creates both automatically on startup. Or create manually:
1. Open **Data Explorer** in the portal
2. Click **New Database** → ID: `ExpenseTrackerDB`
3. Click **New Container** → ID: `expenses`, Partition Key: `/category`

---

## API Documentation

### Authentication

#### `POST /auth/login`
Returns a JWT token for subsequent requests.

**Request body:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```
**Response:**
```json
{
  "token": "eyJhbGci...",
  "expiresIn": "8h",
  "message": "Login successful"
}
```

---

### Expenses (all require `Authorization: Bearer <token>`)

#### `POST /expenses`
Create a new expense.

**Request body:**
```json
{
  "amount": 450.00,
  "category": "food",
  "date": "2026-04-01",
  "description": "Lunch at office"
}
```
**Response `201`:**
```json
{
  "message": "Expense created",
  "expense": {
    "id": "uuid-v4",
    "amount": 450,
    "category": "food",
    "date": "2026-04-01",
    "description": "Lunch at office",
    "createdAt": "2026-04-01T09:30:00.000Z"
  }
}
```

#### `GET /expenses`
Retrieve all expenses (newest first).

**Response `200`:**
```json
{
  "count": 12,
  "expenses": [ ...expense objects... ]
}
```

#### `DELETE /expenses/:id?category=<category>`
Delete a specific expense.

**Response `200`:**
```json
{ "message": "Expense deleted", "id": "uuid-v4" }
```

#### `GET /expenses/insights`
Financial insights for the current calendar month.

**Response `200`:**
```json
{
  "budget": 20000,
  "totalSpending": 12500,
  "remaining": 7500,
  "dailyAverage": 416.67,
  "daysLeft": 20,
  "projectedSpend": 12916.57,
  "status": "safe",
  "byCategory": { "food": 5000, "transport": 2500 },
  "expenseCount": 14,
  "month": "April 2026"
}
```

---

## Security Architecture

```
┌─────────────┐     POST /auth/login      ┌─────────────────┐
│    Client   │ ─────────────────────────▶│  routes/auth.js │
│             │ ◀ { token: "eyJ..." }     │  Validates user │
│             │                           │  Signs JWT       │
└─────────────┘                           └─────────────────┘

┌─────────────┐    GET /expenses           ┌──────────────────┐
│    Client   │    Authorization: Bearer   │middleware/auth.js│
│             │ ─────────────────────────▶│  jwt.verify()    │
│             │                           │  → req.user set  │
│             │                           └────────┬─────────┘
│             │ ◀─────────────────────────         │ passes
│             │    expense data           ┌────────▼─────────┐
└─────────────┘                           │ Route handler    │
                                          └──────────────────┘
```

**Security measures implemented:**
- **JWT** — stateless auth, 8-hour expiry, signed with HS256
- **Helmet.js** — sets secure HTTP headers (XSS, clickjacking protection)
- **CORS** — configurable allowed origins
- **dotenv** — secrets never hardcoded; loaded from `.env`
- **Input validation** — all POST body fields are validated server-side
- **Environment guards** — server refuses to start if critical env vars are missing

---

## Future Improvements

| Feature | Description |
|---------|-------------|
| Recurring expenses | Mark expenses as monthly/weekly recurrences |
| Budget alerts | Email/push notifications when nearing budget |
| Multi-user | Per-user data isolation with real user accounts + bcrypt |
| Export | CSV/PDF export of expense history |
| Charts | Visual bar/pie charts for category breakdown |
| Receipt upload | Attach images to expenses (Azure Blob Storage) |
| Currency support | Multi-currency with conversion rates |
| PWA | Offline-first Progressive Web App with service workers |
| Rate limiting | express-rate-limit to prevent abuse |
| Refresh tokens | Sliding session with refresh token rotation |
| CI/CD | GitHub Actions → Azure Container Apps deployment |
| Tests | Jest unit tests for utils/insights.js + API integration tests |

---

## License

MIT © 2026
