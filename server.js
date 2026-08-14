const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ma'lumotlar shu faylda saqlanadi (server ishlab turgan vaqtida to'liq ishlaydi).
// Render'ning bepul Web Service tarifida disk vaqtinchalik (ephemeral) — server qayta
// ishga tushganda (deploy, restart, uyqudan uyg'onish) bu fayl TOZALANADI.
// Doimiy saqlash uchun pastdagi "PERSISTENSIYA" bo'limini o'qing.
const DATA_FILE = path.join(__dirname, 'data', 'storage.json');

function ensureDataFile() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '{}', 'utf8');
}

function readStore() {
  ensureDataFile();
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return {};
  }
}

function writeStore(store) {
  ensureDataFile();
  // Atomik yozish: avval vaqtinchalik faylga, so'ng almashtiramiz — buzilishning oldini oladi.
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

app.use(express.json({ limit: '15mb' })); // rasm/logotip base64 uchun katta limit
app.use(express.static(path.join(__dirname, 'public')));

// ---- Storage API ----
app.get('/api/storage', (req, res) => {
  const prefix = req.query.prefix || '';
  const store = readStore();
  const keys = Object.keys(store).filter(k => k.startsWith(prefix));
  res.json({ keys });
});

app.get('/api/storage/:key', (req, res) => {
  const store = readStore();
  const key = req.params.key;
  if (!(key in store)) return res.status(404).json({ error: 'not_found' });
  res.json({ key, value: store[key] });
});

app.put('/api/storage/:key', (req, res) => {
  const key = req.params.key;
  const { value } = req.body || {};
  if (typeof value === 'undefined') return res.status(400).json({ error: 'value_required' });
  const store = readStore();
  store[key] = value;
  writeStore(store);
  res.json({ key, value });
});

app.delete('/api/storage/:key', (req, res) => {
  const key = req.params.key;
  const store = readStore();
  const existed = key in store;
  delete store[key];
  writeStore(store);
  res.json({ key, deleted: existed });
});

app.get('/health', (req, res) => res.send('ok'));

app.listen(PORT, () => {
  console.log(`Asfarma server ${PORT}-portda ishga tushdi`);
});
