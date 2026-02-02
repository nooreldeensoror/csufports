const express = require("express");
const path = require("path");
const fs = require("fs/promises");

const app = express();
const PORT = 3000;

const DB_PATH = path.join(__dirname, "data", "switches.json");

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Helpers
async function readDB() {
  const raw = await fs.readFile(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

async function writeDB(data) {
  // pretty print so it's readable
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

// API: get all records
app.get("/api/switches", async (req, res) => {
  try {
    const data = await readDB();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to read DB", details: String(err) });
  }
});

// API: update one record by id
app.put("/api/switches/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const update = req.body;

    const data = await readDB();
    const idx = data.findIndex((x) => x.id === id);

    if (idx === -1) return res.status(404).json({ error: "Not found" });

    // Only allow these fields to be updated
    const allowed = ["port", "vlan", "datajack", "alias", "room"];
    for (const key of allowed) {
      if (key in update) data[idx][key] = update[key];
    }

    await writeDB(data);
    res.json(data[idx]);
  } catch (err) {
    res.status(500).json({ error: "Failed to update DB", details: String(err) });
  }
});

// API: add a new record
app.post("/api/switches", async (req, res) => {
  try {
    const { port, vlan, datajack, alias, room } = req.body;

    const data = await readDB();
    const nextId = data.length ? Math.max(...data.map((x) => x.id)) + 1 : 1;

    const record = { id: nextId, port, vlan, datajack, alias, room };
    data.push(record);

    await writeDB(data);
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: "Failed to add record", details: String(err) });
  }
});

// API: delete a record
app.delete("/api/switches/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = await readDB();
    const newData = data.filter((x) => x.id !== id);

    if (newData.length === data.length) return res.status(404).json({ error: "Not found" });

    await writeDB(newData);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete", details: String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
});
