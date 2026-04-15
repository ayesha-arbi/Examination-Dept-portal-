/* ═══════════════════════════════════════════════════════
   ExamPortal — app.js  (v4 — PHP/MySQL backend)
   University Document Request Management System
═══════════════════════════════════════════════════════ */

'use strict';

/* ══════════════════════════════════════════
   API BASE
══════════════════════════════════════════ */

const API = {
  base: '/examportal_backend/api',

  async call(endpoint, params = {}, method = 'GET') {
    try {
      let url  = `${this.base}/${endpoint}`;
      let opts = {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
      };
      if (method === 'GET') {
        const qs = new URLSearchParams(params).toString();
        if (qs) url += (url.includes('?') ? '&' : '?') + qs;
      } else {
        opts.body = JSON.stringify(params);
      }
      const res  = await fetch(url, opts);
      const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response' }));
if (!data.success && res.status === 401 && state.user) {
  // Session expired — redirect to login
  onsole.log('RELOAD TRIGGERED');
}
      return data;
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  get(ep, p)    { return this.call(ep, p, 'GET');    },
  post(ep, p)   { return this.call(ep, p, 'POST');   },
  del(ep, p)    { return this.call(ep, p, 'DELETE'); },
};

/* ══════════════════════════════════════════
   CONSTANTS & DATA MAPS
══════════════════════════════════════════ */

const EXTRA_FEES = { courier: { none: 0, local: 1200, intl: 8000 }, emailPerCopy: 1000 };

function levelLabel(level) {
  if (!level) return '—';
  const l = level.toLowerCase();
  if (l === 'ug') return 'Undergraduate';
  if (l === 'pg') return 'Postgraduate';
  return '—';
}

const DOC_LABELS = {
  degree: 'Degree', dupdegree: 'Duplicate Degree', provisional: 'Provisional Certificate',
  marks: 'Marks Certificate', transcript: 'Transcript', verification: 'Verification of Documents',
  verifyDegree: 'Verification of Degree', verifyProv: 'Verification of Provisional Certificate',
  verifyTrans: 'Verification of Transcript', verifyMarks: 'Verification of Marks Certificate',
  scrutiny: 'Scrutiny of Result', dispatch: 'Dispatch', other: 'Other Certificate', emailcorr: 'Email'
};

const BASE_FEES = {
  degree:      { undergraduate: 3450,  postgraduate: 6000  },
  dupdegree:   { undergraduate: 10350, postgraduate: 13800 },
  provisional: { undergraduate: 4500,  postgraduate: 4500  },
  marks:       { undergraduate: 1750,  postgraduate: 3500  },
  transcript:  { undergraduate: 2000,  postgraduate: 4500  },
  verifyDegree:{ undergraduate: 1750,  postgraduate: 3500  },
  verifyProv:  { undergraduate: 1500,  postgraduate: 3500  },
  verifyTrans: { undergraduate: 1500,  postgraduate: 2500  },
  verifyMarks: { undergraduate: 1000,  postgraduate: 1750  },
  scrutiny:    { undergraduate: 2500,  postgraduate: 4500  },
  dispatch:    { undergraduate: 1250,  postgraduate: 1250  },
  other:       { undergraduate: 2500,  postgraduate: 2500  },
  emailcorr:   { undergraduate: 1000,  postgraduate: 1000  },
};

const URGENT_FEES = {
  postgraduate:  { degree: 12150, dupdegree: 29400, marks: 5250, transcript: 5750 },
  undergraduate: { degree: 6900,  dupdegree: 20700, marks: 3000, transcript: 4500 }
};

const URGENT_ALLOWED = ['degree', 'dupdegree', 'marks', 'transcript'];

const STATUS_BADGE = {
  'Pending':   'badge-pending',
  'Completed': 'badge-approved',
  'Received':  'badge-received',
};

const STATUS_COLORS = {
  'Pending':   '#f59e0b',
  'Completed': '#22c55e',
  'Received':  '#166534',
};

const CHART_COLORS = ['#f5a623', '#00b4d8', '#e94560', '#8b5cf6', '#22c55e', '#f59e0b', '#6366f1'];

/* ══════════════════════════════════════════
   DISCIPLINE LIST
══════════════════════════════════════════ */

const DISCIPLINE_LIST = [
  'Applied Mathematics','Applied Physics','Architecture','Automotive Engineering',
  'Biomedical Engineering','Chemical Engineering','Civil Engineering',
  'Computer & Information Systems Engineering','Computer Science',
  'DCET - Architecture','DCET - Chemical','DCET - Electronics','DCET - Industrial','DCET - Metallurgical',
  'Economics','Electrical Engineering','Electronic Engineering','Electronics','English Linguistics',
  'Environmental Engineering','Food Engineering',
  'GCT-Civil Pass','GCT-Electrical Pass','GCT-Mechanical Pass',
  'GCT-Civil Honors','GCT-Electrical Honors','GCT-Mechanical Honors',
  'IIEE - Industrial Electronics','Industrial & Manufacturing Engineering','Management Sciences',
  'Mechanical Engineering','PAF-AEROSPACE Engg','PAF-AVIONICS Engg',
  'PNEC-MECHANICAL Engg','PNEC-ELECTRICAL Engg',
  'PAF B.Tech Pass – Aero Mechanics','PAF B.Tech Pass – Aero Electronic',
  'PMA-Marine Engg','PMA-Nautical Science','PMA-Ship Management',
  'PCSIR-Mechanical Pass','Software Engineering','Statistics','Textile Engineering',
  'UIT- Electronic','UIT - Computer System','UIT - Telecommunications',
  'UIT - Power','UIT - Computer Science','UIT - Software Engineering'
];

/* ══════════════════════════════════════════
   APP STATE
══════════════════════════════════════════ */

const state = {
  role: '',
  user: '',
  dept: '',
  currentPage: '',
  modalId: null,
  sortField: 'datetime',
  sortDir: -1,
  acIndex: -1,
  // Cached request lists (refreshed per navigation)
  requests: [],
};

let counterActiveTab = 'in';
let deptActiveTab    = 'in';

/* ══════════════════════════════════════════
   LOGIN / LOGOUT
══════════════════════════════════════════ */

document.querySelectorAll('.role-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.role = tab.dataset.role;
    document.getElementById('dept-selector-wrap').style.display =
      (state.role === 'department') ? 'flex' : 'none';
  });
});
state.role = 'data-entry';

document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (document.getElementById('login-screen').style.display !== 'none') { doLogin(); return; }
  }
  if (e.key === 'Escape') { acClose(); closeModal(); }
});

async function doLogin() {
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value.trim();
  const dept     = document.getElementById('login-dept')?.value || '';

  if (!username || !password) { showToast('Enter username and password', 'error'); return; }
  if (state.role === 'department' && !dept) { showToast('Please select your department', 'error'); return; }

  const btn = document.querySelector('.btn-login');
  btn.textContent = 'Signing in…';
  btn.disabled    = true;

  const res = await API.post('auth.php?action=login', { username, password, role: state.role, dept });

  btn.textContent = 'Sign In';
  btn.disabled    = false;

  if (!res.success) { showToast(res.error || 'Login failed', 'error'); return; }

  const u = res.user;
  state.user = u.username;
  state.role = u.role;
  state.dept = u.dept || '';

  document.getElementById('user-avatar').textContent    = u.username[0].toUpperCase();
  document.getElementById('user-name-disp').textContent = u.full_name || u.username;
  document.getElementById('user-role-disp').textContent =
    u.role === 'data-entry' ? 'Counter' :
    u.role === 'department' ? (u.dept || 'Section') : 'Super Admin';

  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display          = 'block';

  setupNavigation();
  initEntryForm();
  updatePreviewStats();
}

async function doLogout() {
  await API.post('auth.php?action=logout', {});
  state.user = ''; state.role = 'data-entry'; state.dept = '';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app').style.display          = 'none';
  ['login-user', 'login-pass', 'login-dept'].forEach(id => { document.getElementById(id).value = ''; });
  document.querySelectorAll('.role-tab').forEach((t, i) => t.classList.toggle('active', i === 0));
  document.getElementById('dept-selector-wrap').style.display = 'none';
  updatePreviewStats();
}

/* Check if already logged in on page load */
(async () => {
  const res = await API.get('auth.php?action=me', {});
  if (res.success && res.user) {
    const u = res.user;
    state.user = u.username;
    state.role = u.role;
    state.dept = u.dept || '';

    document.getElementById('user-avatar').textContent    = u.username[0].toUpperCase();
    document.getElementById('user-name-disp').textContent = u.full_name || u.username;
    document.getElementById('user-role-disp').textContent =
      u.role === 'data-entry' ? 'Counter' :
      u.role === 'department' ? (u.dept || 'Section') : 'Super Admin';

    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').style.display          = 'block';
    setupNavigation();
    initEntryForm();
    updatePreviewStats();
  }
})();

/* ══════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════ */

function setupNavigation() {
  const nav   = document.getElementById('topbar-nav');
  nav.innerHTML = '';
  const items = {
    'data-entry': [
      { label: '📝 New Request', page: 'page-entry' },
      { label: '📋 Records',     page: 'page-counter-records' },
    ],
    'department': [{ label: '📋 Request Queue', page: 'page-dept' }],
    'admin': [
      { label: '📊 Dashboard',    page: 'page-admin-dash'      },
      { label: '📋 All Requests', page: 'page-admin-requests'  },
      { label: '📈 Reports',      page: 'page-admin-reports'   },
    ],
  };
  (items[state.role] || []).forEach(item => {
    const btn   = document.createElement('button');
    btn.className = 'nav-btn';
    btn.textContent = item.label;
    btn.onclick = () => showPage(item.page);
    nav.appendChild(btn);
  });
  const defaultPages = { 'data-entry': 'page-entry', 'department': 'page-dept', 'admin': 'page-admin-dash' };
  showPage(defaultPages[state.role]);
}

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.includes(
      pageId === 'page-entry'           ? 'New Request'  :
      pageId === 'page-counter-records' ? 'Records'       :
      pageId === 'page-dept'            ? 'Request Queue' :
      pageId === 'page-admin-dash'      ? 'Dashboard'     :
      pageId === 'page-admin-requests'  ? 'All Requests'  : 'Reports'
    ));
  });
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
  state.currentPage = pageId;

  if (pageId === 'page-counter-records') {
    counterActiveTab = 'in';
    ['in','out','done'].forEach(t => document.getElementById('ctr-tab-' + t)?.classList.remove('active'));
    document.getElementById('ctr-tab-in')?.classList.add('active');
    loadAndRenderCounterRecords();
  }
  if (pageId === 'page-dept') {
    deptActiveTab = 'in';
    document.getElementById('tab-in')?.classList.add('active');
    document.getElementById('tab-out')?.classList.remove('active');
    loadAndRenderDept();
  }
  if (pageId === 'page-admin-dash')     loadAdminDash();
  if (pageId === 'page-admin-requests') loadAndRenderAdminTable();
  if (pageId === 'page-admin-reports')  loadAndRenderReports();

  setTimeout(injectCalButtons, 60);
}

