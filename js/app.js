/**
 * Smart Citizen Grievance System - Core Application Logic
 */

const STATUS = {
  NEW: 'NEW', PENDING_ASSIGNMENT: 'PENDING_ASSIGNMENT', ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS', ON_HOLD: 'ON_HOLD', RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED', ESCALATED: 'ESCALATED', REJECTED: 'REJECTED'
};

const PRIORITY = { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH', URGENT: 'URGENT' };

const CATEGORIES = {
  ROAD: { id: 'ROAD', name: 'Road Issues', icon: '🛣️', slaHours: 72 },
  WATER: { id: 'WATER', name: 'Water Supply', icon: '💧', slaHours: 24 },
  ELECTRICITY: { id: 'ELECTRICITY', name: 'Electricity', icon: '⚡', slaHours: 12 },
  SANITATION: { id: 'SANITATION', name: 'Sanitation & Waste', icon: '🗑️', slaHours: 48 },
  STREET_LIGHT: { id: 'STREET_LIGHT', name: 'Street Lighting', icon: '💡', slaHours: 48 },
  DRAINAGE: { id: 'DRAINAGE', name: 'Drainage & Sewage', icon: '🚿', slaHours: 36 },
  PUBLIC_PROPERTY: { id: 'PUBLIC_PROPERTY', name: 'Public Property', icon: '🏛️', slaHours: 96 },
  NOISE: { id: 'NOISE', name: 'Noise Complaint', icon: '🔊', slaHours: 24 },
  OTHER: { id: 'OTHER', name: 'Other', icon: '📋', slaHours: 72 }
};

const DEPARTMENTS = {
  PUBLIC_WORKS: { id: 'PUBLIC_WORKS', name: 'Public Works Department' },
  WATER_BOARD: { id: 'WATER_BOARD', name: 'Water Supply Board' },
  ELECTRICITY_BOARD: { id: 'ELECTRICITY_BOARD', name: 'Electricity Department' },
  SANITATION: { id: 'SANITATION', name: 'Sanitation Department' },
  MUNICIPAL: { id: 'MUNICIPAL', name: 'Municipal Corporation' },
  POLICE: { id: 'POLICE', name: 'Police Department' }
};

const CATEGORY_DEPT_MAP = {
  ROAD: 'PUBLIC_WORKS', WATER: 'WATER_BOARD', ELECTRICITY: 'ELECTRICITY_BOARD',
  SANITATION: 'SANITATION', STREET_LIGHT: 'PUBLIC_WORKS', DRAINAGE: 'SANITATION',
  PUBLIC_PROPERTY: 'MUNICIPAL', NOISE: 'POLICE', OTHER: 'MUNICIPAL'
};

// User Roles - 3 Level Hierarchy
const USER_ROLES = {
  ADMIN: { id: 'ADMIN', name: 'System Administrator', level: 1 },
  DEPARTMENT: { id: 'DEPARTMENT', name: 'Department Official', level: 2 },
  CITIZEN: { id: 'CITIZEN', name: 'Citizen', level: 3 }
};

// Officers/Users Database
const OFFICERS = [
  // Admins (Level 1) - Can see all, manage all departments
  { id: 'ADM001', name: 'Super Admin', email: 'admin@city.gov', role: 'ADMIN', departmentId: null, username: 'admin', password: 'admin' },
  { id: 'ADM002', name: 'System Manager', email: 'manager@city.gov', role: 'ADMIN', departmentId: null, username: 'manager', password: 'manager' },

  // Department Officials (Level 2) - Can see/manage their department only
  { id: 'PWD001', name: 'Rajesh Kumar', email: 'rajesh@pwd.gov', role: 'DEPARTMENT', departmentId: 'PUBLIC_WORKS', username: 'rajesh', password: 'rajesh' },
  { id: 'PWD002', name: 'Amit Sharma', email: 'amit@pwd.gov', role: 'DEPARTMENT', departmentId: 'PUBLIC_WORKS', username: 'amit', password: 'amit' },
  { id: 'WTR001', name: 'Priya Singh', email: 'priya@water.gov', role: 'DEPARTMENT', departmentId: 'WATER_BOARD', username: 'priya', password: 'priya' },
  { id: 'WTR002', name: 'Suresh Patel', email: 'suresh@water.gov', role: 'DEPARTMENT', departmentId: 'WATER_BOARD', username: 'suresh', password: 'suresh' },
  { id: 'ELC001', name: 'Vikram Reddy', email: 'vikram@elec.gov', role: 'DEPARTMENT', departmentId: 'ELECTRICITY_BOARD', username: 'vikram', password: 'vikram' },
  { id: 'ELC002', name: 'Anita Desai', email: 'anita@elec.gov', role: 'DEPARTMENT', departmentId: 'ELECTRICITY_BOARD', username: 'anita', password: 'anita' },
  { id: 'SAN001', name: 'Mohan Gupta', email: 'mohan@sanitation.gov', role: 'DEPARTMENT', departmentId: 'SANITATION', username: 'mohan', password: 'mohan' },
  { id: 'MUN001', name: 'Kavita Joshi', email: 'kavita@municipal.gov', role: 'DEPARTMENT', departmentId: 'MUNICIPAL', username: 'kavita', password: 'kavita' },
  { id: 'POL001', name: 'Inspector Rajan', email: 'rajan@police.gov', role: 'DEPARTMENT', departmentId: 'POLICE', username: 'rajan', password: 'rajan' }
];

// Get officers by department
function getOfficersByDepartment(deptId) {
  if (!deptId) return OFFICERS.filter(o => o.role === 'DEPARTMENT');
  return OFFICERS.filter(o => o.departmentId === deptId);
}

// Get officer by ID
function getOfficerById(officerId) {
  return OFFICERS.find(o => o.id === officerId);
}

// Authenticate user
function authenticateUser(username, password) {
  const user = OFFICERS.find(o => o.username === username && o.password === password);
  if (user) {
    const session = { ...user, loginTime: new Date().toISOString() };
    delete session.password;
    localStorage.setItem('grievance_session', JSON.stringify(session));
    return session;
  }
  return null;
}

// Get current session
function getCurrentSession() {
  const session = localStorage.getItem('grievance_session');
  return session ? JSON.parse(session) : null;
}

// Logout
function logoutUser() {
  localStorage.removeItem('grievance_session');
}

// Check if user can access complaint
function canAccessComplaint(session, complaint) {
  if (!session) return false;
  if (session.role === 'ADMIN') return true;
  if (session.role === 'DEPARTMENT') return complaint.departmentId === session.departmentId;
  return false;
}

// Get complaints for current user role
function getComplaintsForRole(session) {
  const complaints = getComplaints();
  if (!session) return [];
  if (session.role === 'ADMIN') return complaints;
  if (session.role === 'DEPARTMENT') return complaints.filter(c => c.departmentId === session.departmentId);
  return [];
}

const STORAGE_KEYS = { COMPLAINTS: 'grievance_complaints', NOTIFICATIONS: 'grievance_notifications' };

function generateComplaintId() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `GRV-${dateStr}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
}

function generateId() { return Date.now().toString(36) + Math.random().toString(36).substring(2); }

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatRelativeTime(date) {
  const diff = Date.now() - new Date(date);
  const mins = Math.floor(diff / 60000), hrs = Math.floor(mins / 60), days = Math.floor(hrs / 24);
  if (days > 0) return `${days}d ago`;
  if (hrs > 0) return `${hrs}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return 'Just now';
}

