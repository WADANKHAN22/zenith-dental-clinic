const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { db, dbQuery, ready: dbReady } = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// Create mock upload file for seeded record if it doesn't exist
const mockXrayPath = path.join(uploadsDir, 'mock_xray1.png');
if (!fs.existsSync(mockXrayPath)) {
  // Write a simple blank image or text file representing a mock xray
  fs.writeFileSync(mockXrayPath, 'MOCK_XRAY_IMAGE_DATA');
}

// Multer Storage Configuration for X-Rays
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'xray-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// ==========================================
// API ROUTES
// ==========================================

// 1. DASHBOARD STATS
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    // Total counts
    const patientCount = await dbQuery.get("SELECT COUNT(*) as count FROM patients");
    const dentistCount = await dbQuery.get("SELECT COUNT(*) as count FROM dentists");
    const appointmentCount = await dbQuery.get("SELECT COUNT(*) as count FROM appointments");
    
    // Revenue calculations
    const revenueSum = await dbQuery.get("SELECT SUM(paid_amount) as totalPaid, SUM(total_amount) as totalBilled FROM billing");
    
    // Today's Agenda
    const todayAgenda = await dbQuery.all(`
      SELECT a.*, p.name as patient_name, p.phone as patient_phone, d.name as dentist_name, d.specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      WHERE a.appointment_date = ? AND a.status != 'Cancelled'
      ORDER BY a.appointment_time ASC
    `, [todayStr]);

    // Monthly revenue trend (grouped by invoice date)
    const revenueTrend = await dbQuery.all(`
      SELECT substr(created_at, 1, 10) as date, SUM(paid_amount) as revenue, SUM(total_amount) as billed
      FROM billing
      GROUP BY date
      ORDER BY date DESC
      LIMIT 15
    `);

    // Specialization stats
    const specStats = await dbQuery.all(`
      SELECT d.specialization, COUNT(a.id) as count
      FROM appointments a
      JOIN dentists d ON a.dentist_id = d.id
      GROUP BY d.specialization
    `);

    res.json({
      metrics: {
        totalPatients: patientCount.count,
        totalDentists: dentistCount.count,
        totalAppointments: appointmentCount.count,
        revenueCollected: revenueSum.totalPaid || 0,
        revenueOutstanding: (revenueSum.totalBilled || 0) - (revenueSum.totalPaid || 0)
      },
      todayAgenda,
      revenueTrend: revenueTrend.reverse(),
      specializationStats: specStats
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
});

