const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);

console.log('========================================');
console.log('  DENTISTS DATA ONLY');
console.log('========================================\n');

db.all('SELECT id, name, specialization, email, phone, availability FROM dentists ORDER BY id ASC', (err, rows) => {
  if (err) {
    console.error('Database error:', err.message);
    db.close();
    return;
  }

  if (!rows || rows.length === 0) {
    console.log('No dentists found in database.\n');
    db.close();
    return;
  }

  console.log(`Total Dentists: ${rows.length}\n`);

  rows.forEach((dentist, index) => {
    let availability = 'N/A';
    try {
      if (dentist.availability) {
        const avail = JSON.parse(dentist.availability);
        const days = avail.days ? avail.days.join(', ') : 'N/A';
        const hours = avail.hours ? `${avail.hours.start}-${avail.hours.end}` : 'N/A';
        availability = `${days} | ${hours}`;
      }
    } catch (e) {
      availability = dentist.availability || 'N/A';
    }

    console.log(`Dentist #${index + 1}:`);
    console.log(`  ID: ${dentist.id}`);
    console.log(`  Name: ${dentist.name}`);
    console.log(`  Specialization: ${dentist.specialization}`);
    console.log(`  Email: ${dentist.email}`);
    console.log(`  Phone: ${dentist.phone}`);
    console.log(`  Availability: ${availability}`);
    console.log('');
  });

  console.log('========================================\n');
  db.close();
});