function calculateSLARemaining(deadline) {
  const diff = new Date(deadline) - Date.now();
  if (diff <= 0) return { expired: true, text: 'SLA Breached', hours: 0 };
  const hrs = Math.floor(diff / 3600000), mins = Math.floor((diff % 3600000) / 60000);
  const text = hrs > 24 ? `${Math.floor(hrs / 24)}d ${hrs % 24}h` : hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return { expired: false, text: text + ' remaining', hours: hrs, isWarning: hrs < 12, isDanger: hrs < 4 };
}

function calculateSLADeadline(categoryId, priority, createdAt) {
  let slaHours = (CATEGORIES[categoryId] || CATEGORIES.OTHER).slaHours;
  if (priority === 'URGENT') slaHours = Math.min(slaHours, 6);
  else if (priority === 'HIGH') slaHours = Math.floor(slaHours * 0.5);
  else if (priority === 'LOW') slaHours = Math.floor(slaHours * 1.5);
  const deadline = new Date(createdAt);
  deadline.setHours(deadline.getHours() + slaHours);
  return deadline.toISOString();
}

function getComplaints() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.COMPLAINTS) || '[]'); }
function saveComplaints(c) { localStorage.setItem(STORAGE_KEYS.COMPLAINTS, JSON.stringify(c)); }
function getComplaintById(id) { return getComplaints().find(c => c.id === id); }

