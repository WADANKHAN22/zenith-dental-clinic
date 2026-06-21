const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);

const dbQuery = {
  all: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

async function viewDatabase() {
  try {
    console.log('\n========================================');
    console.log('  DATABASE CONTENTS - LABDBMS');
    console.log('========================================\n');

    // Patients
    const patients = await dbQuery.all("SELECT id, name, email, phone, dob, gender, address FROM patients");
    console.log('📋 PATIENTS (' + patients.length + ')');
    console.log(patients);

    // Dentists
    const dentists = await dbQuery.all("SELECT id, name, specialization, email, phone FROM dentists");
    console.log('\n👨‍⚕️ DENTISTS (' + dentists.length + ')');
    console.log(dentists);

    // Appointments
    const appointments = await dbQuery.all("SELECT id, patient_id, dentist_id, appointment_date, appointment_time, status, reason FROM appointments");
    console.log('\n📅 APPOINTMENTS (' + appointments.length + ')');
    console.log(appointments);

    // Billing
    const billing = await dbQuery.all("SELECT id, patient_id, appointment_id, total_amount, paid_amount, status, invoice_number FROM billing");
    console.log('\n💰 BILLING (' + billing.length + ')');
    console.log(billing);

    // Dental Records
    const records = await dbQuery.all("SELECT id, patient_id, dentist_id, treatment_date, treatment_details, x_ray_url FROM dental_records");
    console.log('\n🦷 DENTAL RECORDS (' + records.length + ')');
    console.log(records);

    // Reminders
    const reminders = await dbQuery.all("SELECT id, appointment_id, patient_id, reminder_type, status, scheduled_time FROM reminders");
    console.log('\n🔔 REMINDERS (' + reminders.length + ')');
    console.log(reminders);

    // Admin Settings
    const admin = await dbQuery.all("SELECT admin_email, admin_name, clinic_name FROM admin_settings");
    console.log('\n⚙️  ADMIN SETTINGS');
    console.log(admin);

    console.log('\n========================================\n');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

viewDatabase();
