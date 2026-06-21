const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'server', 'database.db');
const db = new sqlite3.Database(dbPath);
db.serialize(() => {
  db.all('PRAGMA table_info(patients)', (err, rows) => {
    if (err) return console.error('Schema error', err);
    console.log('patients schema:', JSON.stringify(rows, null, 2));
  });
  db.all('SELECT id, name, email, password FROM patients LIMIT 10', (err, rows) => {
    if (err) return console.error('Rows error', err);
    console.log('patients rows:', JSON.stringify(rows, null, 2));
    db.close();
  });
});
