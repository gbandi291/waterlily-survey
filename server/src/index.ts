import express from "express";
import cors from "cors";
import Database from "better-sqlite3";

const app = express();
app.use(cors());
app.use(express.json());

// --- SQLite DB (file created in server folder) ---
const db = new Database("survey.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    response_id INTEGER NOT NULL,
    question TEXT NOT NULL,
    value TEXT NOT NULL
  );
`);

// --- Hard-coded questions for MVP (expanded: demographic, health, financial) ---
const QUESTIONS = [
  // Demographics
  { id: "q1", title: "Full name", description: "Please enter your legal name", type: "text", required: true },
  { id: "q2", title: "Age", description: "Your age in years", type: "number", required: true, min: 0, max: 120 },
  { id: "q3", title: "Gender", description: "Select one option", type: "radio", required: true, options: ["Female","Male","Other","Prefer not to say"] },
  { id: "q4", title: "Marital status", description: "Your current marital status", type: "radio", required: true, options: ["Single","Married","Divorced","Widowed"] },
  { id: "q5", title: "State of residence", description: "US state where you currently live", type: "select", required: true, options: ["CA","NY","TX","FL","WA","IL","GA","PA","NC","OH"] },
  { id: "q6", title: "Household size", description: "Number of people living in your household", type: "number", required: true, min: 1, max: 15 },

  // Health
  { id: "q7", title: "Chronic conditions", description: "Select all that apply", type: "checkbox", required: false, options: ["Diabetes","Hypertension","Heart disease","COPD/Asthma","None"] },
  { id: "q8", title: "Tobacco use", description: "Do you currently use tobacco products?", type: "radio", required: true, options: ["Yes","No"] },
  { id: "q9", title: "Primary care visits last year", description: "How many times did you visit a primary care provider in the past 12 months?", type: "number", required: false, min: 0, max: 50 },

  // Financial
  { id: "q10", title: "Annual household income (USD)", description: "Enter a whole number, no commas", type: "number", required: true, min: 0, max: 10000000 },
  { id: "q11", title: "Savings balance (USD)", description: "Approximate total of cash and savings", type: "number", required: false, min: 0, max: 10000000 },
  { id: "q12", title: "Long-term care insurance", description: "Do you currently have long-term care insurance?", type: "radio", required: true, options: ["Yes","No","Unsure"] }
];



app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/questions", (_req, res) => {
  res.json({ questions: QUESTIONS });
});

app.post("/api/responses", (req, res) => {
  const answers = req.body?.answers || {};
  const createdAt = new Date().toISOString();

  const info = db.prepare("INSERT INTO responses (created_at) VALUES (?)").run(createdAt);
  const insertAns = db.prepare("INSERT INTO answers (response_id, question, value) VALUES (?,?,?)");

  for (const q of QUESTIONS) {
    const value = answers[q.id] ?? "";
    insertAns.run(info.lastInsertRowid, q.title, String(value));
  }

  res.status(201).json({ id: info.lastInsertRowid, createdAt });
});

app.get("/api/responses/:id", (req, res) => {
  const id = Number(req.params.id);
  const r = db.prepare("SELECT * FROM responses WHERE id = ?").get(id);
  if (!r) return res.status(404).json({ error: "Not found" });
  const rows = db.prepare("SELECT question, value FROM answers WHERE response_id = ?").all(id);
  res.json({ id, createdAt: r.created_at, answers: rows });
});

app.listen(4000, () => console.log("API listening on http://localhost:4000"));

// List recent responses
app.get("/api/responses", (req, res) => {
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const rows = db.prepare(`
    SELECT r.id, r.created_at AS createdAt, COUNT(a.id) AS answers
    FROM responses r
    LEFT JOIN answers a ON a.response_id = r.id
    GROUP BY r.id
    ORDER BY r.id DESC
    LIMIT ?
  `).all(limit);
  res.json({ items: rows });
});
