const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');

const usePostgres = Boolean(process.env.DATABASE_URL);
const sqlitePath = path.resolve(__dirname, 'database.db');

let db;
let dbPool;
let dbReady;
let isSqlite = false;

const normalizeQuery = (sql, params = []) => {
  if (!usePostgres) {
    return { sql, params };
  }

  let index = 0;
  const normalizedSql = sql.replace(/\?/g, () => `$${++index}`);
  return { sql: normalizedSql, params };
};

const dbQuery = {
  all: (sql, params = []) => {
    if (usePostgres) {
      const { sql: normalizedSql, params: normalizedParams } = normalizeQuery(sql, params);
      return dbPool.query(normalizedSql, normalizedParams).then((result) => result.rows);
    }
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },
  get: (sql, params = []) => {
    if (usePostgres) {
      const { sql: normalizedSql, params: normalizedParams } = normalizeQuery(sql, params);
      return dbPool.query(normalizedSql, normalizedParams).then((result) => result.rows[0] || null);
    }
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },
  run: (sql, params = []) => {
    if (usePostgres) {
      const { sql: normalizedSql, params: normalizedParams } = normalizeQuery(sql, params);
      const isInsert = /^\s*INSERT\s+/i.test(normalizedSql) && !/RETURNING\s+/i.test(normalizedSql);
      const queryText = isInsert ? `${normalizedSql} RETURNING id` : normalizedSql;
      return dbPool.query(queryText, normalizedParams).then((result) => {
        return {
          id: result.rows?.[0]?.id || null,
          changes: typeof result.rowCount === 'number' ? result.rowCount : null
        };
      });
    }
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }
};

const initDbConnection = async () => {
  if (usePostgres) {
    dbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false }
    });
    db = dbPool;
    const client = await dbPool.connect();
    client.release();
  } else {
    if (!fs.existsSync(path.dirname(sqlitePath))) {
      fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
    }
    db = new sqlite3.Database(sqlitePath);
    isSqlite = true;
  }
};