/* ══════════════════════════════════════════
   PREVIEW STATS (login screen)
══════════════════════════════════════════ */

async function updatePreviewStats() {
  const res = await API.get('requests.php?action=stats', {});
  if (!res.success) return;
  const s = res.stats;
  const setEl = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setEl('prev-total',   s.total);
  setEl('prev-pending', s.pending);
  setEl('prev-urgent',  s.urgent);
}
updatePreviewStats();

/* ══════════════════════════════════════════
   FORM INIT
══════════════════════════════════════════ */

async function initEntryForm() {
  const res = await API.get('requests.php?action=peek_id', {});
  const nxt = res.success ? res.id : '—';
  document.getElementById('f-reqid').value            = nxt;
  document.getElementById('entry-req-id').textContent = nxt;
  document.getElementById('f-operator').value         = state.user;
  document.getElementById('f-copies').value           = '1';
  updateEntryDateTime();
}

function updateEntryDateTime() {
  const now = new Date();
  document.getElementById('f-datetime').value =
    now.toLocaleDateString('en-PK') + ' ' +
    now.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' });
}

/* ══════════════════════════════════════════
   AUTO-FORMATTERS
══════════════════════════════════════════ */

function fmtCnic(el) {
  let v = el.value.replace(/\D/g, '');
  if (v.length > 5)  v = v.slice(0, 5)  + '-' + v.slice(5);
  if (v.length > 13) v = v.slice(0, 13) + '-' + v.slice(13);
  el.value = v.slice(0, 15);
}

function fmtPhone(el) {
  let v = el.value.replace(/\D/g, '');
  if (v.length > 4) v = v.slice(0, 4) + '-' + v.slice(4);
  el.value = v.slice(0, 12);
}

/* ══════════════════════════════════════════
   AUTOCOMPLETE ENGINE
══════════════════════════════════════════ */

function escapeReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function acFilter() {
  const input = document.getElementById('f-discipline');
  const dropdown = document.getElementById('ac-dropdown');
  const q = input.value.trim().toLowerCase();
  state.acIndex = -1;
  const hits = q.length === 0 ? DISCIPLINE_LIST : DISCIPLINE_LIST.filter(d => d.toLowerCase().includes(q));
  if (!hits.length) { dropdown.innerHTML = '<div class="ac-no-result">No matching disciplines found</div>'; dropdown.classList.add('open'); return; }
  const re = q ? new RegExp(`(${escapeReg(q)})`, 'gi') : null;
  dropdown.innerHTML = hits.map(d => {
    const label = re ? d.replace(re, '<mark>$1</mark>') : d;
    return `<div class="ac-item" data-value="${d.replace(/"/g,'&quot;')}" onmousedown="acSelect(this.dataset.value)">${label}</div>`;
  }).join('');
  dropdown.classList.add('open');
}

function acSelect(value) { document.getElementById('f-discipline').value = value; document.getElementById('f-discipline').classList.remove('error'); acClose(); }
function acClose() { const d = document.getElementById('ac-dropdown'); if (d) { d.classList.remove('open'); d.innerHTML = ''; } state.acIndex = -1; }
function acBlur() { setTimeout(() => acClose(), 180); }

function acKeyNav(e) {
  const dropdown = document.getElementById('ac-dropdown');
  const items = dropdown.querySelectorAll('.ac-item');
  if (!dropdown.classList.contains('open') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { acFilter(); return; }
  if (e.key === 'ArrowDown') { e.preventDefault(); state.acIndex = Math.min(state.acIndex + 1, items.length - 1); acHighlight(items); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); state.acIndex = Math.max(state.acIndex - 1, -1); acHighlight(items); }
  else if (e.key === 'Enter') { e.preventDefault(); if (state.acIndex >= 0 && items[state.acIndex]) acSelect(items[state.acIndex].dataset.value); else acClose(); }
  else if (e.key === 'Tab') { if (state.acIndex >= 0 && items[state.acIndex]) { e.preventDefault(); acSelect(items[state.acIndex].dataset.value); } else acClose(); }
}

function acHighlight(items) {
  items.forEach((item, i) => { item.classList.toggle('ac-active', i === state.acIndex); if (i === state.acIndex) item.scrollIntoView({ block: 'nearest' }); });
}

document.addEventListener('click', e => {
  const wrap = document.getElementById('discipline-wrap');
  if (wrap && !wrap.contains(e.target)) acClose();
});

/* ══════════════════════════════════════════
   FEE LOGIC (client-side, mirrors PHP)
══════════════════════════════════════════ */

function updateDeliveryOptions(docKey) {
  const deliverySelect = document.getElementById('f-delivery');
  const urgentOption   = deliverySelect.querySelector('option[value="urgent"]');
  if (URGENT_ALLOWED.includes(docKey)) { if (urgentOption) urgentOption.disabled = false; }
  else { if (urgentOption) urgentOption.disabled = true; deliverySelect.value = 'normal'; }
  calcFee();
}

function onDocChange() {
  const docKey     = document.getElementById('f-doctype').value;
  const verWrap    = document.getElementById('verification-sub-wrap');
  const courier    = document.getElementById('f-courier');
  const intlWrap   = document.getElementById('intl-courier-wrap');
  const noneOpt    = courier.querySelector('option[value="none"]');

  if (docKey === 'verification') { verWrap.style.display = 'block'; }
  else {
    verWrap.style.display = 'none';
    document.querySelectorAll('.verify-check').forEach(cb => { cb.checked = false; });
    document.querySelectorAll('.verify-table').forEach(t  => { t.style.display = 'none'; });
    document.querySelectorAll('.verify-count').forEach(inp => { inp.value = 1; });
  }

  courier.disabled = false; courier.value = 'none';
  if (noneOpt) noneOpt.disabled = false;
  if (docKey === 'dispatch')  { courier.value = 'local'; if (noneOpt) noneOpt.disabled = true; }
  if (docKey === 'emailcorr') { courier.value = 'none'; courier.disabled = true; }
  if (intlWrap) intlWrap.style.display = 'none';
  document.getElementById('f-intl-count').value = 1;
  updateDeliveryOptions(docKey);
  calcFee();
}

function onCourierChange() {
  const courier  = document.getElementById('f-courier').value;
  const intlWrap = document.getElementById('intl-courier-wrap');
  if (courier === 'intl') { if (intlWrap) intlWrap.style.display = 'block'; }
  else { if (intlWrap) intlWrap.style.display = 'none'; document.getElementById('f-intl-count').value = 1; }
  calcFee();
}

function changeIntlCount(delta) {
  const input = document.getElementById('f-intl-count');
  let value   = parseInt(input.value) || 1;
  value = Math.max(1, value + delta);
  input.value = value;
  calcFee();
}

function calcFee() {
  const mainDocKey = document.getElementById('f-doctype').value;
  const delivery   = document.getElementById('f-delivery').value;
  const copies     = Math.max(1, parseInt(document.getElementById('f-copies')?.value) || 1);
  const level      = document.getElementById('f-level')?.value || '';
  const courier    = document.getElementById('f-courier')?.value || 'none';
  const emailCount = Math.max(0, parseInt(document.getElementById('f-email-copies')?.value) || 0);
  const badge      = document.getElementById('delivery-badge');
  const breakdown  = document.getElementById('fee-breakdown');
  const copiesTag  = document.getElementById('copies-tag');

  let total = 0;
  let breakdownParts = [];
  const levelKey = level === 'ug' ? 'undergraduate' : 'postgraduate';

  const NAME_MAP = { verifyDegree:'Degree Verification', verifyProv:'Provisional Verification', verifyMarks:'Marks Certificate Verification', verifyTrans:'Transcript Verification' };

  if (mainDocKey === 'verification') {
    document.querySelectorAll('.verify-check:checked').forEach(check => {
      const docKey   = check.value;
      let perCopy    = (BASE_FEES[docKey]?.[levelKey]) || 0;
      if (delivery === 'urgent' && URGENT_ALLOWED.includes(docKey)) perCopy = URGENT_FEES[levelKey]?.[docKey] || perCopy;
      let docQty = 0;
      document.querySelectorAll(`.verify-count[data-doc="${docKey}"]`).forEach(inp => { docQty += Math.max(0, parseInt(inp.value) || 0); });
      if (docQty > 0) { total += perCopy * docQty; breakdownParts.push(`${NAME_MAP[docKey]}: Rs.${perCopy.toLocaleString()} × ${docQty}`); }
    });
    if (delivery) { badge.textContent = delivery.toUpperCase(); badge.className = `delivery-badge ${delivery}`; badge.style.display = 'inline-block'; }
  } else {
    let perCopy = BASE_FEES[mainDocKey]?.[levelKey] || 0;
    if (delivery === 'urgent' && URGENT_ALLOWED.includes(mainDocKey)) perCopy = URGENT_FEES[levelKey]?.[mainDocKey] || perCopy;
    total += perCopy * copies;
    if (perCopy > 0) breakdownParts.push(`Base: Rs.${perCopy.toLocaleString()} × ${copies}`);
    if (delivery) { badge.textContent = delivery.toUpperCase(); badge.className = `delivery-badge ${delivery}`; badge.style.display = 'inline-block'; }
    else badge.style.display = 'none';
  }

  let courierFee = EXTRA_FEES.courier[courier] || 0;
  if (courier === 'intl') {
    const intlCount = Math.max(1, parseInt(document.getElementById('f-intl-count')?.value) || 1);
    courierFee *= intlCount;
    breakdownParts.push(`Intl Courier (${intlCount}): Rs.${courierFee.toLocaleString()}`);
  } else if (courierFee > 0) breakdownParts.push(`Courier: Rs.${courierFee.toLocaleString()}`);
  total += courierFee;

  if (emailCount > 0) {
    const emailFee = emailCount * EXTRA_FEES.emailPerCopy;
    total += emailFee;
    breakdownParts.push(`Email (${emailCount}): Rs.${emailFee.toLocaleString()}`);
  }

  breakdown.textContent = breakdownParts.length ? breakdownParts.join(' + ') : 'Select document type and delivery type';
  document.getElementById('fee-amount').textContent = total.toLocaleString();

  if (copies > 1 && delivery) { copiesTag.textContent = `× ${copies} copies`; copiesTag.style.display = 'inline-block'; }
  else copiesTag.style.display = 'none';

  return total;
}

