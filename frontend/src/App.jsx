import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Stethoscope,
  Receipt,
  Bell,
  Plus,
  Search,
  FileText,
  Phone,
  Mail,
  FileImage,
  MapPin,
  Clock,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertCircle,
  Printer,
  Edit3,
  Trash2,
  Upload,
  CalendarDays,
  UserCheck,
  Settings
} from 'lucide-react';

export default function App() {
  // Authentication & Session States
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState(null); // 'admin' | 'dentist' | 'patient'
  const [currentUserId, setCurrentUserId] = useState(null); // Patient ID or Dentist ID
  const [selectedLoginId, setSelectedLoginId] = useState('');
  const [loginPortal, setLoginPortal] = useState('patient'); // 'patient' | 'dentist' | 'admin'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // App Tabs Navigation States
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // App Core States
  const [stats, setStats] = useState({
    metrics: { totalPatients: 0, totalDentists: 0, totalAppointments: 0, revenueCollected: 0, revenueOutstanding: 0 },
    todayAgenda: [],
    revenueTrend: [],
    specializationStats: []
  });
  const [patients, setPatients] = useState([]);
  const [dentists, setDentists] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [billing, setBilling] = useState([]);
  const [reminders, setReminders] = useState([]);
  
  // Loading & Error States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modals States
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [isDentistModalOpen, setIsDentistModalOpen] = useState(false);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false);
  const [isPatientRegistering, setIsPatientRegistering] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  
  // Active selection states
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('timeline');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [rescheduleAppointment, setRescheduleAppointment] = useState(null);

  // Form States
  const [newPatient, setNewPatient] = useState({ name: '', email: '', password: '', phone: '', dob: '', gender: 'Male', address: '' });
  const [newDentist, setNewDentist] = useState({
    name: '', specialization: 'General Dentist', email: '', password: '', phone: '',
    availability: { days: ['Monday', 'Wednesday', 'Friday'], hours: { start: '09:00', end: '17:00' } }
  });
  const [adminSettings, setAdminSettings] = useState({
    admin_email: '', admin_password: '', admin_name: '', clinic_name: ''
  });
  const [newAppointment, setNewAppointment] = useState({ patient_id: '', dentist_id: '', appointment_date: '', appointment_time: '', reason: '', notes: '' });
  const [newRecord, setNewRecord] = useState({ patient_id: '', dentist_id: '', treatment_date: new Date().toISOString().split('T')[0], treatment_details: '', notes: '', prescriptions: '' });
  const [selectedXrayFile, setSelectedXrayFile] = useState(null);
  const [newBilling, setNewBilling] = useState({ appointment_id: '', patient_id: '', total_amount: '', paid_amount: '', status: 'Pending' });

  // Filtering states
  const [patientSearch, setPatientSearch] = useState('');
  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [dentistFilter, setDentistFilter] = useState('');
  
  // Helpers for auth-aware API requests
  const apiHeaders = () => {
    const headers = {};
    if (currentUserRole) headers['x-clinic-role'] = currentUserRole;
    if (currentUserId) headers['x-clinic-user-id'] = currentUserId;
    return headers;
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || '';
  const appShareUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const apiShareUrl = apiBase || `${appShareUrl}`;
  const patientApiExample = `${apiShareUrl}/api/patients`;
  const [copyStatus, setCopyStatus] = useState('');
  const [showStorePanel, setShowStorePanel] = useState(false);
  const [showSharePanel, setShowSharePanel] = useState(false);

  const copyShareText = async () => {
    const text = `Frontend: ${appShareUrl}\nBackend API: ${apiShareUrl}\nPatient API: ${patientApiExample}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('Share links copied to clipboard');
    } catch (error) {
      setCopyStatus('Unable to copy. Please use the links above.');
    }
  };

  const apiFetch = async (path, options = {}) => {
    const headers = { ...(options.headers || {}), ...apiHeaders() };
    const url = String(path).startsWith('http') ? path : `${apiBase}${path}`;
    return fetch(url, { ...options, headers });
  };

  // Load All Data
  const loadData = async () => {
    setLoading(true);
    try {
      const appointmentQuery = currentUserRole === 'patient'
        ? `?patient_id=${currentUserId}`
        : currentUserRole === 'dentist'
          ? `?dentist_id=${currentUserId}`
          : '';
      const billingQuery = currentUserRole === 'patient' ? `?patient_id=${currentUserId}` : '';
      const [statsRes, patientsRes, dentistsRes, apptsRes, billRes, remindRes] = await Promise.all([
        apiFetch('/api/dashboard/stats'),
        apiFetch('/api/patients'),
        apiFetch('/api/dentists'),
        apiFetch(`/api/appointments${appointmentQuery}`),
        apiFetch(`/api/billing${billingQuery}`),
        apiFetch('/api/reminders')
      ]);

      if (!statsRes.ok || !patientsRes.ok || !dentistsRes.ok || !apptsRes.ok || !billRes.ok || !remindRes.ok) {
        throw new Error("One or more network requests failed");
      }

      const statsData = await statsRes.json();
      const patientsData = await patientsRes.json();
      const dentistsData = await dentistsRes.json();
      const apptsData = await apptsRes.json();
      const billData = await billRes.json();
      const remindData = await remindRes.json();

      setStats(statsData);
      setPatients(patientsData);
      setDentists(dentistsData);
      setAppointments(apptsData);
      setBilling(billData);
      setReminders(remindData);
      setError(null);
    } catch (err) {
      console.error("Error loading application data:", err);
      setError("Failed to fetch data from the clinic server. Ensure the backend server is running on port 5000.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUserRole, currentUserId]);

  // Handle Login submission
  const handleLoginByRole = async (role, email, password) => {
    const res = await apiFetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, email, password })
    });
    if (!res.ok) {
      const errRes = await res.json().catch(() => ({}));
      throw new Error(errRes.error || 'Authentication failed');
    }
    const user = await res.json();
    setCurrentUserRole(role);
    setCurrentUserId(user.id);
    setIsAuthenticated(true);
    if (role === 'admin') {
      setActiveTab('dashboard');
    } else if (role === 'dentist') {
      setActiveTab('dentist-schedule');
    } else {
      setActiveTab('patient-dashboard');
      setIsAppointmentModalOpen(true);
      handleViewPatientDetails(user.id);
    }
    setSelectedLoginId('');
    setLoginEmail('');
    setLoginPassword('');
    return user;
  };

  const handleRegisterAndLoginPatient = async (e) => {
    e.preventDefault();
    const existingPatient = patients.find(p => p.email.toLowerCase() === newPatient.email.toLowerCase());
    if (existingPatient) {
      alert('This email is already registered. Please switch to existing patient login or use a different email.');
      return;
    }

    try {
      const password = newPatient.password;
      const res = await apiFetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPatient)
      });
      if (!res.ok) {
        const errRes = await res.json().catch(() => ({}));
        throw new Error(errRes.error || 'Failed to register patient');
      }
      const createdPatient = await res.json();
      alert('Patient registered successfully. Logging in now...');
      setNewPatient({ name: '', email: '', password: '', phone: '', dob: '', gender: 'Male', address: '' });
      await loadData();
      await handleLoginByRole('patient', createdPatient.email, password);
      setIsPatientRegistering(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      if (loginPortal === 'admin') {
        await handleLoginByRole('admin', loginEmail, loginPassword);
      } else if (loginPortal === 'dentist') {
        await handleLoginByRole('dentist', loginEmail, loginPassword);
      } else if (loginPortal === 'patient') {
        if (isPatientRegistering) {
          await handleRegisterAndLoginPatient(e);
          return;
        }
        await handleLoginByRole('patient', loginEmail, loginPassword);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUserRole(null);
    setCurrentUserId(null);
    setSelectedLoginId('');
    setSelectedPatient(null);
  };

  // Switch tab helper
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    loadData();
  };

  // Actions: PATIENTS
  const handleCreatePatient = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPatient)
      });
      if (!res.ok) throw new Error("Failed to create patient");
      setIsPatientModalOpen(false);
      setNewPatient({ name: '', email: '', phone: '', dob: '', gender: 'Male', address: '' });
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleViewPatientDetails = async (id) => {
    try {
      const res = await apiFetch(`/api/patients/${id}`);
      if (!res.ok) throw new Error("Failed to load patient history");
      const details = await res.json();
      setSelectedPatient(details);
      setActiveDetailTab('timeline');
    } catch (err) {
      alert(err.message);
    }
  };

  // Actions: DENTISTS
  const handleCreateDentist = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/dentists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDentist)
      });
      if (!res.ok) throw new Error("Failed to create dentist");
      setIsDentistModalOpen(false);
      setNewDentist({
        name: '', specialization: 'General Dentist', email: '', password: '', phone: '',
        availability: { days: ['Monday', 'Wednesday', 'Friday'], hours: { start: '09:00', end: '17:00' } }
      });
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeletePatient = async (id) => {
    if (!confirm('Remove this patient record? This will delete appointments and history.')) return;
    try {
      const res = await apiFetch(`/api/patients/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete patient');
      if (selectedPatient?.id === id) {
        setSelectedPatient(null);
      }
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteDentist = async (id) => {
    if (!confirm('Remove this dentist from staff? Existing appointments will be affected.')) return;
    try {
      const res = await apiFetch(`/api/dentists/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete dentist');
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Actions: APPOINTMENTS
  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    // If patient logged in, force their patient ID
    const submitAppt = { ...newAppointment };
    if (currentUserRole === 'patient') {
      submitAppt.patient_id = currentUserId;
    }
    
    try {
      const res = await apiFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitAppt)
      });
      if (!res.ok) throw new Error("Failed to book appointment");
      setIsAppointmentModalOpen(false);
      setNewAppointment({ patient_id: '', dentist_id: '', appointment_date: '', appointment_time: '', reason: '', notes: '' });
      await loadData();
      if (currentUserRole === 'patient') {
        handleViewPatientDetails(currentUserId);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    const appt = appointments.find(a => a.id === id);
    if (!appt) return;
    try {
      const res = await apiFetch(`/api/appointments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_date: appt.appointment_date,
          appointment_time: appt.appointment_time,
          status,
          reason: appt.reason,
          notes: appt.notes,
          dentist_id: appt.dentist_id
        })
      });
      if (!res.ok) throw new Error("Failed to update status");
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleAppointment) return;
    try {
      const res = await apiFetch(`/api/appointments/${rescheduleAppointment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_date: rescheduleAppointment.appointment_date,
          appointment_time: rescheduleAppointment.appointment_time,
          status: 'Scheduled',
          reason: rescheduleAppointment.reason,
          notes: rescheduleAppointment.notes,
          dentist_id: rescheduleAppointment.dentist_id
        })
      });
      if (!res.ok) throw new Error("Failed to reschedule appointment");
      setRescheduleAppointment(null);
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteAppointment = async (id) => {
    if (!confirm("Are you sure you want to cancel and delete this appointment?")) return;
    try {
      const res = await apiFetch(`/api/appointments/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Failed to delete appointment");
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Actions: DENTAL RECORD (With File Upload)
  const handleCreateRecord = async (e) => {
    e.preventDefault();
    // If Dentist logged in, lock dentist_id to their active dentist ID
    const submitRecord = { ...newRecord };
    if (currentUserRole === 'dentist') {
      submitRecord.dentist_id = currentUserId;
    }

    try {
      const formData = new FormData();
      formData.append('patient_id', submitRecord.patient_id);
      formData.append('dentist_id', submitRecord.dentist_id);
      formData.append('treatment_date', submitRecord.treatment_date);
      formData.append('treatment_details', submitRecord.treatment_details);
      formData.append('notes', submitRecord.notes);
      formData.append('prescriptions', submitRecord.prescriptions);
      if (selectedXrayFile) {
        formData.append('xray', selectedXrayFile);
      }

      const res = await apiFetch('/api/records', {
        method: 'POST',
        body: formData // multipart/form-data
      });
      if (!res.ok) throw new Error("Failed to add medical record");
      
      setIsRecordModalOpen(false);
      setNewRecord({ patient_id: '', dentist_id: '', treatment_date: new Date().toISOString().split('T')[0], treatment_details: '', notes: '', prescriptions: '' });
      setSelectedXrayFile(null);
      
      if (selectedPatient) {
        handleViewPatientDetails(selectedPatient.id);
      }
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Actions: BILLING & PAYMENT SIMULATION
  const handleCreateBilling = async (e) => {
    e.preventDefault();
    try {
      const billingPayload = {
        appointment_id: newBilling.appointment_id || null,
        patient_id: newBilling.patient_id,
        total_amount: parseFloat(newBilling.total_amount) || 0,
        paid_amount: parseFloat(newBilling.paid_amount) || 0,
        status: newBilling.status || (parseFloat(newBilling.paid_amount) > 0 ? 'Partially Paid' : 'Pending')
      };

      const res = await apiFetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(billingPayload)
      });
      if (!res.ok) throw new Error("Failed to create billing invoice");
      setIsBillingModalOpen(false);
      setNewBilling({ appointment_id: '', patient_id: '', total_amount: '', paid_amount: '', status: 'Pending' });
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdatePayment = async (id, status, paidAmt, totalAmt) => {
    try {
      const res = await apiFetch(`/api/billing/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          total_amount: totalAmt,
          paid_amount: paidAmt,
          status: status
        })
      });
      if (!res.ok) throw new Error("Failed to update payment");
      await loadData();
      if (selectedPatient) {
        handleViewPatientDetails(selectedPatient.id);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  // Actions: REMINDERS
  const handleTriggerReminder = async (id) => {
    try {
      const res = await apiFetch(`/api/reminders/${id}/send`, { method: 'POST' });
      if (!res.ok) throw new Error("Failed to trigger reminder");
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Actions: ADMIN SETTINGS
  const handleLoadAdminSettings = async () => {
    try {
      const res = await apiFetch('/api/admin/settings');
      if (!res.ok) throw new Error("Failed to load settings");
      const settings = await res.json();
      setAdminSettings(settings);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateAdminSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminSettings)
      });
      if (!res.ok) throw new Error("Failed to update settings");
      alert('Settings updated successfully!');
      setIsSettingsModalOpen(false);
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Get active logged-in user profile details
  const activeUserDetail = React.useMemo(() => {
    if (!isAuthenticated) return null;
    if (currentUserRole === 'patient') {
      return patients.find(p => p.id === currentUserId) || { name: 'Patient Client' };
    }
    if (currentUserRole === 'dentist') {
      return dentists.find(d => d.id === currentUserId) || { name: 'Doctor Staff' };
    }
    return { name: 'Admin Staff' };
  }, [isAuthenticated, currentUserRole, currentUserId, patients, dentists]);

  // Scoped lists depending on logged-in Dentist
  const dentistAgenda = React.useMemo(() => {
    if (currentUserRole !== 'dentist') return [];
    return appointments.filter(a => a.dentist_id === currentUserId);
  }, [appointments, currentUserRole, currentUserId]);

  // Scoped lists depending on logged-in Patient
  const patientAgenda = React.useMemo(() => {
    if (currentUserRole !== 'patient') return [];
    return appointments.filter(a => a.patient_id === currentUserId);
  }, [appointments, currentUserRole, currentUserId]);

  const patientInvoices = React.useMemo(() => {
    if (currentUserRole !== 'patient') return [];
    return billing.filter(b => b.patient_id === currentUserId);
  }, [billing, currentUserRole, currentUserId]);

  // Filtering Logic
  const filteredPatients = patients.filter(p =>
    p.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
    p.email.toLowerCase().includes(patientSearch.toLowerCase()) ||
    p.phone.includes(patientSearch)
  );

  const filteredAppointments = appointments.filter(a =>
    a.patient_name.toLowerCase().includes(appointmentSearch.toLowerCase()) ||
    a.dentist_name.toLowerCase().includes(appointmentSearch.toLowerCase()) ||
    a.reason.toLowerCase().includes(appointmentSearch.toLowerCase())
  );

  const filteredDentists = dentists.filter(d =>
    dentistFilter === '' ? true : d.specialization === dentistFilter
  );

  // Small debug panel to show loaded "store" data (patients, dentists, etc.)
  const DebugPanel = () => {
    return (
      <div style={{ position: 'fixed', bottom: 12, right: 12, zIndex: 9999 }}>
        <button className="btn btn-secondary" onClick={() => setShowStorePanel(s => !s)} style={{ padding: '8px 10px' }}>
          {showStorePanel ? 'Hide Store' : 'Show Store'}
        </button>
        {showStorePanel && (
          <div style={{ marginTop: 8, maxHeight: '50vh', width: 520, overflow: 'auto', background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', padding: 12, borderRadius: 8, boxShadow: '0 6px 20px rgba(0,0,0,0.12)' }}>
            <strong style={{ display: 'block', marginBottom: 8 }}>Store Data (debug)</strong>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, margin: 0 }}>{JSON.stringify({ stats, patients, dentists, appointments, billing, reminders, adminSettings }, null, 2)}</pre>
          </div>
        )}
      </div>
    );
  };

  // SVG Chart Computations
  const maxRevenue = Math.max(...stats.revenueTrend.map(r => Math.max(r.revenue, r.billed)), 100);

  // Render Login Gateway if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="login-overlay">
        <div className="login-card">
          <div className="login-logo-container">
            <div className="login-logo-icon">
              <Stethoscope size={30} />
            </div>
            <h1 className="login-title">Zenith Dental Portal</h1>
            <span className="login-subtitle">Dental Clinic Appointment & Management System</span>
          </div>

          <button type="button" className="btn btn-secondary" style={{ width: '100%', fontSize: '12px', padding: '8px', marginBottom: '12px' }} onClick={() => setShowSharePanel(!showSharePanel)}>
            {showSharePanel ? '✕ Hide' : '⚙️ Show'} Deployment Links
          </button>

          {showSharePanel && (
            <div style={{ margin: '12px 0 16px 0', padding: '12px', border: '1px solid rgba(20, 184, 166, 0.2)', borderRadius: '10px', background: 'rgba(20, 184, 166, 0.05)', fontSize: '12px' }}>
              <button type="button" className="btn btn-secondary" style={{ width: '100%', fontSize: '11px', padding: '7px' }} onClick={copyShareText}>
                📋 Copy All Links
              </button>
              {copyStatus && <p style={{ marginTop: '8px', color: 'var(--color-teal)', fontSize: '11px', margin: 0 }}>{copyStatus}</p>}
            </div>
          )}

          <div className="login-portal-tabs">
            <button 
              className={`login-portal-tab-btn ${loginPortal === 'patient' ? 'active' : ''}`}
              onClick={() => { setLoginPortal('patient'); setSelectedLoginId(''); setLoginEmail(''); setLoginPassword(''); setIsPatientRegistering(false); }}
            >
              Patient Sign-In
            </button>
            <button 
              className={`login-portal-tab-btn ${loginPortal === 'dentist' ? 'active' : ''}`}
              onClick={() => { setLoginPortal('dentist'); setSelectedLoginId(''); setLoginEmail(''); setLoginPassword(''); setIsPatientRegistering(false); }}
            >
              Doctor Sign-In
            </button>
            <button 
              className={`login-portal-tab-btn ${loginPortal === 'admin' ? 'active' : ''}`}
              onClick={() => { setLoginPortal('admin'); setSelectedLoginId(''); setLoginEmail(''); setLoginPassword(''); setIsPatientRegistering(false); }}
            >
              Admin Sign-In
            </button>
          </div>

          <form onSubmit={handleLogin} style={{ width: '100%' }}>
            <div className="login-form-wrapper">
              
              {/* PATIENT LOGIN PANEL */}
              {loginPortal === 'patient' && (
                <>
                  {!isPatientRegistering ? (
                    <div className="form-group">
                      <label className="form-label">Patient Email</label>
                      <input
                        type="email"
                        required
                        className="form-control"
                        placeholder="Enter your email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                      />
                      <label className="form-label" style={{ marginTop: '12px' }}>Password</label>
                      <input
                        type="password"
                        required
                        className="form-control"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                      />
                      <div className="login-info-banner" style={{ marginTop: '12px' }}>
                        <UserCheck size={16} color="var(--color-teal)" />
                        <span>Login with your registered email and password, then book an appointment immediately.</span>
                      </div>
                    </div>
                  ) : (
                    <div className="form-group">
                      <label className="form-label">Register New Patient</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="Full name"
                        value={newPatient.name}
                        onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                      />
                      <input
                        type="email"
                        required
                        className="form-control"
                        placeholder="Email address"
                        value={newPatient.email}
                        onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                        style={{ marginTop: '12px' }}
                      />
                      <input
                        type="password"
                        required
                        className="form-control"
                        placeholder="Choose a password"
                        value={newPatient.password}
                        onChange={(e) => setNewPatient({ ...newPatient, password: e.target.value })}
                        style={{ marginTop: '12px' }}
                      />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Phone number"
                        value={newPatient.phone}
                        onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                        style={{ marginTop: '12px' }}
                      />
                      <input
                        type="date"
                        className="form-control"
                        value={newPatient.dob}
                        onChange={(e) => setNewPatient({ ...newPatient, dob: e.target.value })}
                        style={{ marginTop: '12px' }}
                      />
                      <select
                        className="form-control"
                        value={newPatient.gender}
                        onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                        style={{ marginTop: '12px' }}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                      <textarea
                        className="form-control"
                        placeholder="Address"
                        value={newPatient.address}
                        onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                        style={{ marginTop: '12px' }}
                      />
                      <div className="login-info-banner" style={{ marginTop: '12px' }}>
                        <UserCheck size={16} color="var(--color-teal)" />
                        <span>Register quickly and start booking appointments immediately.</span>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', marginBottom: '10px' }}
                    onClick={() => { setIsPatientRegistering(!isPatientRegistering); setLoginEmail(''); setLoginPassword(''); }}
                  >
                    {isPatientRegistering ? 'Use Existing Patient Account' : 'New Patient? Register Here'}
                  </button>
                </>
              )}

              {/* DENTIST LOGIN PANEL */}
              {loginPortal === 'dentist' && (
                <div className="form-group">
                  <label className="form-label">Dentist Email</label>
                  <input
                    type="email"
                    required
                    className="form-control"
                    placeholder="Enter your email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                  <label className="form-label" style={{ marginTop: '12px' }}>Password</label>
                  <input
                    type="password"
                    required
                    className="form-control"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <div className="login-info-banner" style={{ marginTop: '12px' }}>
                    <Stethoscope size={16} color="var(--color-teal)" />
                    <span>Review daily schedules, edit availability, and log patient clinical histories.</span>
                  </div>
                </div>
              )}

              {/* ADMIN LOGIN PANEL */}
              {loginPortal === 'admin' && (
                <div className="form-group">
                  <label className="form-label">Admin Email</label>
                  <input 
                    type="email"
                    required
                    placeholder="admin@clinic.com"
                    className="form-control"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                  <label className="form-label" style={{ marginTop: '12px' }}>Password</label>
                  <input 
                    type="password"
                    required
                    placeholder="Enter your password"
                    className="form-control"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <div className="login-info-banner" style={{ marginTop: '12px' }}>
                    <AlertCircle size={16} color="var(--color-teal)" />
                    <span>Receptionist portal for complete billing control, registries, and notification configurations.</span>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px', marginTop: '10px' }}>
                Secure Sign In
              </button>
            </div>
          </form>
          <DebugPanel />
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <DebugPanel />
      {/* SIDEBAR NAVIGATION */}
      <aside className="sidebar no-print">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Stethoscope size={26} />
          </div>
          <span className="sidebar-logo-text">Zenith Dental</span>
        </div>

        {/* LOGGED IN USER SECTION */}
        <div className="sidebar-user-section">
          <div className="sidebar-user-card">
            <div className="sidebar-user-avatar">
              {activeUserDetail?.name ? activeUserDetail.name.split(' ').map(n => n[0]).join('') : 'U'}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{activeUserDetail?.name}</span>
              <span className="sidebar-user-role-badge">{currentUserRole} portal</span>
            </div>
          </div>
        </div>
        
        <ul className="sidebar-menu">
          {/* ADMIN SIDEBAR LINKS */}
          {currentUserRole === 'admin' && (
            <>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => handleTabChange('dashboard')}>
                  <LayoutDashboard size={18} />
                  <span>Dashboard</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'appointments' ? 'active' : ''}`} onClick={() => handleTabChange('appointments')}>
                  <Calendar size={18} />
                  <span>Appointments</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'patients' ? 'active' : ''}`} onClick={() => handleTabChange('patients')}>
                  <Users size={18} />
                  <span>Patients</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'dentists' ? 'active' : ''}`} onClick={() => handleTabChange('dentists')}>
                  <Stethoscope size={18} />
                  <span>Dentists</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'billing' ? 'active' : ''}`} onClick={() => handleTabChange('billing')}>
                  <Receipt size={18} />
                  <span>Billing & Invoices</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'reminders' ? 'active' : ''}`} onClick={() => handleTabChange('reminders')}>
                  <Bell size={18} />
                  <span>Reminders Queue</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => { setActiveTab('settings'); handleLoadAdminSettings(); }}>
                  <Settings size={18} />
                  <span>Settings</span>
                </a>
              </li>
            </>
          )}

          {/* DENTIST SIDEBAR LINKS */}
          {currentUserRole === 'dentist' && (
            <>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'dentist-schedule' ? 'active' : ''}`} onClick={() => handleTabChange('dentist-schedule')}>
                  <Calendar size={18} />
                  <span>My Schedule</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'dentist-patients' ? 'active' : ''}`} onClick={() => handleTabChange('dentist-patients')}>
                  <Users size={18} />
                  <span>Patient Charts</span>
                </a>
              </li>
            </>
          )}

          {/* PATIENT SIDEBAR LINKS */}
          {currentUserRole === 'patient' && (
            <>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'patient-dashboard' ? 'active' : ''}`} onClick={() => handleTabChange('patient-dashboard')}>
                  <LayoutDashboard size={18} />
                  <span>My Portal</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'patient-history' ? 'active' : ''}`} onClick={() => handleTabChange('patient-history')}>
                  <Stethoscope size={18} />
                  <span>Dental Charting</span>
                </a>
              </li>
              <li className="sidebar-item">
                <a className={`sidebar-link ${activeTab === 'patient-billing' ? 'active' : ''}`} onClick={() => handleTabChange('patient-billing')}>
                  <Receipt size={18} />
                  <span>My Invoices</span>
                </a>
              </li>
            </>
          )}

          {/* SEPARATOR */}
          <li style={{ borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

          {/* LOGOUT */}
          <li className="sidebar-item">
            <a className="sidebar-link" onClick={handleLogout} style={{ color: 'var(--color-danger)' }}>
              <XCircle size={18} color="var(--color-danger)" />
              <span>Sign Out Session</span>
            </a>
          </li>
        </ul>
        
        <div className="sidebar-footer">
          <p>© 2026 Zenith Clinic</p>
          <p>Clinic Portal</p>
        </div>
      </aside>

      {/* MAIN MAIN CONTENT CONTAINER */}
      <main className="main-content">
        {/* Error notification if server unreachable */}
        {error && (
          <div className="no-print" style={{ backgroundColor: 'var(--color-danger-light)', border: '1px solid var(--color-danger)', padding: '16px', borderRadius: '12px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertCircle color="var(--color-danger)" />
            <div>
              <h4 style={{ color: 'var(--color-danger)' }}>Connection Error</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{error}</p>
            </div>
            <button className="btn btn-secondary" style={{ marginLeft: 'auto', padding: '6px 12px' }} onClick={loadData}>Retry Connection</button>
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
            <div style={{ width: '40px', height: '40px', border: '4px solid var(--border-color)', borderTopColor: 'var(--color-teal)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: 'var(--text-secondary)' }}>Synchronizing clinic records...</p>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          <>
            {/* ==========================================
                TAB: ADMIN - DASHBOARD
                ========================================== */}
            {activeTab === 'dashboard' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Clinic Dashboard</h1>
                    <span className="header-subtitle">Overview of today's stats, active staff, and patient billing status</span>
                  </div>
                </div>

                {/* Metric Summary Cards */}
                <div className="stats-grid no-print">
                  <div className="stat-card">
                    <div className="stat-icon-wrapper teal">
                      <Users size={22} />
                    </div>
                    <div className="stat-content">
                      <span className="stat-label">Active Patients</span>
                      <span className="stat-value">{stats.metrics.totalPatients}</span>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon-wrapper info">
                      <CalendarDays size={22} />
                    </div>
                    <div className="stat-content">
                      <span className="stat-label">Total Bookings</span>
                      <span className="stat-value">{stats.metrics.totalAppointments}</span>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon-wrapper success">
                      <DollarSign size={22} />
                    </div>
                    <div className="stat-content">
                      <span className="stat-label">Revenue Collected</span>
                      <span className="stat-value">${stats.metrics.revenueCollected.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon-wrapper warning">
                      <Receipt size={22} />
                    </div>
                    <div className="stat-content">
                      <span className="stat-label">Unpaid Balance</span>
                      <span className="stat-value">${stats.metrics.revenueOutstanding.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="dashboard-grid no-print">
                  {/* Revenue charts using native SVGs */}
                  <div className="dashboard-panel">
                    <div className="panel-header">
                      <h3 className="panel-title">
                        <DollarSign size={18} color="var(--color-teal)" />
                        Revenue & Billing Trend
                      </h3>
                    </div>
                    
                    {stats.revenueTrend.length === 0 ? (
                      <div style={{ height: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                        No invoices compiled yet.
                      </div>
                    ) : (
                      <div>
                        <div className="chart-container">
                          {stats.revenueTrend.map((item, index) => {
                            const revHeight = (item.revenue / maxRevenue) * 100;
                            const billHeight = (item.billed / maxRevenue) * 100;
                            return (
                              <div key={index} className="chart-bar-wrapper">
                                <div className="chart-bar-value-popup">
                                  Rec: ${item.revenue.toFixed(0)}<br/>
                                  Bill: ${item.billed.toFixed(0)}
                                </div>
                                <div style={{ display: 'flex', width: '80%', height: '100%', alignItems: 'flex-end', gap: '4px', justifyContent: 'center' }}>
                                  <div 
                                    className="chart-bar" 
                                    style={{ height: `${billHeight}%`, background: 'rgba(255, 255, 255, 0.08)', border: '1px solid var(--border-color)', width: '10px' }}
                                  />
                                  <div 
                                    className="chart-bar" 
                                    style={{ height: `${revHeight}%`, width: '10px' }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="chart-labels">
                          {stats.revenueTrend.map((item, idx) => (
                            <span key={idx} className="chart-label-text">
                              {item.date.substring(5)}
                            </span>
                          ))}
                        </div>
                        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '12px', fontSize: '12px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '10px', height: '10px', backgroundColor: 'var(--color-teal)', borderRadius: '2px' }} />
                            Paid Amount
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '10px', height: '10px', backgroundColor: 'rgba(255, 255, 255, 0.08)', border: '1px solid var(--border-color)', borderRadius: '2px' }} />
                            Invoiced Amount
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Specializations and Staff distribution */}
                  <div className="dashboard-panel">
                    <div className="panel-header">
                      <h3 className="panel-title">
                        <Stethoscope size={18} color="var(--color-teal)" />
                        Service Distribution
                      </h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {stats.specializationStats.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '40px 0' }}>No bookings sorted yet</p>
                      ) : (
                        stats.specializationStats.map((item, index) => (
                          <div key={index}>
                            <div style={{ display: 'flex', justifycontent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                              <span>{item.specialization}</span>
                              <span style={{ fontWeight: '600' }}>{item.count} appts</span>
                            </div>
                            <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--bg-primary)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ 
                                height: '100%', 
                                backgroundColor: index === 0 ? 'var(--color-teal)' : index === 1 ? 'var(--color-info)' : 'var(--color-warning)', 
                                width: `${(item.count / stats.metrics.totalAppointments) * 100}%` 
                              }} />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Today's Agenda Panel */}
                <div className="dashboard-panel no-print text-left">
                  <div className="panel-header">
                    <h3 className="panel-title">
                      <Clock size={18} color="var(--color-teal)" />
                      Today's Clinic Agenda ({stats.todayAgenda.length})
                    </h3>
                  </div>
                  
                  {stats.todayAgenda.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-secondary)' }}>
                      <CalendarDays size={48} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
                      <p>No dental appointments scheduled for today.</p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Patient</th>
                            <th>Assigned Dentist</th>
                            <th>Reason</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.todayAgenda.map((appt) => (
                            <tr key={appt.id}>
                              <td style={{ fontWeight: '600', color: 'var(--color-teal)' }}>{appt.appointment_time}</td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontWeight: '500' }}>{appt.patient_name}</span>
                                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{appt.patient_phone}</span>
                                </div>
                              </td>
                              <td>{appt.dentist_name}</td>
                              <td>{appt.reason}</td>
                              <td>
                                <span className={`badge ${
                                  appt.status === 'Completed' ? 'success' : appt.status === 'Cancelled' ? 'danger' : 'info'
                                }`}>
                                  {appt.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: ADMIN - APPOINTMENTS
                ========================================== */}
            {activeTab === 'appointments' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Appointments Schedule</h1>
                    <span className="header-subtitle">Book appointments, track availability, reschedule and edit clinic bookings</span>
                  </div>
                  <button className="btn btn-primary" onClick={() => setIsAppointmentModalOpen(true)}>
                    <Plus size={16} /> Book Appointment
                  </button>
                </div>

                <div className="filter-bar no-print">
                  <div className="search-input-wrapper">
                    <Search size={16} className="search-icon-inside" />
                    <input
                      type="text"
                      className="form-control search-input"
                      placeholder="Search bookings by patient, dentist..."
                      value={appointmentSearch}
                      onChange={(e) => setAppointmentSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px' }} className="no-print">
                  <div className="dashboard-panel">
                    <h3 className="panel-title" style={{ marginBottom: '20px' }}>Clinic Reservation Log</h3>
                    {filteredAppointments.length === 0 ? (
                      <p style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-secondary)' }}>No appointments found.</p>
                    ) : (
                      <div className="appointment-list-grid">
                        {filteredAppointments.map((appt) => {
                          const dateObj = new Date(appt.appointment_date + 'T00:00:00');
                          const monthStr = dateObj.toLocaleString('en-US', { month: 'short' });
                          const dayStr = dateObj.getDate();

                          return (
                            <div className="appointment-card" key={appt.id}>
                              <div className="appointment-info-main">
                                <div className="appointment-date-badge">
                                  <span className="appointment-month">{monthStr}</span>
                                  <span className="appointment-day">{dayStr}</span>
                                  <span className="appointment-time">{appt.appointment_time}</span>
                                </div>
                                <div className="appointment-details-text">
                                  <span className="appointment-patient-name">{appt.patient_name}</span>
                                  <span className="appointment-dentist-tag">
                                    <Stethoscope size={13} color="var(--color-teal)" />
                                    {appt.dentist_name} ({appt.specialization})
                                  </span>
                                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                    <strong>Reason:</strong> {appt.reason}
                                  </p>
                                </div>
                              </div>
                              <div className="appointment-actions">
                                <span className={`badge ${
                                  appt.status === 'Completed' ? 'success' : appt.status === 'Cancelled' ? 'danger' : 'info'
                                }`}>
                                  {appt.status}
                                </span>
                                {appt.status === 'Scheduled' && (
                                  <>
                                    <button 
                                      className="btn btn-secondary" 
                                      style={{ padding: '6px 12px', fontSize: '12px' }}
                                      onClick={() => handleUpdateStatus(appt.id, 'Completed')}
                                    >
                                      Mark Completed
                                    </button>
                                    <button 
                                      className="btn btn-secondary" 
                                      style={{ padding: '6px 12px', fontSize: '12px' }}
                                      onClick={() => setRescheduleAppointment(appt)}
                                    >
                                      Reschedule
                                    </button>
                                  </>
                                )}
                                <button className="btn-icon delete" onClick={() => handleDeleteAppointment(appt.id)}>
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="dashboard-panel" style={{ height: 'fit-content' }}>
                    <h3 className="panel-title" style={{ marginBottom: '16px' }}>Staff Availability</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {dentists.map((dentist) => (
                        <div key={dentist.id} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                          <span style={{ fontWeight: '600', fontSize: '14px' }}>{dentist.name}</span>
                          <span style={{ fontSize: '12px', color: 'var(--color-teal)', display: 'block' }}>{dentist.specialization}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                            <Clock size={12} />
                            <span>{dentist.availability.hours.start} - {dentist.availability.hours.end}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: ADMIN - PATIENTS
                ========================================== */}
            {activeTab === 'patients' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Patients Directory</h1>
                    <span className="header-subtitle">Search registered patients and review complete dental charts</span>
                  </div>
                  <button className="btn btn-primary" onClick={() => setIsPatientModalOpen(true)}>
                    <Plus size={16} /> Register Patient
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px' }} className="no-print">
                  <div className="dashboard-panel" style={{ height: 'fit-content', padding: '16px' }}>
                    <div style={{ position: 'relative', marginBottom: '16px' }}>
                      <Search size={14} className="search-icon-inside" />
                      <input
                        type="text"
                        className="form-control search-input"
                        placeholder="Search patient..."
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        style={{ padding: '8px 12px 8px 32px', fontSize: '13px' }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '500px', overflowY: 'auto' }}>
                      {filteredPatients.map(p => (
                        <div 
                          key={p.id} 
                          onClick={() => handleViewPatientDetails(p.id)}
                          style={{ 
                            padding: '12px', 
                            borderRadius: '8px', 
                            backgroundColor: selectedPatient?.id === p.id ? 'var(--color-teal-light)' : 'transparent',
                            cursor: 'pointer',
                            transition: 'var(--transition-fast)'
                          }}
                        >
                          <span style={{ fontWeight: '600', fontSize: '14px', display: 'block' }}>{p.name}</span>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{p.phone}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="dashboard-panel">
                    {!selectedPatient ? (
                      <div style={{ textAlign: 'center', padding: '96px 0', color: 'var(--text-secondary)' }}>
                        <Users size={64} color="var(--text-muted)" style={{ marginBottom: '16px' }} />
                        <h3>Select a patient profile to review clinic charts</h3>
                      </div>
                    ) : (
                      <div>
                        <div className="patient-profile-header">
                          <div className="patient-profile-info">
                            <div className="patient-profile-avatar">
                              {selectedPatient.name.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div>
                              <h2>{selectedPatient.name}</h2>
                              <span style={{ fontSize: '13px', color: 'var(--color-teal)' }}>Reference ID: #{selectedPatient.id}</span>
                              <div className="patient-profile-text-grid">
                                <div className="patient-profile-item">
                                  <span className="patient-profile-label">Phone</span>
                                  <span className="patient-profile-value">{selectedPatient.phone}</span>
                                </div>
                                <div className="patient-profile-item">
                                  <span className="patient-profile-label">Email</span>
                                  <span className="patient-profile-value">{selectedPatient.email}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <button className="btn btn-secondary" style={{ marginRight: '12px' }} onClick={() => handleDeletePatient(selectedPatient.id)}>
                            <Trash2 size={14} /> Remove Patient
                          </button>
                          <button className="btn btn-primary" onClick={() => {
                            setNewRecord(prev => ({ ...prev, patient_id: selectedPatient.id }));
                            setIsRecordModalOpen(true);
                          }}>
                            <Plus size={16} /> Add Clinical Record
                          </button>
                        </div>

                        <div className="modal-tabs" style={{ marginTop: '24px' }}>
                          <button className={`modal-tab-btn ${activeDetailTab === 'timeline' ? 'active' : ''}`} onClick={() => setActiveDetailTab('timeline')}>
                            Treatment Timeline ({selectedPatient.records?.length || 0})
                          </button>
                          <button className={`modal-tab-btn ${activeDetailTab === 'billing' ? 'active' : ''}`} onClick={() => setActiveDetailTab('billing')}>
                            Invoice Ledger ({selectedPatient.billing?.length || 0})
                          </button>
                        </div>

                        {activeDetailTab === 'timeline' && (
                          <div style={{ marginTop: '16px' }}>
                            {(!selectedPatient.records || selectedPatient.records.length === 0) ? (
                              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No records logged.</p>
                            ) : (
                              <div className="timeline">
                                {selectedPatient.records.map((rec) => (
                                  <div className="timeline-item" key={rec.id}>
                                    <span className="timeline-marker" />
                                    <div className="timeline-content">
                                      <div className="timeline-header">
                                        <span className="timeline-title">{rec.treatment_details}</span>
                                        <span className="timeline-date">{rec.treatment_date}</span>
                                      </div>
                                      <span className="timeline-dentist">Treated by: {rec.dentist_name}</span>
                                      <p className="timeline-text">{rec.notes}</p>
                                      {rec.prescriptions && rec.prescriptions !== 'None' && (
                                        <div className="timeline-prescription">{rec.prescriptions}</div>
                                      )}
                                      {rec.x_ray_url && (
                                        <div className="xray-preview-container" onClick={() => window.open(rec.x_ray_url, '_blank')}>
                                          <div className="xray-caption">
                                            <FileImage size={12} />
                                            <span>Scan Reference ID: #{rec.id}</span>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {activeDetailTab === 'billing' && (
                          <div style={{ marginTop: '16px' }}>
                            {(!selectedPatient.billing || selectedPatient.billing.length === 0) ? (
                              <p style={{ color: 'var(--text-muted)' }}>No bills logged.</p>
                            ) : (
                              <table className="custom-table" style={{ fontSize: '13px' }}>
                                <thead>
                                  <tr>
                                    <th>Invoice #</th>
                                    <th>Total Charge</th>
                                    <th>Paid</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedPatient.billing.map(bill => (
                                    <tr key={bill.id}>
                                      <td>{bill.invoice_number}</td>
                                      <td>${bill.total_amount}</td>
                                      <td>${bill.paid_amount}</td>
                                      <td>
                                        <span className={`badge ${bill.status === 'Paid' ? 'success' : 'danger'}`}>
                                          {bill.status}
                                        </span>
                                      </td>
                                      <td>
                                        <button className="btn-icon" onClick={() => setSelectedInvoice({ ...bill, patient_name: selectedPatient.name, patient_email: selectedPatient.email, dentist_name: 'Dr. Sarah Jenkins' })}>
                                          <Printer size={13} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: ADMIN - DENTISTS
                ========================================== */}
            {activeTab === 'dentists' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Clinic Dental Staff</h1>
                    <span className="header-subtitle">Manage dental practitioners and shifts</span>
                  </div>
                  <button className="btn btn-primary" onClick={() => setIsDentistModalOpen(true)}>
                    <Plus size={16} /> Add Dentist
                  </button>
                </div>

                <div className="stats-grid no-print">
                  {filteredDentists.map(dentist => (
                    <div className="stat-card" key={dentist.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className="avatar-circle">
                          {dentist.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <h3>{dentist.name}</h3>
                          <span style={{ fontSize: '12px', color: 'var(--color-teal)' }}>{dentist.specialization}</span>
                        </div>
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', marginTop: '12px', paddingTop: '12px', width: '100%' }}>
                        <p>{dentist.email}</p>
                        <p>Hours: {dentist.availability.hours.start} - {dentist.availability.hours.end}</p>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', marginTop: '12px' }}>
                        <button className="btn btn-secondary" style={{ padding: '8px 12px', fontSize: '12px' }} onClick={() => handleDeleteDentist(dentist.id)}>
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: ADMIN - BILLING
                ========================================== */}
            {activeTab === 'billing' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Billing Ledger & Invoices</h1>
                    <span className="header-subtitle">Record clinical charges and print receipts</span>
                  </div>
                  <button className="btn btn-primary" onClick={() => setIsBillingModalOpen(true)}>
                    <Plus size={16} /> Create Invoice
                  </button>
                </div>

                <div className="dashboard-panel no-print">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Invoice #</th>
                        <th>Patient</th>
                        <th>Amount</th>
                        <th>Paid</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billing.map((bill) => (
                        <tr key={bill.id}>
                          <td>{bill.invoice_number}</td>
                          <td>{bill.patient_name}</td>
                          <td>${bill.total_amount.toFixed(2)}</td>
                          <td>${bill.paid_amount.toFixed(2)}</td>
                          <td>
                            <span className={`badge ${bill.status === 'Paid' ? 'success' : 'danger'}`}>
                              {bill.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              {bill.status !== 'Paid' && (
                                <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleUpdatePayment(bill.id, 'Paid', bill.total_amount, bill.total_amount)}>
                                  Mark Paid
                                </button>
                              )}
                              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setSelectedInvoice(bill)}>
                                <Printer size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: ADMIN - REMINDERS QUEUE
                ========================================== */}
            {activeTab === 'reminders' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Reminder Dispatches Queue</h1>
                    <span className="header-subtitle">Track SMS/Email patient alerts</span>
                  </div>
                </div>

                <div className="dashboard-panel no-print">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Alert Channel</th>
                        <th>Appointment Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reminders.map((rem) => (
                        <tr key={rem.id}>
                          <td>{rem.patient_name}</td>
                          <td>{rem.reminder_type}</td>
                          <td>{rem.appointment_date} at {rem.appointment_time}</td>
                          <td>
                            <span className={`badge ${rem.status === 'Sent' ? 'success' : 'warning'}`}>
                              {rem.status}
                            </span>
                          </td>
                          <td>
                            {rem.status === 'Pending' ? (
                              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleTriggerReminder(rem.id)}>
                                Dispatch SMS/Email
                              </button>
                            ) : (
                              <span style={{ fontSize: '12px', color: 'var(--color-success)' }}>Sent</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: ADMIN SETTINGS
                ========================================== */}
            {activeTab === 'settings' && currentUserRole === 'admin' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Admin Settings</h1>
                    <span className="header-subtitle">Manage clinic configuration and admin credentials</span>
                  </div>
                </div>

                <div className="dashboard-panel no-print">
                  <form onSubmit={handleUpdateAdminSettings} style={{ maxWidth: '600px' }}>
                    <div className="form-group">
                      <label className="form-label">Clinic Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={adminSettings.clinic_name}
                        onChange={(e) => setAdminSettings({ ...adminSettings, clinic_name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Admin Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={adminSettings.admin_name}
                        onChange={(e) => setAdminSettings({ ...adminSettings, admin_name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Admin Email</label>
                      <input
                        type="email"
                        className="form-control"
                        value={adminSettings.admin_email}
                        onChange={(e) => setAdminSettings({ ...adminSettings, admin_email: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Admin Password</label>
                      <input
                        type="password"
                        className="form-control"
                        value={adminSettings.admin_password}
                        onChange={(e) => setAdminSettings({ ...adminSettings, admin_password: e.target.value })}
                        required
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button type="submit" className="btn btn-primary">
                        <CheckCircle size={16} /> Save Changes
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('dashboard')}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: DENTIST - AGENDA / SCHEDULE
                ========================================== */}
            {activeTab === 'dentist-schedule' && currentUserRole === 'dentist' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>My Practitioner Agenda</h1>
                    <span className="header-subtitle">Review scheduled appointments and update treatment statuses</span>
                  </div>
                </div>

                <div className="dashboard-panel no-print">
                  <h3 className="panel-title" style={{ marginBottom: '20px' }}>Assigned Booking Queue</h3>
                  {dentistAgenda.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-secondary)' }}>
                      <CalendarDays size={48} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
                      <p>You have no appointments scheduled.</p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Patient Name</th>
                            <th>Reason for Visit</th>
                            <th>Notes</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dentistAgenda.map((appt) => (
                            <tr key={appt.id}>
                              <td style={{ fontWeight: '600' }}>{appt.appointment_date}</td>
                              <td style={{ color: 'var(--color-teal)' }}>{appt.appointment_time}</td>
                              <td style={{ fontWeight: '500' }}>{appt.patient_name}</td>
                              <td>{appt.reason}</td>
                              <td>{appt.notes || 'None'}</td>
                              <td>
                                <span className={`badge ${
                                  appt.status === 'Completed' ? 'success' : appt.status === 'Cancelled' ? 'danger' : 'info'
                                }`}>
                                  {appt.status}
                                </span>
                              </td>
                              <td>
                                {appt.status === 'Scheduled' && (
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button 
                                      className="btn btn-primary" 
                                      style={{ padding: '6px 12px', fontSize: '12px' }}
                                      onClick={() => handleUpdateStatus(appt.id, 'Completed')}
                                    >
                                      Complete
                                    </button>
                                    <button 
                                      className="btn btn-secondary" 
                                      style={{ padding: '6px 12px', fontSize: '12px' }}
                                      onClick={() => handleUpdateStatus(appt.id, 'Cancelled')}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: DENTIST - PATIENT CHARTS / DIRECTORY
                ========================================== */}
            {activeTab === 'dentist-patients' && currentUserRole === 'dentist' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Patient Health Records</h1>
                    <span className="header-subtitle">Search registered clinic patients and review clinical histories or log treatment records</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '24px' }} className="no-print">
                  {/* Search Sidebar */}
                  <div className="dashboard-panel" style={{ height: 'fit-content' }}>
                    <div style={{ position: 'relative', marginBottom: '16px' }}>
                      <Search size={14} className="search-icon-inside" />
                      <input
                        type="text"
                        className="form-control search-input"
                        placeholder="Search patient record..."
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        style={{ padding: '8px 12px 8px 32px', fontSize: '13px' }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '450px', overflowY: 'auto' }}>
                      {filteredPatients.map(p => (
                        <div 
                          key={p.id} 
                          onClick={() => handleViewPatientDetails(p.id)}
                          style={{ 
                            padding: '12px', 
                            borderRadius: '8px', 
                            backgroundColor: selectedPatient?.id === p.id ? 'var(--color-teal-light)' : 'transparent',
                            cursor: 'pointer'
                          }}
                        >
                          <span style={{ fontWeight: '600', fontSize: '14px', display: 'block' }}>{p.name}</span>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{p.phone}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Medical Charts detail */}
                  <div className="dashboard-panel">
                    {!selectedPatient ? (
                      <div style={{ textAlign: 'center', padding: '96px 0', color: 'var(--text-secondary)' }}>
                        <Users size={48} color="var(--text-muted)" style={{ marginBottom: '16px' }} />
                        <h3>Select a patient to review charts and write prescriptions</h3>
                      </div>
                    ) : (
                      <div>
                        <div className="patient-profile-header">
                          <div>
                            <h2>{selectedPatient.name}</h2>
                            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Reference File ID: #{selectedPatient.id} | Born: {selectedPatient.dob}</p>
                          </div>
                          
                          <button className="btn btn-primary" onClick={() => {
                            setNewRecord({ 
                              patient_id: selectedPatient.id, 
                              dentist_id: currentUserId, // locked to active logged in dentist!
                              treatment_date: new Date().toISOString().split('T')[0], 
                              treatment_details: '', 
                              notes: '', 
                              prescriptions: '' 
                            });
                            setIsRecordModalOpen(true);
                          }}>
                            <Plus size={16} /> Log Treatment Record
                          </button>
                        </div>

                        <div className="timeline" style={{ marginTop: '24px' }}>
                          {(!selectedPatient.records || selectedPatient.records.length === 0) ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No treatment history recorded.</p>
                          ) : (
                            selectedPatient.records.map((rec) => (
                              <div className="timeline-item" key={rec.id}>
                                <span className="timeline-marker" />
                                <div className="timeline-content">
                                  <div className="timeline-header">
                                    <span className="timeline-title">{rec.treatment_details}</span>
                                    <span className="timeline-date">{rec.treatment_date}</span>
                                  </div>
                                  <span className="timeline-dentist">Treated by: {rec.dentist_name}</span>
                                  <p className="timeline-text">{rec.notes}</p>
                                  {rec.prescriptions && rec.prescriptions !== 'None' && (
                                    <div className="timeline-prescription">{rec.prescriptions}</div>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}


            {/* ==========================================
                TAB: PATIENT - DASHBOARD
                ========================================== */}
            {activeTab === 'patient-dashboard' && currentUserRole === 'patient' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>Welcome, {activeUserDetail?.name}!</h1>
                    <span className="header-subtitle">Your Zenith Dental patient portal. Manage checkups and bills.</span>
                  </div>
                </div>

                {/* Patient Portal welcome panel */}
                <div className="patient-dashboard-grid no-print">
                  <div className="patient-action-card">
                    <h3 className="patient-action-title">
                      <CalendarDays size={20} color="var(--color-teal)" />
                      Book a Clinic Visit
                    </h3>
                    <p className="patient-action-desc">
                      Select your dentist, choose an available date/time, and schedule an appointment instantly.
                    </p>
                    <button className="btn btn-primary" style={{ width: 'fit-content' }} onClick={() => {
                      setNewAppointment({
                        patient_id: currentUserId, // locked
                        dentist_id: '',
                        appointment_date: '',
                        appointment_time: '',
                        reason: '',
                        notes: ''
                      });
                      setIsAppointmentModalOpen(true);
                    }}>
                      Book Appointment
                    </button>
                  </div>

                  <div className="patient-action-card">
                    <h3 className="patient-action-title">
                      <Stethoscope size={20} color="var(--color-teal)" />
                      My Health Record
                    </h3>
                    <p className="patient-action-desc">
                      View your complete treatment timeline, prescription history, and download dental X-ray scans.
                    </p>
                    <button className="btn btn-secondary" style={{ width: 'fit-content' }} onClick={() => handleTabChange('patient-history')}>
                      View History
                    </button>
                  </div>
                </div>

                <div className="dashboard-panel no-print" style={{ marginTop: '24px' }}>
                  <h3 className="panel-title" style={{ marginBottom: '16px' }}>My Scheduled Visits</h3>
                  {patientAgenda.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>You have no upcoming appointments scheduled.</p>
                  ) : (
                    <div className="appointment-list-grid">
                      {patientAgenda.map((appt) => (
                        <div className="appointment-card" key={appt.id}>
                          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                            <div className="appointment-date-badge">
                              <span className="appointment-month">{new Date(appt.appointment_date + 'T00:00:00').toLocaleString('en-US', { month: 'short' })}</span>
                              <span className="appointment-day">{new Date(appt.appointment_date + 'T00:00:00').getDate()}</span>
                            </div>
                            <div>
                              <span style={{ fontWeight: '600', fontSize: '16px', display: 'block' }}>{appt.dentist_name} ({appt.specialization})</span>
                              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Time slot: {appt.appointment_time}</span>
                              <span style={{ fontSize: '12px', display: 'block', color: 'var(--text-muted)' }}>Reason: {appt.reason}</span>
                            </div>
                          </div>
                          <div>
                            <span className={`badge ${appt.status === 'Completed' ? 'success' : appt.status === 'Cancelled' ? 'danger' : 'info'}`}>
                              {appt.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: PATIENT - DENTAL HISTORY
                ========================================== */}
            {activeTab === 'patient-history' && currentUserRole === 'patient' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>My Clinical Charting</h1>
                    <span className="header-subtitle">Review treatment logs, active prescriptions, and X-ray file references</span>
                  </div>
                </div>

                <div className="dashboard-panel no-print">
                  <h3 className="panel-title" style={{ marginBottom: '20px' }}>Medical History Log</h3>
                  {(!selectedPatient || !selectedPatient.records || selectedPatient.records.length === 0) ? (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '48px 0' }}>No clinical history logged under your account.</p>
                  ) : (
                    <div className="timeline">
                      {selectedPatient.records.map((rec) => (
                        <div className="timeline-item" key={rec.id}>
                          <span className="timeline-marker" />
                          <div className="timeline-content">
                            <div className="timeline-header">
                              <span className="timeline-title">{rec.treatment_details}</span>
                              <span className="timeline-date">{rec.treatment_date}</span>
                            </div>
                            <span className="timeline-dentist">Treated by: {rec.dentist_name}</span>
                            <p className="timeline-text">{rec.notes}</p>
                            {rec.prescriptions && rec.prescriptions !== 'None' && (
                              <div style={{ marginTop: '8px' }}>
                                <span className="timeline-section-title">Prescription</span>
                                <div className="timeline-prescription">{rec.prescriptions}</div>
                              </div>
                            )}
                            {rec.x_ray_url && (
                              <div style={{ marginTop: '12px' }}>
                                <span className="timeline-section-title">Attached X-Ray</span>
                                <div className="xray-preview-container" onClick={() => window.open(rec.x_ray_url, '_blank')}>
                                  {rec.x_ray_url.includes('mock') ? (
                                    <div style={{ width: '100%', height: '140px', backgroundColor: '#020617', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-teal)' }}>
                                      <FileImage size={24} />
                                      <span style={{ fontSize: '11px', marginTop: '6px' }}>View Scan Scan ID #{rec.id}</span>
                                    </div>
                                  ) : (
                                    <img src={rec.x_ray_url} alt="Xray dental scan" className="xray-image" />
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==========================================
                TAB: PATIENT - INVOICES
                ========================================== */}
            {activeTab === 'patient-billing' && currentUserRole === 'patient' && (
              <div>
                <div className="header-container no-print">
                  <div className="header-title-wrapper">
                    <h1>My Billing & Receipts</h1>
                    <span className="header-subtitle">Review outstanding clinic balances, invoices, and download printed receipts</span>
                  </div>
                </div>

                <div className="dashboard-panel no-print">
                  <h3 className="panel-title" style={{ marginBottom: '20px' }}>Invoices History</h3>
                  {patientInvoices.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '32px 0' }}>You have no invoices logged.</p>
                  ) : (
                    <div className="table-responsive">
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>Invoice #</th>
                            <th>Issued Date</th>
                            <th>Total Amount</th>
                            <th>Amount Paid</th>
                            <th>Remaining Due</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {patientInvoices.map((bill) => (
                            <tr key={bill.id}>
                              <td style={{ fontFamily: 'monospace', fontWeight: '700' }}>{bill.invoice_number}</td>
                              <td>{bill.created_at.split(' ')[0]}</td>
                              <td>${bill.total_amount.toFixed(2)}</td>
                              <td>${bill.paid_amount.toFixed(2)}</td>
                              <td style={{ fontWeight: '600', color: bill.total_amount - bill.paid_amount > 0 ? 'var(--color-danger)' : 'var(--text-primary)' }}>
                                ${(bill.total_amount - bill.paid_amount).toFixed(2)}
                              </td>
                              <td>
                                <span className={`badge ${
                                  bill.status === 'Paid' ? 'success' : bill.status === 'Pending' ? 'danger' : 'warning'
                                }`}>
                                  {bill.status}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  {bill.status !== 'Paid' && (
                                    <button 
                                      className="btn btn-primary" 
                                      style={{ padding: '6px 12px', fontSize: '12px' }}
                                      onClick={() => handleUpdatePayment(bill.id, 'Paid', bill.total_amount, bill.total_amount)}
                                    >
                                      Pay Online
                                    </button>
                                  )}
                                  <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setSelectedInvoice({ ...bill, patient_name: activeUserDetail.name, patient_email: activeUserDetail.email, dentist_name: 'Dr. Sarah Jenkins' })}>
                                    <Printer size={14} /> Receipt
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

          </>
        )}
      </main>

      {/* ==========================================
          MODALS & DIALOGS
          ========================================== */}
      
      {/* MODAL: REGISTER PATIENT */}
      {isPatientModalOpen && currentUserRole === 'admin' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Register New Patient</h3>
              <button className="modal-close" onClick={() => setIsPatientModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreatePatient}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group form-grid-full">
                    <label className="form-label">Full Name</label>
                    <input 
                      type="text" 
                      required 
                      className="form-control" 
                      placeholder="John Doe"
                      value={newPatient.name} 
                      onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input 
                      type="email" 
                      required 
                      className="form-control" 
                      placeholder="john.doe@gmail.com"
                      value={newPatient.email} 
                      onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="+1 (555) 123-4567"
                      value={newPatient.phone} 
                      onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={newPatient.dob} 
                      onChange={(e) => setNewPatient({ ...newPatient, dob: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select 
                      className="form-control" 
                      value={newPatient.gender} 
                      onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Residential Address</label>
                    <textarea 
                      className="form-control" 
                      value={newPatient.address} 
                      onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })} 
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsPatientModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD DENTIST */}
      {isDentistModalOpen && currentUserRole === 'admin' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Register Dental Practitioner</h3>
              <button className="modal-close" onClick={() => setIsDentistModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreateDentist}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group form-grid-full">
                    <label className="form-label">Dentist Name</label>
                    <input 
                      type="text" 
                      required 
                      className="form-control" 
                      placeholder="Dr. Arthur Pendelton"
                      value={newDentist.name} 
                      onChange={(e) => setNewDentist({ ...newDentist, name: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialization</label>
                    <select 
                      className="form-control" 
                      value={newDentist.specialization} 
                      onChange={(e) => setNewDentist({ ...newDentist, specialization: e.target.value })}
                    >
                      <option value="General Dentist">General Dentist</option>
                      <option value="Orthodontist">Orthodontist</option>
                      <option value="Oral Surgeon">Oral Surgeon</option>
                      <option value="Pediatric Dentist">Pediatric Dentist</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input 
                      type="email" 
                      required 
                      className="form-control" 
                      value={newDentist.email} 
                      onChange={(e) => setNewDentist({ ...newDentist, email: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input 
                      type="password" 
                      required 
                      className="form-control" 
                      placeholder="Set a secure password"
                      value={newDentist.password} 
                      onChange={(e) => setNewDentist({ ...newDentist, password: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="+1 (555) 123-4567"
                      value={newDentist.phone} 
                      onChange={(e) => setNewDentist({ ...newDentist, phone: e.target.value })} 
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsDentistModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Staff Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BOOK APPOINTMENT */}
      {isAppointmentModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Schedule Dental Appointment</h3>
              <button className="modal-close" onClick={() => setIsAppointmentModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreateAppointment}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient</label>
                    {currentUserRole === 'patient' ? (
                      <input type="text" className="form-control" disabled value={activeUserDetail?.name} />
                    ) : (
                      <select 
                        required 
                        className="form-control" 
                        value={newAppointment.patient_id} 
                        onChange={(e) => setNewAppointment({ ...newAppointment, patient_id: e.target.value })}
                      >
                        <option value="">-- Choose Patient --</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assign Dentist</label>
                    <select 
                      required 
                      className="form-control" 
                      value={newAppointment.dentist_id} 
                      onChange={(e) => setNewAppointment({ ...newAppointment, dentist_id: e.target.value })}
                    >
                      <option value="">-- Choose Dentist --</option>
                      {dentists.map(d => <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Appointment Date</label>
                    <input 
                      type="date" 
                      required 
                      className="form-control" 
                      value={newAppointment.appointment_date} 
                      onChange={(e) => setNewAppointment({ ...newAppointment, appointment_date: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time Slot</label>
                    <input 
                      type="time" 
                      required 
                      className="form-control" 
                      value={newAppointment.appointment_time} 
                      onChange={(e) => setNewAppointment({ ...newAppointment, appointment_time: e.target.value })} 
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Reason for Visit</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. Toothache check, Routine checkup" 
                      value={newAppointment.reason}
                      onChange={(e) => setNewAppointment({ ...newAppointment, reason: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsAppointmentModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Book Reserved Slot</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RESCHEDULE APPOINTMENT */}
      {rescheduleAppointment && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Reschedule Appointment</h3>
              <button className="modal-close" onClick={() => setRescheduleAppointment(null)}>×</button>
            </div>
            <form onSubmit={handleReschedule}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">New Date</label>
                    <input 
                      type="date" 
                      required 
                      className="form-control" 
                      value={rescheduleAppointment.appointment_date} 
                      onChange={(e) => setRescheduleAppointment({ ...rescheduleAppointment, appointment_date: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Time</label>
                    <input 
                      type="time" 
                      required 
                      className="form-control" 
                      value={rescheduleAppointment.appointment_time} 
                      onChange={(e) => setRescheduleAppointment({ ...rescheduleAppointment, appointment_time: e.target.value })} 
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setRescheduleAppointment(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Confirm Reschedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD DENTAL RECORD / CLINICAL LOG */}
      {isRecordModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Log Clinical Treatment Record</h3>
              <button className="modal-close" onClick={() => setIsRecordModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreateRecord}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Treatment Date</label>
                    <input 
                      type="date" 
                      required 
                      className="form-control" 
                      value={newRecord.treatment_date} 
                      onChange={(e) => setNewRecord({ ...newRecord, treatment_date: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned Dentist</label>
                    {currentUserRole === 'dentist' ? (
                      <input type="text" className="form-control" disabled value={activeUserDetail?.name} />
                    ) : (
                      <select 
                        required 
                        className="form-control" 
                        value={newRecord.dentist_id} 
                        onChange={(e) => setNewRecord({ ...newRecord, dentist_id: e.target.value })}
                      >
                        <option value="">-- Choose Dentist --</option>
                        {dentists.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    )}
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Treatment Details</label>
                    <input 
                      type="text" 
                      required 
                      className="form-control" 
                      placeholder="Molar fillings, scaling..."
                      value={newRecord.treatment_details} 
                      onChange={(e) => setNewRecord({ ...newRecord, treatment_details: e.target.value })} 
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Clinical Notes</label>
                    <textarea 
                      className="form-control" 
                      value={newRecord.notes} 
                      onChange={(e) => setNewRecord({ ...newRecord, notes: e.target.value })} 
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Prescription Details</label>
                    <textarea 
                      className="form-control" 
                      placeholder="Amoxicillin, Ibuprofen..."
                      value={newRecord.prescriptions} 
                      onChange={(e) => setNewRecord({ ...newRecord, prescriptions: e.target.value })} 
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Attach Dental X-Ray File (Optional)</label>
                    <input 
                      type="file" 
                      accept="image/*"
                      className="form-control" 
                      onChange={(e) => setSelectedXrayFile(e.target.files[0])} 
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsRecordModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE INVOICE */}
      {isBillingModalOpen && currentUserRole === 'admin' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Generate Billing Invoice</h3>
              <button className="modal-close" onClick={() => setIsBillingModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreateBilling}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Assign to Appointment (optional)</label>
                    <select
                      className="form-control"
                      value={newBilling.appointment_id}
                      onChange={(e) => {
                        const appointment = appointments.find(a => a.id.toString() === e.target.value);
                        setNewBilling({
                          ...newBilling,
                          appointment_id: e.target.value,
                          patient_id: appointment ? appointment.patient_id : newBilling.patient_id
                        });
                      }}
                    >
                      <option value="">-- No appointment selected --</option>
                      {appointments.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.appointment_date} {a.appointment_time} — {a.patient_name} / {a.dentist_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Choose Patient</label>
                    <select 
                      required 
                      className="form-control" 
                      value={newBilling.patient_id} 
                      onChange={(e) => setNewBilling({ ...newBilling, patient_id: e.target.value })}
                    >
                      <option value="">-- Choose Patient --</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Fee Charged ($)</label>
                    <input 
                      type="number" 
                      required 
                      step="0.01"
                      className="form-control" 
                      placeholder="250.00"
                      value={newBilling.total_amount} 
                      onChange={(e) => setNewBilling({ ...newBilling, total_amount: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount Paid ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      placeholder="0.00"
                      value={newBilling.paid_amount}
                      onChange={(e) => setNewBilling({ ...newBilling, paid_amount: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Invoice Status</label>
                    <select
                      className="form-control"
                      value={newBilling.status}
                      onChange={(e) => setNewBilling({ ...newBilling, status: e.target.value })}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Partially Paid">Partially Paid</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsBillingModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Generate Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PRINTABLE RECEIPT */}
      {selectedInvoice && (
        <div className="modal-overlay">
          <div className="modal-content wide">
            <div className="modal-header no-print">
              <h3 className="modal-title">Export Printable Patient Invoice Receipt</h3>
              <button className="modal-close" onClick={() => setSelectedInvoice(null)}>×</button>
            </div>
            <div className="modal-body" style={{ padding: '16px' }}>
              <div className="invoice-print-container">
                <div className="invoice-print-header">
                  <div>
                    <div className="invoice-brand">
                      🦷 Zenith Dental Clinic
                    </div>
                    <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                      100 Professional Center Way, Suite 400<br/>
                      Seattle, WA 98101<br/>
                      Phone: (555) 900-3434 | billing@zenithdental.com
                    </p>
                  </div>
                  <div>
                    <h2 className="invoice-title">RECEIPT INVOICE</h2>
                    <p style={{ textAlign: 'right', fontSize: '13px', color: '#64748b' }}>
                      Invoice Number: <strong>{selectedInvoice.invoice_number}</strong><br/>
                      Issued Date: {selectedInvoice.created_at.split(' ')[0]}
                    </p>
                  </div>
                </div>

                <div className="invoice-meta-grid">
                  <div className="invoice-meta-col">
                    <h4>Billed To (Patient)</h4>
                    <p>
                      <strong>{selectedInvoice.patient_name}</strong><br/>
                      {selectedInvoice.patient_email}<br/>
                    </p>
                  </div>
                  <div className="invoice-meta-col">
                    <h4>Clinical Reference</h4>
                    <p>
                      Practitioner: {selectedInvoice.dentist_name || 'Dr. Sarah Jenkins'}<br/>
                      Service Date: {selectedInvoice.appointment_date || selectedInvoice.created_at.split(' ')[0]}<br/>
                    </p>
                  </div>
                </div>

                <table className="invoice-table">
                  <thead>
                    <tr>
                      <th>Treatment / Service Item description</th>
                      <th style={{ textAlign: 'right' }}>Total Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        Dental Practitioner Consulting Fee & Specialization Dental Treatment Plan
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>${selectedInvoice.total_amount.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="invoice-summary-box">
                  <div className="invoice-summary-row">
                    <span>Subtotal</span>
                    <span>${selectedInvoice.total_amount.toFixed(2)}</span>
                  </div>
                  <div className="invoice-summary-row" style={{ color: '#0f766e', fontWeight: '500' }}>
                    <span>Total Amount Paid</span>
                    <span>${selectedInvoice.paid_amount.toFixed(2)}</span>
                  </div>
                  <div className="invoice-summary-row total">
                    <span>Remaining Balance Due</span>
                    <span>${(selectedInvoice.total_amount - selectedInvoice.paid_amount).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer no-print">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedInvoice(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                <Printer size={16} /> Print Receipt / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
