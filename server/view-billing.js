const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);

console.log('========================================');
console.log('  BILLING & PAYMENT DATA');
console.log('========================================\n');

db.all(`
  SELECT 
    b.id,
    b.invoice_number,
    b.patient_id,
    b.appointment_id,
    b.total_amount,
    b.paid_amount,
    b.status,
    b.created_at,
    p.name as patient_name
  FROM billing b
  LEFT JOIN patients p ON b.patient_id = p.id
  ORDER BY b.id ASC
`, (err, rows) => {
  if (err) {
    console.error('Database error:', err.message);
    db.close();
    return;
  }

  if (!rows || rows.length === 0) {
    console.log('No billing records found in database.\n');
    db.close();
    return;
  }

  console.log(`Total Billing Records: ${rows.length}\n`);

  // Calculate totals
  let totalAmount = 0;
  let totalPaid = 0;
  let totalOutstanding = 0;

  rows.forEach((bill, index) => {
    const outstanding = bill.total_amount - bill.paid_amount;
    totalAmount += bill.total_amount || 0;
    totalPaid += bill.paid_amount || 0;
    totalOutstanding += outstanding || 0;

    console.log(`Invoice #${index + 1}:`);
    console.log(`  Invoice #: ${bill.invoice_number}`);
    console.log(`  Patient: ${bill.patient_name || 'N/A'} (ID: ${bill.patient_id})`);
    console.log(`  Appointment ID: ${bill.appointment_id || 'N/A'}`);
    console.log(`  Total Amount: $${(bill.total_amount || 0).toFixed(2)}`);
    console.log(`  Paid Amount: $${(bill.paid_amount || 0).toFixed(2)}`);
    console.log(`  Outstanding: $${outstanding.toFixed(2)}`);
    console.log(`  Status: ${bill.status}`);
    console.log(`  Date: ${bill.created_at || 'N/A'}`);
    console.log('');
  });

  console.log('========================================');
  console.log('SUMMARY');
  console.log('========================================');
  console.log(`Total Billed: $${totalAmount.toFixed(2)}`);
  console.log(`Total Paid: $${totalPaid.toFixed(2)}`);
  console.log(`Total Outstanding: $${totalOutstanding.toFixed(2)}`);
  console.log('========================================\n');

  db.close();
});
