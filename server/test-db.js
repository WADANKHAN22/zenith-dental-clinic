const { dbQuery } = require('./database');

async function testDatabase() {
  console.log("=== Testing Database Connection & Seeds ===");
  try {
    const dentists = await dbQuery.all("SELECT * FROM dentists");
    console.log(`Success! Found ${dentists.length} dentists in DB:`);
    dentists.forEach(d => console.log(` - ID ${d.id}: ${d.name} (${d.specialization})`));

    const patients = await dbQuery.all("SELECT * FROM patients");
    console.log(`Success! Found ${patients.length} patients in DB:`);
    patients.forEach(p => console.log(` - ID ${p.id}: ${p.name} (${p.email})`));

    const appointments = await dbQuery.all("SELECT * FROM appointments");
    console.log(`Success! Found ${appointments.length} appointments in DB.`);

    const billing = await dbQuery.all("SELECT * FROM billing");
    console.log(`Success! Found ${billing.length} billing records in DB.`);

    const reminders = await dbQuery.all("SELECT * FROM reminders");
    console.log(`Success! Found ${reminders.length} reminder entries in DB.`);

    console.log("=== SQLite database tests passed! ===");
  } catch (error) {
    console.error("Database test failed:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

testDatabase();