function createComplaint(data) {
  const complaints = getComplaints();
  const complaint = {
    id: generateComplaintId(), ...data, status: STATUS.NEW,
    departmentId: CATEGORY_DEPT_MAP[data.category] || 'MUNICIPAL',
    department: DEPARTMENTS[CATEGORY_DEPT_MAP[data.category]] || DEPARTMENTS.MUNICIPAL,
    assignedOfficer: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    slaDeadline: calculateSLADeadline(data.category, data.priority, new Date().toISOString()),
    escalationLevel: 0, history: [{ id: generateId(), status: STATUS.NEW, timestamp: new Date().toISOString(), note: 'Complaint submitted', actor: 'SYSTEM' }]
  };
  complaints.push(complaint);
  saveComplaints(complaints);
  addNotification({ type: 'success', title: 'Complaint Submitted', message: `ID: ${complaint.id}`, complaintId: complaint.id });
  return complaint;
}

function updateComplaintStatus(id, newStatus, note, actor = 'OFFICIAL') {
  const complaints = getComplaints();
  const c = complaints.find(x => x.id === id);
  if (!c) return null;
  c.status = newStatus; c.updatedAt = new Date().toISOString();
  c.history.push({ id: generateId(), status: newStatus, timestamp: new Date().toISOString(), note: note || `Status: ${newStatus}`, actor });
  saveComplaints(complaints);
  addNotification({ type: 'info', title: 'Status Update', message: `${id}: ${newStatus}`, complaintId: id });
  return c;
}

function assignComplaint(id, officer, note) {
  const complaints = getComplaints();
  const c = complaints.find(x => x.id === id);
  if (!c) return null;
  c.assignedOfficer = officer; c.status = STATUS.ASSIGNED; c.updatedAt = new Date().toISOString();
  c.history.push({ id: generateId(), status: STATUS.ASSIGNED, timestamp: new Date().toISOString(), note: note || `Assigned to ${officer}`, actor: 'ADMIN' });
  saveComplaints(complaints);
  return c;
}

function resolveComplaint(id, resolutionNote) {
  const complaints = getComplaints();
  const c = complaints.find(x => x.id === id);
  if (!c) return null;
  c.status = STATUS.RESOLVED; c.resolvedAt = new Date().toISOString(); c.resolutionNote = resolutionNote; c.updatedAt = new Date().toISOString();
  c.history.push({ id: generateId(), status: STATUS.RESOLVED, timestamp: new Date().toISOString(), note: resolutionNote || 'Resolved', actor: 'OFFICIAL' });
  saveComplaints(complaints);
  addNotification({ type: 'success', title: 'Resolved', message: `${id} resolved`, complaintId: id });
  return c;
}

function closeComplaint(id, feedback) {
  const complaints = getComplaints();
  const c = complaints.find(x => x.id === id);
  if (!c) return null;
  c.status = STATUS.CLOSED; c.closedAt = new Date().toISOString(); c.feedback = feedback; c.updatedAt = new Date().toISOString();
  c.history.push({ id: generateId(), status: STATUS.CLOSED, timestamp: new Date().toISOString(), note: feedback || 'Closed', actor: 'CITIZEN' });
  saveComplaints(complaints);
  return c;
}

