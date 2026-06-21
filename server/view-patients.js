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

async function viewPatientsOnly() {
  try {
    console.log('\n========================================');
    console.log('  PATIENTS DATA ONLY');
    console.log('========================================\n');

    // Get all patients
    const patients = await dbQuery.all(`
      SELECT 
        id, 
        name, 
        email, 
        phone, 
        dob, 
        gender, 
        address 
      FROM patients
      ORDER BY id ASC
    `);

    console.log(`Total Patients: ${patients.length}\n`);
    
    if (patients.length === 0) {
      console.log('No patients found in database.');
    } else {
      patients.forEach((patient, index) => {
        console.log(`Patient #${index + 1}:`);
        console.log(`  ID: ${patient.id}`);
        console.log(`  Name: ${patient.name}`);
        console.log(`  Email: ${patient.email}`);
        console.log(`  Phone: ${patient.phone}`);
        console.log(`  DOB: ${patient.dob || 'N/A'}`);
        console.log(`  Gender: ${patient.gender || 'N/A'}`);
        console.log(`  Address: ${patient.address || 'N/A'}`);
        console.log('');
      });
    }

    console.log('========================================\n');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

viewPatientsOnly();