// 2. DENTISTS ENDPOINTS
app.get('/api/dentists', async (req, res) => {
  try {
    const dentists = await dbQuery.all("SELECT * FROM dentists");
    res.json(dentists.map(d => {
      const { password, ...safeDentist } = d;
      return { ...safeDentist, availability: JSON.parse(d.availability) };
    }));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/login', async (req, res) => {
  res.status(400).json({ error: 'Use POST /api/login to authenticate' });
});

app.post('/api/login', async (req, res) => {
  const { role, email, password } = req.body;
  if (!role || !email || !password) {
    return res.status(400).json({ error: 'Role, email, and password are required' });
  }

  try {
    if (role === 'admin') {
      // Load admin credentials from database
      const adminSettings = await dbQuery.get("SELECT admin_email, admin_password, admin_name FROM admin_settings WHERE id = 1");
      if (!adminSettings) {
        return res.status(500).json({ error: 'Admin settings not configured' });
      }
      if (email === adminSettings.admin_email && password === adminSettings.admin_password) {
        return res.json({ id: 0, role: 'admin', name: adminSettings.admin_name });
      }
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const table = role === 'dentist' ? 'dentists' : role === 'patient' ? 'patients' : null;
    if (!table) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const user = await dbQuery.get(`SELECT * FROM ${table} WHERE email = ?`, [email]);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { password: pw, ...safeUser } = user;
    res.json(safeUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/dentists', async (req, res) => {
  const { name, specialization, email, password, phone, availability } = req.body;
  if (!name || !specialization || !email || !password || !availability) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  try {
    const availabilityStr = typeof availability === 'string' ? availability : JSON.stringify(availability);
    const result = await dbQuery.run(
      "INSERT INTO dentists (name, specialization, email, password, phone, availability) VALUES (?, ?, ?, ?, ?, ?)",
      [name, specialization, email, password, phone || '', availabilityStr]
    );
    res.status(201).json({ id: result.id, name, specialization, email, phone, availability });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/dentists/:id', async (req, res) => {
  const { id } = req.params;
  const { name, specialization, email, password, phone, availability } = req.body;
  try {
    const availabilityStr = typeof availability === 'string' ? availability : JSON.stringify(availability);
    await dbQuery.run(
      "UPDATE dentists SET name = ?, specialization = ?, email = ?, password = ?, phone = ?, availability = ? WHERE id = ?",
      [name, specialization, email, password || '', phone || '', availabilityStr, id]
    );
    res.json({ message: "Dentist updated successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/dentists/:id', async (req, res) => {
  try {
    await dbQuery.run("DELETE FROM dentists WHERE id = ?", [req.params.id]);
    res.json({ message: "Dentist deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. PATIENTS ENDPOINTS
app.get('/api/patients', async (req, res) => {
  try {
    const patients = await dbQuery.all("SELECT * FROM patients");
    res.json(patients.map(({ password, ...patient }) => patient));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/patients/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const rawPatient = await dbQuery.get("SELECT * FROM patients WHERE id = ?", [id]);
    if (!rawPatient) return res.status(404).json({ error: "Patient not found" });
    const { password, ...patient } = rawPatient;

    // Include detailed dental history and billing
    const records = await dbQuery.all(`
      SELECT r.*, d.name as dentist_name 
      FROM dental_records r
      JOIN dentists d ON r.dentist_id = d.id
      WHERE r.patient_id = ?
      ORDER BY r.treatment_date DESC
    `, [id]);

    const billing = await dbQuery.all(`
      SELECT b.*, a.appointment_date, a.appointment_time
      FROM billing b
      LEFT JOIN appointments a ON b.appointment_id = a.id
      WHERE b.patient_id = ?
      ORDER BY b.created_at DESC
    `, [id]);

    const appointments = await dbQuery.all(`
      SELECT a.*, d.name as dentist_name, d.specialization
      FROM appointments a
      JOIN dentists d ON a.dentist_id = d.id
      WHERE a.patient_id = ?
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
    `, [id]);

    res.json({
      ...patient,
      records,
      billing,
      appointments
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/patients', async (req, res) => {
  const { name, email, password, phone, dob, gender, address } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required" });
  try {
    const result = await dbQuery.run(
      "INSERT INTO patients (name, email, password, phone, dob, gender, address) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [name, email, password, phone || '', dob || '', gender || '', address || '']
    );
    res.status(201).json({ id: result.id, name, email, phone, dob, gender, address });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'A patient with this email is already registered.' });
    }
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/patients/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, password, phone, dob, gender, address } = req.body;
  try {
    await dbQuery.run(
      "UPDATE patients SET name = ?, email = ?, password = ?, phone = ?, dob = ?, gender = ?, address = ? WHERE id = ?",
      [name, email, password || '', phone || '', dob || '', gender || '', address || '', id]
    );
    res.json({ message: "Patient updated successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/patients/:id', async (req, res) => {
  try {
    await dbQuery.run("DELETE FROM patients WHERE id = ?", [req.params.id]);
    res.json({ message: "Patient deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. APPOINTMENTS ENDPOINTS
app.get('/api/appointments', async (req, res) => {
  try {
    const appointments = await dbQuery.all(`
      SELECT a.*, p.name as patient_name, p.email as patient_email, p.phone as patient_phone, d.name as dentist_name, d.specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN dentists d ON a.dentist_id = d.id
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
    `);
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/appointments', async (req, res) => {
  const { patient_id, dentist_id, appointment_date, appointment_time, reason, notes } = req.body;
  if (!patient_id || !dentist_id || !appointment_date || !appointment_time) {
    return res.status(400).json({ error: "Missing scheduling fields" });
  }
  try {
    // 1. Insert appointment
    const result = await dbQuery.run(
      "INSERT INTO appointments (patient_id, dentist_id, appointment_date, appointment_time, status, reason, notes) VALUES (?, ?, ?, ?, 'Scheduled', ?, ?)",
      [patient_id, dentist_id, appointment_date, appointment_time, reason || '', notes || '']
    );
    const appointmentId = result.id;

    // 2. Automatically generate Email and SMS reminders in the queue
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const reminderTime = appointment_date + " 08:00:00"; // Trigger morning of scheduled date

    await dbQuery.run(
      "INSERT INTO reminders (appointment_id, patient_id, reminder_type, status, scheduled_time) VALUES (?, ?, 'Email', 'Pending', ?)",
      [appointmentId, patient_id, reminderTime]
    );
    await dbQuery.run(
      "INSERT INTO reminders (appointment_id, patient_id, reminder_type, status, scheduled_time) VALUES (?, ?, 'SMS', 'Pending', ?)",
      [appointmentId, patient_id, reminderTime]
    );

    // 3. Create a pending billing record automatically for the appointment (e.g. $120.00 base checkup rate if no amount specified)
    const invoiceNum = 'INV-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    const createdAtStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await dbQuery.run(
      "INSERT INTO billing (appointment_id, patient_id, total_amount, paid_amount, status, invoice_number, created_at) VALUES (?, ?, 120.00, 0.00, 'Pending', ?, ?)",
      [appointmentId, patient_id, invoiceNum, createdAtStr]
    );

    res.status(201).json({ id: appointmentId, patient_id, dentist_id, appointment_date, appointment_time, status: 'Scheduled', reason, notes });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/appointments/:id', async (req, res) => {
  const { id } = req.params;
  const { appointment_date, appointment_time, status, reason, notes, dentist_id } = req.body;
  try {
    // If appointment is cancelled, we might want to update billing/reminders
    await dbQuery.run(
      "UPDATE appointments SET appointment_date = ?, appointment_time = ?, status = ?, reason = ?, notes = ?, dentist_id = ? WHERE id = ?",
      [appointment_date, appointment_time, status, reason, notes, dentist_id, id]
    );
    res.json({ message: "Appointment updated successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/appointments/:id', async (req, res) => {
  try {
    await dbQuery.run("DELETE FROM appointments WHERE id = ?", [req.params.id]);
    res.json({ message: "Appointment deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. DENTAL RECORDS ENDPOINTS (With X-Ray File Upload)
app.get('/api/records', async (req, res) => {
  const { patient_id } = req.query;
  try {
    let query = `
      SELECT r.*, p.name as patient_name, d.name as dentist_name 
      FROM dental_records r
      JOIN patients p ON r.patient_id = p.id
      JOIN dentists d ON r.dentist_id = d.id
    `;
    let params = [];
    if (patient_id) {
      query += " WHERE r.patient_id = ?";
      params.push(patient_id);
    }
    query += " ORDER BY r.treatment_date DESC";
    const records = await dbQuery.all(query, params);
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/records', upload.single('xray'), async (req, res) => {
  const { patient_id, dentist_id, treatment_date, treatment_details, notes, prescriptions } = req.body;
  
  if (!patient_id || !dentist_id || !treatment_date || !treatment_details) {
    return res.status(400).json({ error: "Missing dental record details" });
  }

  let x_ray_url = null;
  if (req.file) {
    x_ray_url = `/uploads/${req.file.filename}`;
  }

  try {
    const result = await dbQuery.run(
      "INSERT INTO dental_records (patient_id, dentist_id, treatment_date, treatment_details, notes, x_ray_url, prescriptions) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [patient_id, dentist_id, treatment_date, treatment_details, notes || '', x_ray_url, prescriptions || '']
    );
    res.status(201).json({ id: result.id, patient_id, dentist_id, treatment_date, treatment_details, notes, x_ray_url, prescriptions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. BILLING ENDPOINTS
app.get('/api/billing', async (req, res) => {
  try {
    const billing = await dbQuery.all(`
      SELECT b.*, p.name as patient_name, p.email as patient_email, a.appointment_date, d.name as dentist_name
      FROM billing b
      JOIN patients p ON b.patient_id = p.id
      LEFT JOIN appointments a ON b.appointment_id = a.id
      LEFT JOIN dentists d ON a.dentist_id = d.id
      ORDER BY b.created_at DESC
    `);
    res.json(billing);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/billing', async (req, res) => {
  const { appointment_id, patient_id, total_amount, paid_amount, status } = req.body;
  if (!patient_id || !total_amount) {
    return res.status(400).json({ error: "Patient ID and Total Amount are required" });
  }
  try {
    const invoiceNum = 'INV-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    const createdAtStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const result = await dbQuery.run(
      "INSERT INTO billing (appointment_id, patient_id, total_amount, paid_amount, status, invoice_number, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [appointment_id || null, patient_id, total_amount, paid_amount || 0.0, status || 'Pending', invoiceNum, createdAtStr]
    );
    res.status(201).json({ id: result.id, appointment_id, patient_id, total_amount, paid_amount, status, invoice_number: invoiceNum, created_at: createdAtStr });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/billing/:id', async (req, res) => {
  const { id } = req.params;
  const { total_amount, paid_amount, status } = req.body;
  try {
    await dbQuery.run(
      "UPDATE billing SET total_amount = ?, paid_amount = ?, status = ? WHERE id = ?",
      [total_amount, paid_amount, status, id]
    );
    res.json({ message: "Billing record updated successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. REMINDERS ENDPOINTS
app.get('/api/reminders', async (req, res) => {
  try {
    const reminders = await dbQuery.all(`
      SELECT r.*, p.name as patient_name, p.email as patient_email, p.phone as patient_phone, a.appointment_date, a.appointment_time
      FROM reminders r
      JOIN patients p ON r.patient_id = p.id
      JOIN appointments a ON r.appointment_id = a.id
      ORDER BY r.scheduled_time DESC
    `);
    res.json(reminders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/reminders/:id/send', async (req, res) => {
  const { id } = req.params;
  const sentTime = new Date().toISOString().replace('T', ' ').substring(0, 19);
  try {
    await dbQuery.run(
      "UPDATE reminders SET status = 'Sent', sent_time = ? WHERE id = ?",
      [sentTime, id]
    );
    res.json({ message: "Reminder simulated & sent successfully!", sent_time: sentTime });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. ADMIN SETTINGS ENDPOINTS
app.get('/api/admin/settings', async (req, res) => {
  try {
    const settings = await dbQuery.get("SELECT admin_email, admin_password, admin_name, clinic_name FROM admin_settings WHERE id = 1");
    if (!settings) {
      return res.status(404).json({ error: 'Admin settings not found' });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/settings', async (req, res) => {
  const { admin_email, admin_password, admin_name, clinic_name } = req.body;
  if (!admin_email || !admin_password || !admin_name || !clinic_name) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  try {
    const updated_at = new Date().toISOString();
    await dbQuery.run(
      "UPDATE admin_settings SET admin_email = ?, admin_password = ?, admin_name = ?, clinic_name = ?, updated_at = ? WHERE id = 1",
      [admin_email, admin_password, admin_name, clinic_name, updated_at]
    );
    res.json({ message: 'Admin settings updated successfully', admin_email, admin_password, admin_name, clinic_name });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// DEBUG: Expose safe read-only DB tables (limited set)
// ==========================================
const allowedDebugTables = new Set(['patients','dentists','appointments','dental_records','billing','reminders','admin_settings']);
app.get('/api/db/:table', async (req, res) => {
  try {
    const table = req.params.table;
    if (!allowedDebugTables.has(table)) return res.status(400).json({ error: 'Invalid or disallowed table' });
    const limit = parseInt(req.query.limit || '1000', 10);
    const rows = await dbQuery.all(`SELECT * FROM ${table} LIMIT ?`, [limit]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// FRONTEND STATIC HOSTING FOR PRODUCTION
// ==========================================
app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Start the server once the database is initialized
dbReady
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Open frontend on http://localhost:5000`);
    });
  })
  .catch((error) => {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  });