const initDB = async () => {
  await initDbConnection();

  const run = async (sql, params = []) => dbQuery.run(sql, params);
  const get = async (sql, params = []) => dbQuery.get(sql, params);

  const statements = [
    `CREATE TABLE IF NOT EXISTS dentists (
      id ${usePostgres ? 'SERIAL' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      name TEXT NOT NULL,
      specialization TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT,
      phone TEXT,
      availability TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS patients (
      id ${usePostgres ? 'SERIAL' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT,
      phone TEXT,
      dob TEXT,
      gender TEXT,
      address TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS appointments (
      id ${usePostgres ? 'SERIAL' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      patient_id INTEGER NOT NULL,
      dentist_id INTEGER NOT NULL,
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Scheduled', 'Completed', 'Cancelled', 'No Show')),
      reason TEXT,
      notes TEXT,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (dentist_id) REFERENCES dentists(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS dental_records (
      id ${usePostgres ? 'SERIAL' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      patient_id INTEGER NOT NULL,
      dentist_id INTEGER NOT NULL,
      treatment_date TEXT NOT NULL,
      treatment_details TEXT NOT NULL,
      notes TEXT,
      x_ray_url TEXT,
      prescriptions TEXT,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (dentist_id) REFERENCES dentists(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS billing (
      id ${usePostgres ? 'SERIAL' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      appointment_id INTEGER NOT NULL,
      patient_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('Paid', 'Pending', 'Partially Paid')),
      invoice_number TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS reminders (
      id ${usePostgres ? 'SERIAL' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      appointment_id INTEGER NOT NULL,
      patient_id INTEGER NOT NULL,
      reminder_type TEXT NOT NULL CHECK(reminder_type IN ('SMS', 'Email')),
      status TEXT NOT NULL CHECK(status IN ('Pending', 'Sent', 'Failed')),
      scheduled_time TEXT NOT NULL,
      sent_time TEXT,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS admin_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      admin_email TEXT NOT NULL,
      admin_password TEXT NOT NULL,
      admin_name TEXT NOT NULL,
      clinic_name TEXT NOT NULL,
      created_at TEXT,
      updated_at TEXT
    )`
  ];

  for (const statement of statements) {
    await run(statement);
  }

  const seedAdmin = async () => {
    const row = await get('SELECT COUNT(*) as count FROM admin_settings');
    if (!row || row.count === 0) {
      await run(
        'INSERT INTO admin_settings (id, admin_email, admin_password, admin_name, clinic_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['admin@clinic.com', 'admin123', 'Clinic Administrator', 'Zenith Dental', new Date().toISOString(), new Date().toISOString()]
      );
    }
  };

  const seedMockData = async () => {
    const row = await get('SELECT COUNT(*) as count FROM dentists');
    if (!row || row.count === 0) {
      const dentists = [
        {
          name: 'Dr. Sarah Jenkins',
          specialization: 'Orthodontist',
          email: 'sarah.jenkins@zenithdental.com',
          phone: '+1 (555) 123-4567',
          availability: JSON.stringify({ days: ['Monday', 'Wednesday', 'Friday'], hours: { start: '09:00', end: '17:00' } })
        },
        {
          name: 'Dr. Marcus Vance',
          specialization: 'Oral Surgeon',
          email: 'marcus.vance@zenithdental.com',
          phone: '+1 (555) 234-5678',
          availability: JSON.stringify({ days: ['Tuesday', 'Thursday'], hours: { start: '08:00', end: '16:00' } })
        },
        {
          name: 'Dr. Elena Rostova',
          specialization: 'Pediatric Dentist',
          email: 'elena.rostova@zenithdental.com',
          phone: '+1 (555) 345-6789',
          availability: JSON.stringify({ days: ['Monday', 'Tuesday', 'Thursday'], hours: { start: '09:00', end: '16:30' } })
        },
        {
          name: 'Dr. David Kim',
          specialization: 'General Dentist',
          email: 'david.kim@zenithdental.com',
          phone: '+1 (555) 456-7890',
          availability: JSON.stringify({ days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], hours: { start: '08:30', end: '17:30' } })
        }
      ];

      for (const dentist of dentists) {
        await run('INSERT INTO dentists (name, specialization, email, phone, availability) VALUES (?, ?, ?, ?, ?)', [
          dentist.name,
          dentist.specialization,
          dentist.email,
          dentist.phone,
          dentist.availability
        ]);
      }

      const patients = [
        { name: 'John Doe', email: 'john.doe@gmail.com', phone: '+1 (555) 987-6543', dob: '1988-04-12', gender: 'Male', address: '123 Maple St, Seattle, WA' },
        { name: 'Jane Smith', email: 'jane.smith@yahoo.com', phone: '+1 (555) 876-5432', dob: '1995-11-23', gender: 'Female', address: '456 Oak Ave, Tacoma, WA' },
        { name: 'Robert Johnson', email: 'robert.j@outlook.com', phone: '+1 (555) 765-4321', dob: '1972-08-05', gender: 'Male', address: '789 Pine Rd, Bellevue, WA' },
        { name: 'Emily Davis', email: 'emily.davis@gmail.com', phone: '+1 (555) 654-3210', dob: '2003-01-30', gender: 'Female', address: '101 Cedar Ln, Redmond, WA' }
      ];

      for (const patient of patients) {
        await run('INSERT INTO patients (name, email, phone, dob, gender, address) VALUES (?, ?, ?, ?, ?, ?)', [
          patient.name,
          patient.email,
          patient.phone,
          patient.dob,
          patient.gender,
          patient.address
        ]);
      }

      const today = new Date();
      const formatDate = (daysOffset) => {
        const d = new Date(today);
        d.setDate(today.getDate() + daysOffset);
        return d.toISOString().split('T')[0];
      };

      await run(`INSERT INTO appointments (patient_id, dentist_id, appointment_date, appointment_time, status, reason, notes) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)`, [
        1, 4, formatDate(-3), '10:00', 'Completed', 'Routine Checkup', 'Teeth cleaning and scaling done.',
        2, 1, formatDate(-1), '14:00', 'Completed', 'Braces Adjustment', 'Adjusted wires on upper arch.',
        3, 2, formatDate(1), '09:30', 'Scheduled', 'Wisdom Tooth Extraction', 'Patient is nervous. Prep local anesthesia.',
        4, 3, formatDate(2), '11:00', 'Scheduled', 'Cavity Filling', 'Decay on lower left molar.',
        1, 1, formatDate(5), '15:30', 'Scheduled', 'Consultation', 'Orthodontic progress review.'
      ]);

      await run(`INSERT INTO dental_records (patient_id, dentist_id, treatment_date, treatment_details, notes, x_ray_url, prescriptions) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)`, [
        1, 4, formatDate(-3), 'Scaling & Polishing', 'Calculus removed from mandibular anterior region.', '/uploads/mock_xray1.png', 'Chlorhexidine mouthwash twice daily for 1 week.',
        2, 1, formatDate(-1), 'Braces Adjustment', 'Tightened ligatures, minor tooth movement tracking normally.', null, 'None'
      ]);

      await run(`INSERT INTO billing (appointment_id, patient_id, total_amount, paid_amount, status, invoice_number, created_at) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)`, [
        1, 1, 150.0, 150.0, 'Paid', 'INV-2026-0001', `${formatDate(-3)} 11:00:00`,
        2, 2, 220.0, 100.0, 'Partially Paid', 'INV-2026-0002', `${formatDate(-1)} 15:00:00`,
        3, 3, 450.0, 0.0, 'Pending', 'INV-2026-0003', `${formatDate(1)} 09:30:00`,
        4, 4, 180.0, 180.0, 'Paid', 'INV-2026-0004', `${formatDate(2)} 11:00:00`
      ]);

      await run(`INSERT INTO reminders (appointment_id, patient_id, reminder_type, status, scheduled_time, sent_time) VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)`, [
        3, 3, 'Email', 'Sent', `${formatDate(0)} 09:30:00`, `${formatDate(0)} 09:32:04`,
        3, 3, 'SMS', 'Sent', `${formatDate(0)} 09:30:00`, `${formatDate(0)} 09:35:10`,
        4, 4, 'Email', 'Pending', `${formatDate(1)} 11:00:00`, null,
        5, 1, 'SMS', 'Pending', `${formatDate(4)} 15:30:00`, null
      ]);
    }
  };

  await seedAdmin();
  await seedMockData();
};

const ready = initDB();

module.exports = {
  db,
  dbQuery,
  ready
};