/* ══════════════════════════════════════════
   FORM RESET
══════════════════════════════════════════ */

async function resetEntryForm() {
  ['f-name','f-roll','f-cnic','f-email','f-phone','f-discipline'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  ['f-dept','f-doctype','f-delivery','f-level','f-courier'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const emailEl = document.getElementById('f-email-copies'); if (emailEl) emailEl.value = '0';
  document.getElementById('f-copies').value = '1';
  document.getElementById('fee-amount').textContent  = '0';
  document.getElementById('fee-breakdown').textContent = 'Select document type and delivery type';
  document.getElementById('delivery-badge').style.display = 'none';
  document.getElementById('copies-tag').style.display     = 'none';
  document.querySelectorAll('.verify-check').forEach(cb => { cb.checked = false; });
  document.querySelectorAll('.verify-table').forEach(t  => { t.style.display = 'none'; });
  document.querySelectorAll('.verify-count').forEach(inp => { inp.value = 1; });
  const verWrap  = document.getElementById('verification-sub-wrap'); if (verWrap)  verWrap.style.display  = 'none';
  const intlWrap = document.getElementById('intl-courier-wrap');     if (intlWrap) intlWrap.style.display = 'none';
  document.querySelectorAll('.field-input.error,.field-select.error').forEach(el => el.classList.remove('error'));
  acClose();
  await initEntryForm();
}

/* ══════════════════════════════════════════
   FORM SUBMIT
══════════════════════════════════════════ */

async function submitRequest() {
  const errors = [];
  const name       = document.getElementById('f-name').value.trim();
  const roll       = document.getElementById('f-roll').value.trim();
  const dept       = document.getElementById('f-dept').value;
  const discipline = document.getElementById('f-discipline').value.trim();
  const cnic       = document.getElementById('f-cnic').value.trim();
  const email      = document.getElementById('f-email').value.trim();
  const phone      = document.getElementById('f-phone').value.trim();
  const docKey     = document.getElementById('f-doctype').value;
  const delivery   = document.getElementById('f-delivery').value;
  const copies     = Math.max(1, parseInt(document.getElementById('f-copies')?.value) || 1);
  const level      = document.getElementById('f-level')?.value || '';
  const courier    = document.getElementById('f-courier')?.value || 'none';
  const emailCount = Math.max(0, parseInt(document.getElementById('f-email-copies')?.value) || 0);

  if (docKey === 'verification' && !document.querySelectorAll('.verify-check:checked').length)
    errors.push('At least one Verification Document');

  const mark = (id, bad) => document.getElementById(id)?.classList.toggle('error', bad);
  mark('f-name',      !name);      if (!name)                                  errors.push('Full Name');
  mark('f-roll',      !roll);      if (!roll)                                  errors.push('Roll Number');
  mark('f-dept',      !dept);      if (!dept)                                  errors.push('Section');
  mark('f-discipline',!discipline);if (!discipline)                            errors.push('Discipline');
  mark('f-cnic',      cnic.length < 15); if (cnic.length < 15)                 errors.push('Valid CNIC');
  mark('f-email',     !email.includes('@')); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Valid Email');
  mark('f-phone',     phone.length < 11); if (phone.length < 11)               errors.push('Valid Phone');
  mark('f-doctype',   !docKey);    if (!docKey)                                errors.push('Document Type');
  mark('f-delivery',  !delivery);  if (!delivery)                              errors.push('Delivery Type');
  mark('f-level',     !level);     if (!level)                                 errors.push('Programme Level');

  if (errors.length) { showToast('Required: ' + errors.join(', '), 'error'); return; }

  // Build verification details
  let verificationDetails = [];
  if (docKey === 'verification') {
    const verifyNames = { verifyDegree:'Degree', verifyProv:'Provisional', verifyMarks:'Marks Certificate', verifyTrans:'Transcript' };
    document.querySelectorAll('.verify-check:checked').forEach(cb => {
      const key        = cb.value;
      const origInput  = document.querySelector(`.verify-count[data-doc="${key}"][data-type="original"]`);
      const photoInput = document.querySelector(`.verify-count[data-doc="${key}"][data-type="photocopy"]`);
      const orig       = parseInt(origInput?.value)  || 0;
      const photo      = parseInt(photoInput?.value) || 0;
      if (orig > 0 || photo > 0) verificationDetails.push({ key, name: verifyNames[key], original: orig, photocopy: photo });
    });
  }

  // Compute total copies for verification
  const totalVerifyCopies = verificationDetails.length
    ? verificationDetails.reduce((s, d) => s + d.original + d.photocopy, 0)
    : copies;

  const fee = calcFee();

  const btn = document.querySelector('[onclick="submitRequest()"]');
  const origText = btn?.innerHTML;
  if (btn) { btn.innerHTML = '⏳ Submitting…'; btn.disabled = true; }

  const res = await API.post('requests.php?action=create', {
    name, roll, dept, discipline, cnic, email, phone,
    docKey, docLabel: DOC_LABELS[docKey] || docKey,
    verificationDetails,
    delivery, copies: docKey === 'verification' ? totalVerifyCopies : copies,
    level, courier, emailCopies: emailCount, fee,
  });

  if (btn) { btn.innerHTML = origText; btn.disabled = false; }

  if (!res.success) { showToast(res.error || 'Submission failed', 'error'); return; }

  showToast(`✓ ${res.id} submitted — Routed to ${dept}`);
  await resetEntryForm();
  updatePreviewStats();
}

/* ══════════════════════════════════════════
   COPIES DISPLAY HELPER
══════════════════════════════════════════ */

function docCopiesDisplay(r) {
  if (r.docKey === 'verification' && r.verificationDetails?.length) {
    const rows = r.verificationDetails.map(d => {
      const parts = [];
      if (d.original  > 0) parts.push(`${d.original} Orig`);
      if (d.photocopy > 0) parts.push(`${d.photocopy} Photo`);
      return `<div class="vd-pill"><span class="vd-name">${d.name}</span><span class="vd-counts">${parts.join(' · ')}</span></div>`;
    });
    return `<div class="vd-cell">${rows.join('')}</div>`;
  }
  return `<span class="badge-copies">×${r.copies || 1}</span>`;
}

/* ══════════════════════════════════════════
   VERIFICATION HELPERS
══════════════════════════════════════════ */

function toggleVerify(checkbox) {
  const doc   = checkbox.value;
  const table = document.querySelector(`.verify-table[data-doc="${doc}"]`);
  if (checkbox.checked) {
    if (table) {
      table.style.display = 'table';
      if (doc === 'verifyDegree' || doc === 'verifyProv') {
        const orig = table.querySelector('.verify-count[data-type="original"]');
        if (orig) { orig.max = 1; orig.value = 1; }
      }
    }
  } else {
    if (table) { table.style.display = 'none'; table.querySelectorAll('.verify-count').forEach(i => { i.value = 1; }); }
  }
  calcFee();
}

function changeVerifyCount(doc, type, change) {
  const input  = document.querySelector(`.verify-count[data-doc="${doc}"][data-type="${type}"]`);
  if (!input) return;
  const maxVal = (type === 'original' && (doc === 'verifyDegree' || doc === 'verifyProv')) ? 1 : 99;
  input.value  = Math.min(maxVal, Math.max(0, (parseInt(input.value) || 0) + change));
  calcFee();
}

/* ══════════════════════════════════════════
   COUNTER RECORDS PAGE
══════════════════════════════════════════ */

function switchCounterTab(tab) {
  counterActiveTab = tab;
  ['in','out','done'].forEach(t => document.getElementById('ctr-tab-' + t)?.classList.toggle('active', t === tab));
  loadAndRenderCounterRecords();
}

async function loadAndRenderCounterRecords() {
  const tbody  = document.getElementById('counter-records-body');
  if (tbody) tbody.innerHTML = `<tr><td colspan="13" class="empty-row" style="color:var(--muted)">Loading…</td></tr>`;

  const params = buildCounterQueryParams();
  const res    = await API.get('requests.php?action=list', params);
  if (!res.success) { showToast(res.error || 'Failed to load', 'error'); return; }

  state.requests = res.requests;
  renderCounterStats(res);
  updateCounterTabCounts(res);
  renderCounterRecordsTable(res.requests);
}

function buildCounterQueryParams() {
  return {
    tab:      counterActiveTab,
    search:   document.getElementById('cr-search')?.value || '',
    delivery: document.getElementById('cr-filter-delivery')?.value || '',
    doc_key:  document.getElementById('cr-filter-doc')?.value || '',
    section:  document.getElementById('cr-filter-section')?.value || '',
    ...buildCalParams('counter'),
  };
}

function renderCounterStats(res) {
  // Fetch global stats for the stat row
  API.get('requests.php?action=stats', {}).then(r => {
    if (!r.success) return;
    const s = r.stats;
    document.getElementById('cr-total').textContent     = s.total;
    document.getElementById('cr-pending').textContent   = s.pending;
    document.getElementById('cr-completed').textContent = s.completed;
    document.getElementById('cr-received').textContent  = s.received;
  });
}

function updateCounterTabCounts() {
  // We need counts for each tab independently — do 3 quick parallel calls
  const base = { search:'', delivery:'', doc_key:'', section:'' };
  Promise.all([
    API.get('requests.php?action=list', {...base, tab:'in',   limit:1}),
    API.get('requests.php?action=list', {...base, tab:'out',  limit:1}),
    API.get('requests.php?action=list', {...base, tab:'done', limit:1}),
  ]).then(([inR, outR, doneR]) => {
    document.getElementById('ctr-in-count').textContent   = inR.total   ?? 0;
    document.getElementById('ctr-out-count').textContent  = outR.total  ?? 0;
    document.getElementById('ctr-done-count').textContent = doneR.total ?? 0;
  });
}

function renderCounterRecordsTable(rows) {
  const tbody   = document.getElementById('counter-records-body');
  const countEl = document.getElementById('cr-filter-count');
  const routedTh = document.getElementById('counter-routed-th');
  if (!tbody) return;

  if (routedTh) routedTh.textContent = counterActiveTab === 'in' ? 'Routed From' : 'Routed To';
  countEl.textContent = (rows?.length ?? 0) + ' record' + ((rows?.length ?? 0) !== 1 ? 's' : '');

  if (!rows?.length) { tbody.innerHTML = `<tr><td colspan="13" class="empty-row">No records match your filters</td></tr>`; return; }

  if (counterActiveTab === 'done') {
    tbody.innerHTML = rows.map(r => `
    <tr class="${r.status === 'Received' ? 'row-received' : ''}">
      <td><strong class="req-id-cell">${r.id}</strong></td>
      <td><div style="font-weight:600">${r.name}</div><div style="font-size:0.74rem;color:var(--muted)">${r.email}</div></td>
      <td>${r.roll}</td>
      <td style="font-size:0.81rem;color:var(--mid)">${r.discipline}</td>
      <td>${r.docLabel}</td>
      <td>${levelLabel(r.level)}</td>
      <td>${docCopiesDisplay(r)}</td>
      <td><span class="badge badge-${r.delivery === 'Urgent' ? 'urgent' : 'normal'}">${r.delivery}</span></td>
      <td><strong>Rs. ${(r.fee||0).toLocaleString()}</strong></td>
      <td style="color:var(--teal);font-size:0.81rem;font-weight:600">${r.routedTo||'—'}</td>
      <td style="font-size:0.78rem;color:var(--muted)">${r.datetime||'—'}</td>
      <td><span class="badge ${r.status==='Received'?'badge-received':'badge-approved'}">${r.status}</span></td>
      <td>
        <div class="action-row">
          <button class="btn-sm-received ${r.status==='Received'?'is-received':''}" onclick="saveCounterReceived('${r.id}',this)">✓ Received</button>
          <button class="btn-sm-view" onclick="openModal('${r.id}')">View</button>
        </div>
      </td>
    </tr>`).join('');
    return;
  }

  tbody.innerHTML = rows.map(r => {
    let routedFromLabel = r.routedTo || '—';
    if (counterActiveTab === 'in' && r.transferLog?.length > 0) {
      const last = r.transferLog[r.transferLog.length - 1];
      routedFromLabel = last.from || r.routedTo || '—';
    }
    return `
    <tr>
      <td><strong class="req-id-cell">${r.id}</strong></td>
      <td><div style="font-weight:600">${r.name}</div><div style="font-size:0.74rem;color:var(--muted)">${r.email}</div></td>
      <td>${r.roll}</td>
      <td style="font-size:0.81rem;color:var(--mid)">${r.discipline}</td>
      <td>${r.docLabel}</td>
      <td>${levelLabel(r.level)}</td>
      <td>${docCopiesDisplay(r)}</td>
      <td><span class="badge badge-${r.delivery==='Urgent'?'urgent':'normal'}">${r.delivery}</span></td>
      <td><strong>Rs. ${(r.fee||0).toLocaleString()}</strong></td>
      <td style="color:var(--teal);font-size:0.81rem;font-weight:600">${routedFromLabel}</td>
      <td style="font-size:0.78rem;color:var(--muted)">${r.datetime||'—'}</td>
      <td><span class="badge ${STATUS_BADGE[r.status]||'badge-pending'}">${r.status}</span></td>
      <td>
        <div class="action-row">
          <select class="status-dropdown" data-status="${r.status}" onchange="saveCounterStatus('${r.id}',this.value)">
            <option value="Pending"   ${r.status!=='Completed'?'selected':''}>Pending</option>
            <option value="Completed" ${r.status==='Completed'?'selected':''}>Completed</option>
          </select>
        </div>
      </td>
    </tr>`;
  }).join('');
}

async function saveCounterStatus(id, newStatus) {
  const res = await API.post('requests.php?action=update_status', { id, status: newStatus });
  if (!res.success) { showToast(res.error || 'Update failed', 'error'); return; }
  showToast(`✓ ${id} → "${newStatus}"`);
  loadAndRenderCounterRecords();
  updatePreviewStats();
}

async function saveCounterReceived(id, btn) {
  const current = btn.classList.contains('is-received') ? 'Received' : 'Completed';
  const next    = current === 'Received' ? 'Completed' : 'Received';
  const res     = await API.post('requests.php?action=update_status', { id, status: next });
  if (!res.success) { showToast(res.error || 'Update failed', 'error'); return; }
  showToast(`✓ ${id} → "${next}"`);
  loadAndRenderCounterRecords();
}

async function exportCounterCSV() {
  const params = buildCounterQueryParams();
  window.location.href = `api/requests.php?action=export&${new URLSearchParams(params)}`;
}

/* ══════════════════════════════════════════
   DEPARTMENT QUEUE
══════════════════════════════════════════ */

function switchDeptTab(tab) {
  deptActiveTab = tab;
  ['in','out','done'].forEach(t => document.getElementById('tab-' + t).classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  loadAndRenderDept();
}

async function loadAndRenderDept() {
  const tbody = document.getElementById('dept-tbody');
  if (tbody) tbody.innerHTML = `<tr><td colspan="12" class="empty-row" style="color:var(--muted)">Loading…</td></tr>`;

  const params = {
    tab:      deptActiveTab,
    search:   document.getElementById('dept-search')?.value || '',
    delivery: document.getElementById('dept-filter-delivery')?.value || '',
    doc_key:  document.getElementById('dept-filter-doc')?.value || '',
    ...buildCalParams('dept'),
  };

  const res = await API.get('requests.php?action=list', params);
  if (!res.success) { showToast(res.error || 'Failed to load', 'error'); return; }

  renderDeptStats(res);
  updateDeptTabCounts();
  renderDeptTable(res.requests);
}

function renderDeptStats() {
  API.get('requests.php?action=stats', {}).then(r => {
    if (!r.success) return;
    const s = r.stats;
    document.getElementById('ds-total').textContent     = s.total;
    document.getElementById('ds-pending').textContent   = s.pending;
    document.getElementById('ds-completed').textContent = s.completed;
    document.getElementById('ds-received').textContent  = s.received;
  });
  const sub = document.getElementById('dept-page-sub');
  if (sub) sub.textContent = `Requests assigned to: ${state.dept}`;
}

function updateDeptTabCounts() {
  Promise.all([
    API.get('requests.php?action=list', { tab:'in',   limit:1 }),
    API.get('requests.php?action=list', { tab:'out',  limit:1 }),
    API.get('requests.php?action=list', { tab:'done', limit:1 }),
  ]).then(([inR, outR, doneR]) => {
    document.getElementById('tab-in-count').textContent   = inR.total   ?? 0;
    document.getElementById('tab-out-count').textContent  = outR.total  ?? 0;
    const doneEl = document.getElementById('tab-done-count');
    if (doneEl) doneEl.textContent = doneR.total ?? 0;
  });
}

function renderDeptTable(rows) {
  const tbody   = document.getElementById('dept-tbody');
  const countEl = document.getElementById('dept-filter-count');
  countEl.textContent = (rows?.length ?? 0) + ' record' + ((rows?.length ?? 0) !== 1 ? 's' : '');

  if (!rows?.length) { tbody.innerHTML = '<tr><td colspan="12" class="empty-row">No requests match</td></tr>'; return; }

  if (deptActiveTab === 'done') {
    tbody.innerHTML = rows.map(r => `
    <tr class="${r.status==='Received'?'row-received':''}">
      <td><strong class="req-id-cell">${r.id}</strong></td>
      <td><div style="font-weight:600">${r.name}</div><div style="font-size:0.75rem;color:var(--muted)">${r.email}</div></td>
      <td>${r.roll}</td>
      <td style="font-size:0.81rem;color:var(--mid)">${r.discipline||'—'}</td>
      <td>${r.docLabel}</td><td>${levelLabel(r.level)}</td>
      <td>${docCopiesDisplay(r)}</td>
      <td><span class="badge badge-${r.delivery==='Urgent'?'urgent':'normal'}">${r.delivery}</span></td>
      <td><strong>Rs. ${r.fee.toLocaleString()}</strong></td>
      <td style="font-size:0.79rem;color:var(--muted)">${r.datetime}</td>
      <td><span class="badge ${r.status==='Received'?'badge-received':'badge-approved'}">${r.status}</span></td>
      <td>
        <div class="action-row">
          <button class="btn-sm-received ${r.status==='Received'?'is-received':''}" onclick="saveDeptReceived('${r.id}',this)">✓ Received</button>
          <button class="btn-sm-view" onclick="openModal('${r.id}')">View</button>
        </div>
      </td>
    </tr>`).join('');
    return;
  }

  if (deptActiveTab === 'out') {
    tbody.innerHTML = rows.map(r => {
      const last = (r.transferLog||[]).slice(-1)[0];
      return `
      <tr>
        <td><strong class="req-id-cell">${r.id}</strong></td>
        <td><div style="font-weight:600">${r.name}</div><div style="font-size:0.75rem;color:var(--muted)">${r.email}</div></td>
        <td>${r.roll}</td>
        <td style="font-size:0.81rem;color:var(--mid)">${r.discipline||'—'}</td>
        <td>${r.docLabel}</td><td>${levelLabel(r.level)}</td>
        <td>${docCopiesDisplay(r)}</td>
        <td><span class="badge badge-${r.delivery==='Urgent'?'urgent':'normal'}">${r.delivery}</span></td>
        <td><strong>Rs. ${r.fee.toLocaleString()}</strong></td>
        <td style="font-size:0.79rem;color:var(--muted)">${r.datetime}</td>
        <td><span style="font-size:0.78rem;color:var(--teal);font-weight:600">→ ${last?.to||r.currentHolder}</span><div style="font-size:0.72rem;color:var(--muted)">${last?.at||''}</div></td>
        <td><button class="btn-sm-view" onclick="openModal('${r.id}')">View</button></td>
      </tr>`;
    }).join('');
    return;
  }

  tbody.innerHTML = rows.map(r => `
    <tr class="${r.status==='Received'?'row-received':''}">
      <td><strong class="req-id-cell">${r.id}</strong></td>
      <td><div style="font-weight:600">${r.name}</div><div style="font-size:0.75rem;color:var(--muted)">${r.email}</div></td>
      <td>${r.roll}</td>
      <td style="font-size:0.81rem;color:var(--mid)">${r.discipline||'—'}</td>
      <td>${r.docLabel}</td><td>${levelLabel(r.level)}</td>
      <td>${docCopiesDisplay(r)}</td>
      <td><span class="badge badge-${r.delivery==='Urgent'?'urgent':'normal'}">${r.delivery}</span></td>
      <td><strong>Rs. ${r.fee.toLocaleString()}</strong></td>
      <td style="font-size:0.79rem;color:var(--muted)">${r.datetime}</td>
      <td><span class="badge ${STATUS_BADGE[r.status]||'badge-pending'}">${r.status}</span></td>
      <td>
        <div class="action-row">
          <select class="status-dropdown" data-status="${r.status}" onchange="saveDeptStatus('${r.id}',this.value)">
            <option value="Pending"   ${r.status!=='Completed'?'selected':''}>Pending</option>
            <option value="Completed" ${r.status==='Completed'?'selected':''}>Completed</option>
          </select>
          <button class="btn-sm-transfer" onclick="openTransferModal('${r.id}')">↗ Transfer</button>
          <button class="btn-sm-view" onclick="openModal('${r.id}')">View</button>
        </div>
      </td>
    </tr>`).join('');
}

async function saveDeptStatus(id, newStatus) {
  const res = await API.post('requests.php?action=update_status', { id, status: newStatus });
  if (!res.success) { showToast(res.error || 'Update failed', 'error'); return; }
  showToast(`✓ ${id} → "${newStatus}"`);
  loadAndRenderDept();
  updatePreviewStats();
}

async function saveDeptReceived(id, btn) {
  const current = btn.classList.contains('is-received') ? 'Received' : 'Completed';
  const next    = current === 'Received' ? 'Completed' : 'Received';
  const res     = await API.post('requests.php?action=update_status', { id, status: next });
  if (!res.success) { showToast(res.error || 'Update failed', 'error'); return; }
  showToast(`✓ ${id} → "${next}"`);
  loadAndRenderDept();
}

/* ── Transfer Modal ── */

function openTransferModal(id) {
  const req = state.requests.find(r => r.id === id) || { id };
  document.getElementById('transfer-modal-req-id').textContent = id;
  document.getElementById('transfer-dest').value  = '';
  document.getElementById('transfer-note').value  = '';
  document.getElementById('transfer-modal-overlay').classList.add('open');
  window._transferId = id;
}

function closeTransferModal() {
  document.getElementById('transfer-modal-overlay').classList.remove('open');
  window._transferId = null;
}

async function confirmTransfer() {
  const id   = window._transferId;
  const dest = document.getElementById('transfer-dest').value;
  const note = document.getElementById('transfer-note').value.trim();
  if (!dest) { showToast('Please select a destination', 'error'); return; }

  const res = await API.post('requests.php?action=transfer', { id, dest, note });
  if (!res.success) { showToast(res.error || 'Transfer failed', 'error'); return; }

  closeTransferModal();
  showToast(`✓ ${id} transferred to ${dest}`);
  loadAndRenderDept();
  updatePreviewStats();
}

document.getElementById('transfer-modal-overlay').addEventListener('click', function(e) { if (e.target === this) closeTransferModal(); });

/* ══════════════════════════════════════════
   ADMIN DASHBOARD
══════════════════════════════════════════ */

async function loadAdminDash() {
  const [statsRes, recentRes] = await Promise.all([
    API.get('requests.php?action=stats',   {}),
    API.get('requests.php?action=list',    { limit: 10, offset: 0 }),
  ]);
  if (statsRes.success)  renderAdminKPI(statsRes.stats);
  if (recentRes.success) renderAdminRecent(recentRes.requests);

  const chartsRes = await API.get('requests.php?action=reports', {});
  if (chartsRes.success) renderAdminCharts(chartsRes);
}

function renderAdminKPI(s) {
  document.getElementById('admin-kpi').innerHTML = `
    <div class="kpi-card"><div class="kpi-val">${s.total}</div><div class="kpi-lbl">Total Requests</div>
      <div class="kpi-icon"><svg viewBox="0 0 24 24"><path d="M20 6h-4V4c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z"/></svg></div>
    </div>
    <div class="kpi-card top-teal"><div class="kpi-val" style="color:#c2410c">${s.pending}</div><div class="kpi-lbl">Pending</div></div>
    <div class="kpi-card top-green"><div class="kpi-val" style="color:#22c55e">${s.completed}</div><div class="kpi-lbl">Completed</div></div>
    <div class="kpi-card top-purple"><div class="kpi-val" style="color:#166534">${s.received}</div><div class="kpi-lbl">Received</div></div>
    <div class="kpi-card"><div class="kpi-val" style="font-size:1.3rem">Rs.${Number(s.revenue||0).toLocaleString()}</div><div class="kpi-lbl">Total Fee</div></div>`;
}

function buildBarChart(data, colors) {
  const maxVal  = Math.max(...data.map(d => d.cnt), 1);
  if (!data.length) return '<div style="color:var(--muted);font-size:0.84rem">No data yet</div>';
  return `<div class="bar-chart">${data.map((d, i) => `
    <div class="bar-row">
      <div class="bar-lbl" title="${d.label}">${d.label}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${(d.cnt/maxVal*100).toFixed(1)}%;background:${colors[i%colors.length]}"></div></div>
      <div class="bar-num">${d.cnt}</div>
    </div>`).join('')}</div>`;
}

function buildStatusChart(data, total) {
  if (!data.length) return '<div style="color:var(--muted);font-size:0.84rem">No data yet</div>';
  return `<div class="donut-list">${data.map(d => `
    <div class="donut-row">
      <div class="dot-circle" style="background:${STATUS_COLORS[d.label]||'#888'}"></div>
      <div class="donut-label">${d.label}</div>
      <div class="donut-bar"><div class="donut-fill" style="width:${(d.cnt/(total||1)*100).toFixed(1)}%;background:${STATUS_COLORS[d.label]||'#888'}"></div></div>
      <div class="donut-count">${d.cnt}</div>
    </div>`).join('')}</div>`;
}

function renderAdminCharts(data) {
  const total = data.byStatus.reduce((s,d) => s+d.cnt, 0);
  document.getElementById('admin-charts').innerHTML = `
    <div class="chart-card"><div class="chart-title">By Document Type <span class="chart-sub">${total} total</span></div>${buildBarChart(data.byDoc,CHART_COLORS)}</div>
    <div class="chart-card"><div class="chart-title">By Section</div>${buildBarChart(data.byDept,['#00b4d8','#f5a623','#e94560'])}</div>
    <div class="chart-card"><div class="chart-title">By Status</div>${buildStatusChart(data.byStatus,total)}</div>`;
}

function renderAdminRecent(rows) {
  const tbody = document.getElementById('admin-recent-tbody');
  if (!tbody) return;
  tbody.innerHTML = (rows||[]).map(r => `
    <tr>
      <td><strong class="req-id-cell">${r.id}</strong></td>
      <td>${r.name}</td>
      <td style="font-size:0.81rem;color:var(--mid)">${r.discipline||'—'}</td>
      <td>${r.docLabel}</td><td>${levelLabel(r.level)}</td>
      <td>${docCopiesDisplay(r)}</td>
      <td style="color:var(--teal);font-size:0.81rem;font-weight:600">${r.routedTo}</td>
      <td><span class="badge badge-${r.delivery==='Urgent'?'urgent':'normal'}">${r.delivery}</span></td>
      <td><strong>Rs. ${r.fee.toLocaleString()}</strong></td>
      <td><span class="badge ${STATUS_BADGE[r.status]||'badge-pending'}">${r.status}</span></td>
    </tr>`).join('') || '<tr><td colspan="10" class="empty-row">No requests yet</td></tr>';
}

/* ══════════════════════════════════════════
   ADMIN ALL REQUESTS
══════════════════════════════════════════ */

async function loadAndRenderAdminTable() {
  const tbody = document.getElementById('admin-tbody');
  if (tbody) tbody.innerHTML = `<tr><td colspan="14" class="empty-row" style="color:var(--muted)">Loading…</td></tr>`;

  const params = {
    search:   document.getElementById('admin-search')?.value   || '',
    doc_key:  document.getElementById('admin-filter-doc')?.value || '',
    dept:     document.getElementById('admin-filter-dept')?.value || '',
    delivery: document.getElementById('admin-filter-delivery')?.value || '',
    ...buildCalParams('admin'),
  };

  const res = await API.get('requests.php?action=list', params);
  if (!res.success) { showToast(res.error || 'Failed', 'error'); return; }
  state.requests = res.requests;
  renderAdminTable(res.requests, res.total);
}

function renderAdminTable(rows, total) {
  const tbody   = document.getElementById('admin-tbody');
  const countEl = document.getElementById('admin-filter-count');
  if (!tbody) return;
  countEl.textContent = (total ?? rows?.length ?? 0) + ' record' + ((rows?.length ?? 0) !== 1 ? 's' : '');

  tbody.innerHTML = (rows||[]).map(r => `
    <tr class="${r.status==='Received'?'row-received':''}">
      <td><strong class="req-id-cell">${r.id}</strong></td>
      <td><div style="font-weight:600">${r.name}</div><div style="font-size:0.73rem;color:var(--muted)">${r.email}</div></td>
      <td>${r.roll}</td>
      <td style="font-size:0.81rem">${r.dept}</td>
      <td style="font-size:0.81rem;color:var(--mid)">${r.discipline||'—'}</td>
      <td>${r.docLabel}</td>
      <td>${levelLabel(r.level)}</td>
      <td>${docCopiesDisplay(r)}</td>
      <td style="color:var(--teal);font-size:0.8rem;font-weight:600">${r.routedTo}</td>
      <td><span class="badge badge-${r.delivery==='Urgent'?'urgent':'normal'}">${r.delivery}</span></td>
      <td><strong>Rs. ${r.fee.toLocaleString()}</strong></td>
      <td style="font-size:0.78rem;color:var(--muted)">${r.datetime||'—'}</td>
      <td><span class="badge ${STATUS_BADGE[r.status]||'badge-pending'}">${r.status}</span></td>
      <td>
        <div class="action-row">
          <button class="btn-sm-view" onclick="openModal('${r.id}')">View</button>
          <button class="btn-sm-del"  onclick="deleteRequest('${r.id}')">Del</button>
        </div>
      </td>
    </tr>`).join('') || '<tr><td colspan="14" class="empty-row">No requests match filters</td></tr>';
}

async function deleteRequest(id) {
  if (!confirm(`Delete ${id}? This cannot be undone.`)) return;
  const res = await API.del(`requests.php?action=delete&id=${encodeURIComponent(id)}`, {});
  if (!res.success) { showToast(res.error || 'Delete failed', 'error'); return; }
  showToast(`Request ${id} deleted`);
  loadAndRenderAdminTable();
  loadAdminDash();
  updatePreviewStats();
}

async function exportCSV() {
  const params = {
    action:   'export',
    search:   document.getElementById('admin-search')?.value   || '',
    doc_key:  document.getElementById('admin-filter-doc')?.value || '',
    dept:     document.getElementById('admin-filter-dept')?.value || '',
    delivery: document.getElementById('admin-filter-delivery')?.value || '',
    ...buildCalParams('admin'),
  };
  window.location.href = `api/requests.php?${new URLSearchParams(params)}`;
}

/* ══════════════════════════════════════════
   ADMIN REPORTS
══════════════════════════════════════════ */

async function loadAndRenderReports() {
  document.getElementById('reports-content').innerHTML = '<div style="color:var(--muted);padding:32px;text-align:center">Loading…</div>';
  const res = await API.get('requests.php?action=reports', {});
  if (!res.success) { showToast('Failed to load reports', 'error'); return; }

  const { byDoc, byDept, byStatus, byDelivery, revenue } = res;
  const total = byStatus.reduce((s, d) => s + d.cnt, 0);

  document.getElementById('reports-content').innerHTML = `
    <div class="reports-grid">
      <div class="report-card"><div class="report-card-title">Requests by Document Type</div>${buildBarChart(byDoc,CHART_COLORS)}</div>
      <div class="report-card"><div class="report-card-title">Requests by Section</div>${buildBarChart(byDept,['#00b4d8','#f5a623','#e94560'])}</div>
      <div class="report-card"><div class="report-card-title">Requests by Status</div>${buildStatusChart(byStatus,total)}</div>
      <div class="report-card"><div class="report-card-title">Normal vs Urgent Delivery</div>${buildBarChart(byDelivery,['#00b4d8','#e94560'])}</div>
    </div>
    <div class="report-card" style="margin-bottom:16px">
      <div class="report-card-title">Revenue Summary</div>
      <div class="revenue-grid">
        <div class="rev-item" style="border-left:4px solid var(--gold)"><div class="rev-label">Total Fee</div><div class="rev-val">Rs. ${Number(revenue.total).toLocaleString()}</div></div>
        <div class="rev-item" style="border-left:4px solid var(--teal)"><div class="rev-label">Normal Delivery</div><div class="rev-val">Rs. ${Number(revenue.normal).toLocaleString()}</div></div>
        <div class="rev-item" style="border-left:4px solid var(--accent)"><div class="rev-label">Urgent Delivery</div><div class="rev-val">Rs. ${Number(revenue.urgent).toLocaleString()}</div></div>
        <div class="rev-item" style="border-left:4px solid var(--purple)"><div class="rev-label">Avg Fee / Request</div><div class="rev-val">Rs. ${Math.round(revenue.avg_fee).toLocaleString()}</div></div>
      </div>
    </div>`;
}

/* ══════════════════════════════════════════
   MODAL
══════════════════════════════════════════ */

function calcExpectedDate(datetimeStr, delivery) {
  if (!datetimeStr) return '—';
  const datePart = datetimeStr.split(' ')[0];
  const parts    = datePart.split('/');
  if (parts.length < 3) return '—';
  const [d, m, y] = parts.map(Number);
  const submitted  = new Date(y, m - 1, d);
  if (isNaN(submitted)) return '—';
  const workingDays = (delivery === 'Urgent') ? 10 : 20;
  let count = 0, current = new Date(submitted);
  while (count < workingDays) { current.setDate(current.getDate() + 1); const dow = current.getDay(); if (dow !== 0 && dow !== 6) count++; }
  return current.toLocaleDateString('en-PK', { day:'numeric', month:'long', year:'numeric' });
}

function buildVerificationTable(details) {
  if (!details?.length) return '';
  const rows = details.map(d => {
    const origCell  = d.original  > 0 ? `<span class="vtbl-badge orig">${d.original} Original</span>`   : '<span class="vtbl-none">—</span>';
    const photoCell = d.photocopy > 0 ? `<span class="vtbl-badge photo">${d.photocopy} Photocopy</span>` : '<span class="vtbl-none">—</span>';
    return `<tr><td class="vtbl-name">${d.name}</td><td class="vtbl-cell">${origCell}</td><td class="vtbl-cell">${photoCell}</td></tr>`;
  }).join('');
  return `<div class="vtbl-wrap"><table class="vtbl"><thead><tr><th class="vtbl-th">Document</th><th class="vtbl-th">Originals</th><th class="vtbl-th">Photocopies</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

async function openModal(id) {
  // Try cache first, then fetch
  let req = state.requests.find(r => r.id === id);
  if (!req) {
    const res = await API.get('requests.php?action=get', { id });
    if (!res.success) { showToast('Request not found', 'error'); return; }
    req = res.request;
    req.name     = req.student_name  || req.name;
    req.roll     = req.roll_number   || req.roll;
    req.docKey   = req.doc_key       || req.docKey;
    req.docLabel = req.doc_label     || req.docLabel;
    req.level    = req.programme_level || req.level;
    req.routedTo = req.routed_to     || req.routedTo;
    req.operator = req.operator;
    req.datetime = req.datetime_fmt  || req.datetime;
  }

  state.modalId = id;
  document.getElementById('modal-req-id').textContent  = req.id;
  document.getElementById('modal-student').textContent = req.name + ' · ' + req.dept;

  const isVerification   = req.docKey === 'verification';
  const expectedDate     = calcExpectedDate(req.datetime, req.delivery);
  const workingDaysLabel = req.delivery === 'Urgent' ? '10 Working Days (Urgent)' : '20 Working Days (Normal)';

  const fields = [
    ['Full Name',       req.name],
    ['Roll Number',     req.roll],
    ['Institution',     req.dept],
    ['Discipline',      req.discipline || '—'],
    ['CNIC',            req.cnic],
    ['Email',           req.email],
    ['Phone',           req.phone],
    ['Document Type',   req.docLabel],
    ['Programme Level', req.level ? (req.level === 'ug' ? 'Undergraduate' : 'Postgraduate') : '—'],
    ['Delivery Type',   `${req.delivery} <span style="font-size:0.76rem;color:var(--muted);font-weight:400">(${workingDaysLabel})</span>`],
    ['Fee Paid',        '<strong>Rs. ' + (req.fee || 0).toLocaleString() + '</strong>'],
    ['Submitted On',    req.datetime],
    ['Expected By',     `<span class="expected-date-val">${expectedDate}</span>`],
    ['Routed To',       req.routedTo],
    ['Operator',        req.operator || '—'],
    ['Current Status',  `<span class="badge ${STATUS_BADGE[req.status]||'badge-pending'}">${req.status}</span>`],
    ['Last Updated',    req.updatedAt || '<span style="color:var(--muted)">Not yet updated</span>'],
  ];

  if (!isVerification) fields.splice(9, 0, ['No. of Copies', req.copies || 1]);

  const logHTML = (req.transferLog && req.transferLog.length)
    ? `<div class="transfer-log">${req.transferLog.map(t => `
        <div class="transfer-log-item">
          <div class="tl-dot"></div>
          <div><div><span class="tl-arrow">${t.from}</span> → <span class="tl-arrow">${t.to}</span>${t.note ? ` — <em>${t.note}</em>` : ''}</div>
          <div class="tl-meta">By ${t.by} · ${t.at}</div></div>
        </div>`).join('')}</div>`
    : '<div style="color:var(--muted);font-size:0.82rem">No transfers yet</div>';

  const verifyBlock = isVerification && req.verificationDetails?.length
    ? `<div class="detail-item full-width"><div class="d-key">Verification Breakdown</div><div class="d-val">${buildVerificationTable(req.verificationDetails)}</div></div>` : '';

  document.getElementById('modal-detail-grid').innerHTML =
    fields.map(([k, v]) => `<div class="detail-item"><div class="d-key">${k}</div><div class="d-val">${v}</div></div>`).join('') +
    verifyBlock +
    `<div class="detail-item full-width"><div class="d-key">Transfer History</div><div class="d-val">${logHTML}</div></div>`;

  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal() { document.getElementById('modal-overlay').classList.remove('open'); state.modalId = null; }
document.getElementById('modal-overlay').addEventListener('click', function(e) { if (e.target === this) closeModal(); });

/* ══════════════════════════════════════════
   TOAST
══════════════════════════════════════════ */

function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast     = document.createElement('div');
  toast.className = 'toast' + (type==='error'?' toast-error':type==='warn'?' toast-warn':'');
  toast.textContent = msg;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 3500);
}

/* ══════════════════════════════════════════
   AUTO-REFRESH (30s)
══════════════════════════════════════════ */

setInterval(() => {
  if (document.getElementById('app').style.display === 'none') return;
  updatePreviewStats();
  if (state.currentPage === 'page-counter-records') loadAndRenderCounterRecords();
  if (state.currentPage === 'page-dept')            loadAndRenderDept();
  if (state.currentPage === 'page-admin-dash')      loadAdminDash();
}, 30000);

/* ═══════════════════════════════════════════════════════
   CALENDAR DATE FILTER  (unchanged from v3 — no backend dep)
═══════════════════════════════════════════════════════ */

const calState = {
  open: false, viewYear: new Date().getFullYear(), viewMonth: new Date().getMonth(),
  selectedStart: null, selectedEnd: null, hoveredDate: null, mode: 'day', context: null
};

function buildCalParams(ctx) {
  if (!calState.selectedStart || calState.context !== ctx) return {};
  const fmt = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const end = calState.selectedEnd || calState.selectedStart;
  return { date_from: fmt(calState.selectedStart), date_to: fmt(end) };
}

const CAL_MONTHS_FULL  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const CAL_MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const CAL_DAYS_SHORT   = ['Su','Mo','Tu','We','Th','Fr','Sa'];

function injectCalCSS() {
  if (document.getElementById('cal-css')) return;
  const s = document.createElement('style');
  s.id = 'cal-css';
  s.textContent = `
.cal-trigger-wrap{display:flex;align-items:center;gap:4px}
.cal-trigger-btn{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 14px;border-radius:var(--radius-sm);border:1.5px solid var(--border);background:var(--surface,#f5f4f9);color:var(--ink);font-family:'Jost',sans-serif;font-size:.82rem;font-weight:500;cursor:pointer;transition:border-color .18s,background .18s,color .18s;white-space:nowrap}
.cal-trigger-btn:hover{border-color:var(--mid);background:#eef0f7}
.cal-trigger-btn.cal-active{border-color:var(--teal);background:rgba(0,180,216,.08);color:var(--teal-dark,#0077a8);font-weight:600}
.cal-btn-icon{width:15px;height:15px;fill:var(--muted);flex-shrink:0;transition:fill .18s}
.cal-trigger-btn.cal-active .cal-btn-icon{fill:var(--teal)}
.cal-trigger-btn:hover .cal-btn-icon{fill:var(--mid)}
.cal-trigger-label{max-width:190px;overflow:hidden;text-overflow:ellipsis}
.cal-arrow-icon{font-size:.68rem;color:var(--muted);margin-left:1px}
.cal-clear-btn{width:26px;height:26px;border-radius:50%;border:1.5px solid var(--border);background:#fff1f2;color:#be123c;font-size:.75rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background .15s,border-color .15s;padding:0;font-family:'Jost',sans-serif}
.cal-clear-btn:hover{background:#fecdd3;border-color:#fda4af}
.cal-popup{position:fixed;z-index:9999;width:320px;background:#fff;border:1.5px solid var(--border);border-radius:var(--radius-lg);box-shadow:var(--shadow-lg);opacity:0;transform:translateY(-6px) scale(.97);pointer-events:none;transition:opacity .2s cubic-bezier(.34,1.4,.64,1),transform .2s cubic-bezier(.34,1.4,.64,1);overflow:hidden}
.cal-popup.open{opacity:1;transform:translateY(0) scale(1);pointer-events:all}
.cal-popup-accent{height:4px;background:linear-gradient(90deg,var(--gold),var(--teal))}
.cal-popup-inner{padding:18px 18px 16px}
.cal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.cal-header-center{display:flex;align-items:center;gap:4px}
.cal-month-btn{background:none;border:none;color:var(--ink);font-family:'Playfair Display',serif;font-size:.98rem;font-weight:700;cursor:pointer;padding:4px 7px;border-radius:var(--radius-sm);transition:background .14s,color .14s}
.cal-month-btn:hover{background:rgba(0,180,216,.1);color:var(--teal-dark)}
.cal-nav-btn{width:30px;height:30px;border-radius:var(--radius-sm);border:1.5px solid var(--border);background:var(--surface,#f5f4f9);color:var(--mid);font-size:1rem;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:border-color .14s,background .14s}
.cal-nav-btn:hover{border-color:var(--mid);background:#eef0f7}
.cal-year-wrap{display:flex;align-items:center;gap:3px}
.cal-year-arrow{width:22px;height:22px;border-radius:6px;border:1.5px solid var(--border);background:var(--surface,#f5f4f9);color:var(--mid);font-size:.95rem;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:border-color .13s,background .13s,color .13s;flex-shrink:0}
.cal-year-arrow:hover{border-color:var(--mid);background:#eef0f7;color:var(--ink)}
.cal-select-wrap{position:relative;display:flex;align-items:center}
.cal-year-select{appearance:none;-webkit-appearance:none;height:28px;padding:0 22px 0 8px;border-radius:7px;border:1.5px solid var(--border);background:var(--surface,#f5f4f9);color:var(--ink);font-family:'Playfair Display',serif;font-size:.9rem;font-weight:700;cursor:pointer;outline:none;transition:border-color .15s,background .15s;min-width:68px}
.cal-year-select:focus,.cal-year-select:hover{border-color:var(--mid);background:#eef0f7}
.cal-select-chevron{position:absolute;right:4px;width:14px;height:14px;fill:var(--muted);pointer-events:none}
.cal-day-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
.cal-wkday{text-align:center;font-size:.67rem;font-weight:700;color:var(--muted);letter-spacing:.07em;text-transform:uppercase;padding:4px 0 7px}
.cal-day{aspect-ratio:1;border-radius:7px;border:none;background:transparent;color:var(--ink);font-family:'Jost',sans-serif;font-size:.82rem;font-weight:400;cursor:pointer;transition:background .12s,color .12s;position:relative;display:flex;align-items:center;justify-content:center;padding:0}
.cal-day:hover:not(.cal-selected){background:rgba(0,180,216,.12);color:var(--teal-dark)}
.cal-day.other-month{color:#c5c5d8}
.cal-day.cal-today{font-weight:700;color:var(--gold-dark)}
.cal-day.cal-today::after{content:'';position:absolute;bottom:3px;left:50%;transform:translateX(-50%);width:4px;height:4px;border-radius:50%;background:var(--gold)}
.cal-day.cal-selected{background:var(--mid)!important;color:#fff!important;font-weight:700;border-radius:7px;z-index:1;box-shadow:0 2px 8px rgba(15,52,96,.25)}
.cal-day.in-range{background:rgba(0,180,216,.13);color:var(--teal-dark);border-radius:0}
.cal-day.in-hover{background:rgba(0,180,216,.07);color:var(--teal-dark);border-radius:0}
.cal-month-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:6px 0}
.cal-month-item{padding:9px 4px;border-radius:var(--radius-sm);border:1.5px solid var(--border);background:var(--surface,#f5f4f9);color:var(--ink);font-family:'Jost',sans-serif;font-size:.81rem;font-weight:500;cursor:pointer;text-align:center;transition:border-color .13s,background .13s,color .13s}
.cal-month-item:hover{border-color:var(--mid);background:#eef0f7}
.cal-month-item.cal-selected{background:var(--mid)!important;border-color:var(--mid)!important;color:#fff!important;font-weight:700}
.cal-footer{margin-top:14px;padding-top:13px;border-top:1px solid var(--border)}
.cal-range-display{font-family:'Jost',sans-serif;font-size:.79rem;color:var(--muted);margin-bottom:11px;min-height:22px;display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.cal-rpill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:20px;font-weight:600;font-size:.76rem}
.cal-rpill.start{background:rgba(15,52,96,.1);color:var(--mid);border:1px solid rgba(15,52,96,.2)}
.cal-rpill.end{background:rgba(245,166,35,.12);color:var(--gold-dark);border:1px solid rgba(245,166,35,.3)}
.cal-rpill.ghost{background:#f5f4f9;color:var(--muted);border:1px dashed var(--border)}
.cal-rarrow{color:var(--muted);font-size:.75rem}
.cal-footer-actions{display:flex;justify-content:flex-end;gap:8px}
.cal-btn-ghost{padding:7px 14px;border-radius:var(--radius-sm);border:1.5px solid var(--border);background:transparent;color:var(--muted);font-family:'Jost',sans-serif;font-size:.8rem;font-weight:500;cursor:pointer;transition:border-color .14s,color .14s,background .14s}
.cal-btn-ghost:hover{border-color:#fda4af;color:#be123c;background:#fff1f2}
.cal-btn-apply{padding:7px 16px;border-radius:var(--radius-sm);border:none;background:linear-gradient(135deg,var(--mid),#1a3a6e);color:#fff;font-family:'Jost',sans-serif;font-size:.8rem;font-weight:600;cursor:pointer;transition:opacity .15s,transform .15s,box-shadow .15s;box-shadow:0 3px 12px rgba(15,52,96,.28);letter-spacing:.02em}
.cal-btn-apply:hover{opacity:.92;transform:translateY(-1px);box-shadow:0 5px 18px rgba(15,52,96,.35)}`;
  document.head.appendChild(s);
}

function injectCalPopup() {
  if (document.getElementById('cal-popup')) return;
  const el = document.createElement('div');
  el.id = 'cal-popup'; el.className = 'cal-popup';
  el.innerHTML = `<div class="cal-popup-accent"></div><div class="cal-popup-inner">
    <div class="cal-header">
      <button class="cal-nav-btn" onclick="calNav(-1)">&#8249;</button>
      <div class="cal-header-center">
        <button class="cal-month-btn" id="cal-month-lbl" onclick="setCalMode('month')"></button>
        <div class="cal-year-wrap">
          <button class="cal-year-arrow" onclick="calYearStep(-1)">&#8249;</button>
          <div class="cal-select-wrap">
            <select class="cal-year-select" id="cal-year-select" onchange="calYearDropdown(this.value)"></select>
            <svg class="cal-select-chevron" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>
          </div>
          <button class="cal-year-arrow" onclick="calYearStep(1)">&#8250;</button>
        </div>
      </div>
      <button class="cal-nav-btn" onclick="calNav(1)">&#8250;</button>
    </div>
    <div id="cal-body"></div>
    <div class="cal-footer">
      <div class="cal-range-display" id="cal-range-disp">Select a start date</div>
      <div class="cal-footer-actions">
        <button class="cal-btn-ghost" onclick="clearCalendar(calState.context)">Clear</button>
        <button class="cal-btn-apply" onclick="applyCalFilter()">Apply Filter</button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(el);
  document.addEventListener('mousedown', e => {
    if (!calState.open) return;
    if (!el.contains(e.target) && !e.target.closest('.cal-trigger-wrap')) closeCalendar();
  });
}

function injectCalButtons() {
  const pages = [
    { pageId: 'page-admin-requests', ctx: 'admin',   insertBefore: '.btn-primary.sm' },
    { pageId: 'page-dept',           ctx: 'dept',    insertBefore: '.filter-count'   },
    { pageId: 'page-counter-records',ctx: 'counter', insertBefore: '.filter-count'   },
  ];
  pages.forEach(({ pageId, ctx, insertBefore }) => {
    const bar = document.querySelector(`#${pageId} .filter-bar`);
    if (!bar || document.getElementById(`cal-wrap-${ctx}`)) return;
    const wrap = buildCalTrigger(ctx);
    const before = bar.querySelector(insertBefore);
    bar.insertBefore(wrap, before || null);
  });
}

function buildCalTrigger(ctx) {
  const wrap = document.createElement('div');
  wrap.className = 'cal-trigger-wrap'; wrap.id = `cal-wrap-${ctx}`;
  wrap.innerHTML = `
    <button class="cal-trigger-btn" id="cal-trig-${ctx}" onclick="openCalendar('${ctx}')">
      <svg class="cal-btn-icon" viewBox="0 0 24 24"><path d="M20 3h-1V1h-2v2H7V1H5v2H4C2.9 3 2 3.9 2 5v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z"/></svg>
      <span class="cal-trigger-label" id="cal-lbl-${ctx}">Date Filter</span>
      <span class="cal-arrow-icon">▾</span>
    </button>
    <button class="cal-clear-btn" id="cal-x-${ctx}" onclick="clearCalendar('${ctx}')" style="display:none">✕</button>`;
  return wrap;
}

function openCalendar(ctx) {
  calState.context = ctx; calState.open = true; calState.mode = 'day';
  if (calState.selectedStart) { calState.viewYear = calState.selectedStart.getFullYear(); calState.viewMonth = calState.selectedStart.getMonth(); }
  else { calState.viewYear = new Date().getFullYear(); calState.viewMonth = new Date().getMonth(); }
  const popup = document.getElementById('cal-popup');
  popup.style.top = '-9999px'; popup.style.left = '-9999px';
  popup.classList.add('open');
  renderCalBody();
  requestAnimationFrame(() => {
    const trigger  = document.getElementById(`cal-wrap-${ctx}`);
    if (!trigger) return;
    const trigRect = trigger.getBoundingClientRect();
    const popupW   = popup.offsetWidth || 320, popupH = popup.offsetHeight || 430;
    const vpW = window.innerWidth, vpH = window.innerHeight;
    let top  = trigRect.bottom + 6; if (top + popupH > vpH - 10) top = trigRect.top - popupH - 6; if (top < 10) top = 10;
    let left = trigRect.left;       if (left + popupW > vpW - 10) left = vpW - popupW - 10;      if (left < 10) left = 10;
    popup.style.top = top + 'px'; popup.style.left = left + 'px';
  });
}

function closeCalendar() { calState.open = false; document.getElementById('cal-popup')?.classList.remove('open'); }

function calNav(dir) {
  if (calState.mode === 'day') {
    calState.viewMonth += dir;
    if (calState.viewMonth > 11) { calState.viewMonth = 0; calState.viewYear++; }
    if (calState.viewMonth < 0)  { calState.viewMonth = 11; calState.viewYear--; }
  } else calState.viewYear += dir;
  renderCalBody();
}

function setCalMode(mode)       { calState.mode = mode; renderCalBody(); }
function calYearStep(dir)       { calState.viewYear += dir; renderCalBody(); }
function calYearDropdown(val)   { calState.viewYear = parseInt(val); renderCalBody(); }

const CAL_YEAR_MIN = 2020, CAL_YEAR_MAX = new Date().getFullYear() + 10;

function populateYearDropdown() {
  const sel = document.getElementById('cal-year-select');
  if (!sel) return;
  if (sel.dataset.built === `${CAL_YEAR_MIN}-${CAL_YEAR_MAX}`) { sel.value = calState.viewYear; return; }
  sel.innerHTML = '';
  for (let y = CAL_YEAR_MIN; y <= CAL_YEAR_MAX; y++) {
    const opt = document.createElement('option'); opt.value = y; opt.textContent = y;
    if (y === calState.viewYear) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.dataset.built = `${CAL_YEAR_MIN}-${CAL_YEAR_MAX}`;
}

function renderCalBody() {
  const monthLbl = document.getElementById('cal-month-lbl'), body = document.getElementById('cal-body');
  if (!body) return;
  monthLbl.textContent = CAL_MONTHS_FULL[calState.viewMonth];
  monthLbl.style.opacity = calState.mode !== 'day' ? '0.4' : '1';
  if (calState.viewYear < CAL_YEAR_MIN) calState.viewYear = CAL_YEAR_MIN;
  if (calState.viewYear > CAL_YEAR_MAX) calState.viewYear = CAL_YEAR_MAX;
  populateYearDropdown();
  if (calState.mode === 'day') body.innerHTML = renderDayGrid();
  else body.innerHTML = renderMonthGrid();
  updateRangePills();
}

function renderDayGrid() {
  const y = calState.viewYear, m = calState.viewMonth;
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevTotal   = new Date(y, m, 0).getDate();
  const today = new Date(); today.setHours(0,0,0,0);
  let html = `<div class="cal-day-grid">`;
  CAL_DAYS_SHORT.forEach(d => { html += `<div class="cal-wkday">${d}</div>`; });
  for (let i = 0; i < firstDay; i++) { const d = prevTotal - firstDay + 1 + i; const date = new Date(y, m - 1, d); html += `<button class="cal-day other-month" onclick="calDayClick(${date.getTime()})">${d}</button>`; }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(y, m, d); date.setHours(0,0,0,0); const ts = date.getTime();
    const isToday = date.getTime() === today.getTime();
    const isStart = calState.selectedStart && date.getTime() === calState.selectedStart.getTime();
    const isEnd   = calState.selectedEnd   && date.getTime() === calState.selectedEnd.getTime();
    const inRange = calState.selectedStart && calState.selectedEnd && date > calState.selectedStart && date < calState.selectedEnd;
    const inHover = calState.selectedStart && !calState.selectedEnd && calState.hoveredDate && ((date > calState.selectedStart && date <= calState.hoveredDate) || (date < calState.selectedStart && date >= calState.hoveredDate));
    let cls = 'cal-day';
    if (isStart||isEnd) cls += ' cal-selected'; if (inRange) cls += ' in-range'; if (inHover) cls += ' in-hover'; if (isToday) cls += ' cal-today';
    html += `<button class="${cls}" onclick="calDayClick(${ts})" onmouseenter="calDayHover(${ts})" onmouseleave="calDayLeave()">${d}</button>`;
  }
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  for (let i = 1; i <= totalCells - firstDay - daysInMonth; i++) { const date = new Date(y, m + 1, i); html += `<button class="cal-day other-month" onclick="calDayClick(${date.getTime()})">${i}</button>`; }
  return html + `</div>`;
}

function renderMonthGrid() {
  const selM = calState.selectedStart ? calState.selectedStart.getMonth() : -1;
  const selY = calState.selectedStart ? calState.selectedStart.getFullYear() : -1;
  let html = `<div class="cal-month-grid">`;
  CAL_MONTHS_SHORT.forEach((m, i) => { html += `<button class="cal-month-item${(selY===calState.viewYear&&selM===i)?' cal-selected':''}" onclick="calMonthClick(${i})">${m}</button>`; });
  return html + `</div>`;
}

function calDayClick(ts) {
  const date = new Date(ts); date.setHours(0,0,0,0);
  if (!calState.selectedStart || (calState.selectedStart && calState.selectedEnd)) { calState.selectedStart = date; calState.selectedEnd = null; calState.hoveredDate = null; }
  else { if (date < calState.selectedStart) { calState.selectedEnd = calState.selectedStart; calState.selectedStart = date; } else { calState.selectedEnd = date; } calState.hoveredDate = null; }
  renderCalBody();
}

function calDayHover(ts) { if (calState.selectedStart && !calState.selectedEnd) { calState.hoveredDate = new Date(ts); calState.hoveredDate.setHours(0,0,0,0); renderCalBody(); } }
function calDayLeave()   { if (calState.selectedStart && !calState.selectedEnd) { calState.hoveredDate = null; renderCalBody(); } }
function calMonthClick(m){ calState.viewMonth = m; calState.mode = 'day'; renderCalBody(); }

function updateRangePills() {
  const el = document.getElementById('cal-range-disp'); if (!el) return;
  const fmt = d => d.toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' });
  if (!calState.selectedStart) { el.textContent = 'Click a date to start selection'; return; }
  if (!calState.selectedEnd)   { el.innerHTML = `<span class="cal-rpill start">${fmt(calState.selectedStart)}</span><span class="cal-rarrow">→</span><span class="cal-rpill ghost">Pick end date</span>`; return; }
  el.innerHTML = `<span class="cal-rpill start">${fmt(calState.selectedStart)}</span><span class="cal-rarrow">→</span><span class="cal-rpill end">${fmt(calState.selectedEnd)}</span>`;
}

function applyCalFilter() {
  if (!calState.selectedStart) { showToast('Select at least one date', 'warn'); return; }
  if (!calState.selectedEnd) calState.selectedEnd = new Date(calState.selectedStart);
  const ctx = calState.context;
  const fmt = d => d.toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' });
  const label = calState.selectedStart.getTime() === calState.selectedEnd.getTime() ? fmt(calState.selectedStart) : `${fmt(calState.selectedStart)} – ${fmt(calState.selectedEnd)}`;
  document.getElementById(`cal-lbl-${ctx}`).textContent = label;
  document.getElementById(`cal-x-${ctx}`).style.display = 'inline-flex';
  document.getElementById(`cal-trig-${ctx}`).classList.add('cal-active');
  closeCalendar();
  if (ctx === 'admin')   loadAndRenderAdminTable();
  if (ctx === 'dept')    loadAndRenderDept();
  if (ctx === 'counter') loadAndRenderCounterRecords();
}

function clearCalendar(ctx) {
  calState.selectedStart = null; calState.selectedEnd = null; calState.hoveredDate = null;
  if (!ctx) { closeCalendar(); return; }
  document.getElementById(`cal-lbl-${ctx}`).textContent = 'Date Filter';
  document.getElementById(`cal-x-${ctx}`).style.display = 'none';
  document.getElementById(`cal-trig-${ctx}`).classList.remove('cal-active');
  closeCalendar();
  if (ctx === 'admin')   loadAndRenderAdminTable();
  if (ctx === 'dept')    loadAndRenderDept();
  if (ctx === 'counter') loadAndRenderCounterRecords();
}

function initCalendar() { injectCalCSS(); injectCalPopup(); injectCalButtons(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCalendar);
else initCalendar();
