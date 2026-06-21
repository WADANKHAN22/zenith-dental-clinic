# Zenith Dental Clinic - Appointment & Management System

A professional, full-stack Clinic Management System designed to handle patient registrations, practitioner profiles, appointment scheduling (bookings, cancellations, and reschedules), dental medical records with X-ray image uploads, billing invoices, and patient checkup reminder queues.

## Tech Stack

- **Frontend**: React.js (Vite configuration), custom-engineered responsive CSS, and Lucide React icon systems.
- **Backend**: Node.js & Express.js API, handling static file serving and multipart file uploads (via Multer).
- **Database**: SQLite3 storage. Light, local, self-contained SQL database, enabling easy clinic data portability.

---

## Folder Structure

```
LABDBMS/
├── server/                 # Node.js + Express + SQLite Backend
│   ├── database.db         # SQLite Database File (Created automatically)
│   ├── database.js         # SQLite Schema Setup & Seed Data
│   ├── server.js           # Express API Server & Routing
│   ├── test-db.js          # DB CRUD testing verification script
│   ├── uploads/            # Medical record X-ray files directory
│   └── package.json
├── frontend/               # React + Vite Frontend
│   ├── dist/               # Production built files (Created on build)
│   ├── src/
│   │   ├── main.jsx        # React mounting entry point
│   │   ├── App.jsx         # Sidebar layout, dashboard tabs, forms & modals
│   │   └── index.css       # Custom design system styles & animations
│   ├── index.html
│   ├── vite.config.js      # Proxy mapping server on port 5000
│   └── package.json
├── package.json            # Orchestrator package.json
└── README.md
```

---

## Installation & Setup

Ensure you have **Node.js** (v18 or higher) installed on your system.

### 1. Install All Dependencies
From the root project directory (`LABDBMS`), execute the following command:
```bash
npm run install-all
```
This automatically installs packages for the root workspace, the backend server, and the React frontend.

### 2. Running in Development Mode
To run both the backend server and frontend Vite development server concurrently:
```bash
npm run dev
```
- **Backend API**: Running on `http://localhost:5000`
- **Frontend App**: Running on `http://localhost:5173` (with all `/api` calls proxied to port 5000 automatically).

---

## Production Deployment

To package and run the application as a single hosted service:

### 1. Build Frontend Static Assets
```bash
npm run build
```
This compiles the React files into `frontend/dist`.

### 2. Start the Production Server
```bash
npm start
```
This launches the Express backend on `http://localhost:5000` and configures it to serve the static frontend bundle.
Now, open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## Features Walkthrough

### 1. Clinic Dashboard
- View key clinic metrics (total patients, active practitioners, total bookings, collected revenue, and outstanding client balance).
- Features interactive **SVG Revenue Charts** showing daily billing details.
- Displays today's agenda with scheduled appointments and filter controls.

### 2. Scheduling Calendar
- Book new reservations selecting patient profiles, dentists, date/time slots, and reasons.
- Action buttons to complete appointments, cancel bookings, or reschedule them using a modal calendar.

### 3. Patient Electronic Health Records (EHR)
- Register patients and maintain complete records.
- View a detailed treatment timeline showing historical treatments, prescriptions, and custom notes.
- **X-Ray Image Uploads**: Select local scans, upload them, and view high-resolution image attachments directly inside the patient timeline.

### 4. Staff Shifts & Availability
- View active dentists, their contact details, specializations, and daily shifts availability hours.

### 5. Billing & Invoices
- Generate client invoices linked to clinical visits.
- **Printable Receipts**: Click the "Print Receipt" icon on any invoice to generate a clean, professional print layout (hides sidebar and buttons using CSS `@media print` rules) ready to save as PDF or print on paper.

### 6. Automated Reminders Queue
- Tracks SMS and Email reminder dispatches for upcoming patient appointments.
- Includes a simulation button to dispatch alerts and record the exact date and time.