function escalateComplaint(id, reason) {
  const complaints = getComplaints();
  const c = complaints.find(x => x.id === id);
  if (!c) return null;
  c.status = STATUS.ESCALATED; c.escalationLevel += 1; c.updatedAt = new Date().toISOString();
  const cat = CATEGORIES[c.category] || CATEGORIES.OTHER;
  const newDeadline = new Date(); newDeadline.setHours(newDeadline.getHours() + Math.floor(cat.slaHours * 0.5));
  c.slaDeadline = newDeadline.toISOString();
  c.history.push({ id: generateId(), status: STATUS.ESCALATED, timestamp: new Date().toISOString(), note: reason || `Escalated L${c.escalationLevel}`, actor: 'SYSTEM' });
  saveComplaints(complaints);
  addNotification({ type: 'warning', title: 'Escalated', message: `${id} escalated`, complaintId: id });
  return c;
}

function getNotifications() { return JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS) || '[]'); }
function saveNotifications(n) { localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(n)); }

function addNotification(data) {
  const notifications = getNotifications();
  notifications.unshift({ id: generateId(), ...data, read: false, createdAt: new Date().toISOString() });
  if (notifications.length > 50) notifications.splice(50);
  saveNotifications(notifications);
}

function getUnreadNotificationCount() { return getNotifications().filter(n => !n.read).length; }
function markNotificationRead(id) {
  const n = getNotifications(); const item = n.find(x => x.id === id);
  if (item) { item.read = true; saveNotifications(n); }
}

function getStatistics() {
  const complaints = getComplaints();
  const resolved = complaints.filter(c => c.status === STATUS.RESOLVED || c.status === STATUS.CLOSED).length;
  const pending = complaints.filter(c => [STATUS.NEW, STATUS.ASSIGNED, STATUS.IN_PROGRESS].includes(c.status)).length;
  const escalated = complaints.filter(c => c.status === STATUS.ESCALATED).length;
  const resolvedList = complaints.filter(c => c.resolvedAt);
  const avgTime = resolvedList.length > 0 ? Math.floor(resolvedList.reduce((s, c) => s + (new Date(c.resolvedAt) - new Date(c.createdAt)), 0) / resolvedList.length / 3600000) : 0;
  return { total: complaints.length, resolved, pending, escalated, avgResolutionTime: avgTime, resolutionRate: complaints.length > 0 ? Math.round((resolved / complaints.length) * 100) : 0 };
}

function showToast(message, type = 'info', duration = 4000) {
  let container = document.querySelector('.toast-container');
  if (!container) { container = document.createElement('div'); container.className = 'toast-container'; document.body.appendChild(container); }
  const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
  const toast = document.createElement('div'); toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span><button onclick="this.parentElement.remove()">×</button>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, duration);
}

function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function isValidPhone(p) { return /^\d{10}$/.test(p.replace(/\D/g, '')); }

function initializeDemoData() {
  if (getComplaints().length > 0) return;
  const demos = [
    { name: 'John Smith', email: 'john@email.com', phone: '9876543210', address: '123 Main St, Ward 5', category: 'ROAD', priority: 'HIGH', subject: 'Large pothole', description: 'Large pothole causing accidents on Main Street.' },
    { name: 'Sarah Johnson', email: 'sarah@email.com', phone: '9876543211', address: '45 Park Ave, Ward 12', category: 'WATER', priority: 'URGENT', subject: 'No water supply', description: 'No water for 3 days in our block.' },
    { name: 'Mike Brown', email: 'mike@email.com', phone: '9876543212', address: '78 Industrial Area', category: 'ELECTRICITY', priority: 'MEDIUM', subject: 'Power outages', description: 'Frequent power outages lasting 2-3 hours.' }
  ];
  demos.forEach(d => createComplaint(d));
  const all = getComplaints();
  if (all.length >= 1) { assignComplaint(all[0].id, 'Officer Rajesh Kumar', 'Assigned for inspection'); updateComplaintStatus(all[0].id, STATUS.IN_PROGRESS, 'Team dispatched'); }
}
