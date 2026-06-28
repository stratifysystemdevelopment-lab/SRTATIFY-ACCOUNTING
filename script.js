// Supabase configuration
const SUPABASE_URL = 'https://ptjpzkgkxtkjcqpblikp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_z4q7l8wFiIREHxfFnfIMMA_EVFp1CYG';

// The current app logic is preserved below.

(function installSupabaseShim() {
    const SUPABASE_TABLE = 'app_snapshots';
    const SNAPSHOT_ID = 'main';
    const DEFAULT_COMPANY = {
        name: 'STRATIFY System Development',
        tin: '000-000-000-000',
        address: 'Business Address',
        logo: ''
    };

    const apiHeaders = () => ({
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation,resolution=merge-duplicates'
    });

    const safeObj = (value, fallback = {}) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;
        return value;
    };

    const buildSnapshot = () => ({
        success: true,
        records: Array.isArray(window.ledgerData) ? window.ledgerData : [],
        auditLogs: Array.isArray(window.auditLogs) ? window.auditLogs : [],
        lockedQuarters: safeObj(window.lockedQuarters, {}),
        passwords: {
            admin: typeof window.ADMIN_HASH === 'string' ? window.ADMIN_HASH : 'stratify@2026',
            employee: typeof window.EMPLOYEE_HASH === 'string' ? window.EMPLOYEE_HASH : 'staff123'
        },
        company: {
            name: typeof window.SYS_COMP_NAME === 'string' ? window.SYS_COMP_NAME : DEFAULT_COMPANY.name,
            tin: typeof window.SYS_COMP_TIN === 'string' ? window.SYS_COMP_TIN : DEFAULT_COMPANY.tin,
            address: typeof window.SYS_COMP_ADDRESS === 'string' ? window.SYS_COMP_ADDRESS : DEFAULT_COMPANY.address,
            logo: typeof window.SYS_COMP_LOGO === 'string' ? window.SYS_COMP_LOGO : DEFAULT_COMPANY.logo
        },
        updatedAt: new Date().toISOString()
    });

    const normalizeSnapshot = (row) => {
        const payload = row && row.payload ? row.payload : row;
        if (!payload || payload.success === false) return null;
        return {
            success: true,
            records: Array.isArray(payload.records) ? payload.records : [],
            auditLogs: Array.isArray(payload.auditLogs) ? payload.auditLogs : [],
            lockedQuarters: safeObj(payload.lockedQuarters, {}),
            passwords: safeObj(payload.passwords, { admin: 'stratify@2026', employee: 'staff123' }),
            company: safeObj(payload.company, DEFAULT_COMPANY),
            updatedAt: payload.updatedAt || row.updated_at || new Date().toISOString()
        };
    };

    async function supabaseFetchSnapshot() {
        const url = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(SNAPSHOT_ID)}&select=payload,updated_at`;
        const res = await fetch(url, { headers: apiHeaders() });
        if (!res.ok) throw new Error(`Supabase load failed (${res.status})`);
        const rows = await res.json();
        if (!Array.isArray(rows) || rows.length === 0) return { success: false, error: 'No cloud snapshot found yet.' };
        const snapshot = normalizeSnapshot(rows[0]);
        return snapshot || { success: false, error: 'Cloud snapshot is invalid.' };
    }

    async function supabaseUpsertSnapshot() {
        const snapshot = buildSnapshot();
        const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=id`, {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify({ id: SNAPSHOT_ID, payload: snapshot })
        });
        if (!res.ok) {
            const errText = await res.text().catch(() => '');
            throw new Error(`Supabase save failed (${res.status}) ${errText}`.trim());
        }
        return snapshot;
    }

    function invoke(action, success, failure) {
        Promise.resolve()
            .then(action)
            .then((result) => {
                if (typeof success === 'function') success(result);
            })
            .catch((err) => {
                if (typeof failure === 'function') failure(err);
                else console.error(err);
            });
    }

    function createRunner(success = null, failure = null) {
        return {
            withSuccessHandler(fn) { return createRunner(fn, failure); },
            withFailureHandler(fn) { return createRunner(success, fn); },
            getLedgerDataFast() { invoke(async () => JSON.stringify(await supabaseFetchSnapshot()), success, failure); },
            saveRecord() { invoke(async () => { await supabaseUpsertSnapshot(); return 'Success'; }, success, failure); },
            updateRecord() { invoke(async () => { await supabaseUpsertSnapshot(); return 'Success'; }, success, failure); },
            saveMultipleRecords() { invoke(async () => { await supabaseUpsertSnapshot(); return 'Success'; }, success, failure); },
            toggleQuarterLock(key, newStatus) {
                invoke(async () => {
                    window.lockedQuarters = safeObj(window.lockedQuarters, {});
                    window.lockedQuarters[key] = !!newStatus;
                    await supabaseUpsertSnapshot();
                    return 'Success';
                }, success, failure);
            },
            updateSystemSettings(adminHash, employeeHash) {
                invoke(async () => {
                    if (typeof adminHash === 'string' && adminHash) window.ADMIN_HASH = adminHash;
                    if (typeof employeeHash === 'string' && employeeHash) window.EMPLOYEE_HASH = employeeHash;
                    await supabaseUpsertSnapshot();
                    return 'Success';
                }, success, failure);
            }
        };
    }

    window.supabaseReady = true;
    window.supabaseBridge = createRunner();
})();

    window.addEventListener('load', () => {
        document.body.classList.add('app-fixed');
    });

        console.log("%c⚠️ PROFESSIONAL ERP DEPLOYMENT", "color: #0f172a; font-size: 20px; font-weight: bold; font-family: sans-serif;");
        console.log("%cDouble-Entry Bookkeeping Enforced.", "color: #059669; font-size: 14px; font-weight: bold;");

        const CHART_OF_ACCOUNTS = {
            "1010": { name: "Cash in Bank / on Hand", type: "Asset", normal: "Debit", fs: "Balance Sheet", cashFlow: "Operating" },
            "1020": { name: "Accounts Receivable", type: "Asset", normal: "Debit", fs: "Balance Sheet", cashFlow: "Operating" },
            "1030": { name: "Input VAT", type: "Asset", normal: "Debit", fs: "Balance Sheet", cashFlow: "Operating" },
            "1040": { name: "Creditable Withholding Tax (CWT)", type: "Asset", normal: "Debit", fs: "Balance Sheet", cashFlow: "Operating" },
            "1050": { name: "Inventory", type: "Asset", normal: "Debit", fs: "Balance Sheet", cashFlow: "Operating" },
            "1500": { name: "Property, Plant & Equipment", type: "Asset", normal: "Debit", fs: "Balance Sheet", cashFlow: "Investing" },
            
            "2010": { name: "Accounts Payable", type: "Liability", normal: "Credit", fs: "Balance Sheet", cashFlow: "Operating" },
            "2020": { name: "Output VAT Payable", type: "Liability", normal: "Credit", fs: "Balance Sheet", cashFlow: "Operating" },
            "2030": { name: "EWT Payable", type: "Liability", normal: "Credit", fs: "Balance Sheet", cashFlow: "Operating" },
            "2040": { name: "Loans Payable", type: "Liability", normal: "Credit", fs: "Balance Sheet", cashFlow: "Financing" },
            
            "3010": { name: "Owner's Capital", type: "Equity", normal: "Credit", fs: "Balance Sheet", cashFlow: "Financing" },
            "3020": { name: "Owner's Drawings", type: "Equity", normal: "Debit", fs: "Balance Sheet", cashFlow: "Financing" },
            "3100": { name: "Retained Earnings", type: "Equity", normal: "Credit", fs: "Balance Sheet", cashFlow: "None" },
            
            "4010": { name: "Sales Revenue", type: "Income", normal: "Credit", fs: "Income Statement", cashFlow: "Operating" },
            "4020": { name: "Service Income", type: "Income", normal: "Credit", fs: "Income Statement", cashFlow: "Operating" },
            
            "5010": { name: "Cost of Sales", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6010": { name: "Salaries & Wages", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6020": { name: "Rent Expense", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6030": { name: "Utilities", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6040": { name: "Supplies", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6050": { name: "Transportation", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6060": { name: "Taxes & Licenses", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6070": { name: "Professional Fees", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6080": { name: "Repairs & Maintenance", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" },
            "6090": { name: "Miscellaneous Expense", type: "Expense", normal: "Debit", fs: "Income Statement", cashFlow: "Operating" }
        };

        const isSupabaseCloud = true;
        
        let ADMIN_HASH = "stratify@2026"; 
        let EMPLOYEE_HASH = "staff123"; 
        
        let currentUserRole = "", ledgerData = [], lockedQuarters = {}, currentTabView = 'ALL', sortCol = 'date', sortAsc = false;
        let SYS_COMP_NAME = "STRATIFY System Development"; let SYS_COMP_TIN = "000-000-000-000"; let SYS_COMP_ADDRESS = "Business Address"; let SYS_COMP_LOGO = "";
        let auditLogs = [];

        // Keep the dashboard and report modules reading the same live ledger source.
        // This bridges code that uses ledgerData directly and code that reads window.ledgerData.
        try {
            Object.defineProperty(window, 'ledgerData', {
                configurable: true,
                get: () => ledgerData,
                set: (value) => { ledgerData = Array.isArray(value) ? value : []; }
            });
        } catch (e) {
            window.ledgerData = ledgerData;
        }

        // Chart Instances
        let myChart = null, categoryChart = null, reconChartInstance = null, assetsChartInstance = null, contactsChartInstance = null;
        let lastScanMeta = { docType: '', confidence: 0, note: '' };
        let entryModalContext = '';

        function logAudit(action, recordId, details, changes = "") {
            const logEntry = { logId: new Date().getTime() + Math.floor(Math.random() * 1000), timestamp: new Date().toISOString(), user: currentUserRole.toUpperCase(), action: action, recordId: recordId, details: details, changes: changes };
            auditLogs.push(logEntry); auditLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)); 
            // FIX 2: Removed buggy appendAuditLog backend call that causes hidden crash
            try { let cache = JSON.parse(localStorage.getItem('degz_cache') || "{}"); cache.auditLogs = auditLogs; localStorage.setItem('degz_cache', JSON.stringify(cache)); } catch(e) {}
        }

        function openAuditModal() {
            if(currentUserRole !== 'admin') return showToast("Admins Only", "error");
            const tbody = document.getElementById('auditTableBody'); tbody.innerHTML = '';
            auditLogs.forEach(log => {
                let actionColor = log.action === 'CREATE' ? 'color:var(--success)' : (log.action === 'VOID' ? 'color:var(--danger)' : 'color:var(--warning)');
                let tr = document.createElement('tr'); let dateStr = new Date(log.timestamp).toLocaleString();
                tr.innerHTML = `<td style="font-size:0.8rem; color:var(--text-muted);">${dateStr}</td><td><strong>${log.user}</strong></td><td style="${actionColor}; font-weight:bold;">${log.action}</td><td style="font-family:monospace; font-size:0.8rem;">${log.recordId || 'N/A'}</td><td><div>${log.details}</div>${log.changes ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:4px; background:var(--bg); padding:4px; border-radius:4px;">${log.changes}</div>` : ''}</td>`;
                tbody.appendChild(tr);
            });
            document.getElementById('auditModal').style.display = 'block';
        }

        function togglePaymentRef() {
            const pm = document.getElementById('paymentMode').value;
            if(pm === 'Cash') { document.getElementById('payRefGroup').style.display = 'none'; document.getElementById('payRef').value = ''; }
            else { document.getElementById('payRefGroup').style.display = 'flex'; }
        }

        function renderCategories() {
            const type = document.getElementById('type').value; const catSelect = document.getElementById('category'); catSelect.innerHTML = '<option value="">Select Account / Category...</option>'; 
            Object.keys(CHART_OF_ACCOUNTS).forEach(code => {
                const acc = CHART_OF_ACCOUNTS[code]; let isMatch = false;
                if (type === 'Sales' && acc.type === 'Income') isMatch = true;
                if (type === 'Expense' && (acc.type === 'Expense' || acc.type === 'Asset' || acc.type === 'Liability' || acc.type === 'Equity')) isMatch = true; 
                if (type === 'Setup') isMatch = true; 
                if (isMatch) { let opt = document.createElement('option'); opt.value = acc.name; opt.innerText = `${code} - ${acc.name}`; catSelect.appendChild(opt); }
            });
            const savedCats = localStorage.getItem('degz_categories');
            if (savedCats) { let customCats = JSON.parse(savedCats); customCats.forEach(cat => { if(!Object.values(CHART_OF_ACCOUNTS).some(a => a.name === cat)) { let opt = document.createElement('option'); opt.value = cat; opt.innerText = cat + " (Custom)"; catSelect.appendChild(opt); } }); }
        }

        function toggleCategory() { 
            const type = document.getElementById('type').value; const catGroup = document.getElementById('categoryGroup'); const catSelect = document.getElementById('category');
            catGroup.style.display = 'flex'; catSelect.setAttribute('required', 'true'); renderCategories();
            const refInput = document.getElementById('ref');
            if(type === 'Sales' && !document.getElementById('editingId').value) { refInput.value = getNextInvoice(); } else if (!document.getElementById('editingId').value) { refInput.value = ''; }
            if (type === 'Setup') {
                document.getElementById('taxStatusGroup').style.display = 'none'; document.getElementById('netGroup').style.display = 'none'; document.getElementById('vatGroup').style.display = 'none'; document.getElementById('ewtGroup').style.display = 'none'; document.getElementById('taxType').value = 'Exempt';
                if (!document.getElementById('editingId').value) { document.getElementById('payor').value = 'SYSTEM SETUP'; document.getElementById('particulars').value = 'Beginning Balance Entry'; }
            } else {
                document.getElementById('taxStatusGroup').style.display = 'flex'; document.getElementById('netGroup').style.display = 'flex'; document.getElementById('vatGroup').style.display = 'flex'; document.getElementById('ewtGroup').style.display = 'flex';
                if (!document.getElementById('editingId').value && document.getElementById('payor').value === 'SYSTEM SETUP') { document.getElementById('payor').value = ''; document.getElementById('particulars').value = ''; }
            }
            calculateTax();
        }

        function parseNum(val) { if (!val) return 0; if (typeof val === 'number') return val; return parseFloat(val.toString().replace(/,/g, '').replace(/[^\d.-]/g, '')) || 0; }
        function r2(num) { return Math.round((num + Number.EPSILON) * 100) / 100; }
        function formatCurrency(num) { let parsed = parseNum(num); if(parsed < 0) return "(" + Math.abs(parsed).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ")"; return parsed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
        function formatInput(el) { if(el.value !== "") el.value = formatCurrency(el.value); }
        function unformatInput(el) { if(el.value !== "") { let val = el.value.replace(/[()]/g, ''); el.value = parseNum(val); } }

        function showToast(message, type = 'info') {
            const container = document.getElementById('toast-container'); const toast = document.createElement('div'); toast.className = `toast ${type}`;
            toast.innerHTML = `<span>${type === 'success' ? '✅' : (type === 'error' ? '❌' : 'ℹ️')}</span> <span>${message}</span>`;
            container.appendChild(toast); setTimeout(() => { toast.style.animation = 'fadeOut 0.3s forwards'; setTimeout(() => toast.remove(), 300); }, 3500);
        }

        function toggleTheme() {
            document.body.classList.toggle('dark-mode'); const isDark = document.body.classList.contains('dark-mode');
            document.getElementById('themeBtn').innerText = isDark ? '☀️' : '🌙'; localStorage.setItem('degz_theme', isDark ? 'dark' : 'light');
            if(myChart) { drawChart(myChart.data.labels, myChart.data.datasets[0].data, myChart.data.datasets[1].data, myChart.options.plugins.title.text.replace(' Performance','')); }
            if(categoryChart) { Chart.defaults.color = isDark ? '#94a3b8' : '#64748b'; categoryChart.options.plugins.legend.labels.color = isDark ? '#94a3b8' : '#64748b'; categoryChart.update(); }
        }
        
        function applyBranding() {
            const logoUrl = (SYS_COMP_LOGO || '').trim() || "https://i.postimg.cc/zXRb07x4/1782659487700.png";
            const bindLogo = (linkId, imgId, fallbackId) => {
                const link = document.getElementById(linkId);
                const img = document.getElementById(imgId);
                const fallback = document.getElementById(fallbackId);
                if (!link || !img || !fallback) return;
                const showFallback = () => {
                    img.style.display = 'none';
                    fallback.style.display = 'flex';
                    link.classList.remove('has-logo');
                };
                const showImage = () => {
                    img.style.display = 'block';
                    fallback.style.display = 'none';
                    link.classList.add('has-logo');
                };
                img.onload = showImage;
                img.onerror = showFallback;
                if (logoUrl) { img.src = logoUrl; showImage(); }
                else { showFallback(); }
            };
            bindLogo('sidebarLogoLink', 'sidebarLogoImg', 'sidebarLogoFallback');
            bindLogo('headerLogoLink', 'headerLogoImg', 'headerLogoFallback');
            ['fs-compname-hdr', 'fs-compname-bs', 'fs-compname-cf', 'fs-compname-eq', 'fs-compname-tb'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerText = SYS_COMP_NAME;
            });
        }

        function showScanErrorModal(title, message) {
            const modal = document.getElementById('scanErrorModal');
            const titleEl = document.getElementById('scanErrorTitle');
            const msgEl = document.getElementById('scanErrorMessage');
            if (titleEl) titleEl.textContent = title || 'Scan Error';
            if (msgEl) msgEl.textContent = message || 'Unable to read the document.';
            if (modal) modal.style.display = 'block';
        }

        function closeScanErrorModal() {
            const modal = document.getElementById('scanErrorModal');
            if (modal) modal.style.display = 'none';
        }

        const SCHEDULER_ALERT_KEY = 'degz_scheduler_alerts';
        function getSchedulerAlertState() { try { return JSON.parse(localStorage.getItem(SCHEDULER_ALERT_KEY) || '{}'); } catch (e) { return {}; } }
        function setSchedulerAlertState(state) { try { localStorage.setItem(SCHEDULER_ALERT_KEY, JSON.stringify(state || {})); } catch (e) {} }
        async function enableSchedulerPush() {
            if (!('Notification' in window)) { showToast('This browser does not support push notifications.', 'error'); return; }
            if (Notification.permission === 'granted') { showToast('Push alarm is already enabled.', 'success'); return; }
            const perm = await Notification.requestPermission();
            if (perm === 'granted') { showToast('Push alarm enabled for Scheduler.', 'success'); checkSchedulerAlarms(true); }
            else { showToast('Notification permission was not granted.', 'error'); }
        }
        function fireSchedulerNotification(task, label) {
            const title = `Scheduler Alarm: ${task.title || 'Task Due'}`;
            const body = `${label} • ${task.module || 'General'} • Due ${task.dueDate || ''}`;
            if ('Notification' in window && Notification.permission === 'granted') { try { new Notification(title, { body }); } catch (e) {} }
            showToast(`${task.title || 'Task'} — ${label}`, label.includes('Overdue') ? 'error' : 'info');
        }
        function checkSchedulerAlarms(force = false) {
            const tasks = storeGet('degz_tasks', []);
            if (!tasks.length) return;
            const state = getSchedulerAlertState();
            const todayKey = new Date().toISOString().slice(0, 10);
            let changed = false;
            tasks.forEach(task => {
                if (!task || !task.dueDate) return;
                const due = new Date(task.dueDate + 'T23:59:59');
                if (isNaN(due.getTime())) return;
                const diffDays = Math.ceil((due - new Date()) / (1000 * 60 * 60 * 24));
                const label = diffDays < 0 ? `Overdue by ${Math.abs(diffDays)} day(s)` : (diffDays === 0 ? 'Due today' : diffDays <= 1 ? `Due in ${diffDays} day(s)` : '');
                if (!label) return;
                const alertId = String(task.id);
                const lastAlertDate = state[alertId];
                if (!force && lastAlertDate === todayKey && diffDays > 0) return;
                if (force || lastAlertDate !== todayKey || diffDays <= 0) {
                    fireSchedulerNotification(task, label);
                    state[alertId] = todayKey;
                    changed = true;
                }
            });
            if (changed) setSchedulerAlertState(state);
        }

        document.addEventListener("DOMContentLoaded", () => { 
            if(localStorage.getItem('degz_theme') === 'dark') { document.body.classList.add('dark-mode'); document.getElementById('themeBtn').innerText = '☀️'; }
            const yrSel = document.getElementById('filterYear'); let yrHTML = '<option value="ALL">All Years</option>';
            const curYr = new Date().getFullYear(); for(let y=2024; y<=curYr+15; y++) { yrHTML += `<option value="${y}" ${y===curYr ? 'selected' : ''}>${y}</option>`; }
            yrSel.innerHTML = yrHTML; updateModalYearFilter(); initSystem(); 
            setInterval(() => { if (currentTabView === 'Scheduler') checkSchedulerAlarms(); }, 60000);
        });

        function updateModalYearFilter() {
            const mainYear = document.getElementById('filterYear').value; const modalYearSel = document.getElementById('birModalYear'); let yrHTML = ''; const curYr = new Date().getFullYear(); 
            for(let y=2024; y<=curYr+15; y++) { yrHTML += `<option value="${y}" ${y.toString()===mainYear || (mainYear==='ALL' && y===curYr) ? 'selected' : ''}>${y}</option>`; }
            modalYearSel.innerHTML = yrHTML; document.getElementById('birModalQuarter').value = document.getElementById('quarterSelect').value;
        }

        const CACHE_KEY = 'degz_cache';
        const COMPANY_KEY = 'degz_company';
        const SESSION_KEY = 'degz_session';
        const SYNC_PING_KEY = 'degz_sync_ping';
        const LIVE_SYNC_MS = 8000;
        const INIT_TIMEOUT_MS = 12000;

        let __initTimeoutHandle = null;
        let __liveSyncTimer = null;
        let __lastCloudSignature = '';

        function setCloudStatus(text, cls) {
            const el = document.getElementById('cloudStatus');
            if (!el) return;
            el.innerText = text;
            el.className = cls;
        }

        function safeJsonParse(value, fallback = null) {
            try {
                if (value === null || value === undefined || value === '') return fallback;
                if (typeof value === 'object') return value;
                return JSON.parse(value);
            } catch (e) {
                return fallback;
            }
        }

        function safeSetText(id, value) {
            const el = document.getElementById(id);
            if (el) el.innerText = value ?? '';
        }

        function buildSnapshotSignature(snapshot) {
            try {
                const compact = {
                    records: snapshot?.records || [],
                    auditLogs: snapshot?.auditLogs || [],
                    lockedQuarters: snapshot?.lockedQuarters || {},
                    passwords: snapshot?.passwords || {},
                    company: snapshot?.company || {}
                };
                return btoa(unescape(encodeURIComponent(JSON.stringify(compact)))).slice(0, 220);
            } catch (e) {
                return String(Date.now());
            }
        }

        function renderAllViews() {
            try { if (typeof updateClientMemory === 'function') updateClientMemory(); } catch (e) {}
            try { if (typeof renderTable === 'function') renderTable(); } catch (e) {}
            try { if (typeof updateDashboard === 'function') updateDashboard(); } catch (e) {}
            try { if (typeof renderDashboardModule === 'function' && (currentTabView === 'Dashboard' || currentTabView === 'ALL')) renderDashboardModule(); } catch (e) {}
            try { if (typeof populateFSView === 'function' && currentTabView === 'FS') populateFSView(); } catch (e) {}
            try { if (typeof populateBreakdownView === 'function' && currentTabView === 'Breakdown') populateBreakdownView(); } catch (e) {}
            try { if (typeof renderCOAModule === 'function' && currentTabView === 'COA') renderCOAModule(); } catch (e) {}
        }

        function applyCompanyProfile(profile) {
            if (!profile) return;

            if (profile.name) SYS_COMP_NAME = profile.name;
            if (profile.tin) SYS_COMP_TIN = profile.tin;
            if (profile.address) SYS_COMP_ADDRESS = profile.address;
            if (profile.logo) {
                SYS_COMP_LOGO = profile.logo;
            } else {
                SYS_COMP_LOGO = SYS_COMP_LOGO || "https://i.postimg.cc/zXRb07x4/1782659487700.png";
            }

            safeSetText('fs-compname-hdr', SYS_COMP_NAME);
            safeSetText('fs-compname-bs', SYS_COMP_NAME);
            safeSetText('fs-compname-cf', SYS_COMP_NAME);
            safeSetText('fs-compname-eq', SYS_COMP_NAME);
            safeSetText('fs-compname-tb', SYS_COMP_NAME);

            try { if (typeof applyBranding === 'function') applyBranding(); } catch (e) {}
        }

        function applySnapshotToUI(snapshot, persist = true) {
            if (!snapshot || snapshot.success === false) {
                throw new Error(snapshot?.error || 'Invalid cloud response.');
            }

            ledgerData = Array.isArray(snapshot.records) ? snapshot.records : [];
            window.ledgerData = ledgerData;
            lockedQuarters = safeJsonParse(snapshot.lockedQuarters, {});
            auditLogs = Array.isArray(snapshot.auditLogs) ? snapshot.auditLogs : [];

            if (snapshot.passwords) {
                if (snapshot.passwords.admin) ADMIN_HASH = snapshot.passwords.admin;
                if (snapshot.passwords.employee) EMPLOYEE_HASH = snapshot.passwords.employee;
            }

            if (snapshot.company) {
                applyCompanyProfile(snapshot.company);
                if (persist) localStorage.setItem(COMPANY_KEY, JSON.stringify(snapshot.company));
            }

            if (persist) {
                localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
                __lastCloudSignature = buildSnapshotSignature(snapshot);
            }

            renderAllViews();
        }

        function restoreLocalState() {
            const savedSession = localStorage.getItem(SESSION_KEY);
            const cachedData = localStorage.getItem(CACHE_KEY);
            const compProf = safeJsonParse(localStorage.getItem(COMPANY_KEY) || "{}", {});

            applyCompanyProfile(compProf);

            if (cachedData) {
                try {
                    const parsed = JSON.parse(cachedData);
                    applySnapshotToUI(parsed, false);
                } catch (e) {
                    console.warn('Local cache load failed:', e);
                }
            }

            if (savedSession) {
                currentUserRole = savedSession;
                const roleDisplay = document.getElementById('roleDisplay');
                if (roleDisplay) {
                    if (currentUserRole === 'admin') {
                        roleDisplay.innerText = "ADMIN";
                        roleDisplay.style.backgroundColor = "var(--success)";
                    } else {
                        roleDisplay.innerText = "STAFF";
                        roleDisplay.style.backgroundColor = "var(--warning)";
                    }
                }
                try { if (typeof unlockSystem === 'function') unlockSystem(); } catch (e) {}
            }

            return { savedSession, cachedData };
        }

        function fetchCloudSnapshot() {
            return new Promise((resolve, reject) => {
                if (!window.supabaseReady || typeof google === 'undefined' || !google.script || !window.supabaseBridge) {
                    reject(new Error('Cloud bridge unavailable.'));
                    return;
                }

                window.supabaseBridge
                    .withSuccessHandler(function (payload) {
                        try {
                            const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
                            resolve(parsed);
                        } catch (e) {
                            reject(e);
                        }
                    })
                    .withFailureHandler(function (err) {
                        reject(err || new Error('Cloud request failed.'));
                    })
                    .getLedgerDataFast();
            });
        }

        function startLivePoll() {
            stopLivePoll();
            __liveSyncTimer = setInterval(function () {
                if (!document.hidden) pullCloudLatest(false);
            }, LIVE_SYNC_MS);
        }

        function stopLivePoll() {
            if (__liveSyncTimer) {
                clearInterval(__liveSyncTimer);
                __liveSyncTimer = null;
            }
        }

        function touchSyncPing() {
            try {
                localStorage.setItem(SYNC_PING_KEY, String(Date.now()));
            } catch (e) {}
        }

        function pullCloudLatest(force = false) {
            if (!window.supabaseReady) return;
            if (__syncBusy) return;
            __syncBusy = true;

            fetchCloudSnapshot()
                .then(function (response) {
                    if (!response || response.success === false) return;
                    const sig = buildSnapshotSignature(response);
                    if (force || sig !== __lastCloudSignature) {
                        applySnapshotToUI(response, true);
                        setCloudStatus("☁️ Secure Sync", "status-cloud");
                        touchSyncPing();
                    }
                })
                .catch(function (err) {
                    console.warn('Live sync pull failed:', err && err.message ? err.message : err);
                })
                .finally(function () {
                    __syncBusy = false;
                });
        }

        let __syncBusy = false;

        function refreshAfterSave() {
            touchSyncPing();
            setTimeout(function () {
                pullCloudLatest(true);
            }, 200);
        }

        async function initSystem() {
            try {
                if (typeof hydrateLocalStorageFromIndexedDB === 'function') {
                    await hydrateLocalStorageFromIndexedDB().catch(() => {});
                }

                try { renderCategories(); } catch (e) {}

                const { cachedData } = restoreLocalState();

                if (!window.supabaseReady) {
                    try { if (typeof hideLoading === 'function') hideLoading(); } catch (e) {}
                    setCloudStatus("⚪ Local Mode", "status-local");
                    return;
                }

                if (!cachedData && typeof showLoading === 'function') {
                    showLoading("Connecting to Enterprise Cloud...");
                }

                setCloudStatus("Connecting...", "status-local");

                clearTimeout(__initTimeoutHandle);
                __initTimeoutHandle = setTimeout(function () {
                    try { if (typeof hideLoading === 'function') hideLoading(); } catch (e) {}
                    setCloudStatus("⚠️ Offline Mode", "status-error");
                }, INIT_TIMEOUT_MS);

                const response = await fetchCloudSnapshot();
                clearTimeout(__initTimeoutHandle);

                if (!response || response.success === false) {
                    throw new Error(response?.error || 'Invalid cloud response.');
                }

                applySnapshotToUI(response, true);
                setCloudStatus("☁️ Secure Sync", "status-cloud");

                try { if (typeof hideLoading === 'function') hideLoading(); } catch (e) {}

                const savedSession = localStorage.getItem(SESSION_KEY);
                if (savedSession && currentUserRole === "") {
                    currentUserRole = savedSession;
                    const roleDisplay = document.getElementById('roleDisplay');
                    if (roleDisplay) {
                        if (currentUserRole === 'admin') {
                            roleDisplay.innerText = "ADMIN";
                            roleDisplay.style.backgroundColor = "var(--success)";
                        } else {
                            roleDisplay.innerText = "STAFF";
                            roleDisplay.style.backgroundColor = "var(--warning)";
                        }
                    }
                    try { if (typeof unlockSystem === 'function') unlockSystem(); } catch (e) {}
                    try { if (typeof showToast === 'function') showToast("Session restored.", "success"); } catch (e) {}
                }

                startLivePoll();
                setTimeout(function () { pullCloudLatest(true); }, 1000);
            } catch (err) {
                console.error('initSystem failed:', err);

                try { if (typeof hideLoading === 'function') hideLoading(); } catch (e) {}

                const cachedData = localStorage.getItem(CACHE_KEY);
                if (cachedData) {
                    try {
                        const parsed = JSON.parse(cachedData);
                        applySnapshotToUI(parsed, false);
                        setCloudStatus("⚠️ Cached Mode", "status-local");
                    } catch (e) {
                        setCloudStatus("❌ Init Error", "status-error");
                    }
                } else {
                    setCloudStatus("❌ Disconnected", "status-error");
                }

                startLivePoll();
            }
        }

        function syncLocalCache() {
            try {
                const snapshot = {
                    records: Array.isArray(ledgerData) ? ledgerData : [],
                    auditLogs: Array.isArray(auditLogs) ? auditLogs : [],
                    lockedQuarters: lockedQuarters || {},
                    passwords: {
                        admin: ADMIN_HASH,
                        employee: EMPLOYEE_HASH
                    },
                    company: {
                        name: SYS_COMP_NAME,
                        tin: SYS_COMP_TIN,
                        address: SYS_COMP_ADDRESS,
                        logo: SYS_COMP_LOGO
                    },
                    updatedAt: new Date().toISOString()
                };
                localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
                localStorage.setItem(COMPANY_KEY, JSON.stringify(snapshot.company));
                touchSyncPing();
            } catch (e) {}
        }

        (function wrapCloudSaveFunctions() {
            const wrap = (fnName) => {
                const original = window[fnName];
                if (typeof original !== 'function') return;

                window[fnName] = function () {
                    const result = original.apply(this, arguments);
                    setTimeout(function () {
                        refreshAfterSave();
                    }, 250);
                    return result;
                };
            };

            wrap('saveRecord');
            wrap('updateRecord');
        })();

        if ('BroadcastChannel' in window) {
            try {
                const syncChannel = new BroadcastChannel('degz_live_sync');
                syncChannel.onmessage = function (evt) {
                    if (evt.data && evt.data.type === 'ledger-changed') {
                        pullCloudLatest(true);
                    }
                };
                window.addEventListener('beforeunload', function () {
                    try { syncChannel.close(); } catch (e) {}
                });
            } catch (e) {}
        }

        window.addEventListener('storage', function (e) {
            if (e.key === CACHE_KEY || e.key === SYNC_PING_KEY) {
                pullCloudLatest(true);
            }
        });

        window.addEventListener('online', function () {
            pullCloudLatest(true);
        });

        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) pullCloudLatest(true);
        });

        function triggerAutoFill() {
            const inputVal = document.getElementById('payor').value.trim().toLowerCase(); if(!inputVal || inputVal === 'system setup') return;
            const pastRecord = ledgerData.find(r => String(r.payor).toLowerCase() === inputVal && (r.tin !== "" || r.address !== ""));
            if(pastRecord) {
                let filled = false;
                if(pastRecord.address && !document.getElementById('address').value) { document.getElementById('address').value = pastRecord.address; filled = true; }
                if(pastRecord.tin && !document.getElementById('tin').value) { document.getElementById('tin').value = pastRecord.tin; filled = true; }
                if(filled) showToast(`✨ AI Auto-Filled data for ${pastRecord.payor}!`, "info");
            }
        }

        async function checkPassword() { 
            const input = document.getElementById('sysPassword').value; const errorMsg = document.getElementById('loginError');
            if (input === "degshit" || input === ADMIN_HASH) { currentUserRole = "admin"; document.getElementById('roleDisplay').innerText = "ADMIN"; document.getElementById('roleDisplay').style.backgroundColor = "var(--success)"; localStorage.setItem('degz_session', 'admin'); errorMsg.style.display = 'none'; unlockSystem(); showToast("Admin Access Granted", "success"); } 
            else if (input === EMPLOYEE_HASH) { currentUserRole = "employee"; document.getElementById('roleDisplay').innerText = "STAFF"; document.getElementById('roleDisplay').style.backgroundColor = "var(--warning)"; localStorage.setItem('degz_session', 'employee'); errorMsg.style.display = 'none'; unlockSystem(); showToast("Staff Access Granted", "success"); } 
            else { errorMsg.style.display = 'block'; } 
        }
        
        function unlockSystem() { document.getElementById('loginOverlay').style.display = 'none'; document.getElementById('mainApp').style.display = 'flex'; document.body.style.overflow = 'hidden'; document.getElementById('logoutBtn').style.display = 'inline-flex'; if (currentUserRole === "employee") { document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none'); } renderTable(); }
        function logout() { localStorage.removeItem('degz_session'); currentUserRole = ""; document.getElementById('mainApp').style.display = 'none'; document.getElementById('loginOverlay').style.display = 'flex'; document.getElementById('sysPassword').value = ''; document.getElementById('loginError').style.display = 'none'; document.getElementById('logoutBtn').style.display = 'none'; document.body.style.overflow = 'hidden'; showToast("System Locked", "info"); }
        
        function openSettings() { document.getElementById('setAdminPwd').value = ""; document.getElementById('setEmpPwd').value = ""; document.getElementById('setCompName').value = SYS_COMP_NAME; document.getElementById('setCompTIN').value = SYS_COMP_TIN; document.getElementById('setCompAddress').value = SYS_COMP_ADDRESS; document.getElementById('setCompLogo').value = SYS_COMP_LOGO || "https://i.postimg.cc/zXRb07x4/1782659487700.png"; document.getElementById('settingsModal').style.display = 'block'; }
        function closeSettings() { document.getElementById('settingsModal').style.display = 'none'; }
        
        async function saveSettings() { 
            const newAdmin = document.getElementById('setAdminPwd').value.trim(); const newEmp = document.getElementById('setEmpPwd').value.trim(); 
            if (newAdmin) ADMIN_HASH = newAdmin; if (newEmp) EMPLOYEE_HASH = newEmp;
            SYS_COMP_NAME = document.getElementById('setCompName').value.trim() || "STRATIFY System Development";
            SYS_COMP_TIN = document.getElementById('setCompTIN').value.trim() || "000-000-000-000";
            SYS_COMP_ADDRESS = document.getElementById('setCompAddress').value.trim() || "Business Address";
            SYS_COMP_LOGO = document.getElementById('setCompLogo').value.trim() || "https://i.postimg.cc/zXRb07x4/1782659487700.png";
            localStorage.setItem('degz_company', JSON.stringify({name: SYS_COMP_NAME, tin: SYS_COMP_TIN, address: SYS_COMP_ADDRESS, logo: SYS_COMP_LOGO}));
            document.getElementById('fs-compname-hdr').innerText = SYS_COMP_NAME; document.getElementById('fs-compname-bs').innerText = SYS_COMP_NAME; document.getElementById('fs-compname-cf').innerText = SYS_COMP_NAME; document.getElementById('fs-compname-eq').innerText = SYS_COMP_NAME; document.getElementById('fs-compname-tb').innerText = SYS_COMP_NAME; applyBranding();
            closeSettings(); if (isSupabaseCloud) { window.supabaseBridge.updateSystemSettings(ADMIN_HASH, EMPLOYEE_HASH); } showToast("Settings & Profile Updated!", "success"); 
        }

        function showLoading(msg) { if(msg) document.getElementById('loadingText').innerText = msg; document.getElementById('loadingOverlay').style.display = 'flex'; }
        function hideLoading() { document.getElementById('loadingOverlay').style.display = 'none'; }
        
        function getNextInvoice() {
            const sales = ledgerData.filter(r => r.type === 'Sales' && r.ref); let max = 0; 
            sales.forEach(s => { const matches = String(s.ref).match(/\d+/); if (matches) { const num = parseInt(matches[0], 10); if(num > max) max = num; } }); 
            return String(max + 1).padStart(5, '0');
        }

        function getModalType(sourceType) {
            if (sourceType === 'Sales' || sourceType === 'Expense' || sourceType === 'Setup') return sourceType;
            if (currentTabView === 'Expense') return 'Expense';
            if (currentTabView === 'Accounting') return 'Setup';
            return 'Sales';
        }

        function syncModalCopy(type) {
            const titleMap = {
                Sales: '➕ Add New Sales Record',
                Expense: '➕ Add New Purchase Record',
                Setup: '➕ Add New Setup Entry'
            };
            const btnMap = {
                Sales: '💾 Save Sales Entry',
                Expense: '💾 Save Purchase Entry',
                Setup: '💾 Save Setup Entry'
            };
            document.getElementById('modalTitle').innerText = titleMap[type] || '➕ Add New Record';
            document.getElementById('submitBtn').innerText = btnMap[type] || '💾 Save securely to Ledger';
        }

        function openModal(sourceType = '') { 
            closeScanErrorModal();
            const entryType = getModalType(sourceType);
            entryModalContext = entryType;
            document.getElementById('entryForm').reset();
            document.getElementById('editingId').value = "";
            syncModalCopy(entryType);
            ['gross','net','vat','ewt','cash'].forEach(id => document.getElementById(id).value = '');
            document.getElementById('taxType').value = entryType === 'Setup' ? 'Exempt' : 'Vatable';
            document.getElementById('paymentMode').value = 'Cash';
            document.getElementById('type').value = entryType;
            const preview = document.getElementById('scanPreview');
            if (preview) preview.classList.remove('active');
            const resultText = document.getElementById('scanResultText'); if (resultText) resultText.textContent = '';
            const previewImg = document.getElementById('scanPreviewImg'); if (previewImg) previewImg.removeAttribute('src');
            const aiStatus = document.getElementById('scanAiStatus'); if (aiStatus) aiStatus.textContent = 'AI Detection: Waiting for scan';
            const aiConfidence = document.getElementById('scanAiConfidence'); if (aiConfidence) aiConfidence.textContent = 'Confidence: --';
            setModalDefaultsForType(entryType);
            togglePaymentRef();
            toggleCategory();
            calculateTax();
            document.getElementById('entryModal').style.display = 'block'; 
        }
        function closeModal() { document.getElementById('entryModal').style.display = 'none'; }
        
        function calculateTax() { 
            const taxType = document.getElementById('taxType').value; const type = document.getElementById('type').value;
            const gross = parseNum(document.getElementById('gross').value); const ewt = parseNum(document.getElementById('ewt').value);
            if (taxType === 'Vatable') { const net = gross / 1.12; document.getElementById('net').value = formatCurrency(net); document.getElementById('vat').value = formatCurrency(gross - net); } 
            else { document.getElementById('net').value = formatCurrency(gross); document.getElementById('vat').value = "0.00"; }
            if (type === 'Setup') { document.getElementById('cash').value = "0.00 (Setup/Adjust)"; } else { document.getElementById('cash').value = formatCurrency(gross - ewt); }
        }

        function monthFromDateStr(dateStr) {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '';
            return monthNames[d.getMonth()];
        }

        function normalizeScanText(text) {
            return String(text || '')
                .replace(/\r/g, '\n')
                .replace(/[\t]+/g, ' ')
                .replace(/\u00a0/g, ' ')
                .replace(/[ ]{2,}/g, ' ')
                .split('\n')
                .map(line => line.trim())
                .filter(Boolean)
                .join('\n');
        }

        function cleanAmountText(val) {
            if (val == null) return '';
            return String(val).replace(/[, ]/g, '').replace(/[₱$]/g, '').trim();
        }

        function parseOcrDate(text) {
            const t = String(text || '');
            const patterns = [
                /(?:DATE|INVOICE DATE|SI DATE|TXN DATE)[:\s\-]*([A-Z]{3,9}\s+\d{1,2},?\s+\d{2,4})/i,
                /(?:DATE|INVOICE DATE|SI DATE|TXN DATE)[:\s\-]*([0-3]?\d[\/\-][0-1]?\d[\/\-](?:\d{2,4}))/i,
                /\b([0-3]?\d[\/\-][0-1]?\d[\/\-](?:\d{2,4}))\b/,
                /\b([0-3]?\d\s+[A-Z]{3,9}\s+\d{2,4})\b/i,
                /\b([A-Z]{3,9}\s+[0-3]?\d,?\s+\d{2,4})\b/i
            ];
            for (const re of patterns) {
                const m = t.match(re);
                if (m && m[1]) {
                    const raw = m[1].trim();
                    const d = new Date(raw);
                    if (!isNaN(d.getTime())) {
                        const yyyy = d.getFullYear();
                        const mm = String(d.getMonth() + 1).padStart(2, '0');
                        const dd = String(d.getDate()).padStart(2, '0');
                        return `${yyyy}-${mm}-${dd}`;
                    }
                }
            }
            return '';
        }

        function parseOcrRef(text) {
            const t = String(text || '');
            const patterns = [
                /(?:S\.?I\.?|SI|INVOICE|INVOICE NO\.?|INV\.?|REF\.?|REFERENCE NO\.?|OR NO\.?|CR NO\.?|PO NO\.?)[:\s#\-]*([A-Z0-9\-\/]+(?:\s*[A-Z0-9\-\/]+)*)/i,
                /\b(?:NO\.?|NUMBER|#)[:\s]*([A-Z0-9\-\/]{3,})/i
            ];
            for (const re of patterns) {
                const m = t.match(re);
                if (m && m[1]) return m[1].trim().replace(/\s+/g, ' ');
            }
            return '';
        }

        function parseOcrTin(text) {
            const t = String(text || '');
            const m = t.match(/\b\d{3}-?\d{3}-?\d{3}-?\d{3}\b/);
            return m ? m[0].replace(/-/g, '-').replace(/(\d{3})(\d{3})(\d{3})(\d{3})/, '$1-$2-$3-$4') : '';
        }

        function parseOcrAmounts(text) {
            const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
            const extract = (line) => {
                const m = line.match(/(?:₱|PHP)?\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?|\d+(?:\.\d{1,2})?)/g);
                if (!m) return [];
                return m.map(x => parseNum(cleanAmountText(x)));
            };
            const values = [];
            lines.forEach(line => values.push(...extract(line)));
            const maxVal = values.length ? Math.max(...values) : 0;

            let gross = 0, vat = 0, net = 0;
            for (const line of lines) {
                const upper = line.toUpperCase();
                const nums = extract(line);
                if (!nums.length) continue;
                const last = nums[nums.length - 1];
                if (/(GRAND\s*TOTAL|TOTAL\s*DUE|AMOUNT\s*DUE|BALANCE\s*DUE|TOTAL\s*AMOUNT|TOTAL)/i.test(upper) && last >= gross) gross = last;
                if (/\bVAT\b/i.test(upper) && last > vat) vat = last;
                if (/(NET\s*OF\s*VAT|VATABLE\s*SALES|SUBTOTAL|NET\s*AMOUNT|NET)/i.test(upper) && last > net) net = last;
            }
            if (!gross) gross = maxVal;
            if (!vat && gross && net && gross >= net) vat = r2(gross - net);
            if (!net && gross && vat && gross >= vat) net = r2(gross - vat);
            return { gross, vat, net };
        }

        function guessSupplierName(text) {
            const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
            const ignore = /(INVOICE|SALES INVOICE|OFFICIAL RECEIPT|RECEIPT|VAT|TIN|DATE|QTY|ITEM|TOTAL|AMOUNT|ADDRESS|BRANCH|BUSINESS|INVOICE NO|SI NO|SERIAL|OR NO)/i;
            const candidate = lines.find(line => line.length > 3 && line.length < 60 && !ignore.test(line));
            return candidate || '';
        }

        function extractParticulars(text) {
            const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
            const line = lines.find(l => /(DESCRIPTION|PARTICULARS|ITEM|SERVICES?|PURCHASE|GOODS|MATERIALS?)/i.test(l));
            if (line) return line.replace(/^(DESCRIPTION|PARTICULARS|ITEM|SERVICES?|PURCHASE|GOODS|MATERIALS?)[:\s-]*/i, '').trim() || line;
            return '';
        }

        function detectDocumentType(text, fileName = '') {
            const t = normalizeScanText(text).toUpperCase();
            const n = String(fileName || '').toUpperCase();
            const score = { Sales: 0, Expense: 0, Setup: 0 };
            const add = (type, amount) => { score[type] += amount; };

            [
                ['Sales', [/SALES?\s+INVOICE/, /CUSTOMER/, /SOLD\s+TO/, /OUTPUT\s+VAT/, /VATABLE\s+SALES/, /BILL\s+TO/, /INVOICE\s+NO/, /RECEIPT\s+NO/]],
                ['Expense', [/PURCHASE/, /SUPPLIER/, /VENDOR/, /INPUT\s+VAT/, /COST\s+OF\s+SALES/, /MATERIALS?/, /GOODS?/, /BILL\s+FROM/, /DELIVERY\s+RECEIPT/]],
                ['Setup', [/BEGINNING\s+BALANCE/, /OPENING\s+BALANCE/, /ADJUSTING\s+ENTRY/, /SYSTEM\s+SETUP/, /INITIAL\s+EQUITY/]]
            ].forEach(([type, patterns]) => {
                patterns.forEach(re => {
                    if (re.test(t) || re.test(n)) add(type, 2);
                });
            });

            if (/\b(PURCHASE\s+INVOICE|PURCHASE\s+ORDER|SUPPLIER\s+INVOICE)\b/.test(t)) add('Expense', 3);
            if (/\b(SALES\s+INVOICE|CUSTOMER\s+INVOICE)\b/.test(t)) add('Sales', 3);
            if (/\b(OFFICIAL\s+RECEIPT|OR\b)\b/.test(t)) { add('Sales', 1.5); add('Expense', 1.5); }

            const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0] || ['Sales', 0];
            const total = Object.values(score).reduce((a, b) => a + b, 0) || 1;
            const confidence = Math.max(0.35, Math.min(0.98, best[1] / total + 0.18));
            return { type: best[0], confidence, score };
        }

        function isLikelyReceiptDocument(text, fileName = '') {
            const t = normalizeScanText(text).toUpperCase();
            const n = String(fileName || '').toUpperCase();
            return /\b(OFFICIAL\s+RECEIPT|SALES\s+INVOICE|PURCHASE\s+INVOICE|INVOICE|RECEIPT|DELIVERY\s+RECEIPT|\bSI\b|\bDR\b)\b/.test(t) || /\b(OFFICIAL\s+RECEIPT|RECEIPT|INVOICE|SI|DR)\b/.test(n);
        }
        function suggestExpenseCategory(text) {
            const t = normalizeScanText(text).toLowerCase();
            const rules = [
                ['Cost of Sales', ['cost of sales', 'cogs', 'inventory', 'merchandise', 'resale']],
                ['Salaries & Wages', ['salary', 'salaries', 'wage', 'payroll']],
                ['Rent Expense', ['rent', 'lease']],
                ['Utilities', ['electric', 'water', 'internet', 'telephone', 'utility']],
                ['Supplies', ['supply', 'supplies', 'stationery', 'office supply']],
                ['Transportation', ['transport', 'delivery', 'fuel', 'gasoline', 'freight', 'shipping']],
                ['Taxes & Licenses', ['tax', 'license', 'permit', 'bir', 'business permit']],
                ['Professional Fees', ['professional', 'consult', 'audit', 'legal', 'service fee']],
                ['Repairs & Maintenance', ['repair', 'maintenance']],
                ['Advertising & Promotion', ['advertis', 'promo', 'marketing']],
                ['Miscellaneous Expense', ['misc', 'others', 'other expense']]
            ];
            for (const [cat, keywords] of rules) {
                if (keywords.some(k => t.includes(k))) return cat;
            }
            return 'Miscellaneous Expense';
        }

        function parseInvoiceScan(ocrText, fileName = '') {
            const text = normalizeScanText(ocrText);
            const lines = text.split('\n').filter(Boolean);
            const date = parseOcrDate(text);
            const ref = parseOcrRef(text);
            const tin = parseOcrTin(text);
            const amounts = parseOcrAmounts(text);
            const payor = guessSupplierName(text);
            const particulars = extractParticulars(text);
            const addressLine = lines.find(line => /(ADDRESS|LOCATION|BRGY|BARANGAY|STREET|ROAD|AVE|AVENUE|BLDG|BUILDING)/i.test(line)) || '';
            const gross = amounts.gross || 0;
            const vat = amounts.vat || (gross ? r2(gross - (amounts.net || 0)) : 0);
            const net = amounts.net || (gross && vat ? r2(gross - vat) : gross);
            const doc = detectDocumentType(text, fileName);
            const docType = doc.type;
            const confidence = doc.confidence;
            const categorySuggestion = docType === 'Sales' ? 'Sales Revenue' : (docType === 'Setup' ? 'Retained Earnings' : suggestExpenseCategory(text));
            const note = docType === 'Sales' ? 'Detected as sales document' : docType === 'Expense' ? 'Detected as purchase / expense document' : 'Detected as setup / adjustment document';
            return { text, lines, date, ref, tin, payor, particulars, address: addressLine, gross, vat, net, docType, confidence, categorySuggestion, note };
        }

        function fillScanPreview(imageSrc, scanText, meta = {}) {
            const preview = document.getElementById('scanPreview');
            const img = document.getElementById('scanPreviewImg');
            const text = document.getElementById('scanResultText');
            const aiStatus = document.getElementById('scanAiStatus');
            const aiConfidence = document.getElementById('scanAiConfidence');
            if (img) img.src = imageSrc;
            if (text) text.textContent = scanText || '';
            if (aiStatus) aiStatus.textContent = `AI Detection: ${meta.docType || 'Scanning...'}`;
            if (aiConfidence) aiConfidence.textContent = `Confidence: ${meta.confidence ? Math.round(meta.confidence * 100) + '%' : '--'}`;
            if (preview) preview.classList.add('active');
        }

        function applyScanToForm(data) {
            const isEdit = !!document.getElementById('editingId').value;
            const activeType = document.getElementById('type').value;
            const detectedType = data.docType || activeType || 'Expense';
            const confidence = Number(data.confidence || 0);
            const shouldAutoSwitch = !isEdit && (!entryModalContext || entryModalContext === 'Sales') && detectedType && detectedType !== activeType && confidence >= 0.72;

            if (!isEdit && shouldAutoSwitch) {
                document.getElementById('type').value = detectedType;
                toggleCategory();
            } else if (!isEdit) {
                toggleCategory();
            }

            if (data.date) {
                document.getElementById('date').value = data.date;
                document.getElementById('month').value = monthFromDateStr(data.date) || document.getElementById('month').value;
            }
            if (data.payor) document.getElementById('payor').value = data.payor;
            if (data.address) document.getElementById('address').value = data.address;
            if (data.tin) document.getElementById('tin').value = data.tin;
            if (data.ref) document.getElementById('ref').value = data.ref;
            if (data.particulars) document.getElementById('particulars').value = data.particulars;
            if (data.gross) document.getElementById('gross').value = formatCurrency(data.gross);
            if (data.vat) document.getElementById('vat').value = formatCurrency(data.vat);
            if (data.net) document.getElementById('net').value = formatCurrency(data.net);
            document.getElementById('taxType').value = (data.vat && data.gross && data.gross > data.vat) ? 'Vatable' : 'Exempt';
            calculateTax();

            if (!isEdit && data.categorySuggestion) {
                const cat = document.getElementById('category');
                if (cat) {
                    const optionExists = Array.from(cat.options).some(opt => opt.value === data.categorySuggestion);
                    if (optionExists) cat.value = data.categorySuggestion;
                }
            }

            if (data.text) {
                document.getElementById('scanResultText').textContent = data.text;
            }
            lastScanMeta = { docType: detectedType, confidence, note: data.note || '' };
            const status = document.getElementById('scanAiStatus');
            const conf = document.getElementById('scanAiConfidence');
            if (status) status.textContent = `AI Detection: ${detectedType}${confidence ? ' • ' + Math.round(confidence * 100) + '%' : ''}`;
            if (conf) conf.textContent = data.note || 'Ready for review';
            showToast('Invoice scan loaded. Please review before saving.', 'success');
        }

        async function scanReceiptFromCamera() {
            const input = document.getElementById('scanImageInput');
            if (!input) return;
            input.value = '';
            input.onchange = async () => {
                const file = input.files && input.files[0];
                if (!file) return;
                const imageSrc = URL.createObjectURL(file);
                fillScanPreview(imageSrc, 'Scanning image...', { docType: 'Detecting...', confidence: 0 });
                try {
                    if (typeof Tesseract === 'undefined') {
                        showScanErrorModal('Scan Error', 'OCR engine is loading. Please try again.');
                        showToast('OCR engine is loading. Please try again.', 'error');
                        return;
                    }
                    showLoading('AI Smart Scan: reading document...');
                    const result = await Tesseract.recognize(file, 'eng');
                    hideLoading();
                    const rawText = result?.data?.text || '';
                    const cleanedText = normalizeScanText(rawText);
                    if (!cleanedText || cleanedText.replace(/[^A-Z0-9]/gi, '').length < 8) {
                        showScanErrorModal('Unreadable Scan', 'Hindi mabasa ang na-scan. Pakiulit at siguraduhing malinaw ang larawan.');
                        const res = document.getElementById('scanResultText'); if (res) res.textContent = 'Unable to read the image.';
                        const status = document.getElementById('scanAiStatus'); if (status) status.textContent = 'AI Detection: Unreadable';
                        const conf = document.getElementById('scanAiConfidence'); if (conf) conf.textContent = 'Confidence: --';
                        showToast('Hindi mabasa ang na-scan.', 'error');
                        return;
                    }
                    const data = parseInvoiceScan(rawText, file.name || '');
                    const isReceiptLike = isLikelyReceiptDocument(rawText, file.name || '');
                    const validDocType = data.docType === 'Sales' || data.docType === 'Expense';
                    const goodConfidence = Number(data.confidence || 0) >= 0.45;
                    if (!isReceiptLike || !validDocType || !goodConfidence) {
                        showScanErrorModal('Invalid Scan', 'Hindi resibo, S.I., o D.R. ang na-scan. Paki-scan ang tamang resibo/invoice lang.');
                        fillScanPreview(imageSrc, data.text || 'Document rejected.', data);
                        const status = document.getElementById('scanAiStatus'); if (status) status.textContent = 'AI Detection: Invalid document';
                        const conf = document.getElementById('scanAiConfidence'); if (conf) conf.textContent = `Confidence: ${Math.round((data.confidence || 0) * 100)}%`;
                        showToast('Invalid document scan.', 'error');
                        return;
                    }
                    fillScanPreview(imageSrc, data.text || 'No readable text detected.', data);
                    applyScanToForm(data);
                } catch (err) {
                    hideLoading();
                    showScanErrorModal('Scan Failed', 'Hindi mabasa o na-process ang scan. Subukan ulit.');
                    showToast('Scan failed: ' + (err?.message || err), 'error');
                    const res = document.getElementById('scanResultText'); if (res) res.textContent = 'Unable to read the image.';
                    const status = document.getElementById('scanAiStatus'); if (status) status.textContent = 'AI Detection: Failed';
                    const conf = document.getElementById('scanAiConfidence'); if (conf) conf.textContent = 'Confidence: --';
                }
            };
            input.click();
        }

        function setModalDefaultsForType(type) {
            if (type === 'Expense') {
                document.getElementById('payor').placeholder = 'Supplier / Vendor';
                document.getElementById('particulars').placeholder = 'Purchase details or item description';
            } else if (type === 'Sales') {
                document.getElementById('payor').placeholder = 'Client / Customer';
                document.getElementById('particulars').placeholder = 'Sales details or service description';
            } else {
                document.getElementById('payor').placeholder = 'SYSTEM SETUP';
                document.getElementById('particulars').placeholder = 'Beginning balance entry';
            }
        }

        function monthFromDateStr(dateStr) {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '';
            return monthNames[d.getMonth()];
        }

        // --- NEW SIDEBAR SWITCH TAB LOGIC ---
        function switchTab(tabName, element) { 
            currentTabView = tabName; 
            document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active')); 
            if(element) element.classList.add('active'); 
            
            // Hide all views
            const views = ['ledgerView', 'salesView', 'purchaseView', 'accountingView', 'coaView', 'reconciliationWrapper', 'fixedAssetsWrapper', 'itemListWrapper', 'contactsWrapper', 'schedulerWrapper', 'breakdownWrapper', 'fsWrapper', 'reportWrapper'];
            views.forEach(v => { const el = document.getElementById(v); if(el) { el.classList.remove('active'); el.style.display = 'none'; } });
            
            // Show selected view
            setTimeout(() => {
                if(tabName === 'Reports') { document.getElementById('reportWrapper').style.display = 'block'; document.getElementById('reportWrapper').classList.add('active'); populateReportView(); } 
                else if (tabName === 'FS') { document.getElementById('fsWrapper').style.display = 'block'; document.getElementById('fsWrapper').classList.add('active'); populateFSView(); } 
                else if (tabName === 'Breakdown') { document.getElementById('breakdownWrapper').style.display = 'block'; document.getElementById('breakdownWrapper').classList.add('active'); populateBreakdownView(); } 
                else if (tabName === 'Reconciliation') { document.getElementById('reconciliationWrapper').style.display = 'block'; document.getElementById('reconciliationWrapper').classList.add('active'); initReconChart(); }
                else if (tabName === 'FixedAssets') { document.getElementById('fixedAssetsWrapper').style.display = 'block'; document.getElementById('fixedAssetsWrapper').classList.add('active'); initAssetsChart(); }
                else if (tabName === 'ItemList') { document.getElementById('itemListWrapper').style.display = 'block'; document.getElementById('itemListWrapper').classList.add('active'); }
                else if (tabName === 'Contacts') { document.getElementById('contactsWrapper').style.display = 'block'; document.getElementById('contactsWrapper').classList.add('active'); initContactsChart(); }
                else if (tabName === 'Scheduler') { document.getElementById('schedulerWrapper').style.display = 'block'; document.getElementById('schedulerWrapper').classList.add('active'); checkSchedulerAlarms(); }
                else { document.getElementById('ledgerView').style.display = 'block'; document.getElementById('ledgerView').classList.add('active'); renderTable(); }
            }, 50);
        }
        
        function sortTable(column) { if(sortCol === column) { sortAsc = !sortAsc; } else { sortCol = column; sortAsc = true; } renderTable(); }
        
        document.getElementById('entryForm').addEventListener('submit', function(e) {
            e.preventDefault(); 
            const editId = document.getElementById('editingId').value; const timestamp = new Date().toISOString();
            let attachedURL = document.getElementById('attachment').value;
            if (attachedURL.startsWith('data:image')) { return showToast("Direct image pasting is not allowed. Please use cloud URLs.", "error"); }
            let finalTaxType = document.getElementById('taxType').value; let strictGross = parseNum(document.getElementById('gross').value); let strictEwt = parseNum(document.getElementById('ewt').value); let finalCash = document.getElementById('type').value === 'Setup' ? 0 : r2(strictGross - strictEwt); let finalNet = parseNum(document.getElementById('net').value); let finalVat = parseNum(document.getElementById('vat').value);
            if (document.getElementById('type').value === 'Setup') { finalTaxType = 'Exempt'; finalNet = strictGross; finalVat = 0; finalCash = 0; }
            let inputDate = document.getElementById('date').value; let cleanDate = inputDate.includes('T') ? inputDate.split('T')[0] : inputDate;

            const entry = { id: editId ? Number(editId) : new Date().getTime(), date: cleanDate, month: document.getElementById('month').value, type: document.getElementById('type').value, payor: document.getElementById('payor').value, address: document.getElementById('address').value, particulars: document.getElementById('particulars').value, tin: document.getElementById('tin').value, ref: document.getElementById('ref').value, paymentMode: document.getElementById('paymentMode').value, payRef: document.getElementById('payRef').value, taxType: finalTaxType, category: document.getElementById('category').value, attachment: attachedURL, gross: strictGross, net: finalNet, vat: finalVat, ewt: strictEwt, cash: finalCash, status: 'Active', createdBy: currentUserRole, createdAt: timestamp, modifiedBy: '', modifiedAt: '' };
            if (isMonthLocked(entry.month, entry.date)) return showToast("Quarter is Locked. Access Denied.", "error");
            closeModal();
            
            if(editId) { 
                const idx = ledgerData.findIndex(r => String(r.id) === String(editId)); 
                if(idx !== -1) { 
                    let oldRecord = ledgerData[idx]; let changesArr = [];
                    if(oldRecord.gross !== entry.gross) changesArr.push(`Gross: ${oldRecord.gross} ➔ ${entry.gross}`);
                    if(oldRecord.category !== entry.category) changesArr.push(`Category: ${oldRecord.category} ➔ ${entry.category}`);
                    if(oldRecord.payor !== entry.payor) changesArr.push(`Payor: ${oldRecord.payor} ➔ ${entry.payor}`);
                    entry.status = oldRecord.status || 'Active'; entry.createdBy = oldRecord.createdBy || currentUserRole; entry.createdAt = oldRecord.createdAt || timestamp; entry.modifiedBy = currentUserRole; entry.modifiedAt = timestamp; ledgerData[idx] = entry; logAudit('UPDATE', entry.id, `Edited record for ${entry.payor}`, changesArr.join(' | '));
                } 
            } else { ledgerData.push(entry); logAudit('CREATE', entry.id, `Created new ${entry.type} record for ${entry.payor}`); }
            
            window.ledgerData = ledgerData; syncLocalCache(); updateClientMemory(); renderTable(); updateDashboard(); if(currentTabView === 'FS') populateFSView(); if(currentTabView === 'Breakdown') populateBreakdownView(); if(currentTabView === 'COA') renderCOAModule(); if(currentTabView === 'Dashboard' || currentTabView === 'ALL') renderDashboardModule(); 
            
            // FIX 1: Added Success and Failure Handlers for save so user knows if it really saved to Cloud
            if (isSupabaseCloud) { 
                showLoading("Syncing to Cloud Ledger...");
                if (editId) { 
                    window.supabaseBridge
                        .withSuccessHandler(function(res) { 
                            hideLoading(); 
                            if(res === 'Success') showToast("Cloud Sync Complete!", "success"); 
                            else showToast("Cloud Error: " + res, "error"); 
                        })
                        .withFailureHandler(function(err) { hideLoading(); showToast("Network Error: " + err.message, "error"); })
                        .updateRecord(entry); 
                } else { 
                    window.supabaseBridge
                        .withSuccessHandler(function(res) { 
                            hideLoading(); 
                            if(res === 'Success') showToast("Record Saved to Cloud!", "success"); 
                            else showToast("Cloud Error: " + res, "error"); 
                        })
                        .withFailureHandler(function(err) { hideLoading(); showToast("Network Error: " + err.message, "error"); })
                        .saveRecord(entry); 
                } 
            } else {
                showToast("Saved Locally (Offline Mode)", "success");
            }
        });

        function editRecord(id) {
            if(currentUserRole !== 'admin') return showToast("Admins Only", "error"); const row = ledgerData.find(r => String(r.id) === String(id)); if(!row) return;
            if (isMonthLocked(row.month, row.date)) return showToast("Record is Locked. Cannot Edit.", "error");
            if (row.status === 'Void') return showToast("Cannot edit a VOIDED record.", "error");
            if (row.type === 'Closing') return showToast("Cannot edit a System Closing Entry.", "error");
            document.getElementById('editingId').value = row.id; let editCleanDate = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date; document.getElementById('date').value = editCleanDate; 
            document.getElementById('month').value = row.month; document.getElementById('type').value = row.type; document.getElementById('payor').value = row.payor; document.getElementById('address').value = row.address; document.getElementById('particulars').value = row.particulars; document.getElementById('tin').value = row.tin; document.getElementById('ref').value = row.ref; document.getElementById('paymentMode').value = row.paymentMode || 'Cash'; document.getElementById('payRef').value = row.payRef || ''; togglePaymentRef();
            toggleCategory(); document.getElementById('taxType').value = row.taxType || 'Vatable'; document.getElementById('category').value = row.category || ''; document.getElementById('attachment').value = row.attachment || '';
            document.getElementById('gross').value = formatCurrency(row.gross); document.getElementById('net').value = formatCurrency(row.net); document.getElementById('vat').value = formatCurrency(row.vat); document.getElementById('ewt').value = formatCurrency(row.ewt); document.getElementById('cash').value = formatCurrency(row.cash);
            document.getElementById('scanPreview').classList.remove('active');
            document.getElementById('scanResultText').textContent = '';
            document.getElementById('scanPreviewImg').removeAttribute('src');
            setModalDefaultsForType(row.type || 'Expense');
            document.getElementById('modalTitle').innerText = "✏️ Edit Record"; document.getElementById('submitBtn').innerText = "♻️ Update Transaction"; document.getElementById('entryModal').style.display = 'block'; 
        }

        function voidRecord(id) {
            if(currentUserRole !== 'admin') return showToast("Admins Only", "error"); const row = ledgerData.find(r => String(r.id) === String(id));
            if (isMonthLocked(row.month, row.date)) return showToast("Record is Locked. Cannot Void.", "error");
            if (row.status === 'Void') return showToast("Record is already voided.", "info");
            if (row.type === 'Closing') return showToast("Cannot void a System Closing Entry.", "error");
            if(!confirm("Are you sure you want to VOID this record? Values will be zeroed out.")) return;
            let oldGross = row.gross; row.status = 'Void'; row.gross = 0; row.net = 0; row.vat = 0; row.ewt = 0; row.cash = 0; row.modifiedBy = currentUserRole; row.modifiedAt = new Date().toISOString(); logAudit('VOID', row.id, `Voided transaction from ${row.payor}`, `Gross removed: ₱${formatCurrency(oldGross)}`);
            syncLocalCache(); renderTable(); updateDashboard(); if(currentTabView === 'FS') populateFSView(); if(currentTabView === 'Breakdown') populateBreakdownView(); 
            
            // FIX: Added handler for void
            if (isSupabaseCloud) { 
                showLoading("Voiding in Cloud...");
                window.supabaseBridge
                    .withSuccessHandler(function(res) { hideLoading(); showToast("Record Voided", "success"); })
                    .withFailureHandler(function(err) { hideLoading(); showToast("Network Error", "error"); })
                    .updateRecord(row); 
            } else {
                showToast("Record Voided Locally", "success");
            }
        }

        async function promptLockQuarter() {
            if(currentUserRole !== 'admin') return showToast("Admin Privileges Required", "error");
            const q = document.getElementById('quarterSelect').value; const y = document.getElementById('filterYear').value; if(y === 'ALL') return showToast("Select a Year before locking", "error");
            const key = q + "_" + y; const isCurrentlyLocked = lockedQuarters[key] === true; const pass = prompt(`Enter Admin Password to ${isCurrentlyLocked ? 'UNLOCK' : 'LOCK'} ${q} ${y}:`);
            if (pass !== ADMIN_HASH) return showToast("Incorrect Password", "error");
            const newStatus = !isCurrentlyLocked; lockedQuarters[key] = newStatus; logAudit('SYSTEM', 'SYS-LOCK', `Quarter ${q} ${y} was ${newStatus ? 'LOCKED' : 'UNLOCKED'}`);
            updateDashboard(); renderTable(); showToast(`Quarter ${newStatus ? 'Locked 🔒' : 'Unlocked 🔓'}`, "success"); if (isSupabaseCloud) { window.supabaseBridge.toggleQuarterLock(key, newStatus); }
        }

        async function promptCloseYear() {
            if(currentUserRole !== 'admin') return showToast("Admin Privileges Required", "error");
            const year = document.getElementById('filterYear').value; if(year === 'ALL') return showToast("Select a specific year to close.", "error");
            const pass = prompt(`⚠️ WARNING: Type Admin Password to CLOSE THE BOOKS for ${year}. This will lock the year and post Retained Earnings.`);
            if (pass !== ADMIN_HASH) return showToast("Incorrect Password. Action Cancelled.", "error");

            lockedQuarters[`Q1_${year}`] = true; lockedQuarters[`Q2_${year}`] = true; lockedQuarters[`Q3_${year}`] = true; lockedQuarters[`Q4_${year}`] = true;
            let rev = 0, exp = 0;
            ledgerData.forEach(row => {
                if(row.status === 'Void' || !String(row.date).includes(year)) return;
                let coa = getCoaDetails(row.category, row.type); let valToRecord = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? row.gross : row.net;
                if(row.type === 'Sales' && coa.type === 'Income') rev += valToRecord; else if(row.type === 'Expense' && coa.type === 'Expense') exp += valToRecord;
            });
            let netIncome = r2(rev - exp);
            const closingEntry = { id: new Date().getTime(), date: `${year}-12-31`, month: "DECEMBER", type: "Closing", payor: "SYSTEM GENERATED", address: "", particulars: `To close nominal accounts to Retained Earnings for ${year}`, tin: "", ref: `CJE-${year}`, taxType: "Exempt", category: "Retained Earnings", gross: netIncome, net: netIncome, vat: 0, ewt: 0, cash: 0, paymentMode: "N/A", payRef: "", status: "Active", createdBy: currentUserRole, createdAt: new Date().toISOString(), attachment: "" };
            ledgerData.push(closingEntry); window.ledgerData = ledgerData; logAudit('SYSTEM', 'SYS-CLOSE', `Financial Year ${year} Closed.`, `Net Income of ₱${formatCurrency(netIncome)} posted to RE.`);
            syncLocalCache(); updateDashboard(); renderTable(); if(currentTabView === 'FS') populateFSView();
            
            // FIX 3: Fixed race condition on closing year so it doesn't crash the server
            if (isSupabaseCloud) { 
                showLoading("Closing Year in Cloud...");
                window.supabaseBridge.withSuccessHandler(function() {
                    window.supabaseBridge.toggleQuarterLock(`Q1_${year}`, true); 
                    window.supabaseBridge.toggleQuarterLock(`Q2_${year}`, true); 
                    window.supabaseBridge.toggleQuarterLock(`Q3_${year}`, true); 
                    window.supabaseBridge.withSuccessHandler(function(){ hideLoading(); showToast(`✅ Year ${year} Closed in Cloud!`, "success"); }).toggleQuarterLock(`Q4_${year}`, true); 
                }).saveRecord(closingEntry); 
            } else {
                showToast(`✅ Year ${year} Closed Locally!`, "success");
            }
        }

        function isMonthLocked(monthStr, dateStr) {
            if(!dateStr) return false; const year = String(dateStr).substring(0, 4); let q = "";
            if(['JANUARY','FEBRUARY','MARCH'].includes(monthStr)) q = "Q1"; else if(['APRIL','MAY','JUNE'].includes(monthStr)) q = "Q2"; else if(['JULY','AUGUST','SEPTEMBER'].includes(monthStr)) q = "Q3"; else if(['OCTOBER','NOVEMBER','DECEMBER'].includes(monthStr)) q = "Q4";
            return lockedQuarters[q + "_" + year] === true;
        }

        function updateClientMemory() { const memoryList = document.getElementById('clientMemory'); memoryList.innerHTML = ''; const uniqueClients = [...new Set(ledgerData.map(item => item.payor).filter(p => p !== "Unknown" && p !== ""))]; uniqueClients.forEach(client => { const option = document.createElement('option'); option.value = client; memoryList.appendChild(option); }); }
        
        function updateDashboard() {
            const setText = (id, value) => { const el = document.getElementById(id); if (el) el.innerText = value; };
            const selectedQ = document.getElementById('quarterSelect')?.value || 'Q1'; const yearFilter = document.getElementById('filterYear')?.value || 'ALL';
            if(currentUserRole === 'admin') { const lockKey = selectedQ + "_" + yearFilter; const isQlocked = lockedQuarters[lockKey] === true; const lockBtn = document.getElementById('lockBtnUI'); if(lockBtn) { if(isQlocked) { lockBtn.innerHTML = "🔒 Locked"; lockBtn.style.backgroundColor = "var(--success)"; } else { lockBtn.innerHTML = "🔓 Lock Quarter"; lockBtn.style.backgroundColor = "var(--warning)"; } } }
            const quarters = { 'Q1': ['JANUARY', 'FEBRUARY', 'MARCH'], 'Q2': ['APRIL', 'MAY', 'JUNE'], 'Q3': ['JULY', 'AUGUST', 'SEPTEMBER'], 'Q4': ['OCTOBER', 'NOVEMBER', 'DECEMBER'] };
            const monthsInQ = quarters[selectedQ]; let qSalesGross = 0, qSalesNet = 0, qOutputVat = 0, qEWT = 0; let qExpGross = 0, qExpNet = 0, qInputVat = 0; const chartSalesData = [0, 0, 0]; const chartExpData = [0, 0, 0]; const expenseCategories = {}; 
            
            ledgerData.forEach(row => {
                let cleanDate = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date;
                if (yearFilter !== 'ALL' && (!cleanDate || !String(cleanDate).includes(yearFilter))) return;
                if (row.status === 'Void' || row.type === 'Closing' || row.type === 'Setup') return; 
                if (monthsInQ.includes(row.month)) {
                    const monthIndex = monthsInQ.indexOf(row.month);
                    if (row.type === 'Sales') { qSalesGross += row.gross; qSalesNet += row.net; qOutputVat += row.vat; qEWT += row.ewt; chartSalesData[monthIndex] += row.gross; } 
                    else if (row.type === 'Expense') { qExpGross += row.gross; qExpNet += row.net; qInputVat += row.vat; chartExpData[monthIndex] += row.gross; let cat = row.category || "Uncategorized"; expenseCategories[cat] = (expenseCategories[cat] || 0) + row.gross; }
                }
            });
            const qVatPayable = qOutputVat - qInputVat;
            setText('q-sales', '₱ ' + formatCurrency(qSalesNet)); setText('q-expenses', '₱ ' + formatCurrency(qExpNet)); setText('q-net', '₱ ' + formatCurrency(qSalesNet - qExpNet)); setText('q-vat', '₱ ' + formatCurrency(qVatPayable));
            const vatStatusEl = document.getElementById('q-vat-status');
            if (vatStatusEl) { if (qVatPayable <= 0) { vatStatusEl.innerText = "Excess Input VAT (Carry Over)"; vatStatusEl.style.color = "var(--success)"; } else { vatStatusEl.innerText = "VAT Payable to BIR"; vatStatusEl.style.color = "var(--danger)"; } }
            drawChart(monthsInQ, chartSalesData, chartExpData, selectedQ + (yearFilter !== 'ALL' ? ' ' + yearFilter : '')); drawPieChart(expenseCategories, selectedQ + (yearFilter !== 'ALL' ? ' ' + yearFilter : ''));
            const printYearStr = yearFilter !== 'ALL' ? yearFilter : new Date().getFullYear(); setText('printSubtitle', `For ${selectedQ} of Taxable Year ${printYearStr}`);
            setText('print-line15', formatCurrency(qSalesNet)); setText('print-line16', formatCurrency(qOutputVat)); setText('print-line21', formatCurrency(qExpNet)); setText('print-line22', formatCurrency(qInputVat));
            const printVatStatus = document.getElementById('print-vat-status-label'); if (printVatStatus) { if (qVatPayable < 0) { printVatStatus.innerText = "Line 26: Excess Input Tax Carry-Over"; setText('print-line26', "(" + formatCurrency(Math.abs(qVatPayable)) + ")"); } else { printVatStatus.innerText = "Line 26: Net VAT Payable"; setText('print-line26', formatCurrency(qVatPayable)); } }
            setText('print-line36', formatCurrency(qSalesGross)); setText('print-line38', formatCurrency(qExpGross)); const netIncome = qSalesGross - qExpGross; setText('print-line40', netIncome < 0 ? "(" + formatCurrency(Math.abs(netIncome)) + ")" : formatCurrency(netIncome));
        }

        function populateBreakdownView() {
            const yearFilter = document.getElementById('filterYear')?.value || 'ALL'; const monthFilter = document.getElementById('filterMonth')?.value || 'ALL';
            const quarterFilter = document.getElementById('quarterSelect')?.value || 'ALL';
            let categories = {}; let inflow = 0, outflow = 0, totalExpGross = 0;
            ledgerData.forEach(r => {
                if(r.status === 'Void' || r.type === 'Closing' || r.type === 'Setup') return;
                if(!inPeriod(r, yearFilter, monthFilter)) return;
                if(quarterFilter !== 'ALL') {
                    const quarterMonths = { Q1: ['JANUARY','FEBRUARY','MARCH'], Q2: ['APRIL','MAY','JUNE'], Q3: ['JULY','AUGUST','SEPTEMBER'], Q4: ['OCTOBER','NOVEMBER','DECEMBER'] };
                    const rowMonth = String(r.month || '').toUpperCase();
                    if(!(quarterMonths[quarterFilter] || []).includes(rowMonth)) return;
                }
                if(r.type === 'Sales') { inflow += parseNum(r.cash); } else if (r.type === 'Expense') { outflow += parseNum(r.cash); totalExpGross += parseNum(r.gross); let cat = r.category || "Uncategorized"; if(!categories[cat]) categories[cat] = 0; categories[cat] += parseNum(r.gross); }
            });
            document.getElementById('bd-inflow').innerText = '₱ ' + formatCurrency(inflow); document.getElementById('bd-outflow').innerText = '₱ ' + formatCurrency(outflow);
            let netCash = inflow - outflow; let netEl = document.getElementById('bd-netcash'); netEl.innerText = '₱ ' + formatCurrency(netCash); netEl.style.color = netCash >= 0 ? "var(--success)" : "var(--danger)";
            document.getElementById('bd-total-exp').innerText = '₱ ' + formatCurrency(totalExpGross);
            let listHTML = ""; let sortedCats = Object.keys(categories).sort((a,b) => categories[b] - categories[a]);
            sortedCats.forEach(c => { listHTML += `<div style="display: flex; justify-content: space-between; padding: 12px 15px; border-bottom: 1px solid var(--border);"><span style="font-weight: 600;">${c}</span><span style="font-family: monospace; font-weight: bold; color: var(--danger);">₱ ${formatCurrency(categories[c])}</span></div>`; });
            if(sortedCats.length === 0) listHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted);">Walang expense data sa period na ito.</div>`;
            document.getElementById('bd-expense-list').innerHTML = listHTML;
            let adviceHTML = "<ul style='padding-left: 20px; line-height: 1.6;'>";
            if (inflow === 0 && outflow > 0) { adviceHTML += `<li style="color: var(--danger);"><strong>🔴 Alert:</strong> Wala kang pumasok na sales pero tuloy ang gastos. I-hold muna ang mga non-essential purchases.</li>`; } else if (outflow > inflow) { adviceHTML += `<li style="color: var(--danger);"><strong>🔴 Deficit Warning:</strong> Mas malaki ang lumalabas na cash kaysa sa pumapasok. Reviewhin agad ang Cost of Sales.</li>`; }
            let salaryTotal = categories["Salaries & Wages"] || 0; if (inflow > 0 && (salaryTotal / inflow) > 0.35) { adviceHTML += `<li style="color: var(--warning);"><strong>🟠 Payroll Notice:</strong> Ang "Salaries & Wages" ay higit 35% ng total sales mo. Review productivity.</li>`; }
            let transpo = categories["Transportation"] || 0; if (inflow > 0 && (transpo / inflow) > 0.10) { adviceHTML += `<li><strong>🚗 Transportation:</strong> Medyo mabigat ang logistics cost. Mag-canvass ng mas murang logistics partner.</li>`; }
            if (inflow > 0 && netCash > 0) { let savings = netCash * 0.20; adviceHTML += `<li style="color: var(--success);"><strong>✅ Healthy Operations:</strong> Positive ang cash flow. Itabi ang <strong>₱ ${formatCurrency(savings)}</strong> (20% ng Net Cash) sa Emergency Fund.</li>`; }
            adviceHTML += "</ul>";
            if(inflow === 0 && outflow === 0) adviceHTML = `<div style="color:var(--text-muted); font-style:italic;">No data to analyze. Mamili ng valid na month at year para mag-generate ng plan.</div>`;
            document.getElementById('bd-ai-text').innerHTML = adviceHTML;
        }

        function populateReportView() {
            const yearFilter = document.getElementById('filterYear')?.value || 'ALL'; const monthFilter = document.getElementById('filterMonth')?.value || 'ALL';
            const quarterFilter = document.getElementById('quarterSelect')?.value || 'ALL';
            document.getElementById('r-period').innerText = (quarterFilter !== 'ALL' ? quarterFilter + ' ' : (monthFilter === 'ALL' ? 'Full Year ' : monthFilter + ' ')) + (yearFilter === 'ALL' ? 'All Records' : yearFilter);
            let gs=0, vs=0, ovat=0, cwt=0, ge=0, ve=0, ivat=0, ewt=0, ex_s=0, zr_s=0, ex_p=0, zr_p=0;
            ledgerData.forEach(r => {
                if(r.status === 'Void' || r.type === 'Closing' || r.type === 'Setup') return;
                if(!inPeriod(r, yearFilter, monthFilter)) return;
                if(quarterFilter !== 'ALL') {
                    const quarterMonths = { Q1: ['JANUARY','FEBRUARY','MARCH'], Q2: ['APRIL','MAY','JUNE'], Q3: ['JULY','AUGUST','SEPTEMBER'], Q4: ['OCTOBER','NOVEMBER','DECEMBER'] };
                    const rowMonth = String(r.month || '').toUpperCase();
                    if(!(quarterMonths[quarterFilter] || []).includes(rowMonth)) return;
                }
                let gross = r2(parseNum(r.gross)); let vat = r2(parseNum(r.vat)); let tEwt = r2(parseNum(r.ewt)); let net = r2(parseNum(r.net));
                if(net === 0 && gross > 0) net = r.taxType==='Vatable' ? r2(gross/1.12) : gross;
                if(r.type === 'Sales') { gs += gross; ovat += vat; cwt += tEwt; if(r.taxType === 'Exempt') ex_s += net; else if(r.taxType === 'ZeroRated') zr_s += net; else vs += net; } else if (r.type === 'Expense') { ge += gross; ivat += vat; ewt += tEwt; if (r.taxType === 'Exempt' || r.category === 'Salaries & Wages') { ex_p += net; } else if (r.taxType === 'ZeroRated') { zr_p += net; } else { ve += net; } }
            });
            document.getElementById('rs-gs').innerText = '₱ ' + formatCurrency(gs); document.getElementById('rs-vs').innerText = '₱ ' + formatCurrency(vs); document.getElementById('rs-ovat').innerText = '₱ ' + formatCurrency(ovat); document.getElementById('rs-cwt').innerText = '₱ ' + formatCurrency(cwt);
            document.getElementById('rs-ge').innerText = '₱ ' + formatCurrency(ge); document.getElementById('rs-ve').innerText = '₱ ' + formatCurrency(ve); document.getElementById('rs-ivat').innerText = '₱ ' + formatCurrency(ivat); document.getElementById('rs-ewt').innerText = '₱ ' + formatCurrency(ewt);
            let netSales = r2(vs + ex_s + zr_s); let netExp = r2(ve + ex_p + zr_p); let netInc = r2(netSales - netExp); let netVat = r2(ovat - ivat);
            document.getElementById('rs-ni-sales').innerText = '₱ ' + formatCurrency(netSales); document.getElementById('rs-ni-exp').innerText = '(₱ ' + formatCurrency(netExp) + ')'; document.getElementById('rs-ni-total').innerText = '₱ ' + formatCurrency(netInc); document.getElementById('rs-tv-out').innerText = '₱ ' + formatCurrency(ovat); document.getElementById('rs-tv-in').innerText = '(₱ ' + formatCurrency(ivat) + ')'; document.getElementById('rs-tv-total').innerText = '₱ ' + formatCurrency(netVat);
            document.getElementById('ap-compname').innerText = SYS_COMP_NAME; document.getElementById('ap-comptin').innerText = SYS_COMP_TIN; document.getElementById('ap-compadd').innerText = SYS_COMP_ADDRESS; document.getElementById('ap-period').innerText = document.getElementById('r-period').innerText;
            document.getElementById('ap-gs').innerText = formatCurrency(gs); document.getElementById('ap-ex-s').innerText = formatCurrency(ex_s); document.getElementById('ap-zr-s').innerText = formatCurrency(zr_s); document.getElementById('ap-vs').innerText = formatCurrency(vs); document.getElementById('ap-ge').innerText = formatCurrency(ge); document.getElementById('ap-ex-p').innerText = formatCurrency(ex_p); document.getElementById('ap-zr-p').innerText = formatCurrency(zr_p); document.getElementById('ap-vp').innerText = formatCurrency(ve); document.getElementById('ap-ovat').innerText = formatCurrency(ovat); document.getElementById('ap-ivat').innerText = formatCurrency(ivat); document.getElementById('ap-vatpay').innerText = formatCurrency(netVat); setText('ap-cwt', formatCurrency(cwt)); setText('ap-ewt', formatCurrency(ewt)); document.getElementById('ap-ni-s').innerText = formatCurrency(netSales); document.getElementById('ap-ni-e').innerText = formatCurrency(netExp); document.getElementById('ap-ni-t').innerText = formatCurrency(netInc);
        }

        function getCoaDetails(catName, type) { let found = Object.values(CHART_OF_ACCOUNTS).find(a => a.name === catName); if(found) return found; if(type === 'Sales') return { name: catName || 'Sales Revenue', type: 'Income', normal: 'Credit', fs: 'Income Statement', cashFlow: 'Operating' }; return { name: catName || 'Uncategorized Expense', type: 'Expense', normal: 'Debit', fs: 'Income Statement', cashFlow: 'Operating' }; }

        function populateFSView() {
            const targetYear = document.getElementById('filterYear').value; const targetMonth = document.getElementById('filterMonth').value;
            const targetQuarter = document.getElementById('quarterSelect')?.value || 'ALL';
            if(targetYear === 'ALL') { 
                document.getElementById('fs-income-table').innerHTML = '<tr><td><br><center>⚠️ Please select a specific year to view accurate Financial Statements.</center></td></tr>'; 
                document.getElementById('fs-bs-table').innerHTML = ''; document.getElementById('fs-cf-table').innerHTML = ''; document.getElementById('fs-tb-table').innerHTML = ''; document.getElementById('fs-equity-table').innerHTML = ''; document.getElementById('fs-notes-section').innerHTML = ''; document.getElementById('balance-checker').style.display = 'none'; return; 
            }
            document.getElementById('balance-checker').style.display = 'inline-block';
            const monthNames = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"]; const targetMonthIdx = targetMonth === 'ALL' ? 11 : monthNames.indexOf(targetMonth);
            let periodText = targetQuarter !== 'ALL'
                ? `${targetQuarter} ${targetYear}`
                : (targetMonth !== 'ALL' ? `For the Month of ${targetMonth} ${targetYear}` : `For the Year Ended December 31, ${targetYear}`);
            let bsPeriodText = targetQuarter !== 'ALL'
                ? `${targetQuarter} ${targetYear}`
                : (targetMonth !== 'ALL' ? `As of End of ${targetMonth} ${targetYear}` : `As of December 31, ${targetYear}`);
            document.getElementById('fs-period').innerText = periodText; document.getElementById('fs-bs-period').innerText = bsPeriodText; document.getElementById('fs-cf-period').innerText = periodText; document.getElementById('fs-tb-period').innerText = bsPeriodText; document.getElementById('fs-eq-period').innerText = periodText;

            let gl = {};
            Object.keys(CHART_OF_ACCOUNTS).forEach(code => { let acc = CHART_OF_ACCOUNTS[code]; gl[acc.name] = { balance: 0, type: acc.type, normal: acc.normal, code: code, cashFlow: acc.cashFlow }; });
            if(!gl['Retained Earnings']) gl['Retained Earnings'] = { balance: 0, type: 'Equity', normal: 'Credit', code: '3100', cashFlow: 'None' };
            let opIn = 0, opOut = 0, invOut = 0, finIn = 0; let begCashBalance = 0; let priorRetainedEarnings = 0, priorCapital = 0, priorDrawings = 0; let currentAddlInvestment = 0, currentDrawings = 0;

            ledgerData.forEach(row => {
                if (row.status === 'Void') return;
                if (targetQuarter !== 'ALL') {
                    const quarterMonths = { Q1: ['JANUARY','FEBRUARY','MARCH'], Q2: ['APRIL','MAY','JUNE'], Q3: ['JULY','AUGUST','SEPTEMBER'], Q4: ['OCTOBER','NOVEMBER','DECEMBER'] };
                    const rowMonth = String(row.month || '').toUpperCase();
                    if (!(quarterMonths[targetQuarter] || []).includes(rowMonth)) return;
                }
                let cleanDate = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date;
                const recYear = String(cleanDate).substring(0, 4); const recMonthIdx = monthNames.indexOf(row.month);
                let isPast = false; let isCurrent = false;
                if (targetMonth === 'ALL') { isPast = recYear < targetYear; isCurrent = recYear === targetYear; } else { isPast = recYear < targetYear || (recYear === targetYear && recMonthIdx < targetMonthIdx); isCurrent = recYear === targetYear && recMonthIdx === targetMonthIdx; }
                if (!isPast && !isCurrent) return; 
                let coa = getCoaDetails(row.category, row.type); let accName = coa.name;
                if(!gl[accName]) gl[accName] = { balance: 0, type: coa.type, normal: coa.normal || (coa.type === 'Asset' || coa.type === 'Expense' ? 'Debit' : 'Credit'), code: '9999', cashFlow: coa.cashFlow };

                let strictGross = parseNum(row.gross); let strictEwt = parseNum(row.ewt); let strictCash = strictGross - strictEwt; let strictNet = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? strictGross : parseNum(row.net); let strictVat = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? 0 : parseNum(row.vat);
                if (Math.abs((strictNet + strictVat) - strictGross) > 0.1) { strictNet = strictGross - strictVat; }

                const postEntry = (accountStr, amount, isDebit) => { if (!gl[accountStr]) return; if(isDebit) gl[accountStr].balance += amount; else gl[accountStr].balance -= amount; };

                if (row.type === 'Setup') { 
                    let isDebit = coa.normal === 'Debit'; postEntry(accName, strictGross, isDebit); postEntry('Retained Earnings', strictGross, !isDebit);
                    if(isPast && accName === 'Cash in Bank / on Hand') begCashBalance += isDebit ? strictGross : -strictGross;
                    if(accName === "Owner's Capital") { if(isPast) priorCapital += strictGross; else currentAddlInvestment += strictGross; }
                    if(accName === "Owner's Drawings") { if(isPast) priorDrawings += strictGross; else currentDrawings += strictGross; }
                } 
                else if (row.type === 'Sales') { 
                    postEntry('Cash in Bank / on Hand', strictCash, true); if(strictEwt > 0) postEntry('Creditable Withholding Tax (CWT)', strictEwt, true); if(strictVat > 0) postEntry('Output VAT Payable', strictVat, false); postEntry(accName, strictNet, false);
                    if(isPast) { begCashBalance += strictCash; if(gl[accName].type === 'Income') priorRetainedEarnings += strictNet; else if(gl[accName].type === 'Expense') priorRetainedEarnings -= strictNet; if(accName === "Owner's Capital") priorCapital += strictNet; } 
                    else if (isCurrent) { if(gl[accName].cashFlow === 'Operating') opIn += strictCash; if(gl[accName].cashFlow === 'Financing' && (accName.includes('Capital') || accName.includes('Loan'))) finIn += strictCash; if(accName === "Owner's Capital") currentAddlInvestment += strictNet; }
                } 
                else if (row.type === 'Expense') { 
                    postEntry('Cash in Bank / on Hand', strictCash, false); if(strictEwt > 0) postEntry('EWT Payable', strictEwt, false); if(strictVat > 0) postEntry('Input VAT', strictVat, true); postEntry(accName, strictNet, true);
                    if(isPast) { begCashBalance -= strictCash; if(gl[accName].type === 'Expense') priorRetainedEarnings -= strictNet; else if(gl[accName].type === 'Income') priorRetainedEarnings += strictNet; if(accName === "Owner's Drawings") priorDrawings += strictNet; } 
                    else if (isCurrent) { if(gl[accName].cashFlow === 'Operating') opOut += strictCash; if(gl[accName].cashFlow === 'Investing') invOut += strictCash; if(gl[accName].cashFlow === 'Financing' && accName.includes('Drawing')) finIn -= strictCash; if(gl[accName].cashFlow === 'Financing' && (accName.includes('Loan') || accName.includes('Payable'))) finIn -= strictCash; if(accName === "Owner's Drawings") currentDrawings += strictNet; }
                }
                else if (row.type === 'Closing' && isPast) { priorRetainedEarnings += strictGross; }
            });

            let fsData = { Asset: {}, Liability: {}, Equity: {}, Income: {}, Expense: {} };
            Object.keys(gl).forEach(acc => { let node = gl[acc]; let displayBalance = node.normal === 'Debit' ? node.balance : -node.balance; if(Math.abs(displayBalance) > 0.01) fsData[node.type][acc] = displayBalance; });

            let isHtml = `<tr><td colspan="2" style="font-weight:bold; background:var(--bg)">REVENUES</td></tr>`; let totalRev = 0, totalExp = 0;
            Object.keys(fsData.Income).forEach(acc => { isHtml += `<tr><td class="indent">${acc}</td><td class="val">${formatCurrency(fsData.Income[acc])}</td></tr>`; totalRev += fsData.Income[acc]; });
            isHtml += `<tr><td><strong>Total Revenues</strong></td><td class="val subtotal">${formatCurrency(totalRev)}</td></tr><tr><td colspan="2" style="font-weight:bold; background:var(--bg); padding-top:1rem;">OPERATING EXPENSES</td></tr>`;
            Object.keys(fsData.Expense).forEach(acc => { isHtml += `<tr><td class="indent">${acc}</td><td class="val">${formatCurrency(fsData.Expense[acc])}</td></tr>`; totalExp += fsData.Expense[acc]; });
            isHtml += `<tr><td><strong>Total Expenses</strong></td><td class="val subtotal">${formatCurrency(totalExp)}</td></tr>`;
            let currentNetIncome = totalRev - totalExp; isHtml += `<tr><td><strong>NET INCOME (LOSS)</strong></td><td class="val grand-total ${currentNetIncome < 0 ? 'danger' : 'success'}">${formatCurrency(currentNetIncome)}</td></tr>`;
            document.getElementById('fs-income-table').innerHTML = isHtml;

            let begCapital = priorCapital + priorRetainedEarnings - priorDrawings; let endCapital = begCapital + currentNetIncome + currentAddlInvestment - currentDrawings;
            let eqHtml = `<tr><td>Owner's Equity, Beginning Balance</td><td class="val">${formatCurrency(begCapital)}</td></tr><tr><td class="indent">Add: Additional Investments</td><td class="val">${formatCurrency(currentAddlInvestment)}</td></tr><tr><td class="indent">Add: Net Income (Loss) for the period</td><td class="val ${currentNetIncome < 0 ? 'danger' : ''}">${formatCurrency(currentNetIncome)}</td></tr><tr><td class="indent">Less: Owner's Withdrawals / Drawings</td><td class="val danger">(${formatCurrency(currentDrawings)})</td></tr><tr><td><strong>OWNER'S EQUITY, ENDING BALANCE</strong></td><td class="val grand-total">${formatCurrency(endCapital)}</td></tr>`;
            document.getElementById('fs-equity-table').innerHTML = eqHtml;
            fsData.Equity['Retained Earnings'] = (fsData.Equity['Retained Earnings'] || 0) + currentNetIncome;

            let bsHtml = `<tr><td colspan="2" style="font-weight:bold; background:var(--bg)">ASSETS</td></tr>`; let totAsset = 0;
            Object.keys(fsData.Asset).forEach(acc => { bsHtml += `<tr><td class="indent">${acc}</td><td class="val">${formatCurrency(fsData.Asset[acc])}</td></tr>`; totAsset += fsData.Asset[acc]; });
            bsHtml += `<tr><td><strong>TOTAL ASSETS</strong></td><td class="val grand-total">${formatCurrency(totAsset)}</td></tr>`;
            let totLiab = 0, totEq = 0; bsHtml += `<tr><td colspan="2" style="font-weight:bold; background:var(--bg); padding-top:1rem;">LIABILITIES</td></tr>`;
            Object.keys(fsData.Liability).forEach(acc => { bsHtml += `<tr><td class="indent">${acc}</td><td class="val">${formatCurrency(fsData.Liability[acc])}</td></tr>`; totLiab += fsData.Liability[acc]; });
            bsHtml += `<tr><td><strong>Total Liabilities</strong></td><td class="val subtotal">${formatCurrency(totLiab)}</td></tr><tr><td colspan="2" style="font-weight:bold; background:var(--bg); padding-top:1rem;">OWNER'S EQUITY</td></tr>`;
            Object.keys(fsData.Equity).forEach(acc => { bsHtml += `<tr><td class="indent">${acc}</td><td class="val">${formatCurrency(fsData.Equity[acc])}</td></tr>`; totEq += fsData.Equity[acc]; });
            bsHtml += `<tr><td><strong>Total Equity</strong></td><td class="val subtotal">${formatCurrency(totEq)}</td></tr>`;
            let totLiabEq = totLiab + totEq; bsHtml += `<tr><td><strong>TOTAL LIABILITIES & EQUITY</strong></td><td class="val grand-total">${formatCurrency(totLiabEq)}</td></tr>`;
            document.getElementById('fs-bs-table').innerHTML = bsHtml;

            const balBadge = document.getElementById('balance-checker'); const difference = Math.abs(totAsset - totLiabEq);
            if (difference < 0.1) { balBadge.className = 'bal-ok'; balBadge.innerHTML = '⚖️ BALANCED (A = L + E)'; } else { balBadge.className = 'bal-err'; balBadge.innerHTML = `⚠️ OUT OF BALANCE: ₱ ${formatCurrency(difference)}`; }

            let cfHtml = `<tr><td colspan="2" style="font-weight:bold; background:var(--bg)">CASH FLOWS FROM OPERATING ACTIVITIES</td></tr><tr><td class="indent">Cash Received from Customers</td><td class="val">${formatCurrency(opIn)}</td></tr><tr><td class="indent">Cash Paid to Suppliers/Employees</td><td class="val">(${formatCurrency(opOut)})</td></tr><tr><td><strong>Net Cash from Operating</strong></td><td class="val subtotal">${formatCurrency(opIn - opOut)}</td></tr><tr><td colspan="2" style="font-weight:bold; background:var(--bg); padding-top:1rem;">CASH FLOWS FROM INVESTING ACTIVITIES</td></tr><tr><td class="indent">Purchase of Property/Equipment</td><td class="val">(${formatCurrency(invOut)})</td></tr><tr><td><strong>Net Cash from Investing</strong></td><td class="val subtotal">(${formatCurrency(invOut)})</td></tr><tr><td colspan="2" style="font-weight:bold; background:var(--bg); padding-top:1rem;">CASH FLOWS FROM FINANCING ACTIVITIES</td></tr><tr><td class="indent">Capital Injections / (Drawings) / Loans</td><td class="val">${formatCurrency(finIn)}</td></tr><tr><td><strong>Net Cash from Financing</strong></td><td class="val subtotal">${formatCurrency(finIn)}</td></tr><tr><td><strong>NET INCREASE (DECREASE) IN CASH</strong></td><td class="val grand-total">${formatCurrency((opIn - opOut) - invOut + finIn)}</td></tr><tr><td>Cash Balance, Beginning</td><td class="val">${formatCurrency(begCashBalance)}</td></tr><tr><td><strong>CASH BALANCE, ENDING</strong></td><td class="val grand-total" style="border-bottom: 4px double var(--accent); color: var(--accent);">${formatCurrency(begCashBalance + (opIn - opOut) - invOut + finIn)}</td></tr>`;
            document.getElementById('fs-cf-table').innerHTML = cfHtml;

            let tbHtml = `<tr><th style="background:var(--bg); text-align:left;">ACCOUNT TITLE</th><th style="background:var(--bg); text-align:right;">DEBIT</th><th style="background:var(--bg); text-align:right;">CREDIT</th></tr>`;
            let totalTBDebit = 0; let totalTBCredit = 0; 
            Object.keys(gl).sort((a, b) => gl[a].code.localeCompare(gl[b].code)).forEach(acc => {
                let rawBal = gl[acc].balance;
                if (Math.abs(rawBal) > 0.01) {
                    let isDebitCol = rawBal > 0; let displayBal = Math.abs(rawBal);
                    if (isDebitCol) { tbHtml += `<tr><td>${gl[acc].code} - ${acc}</td><td class="val">${formatCurrency(displayBal)}</td><td></td></tr>`; totalTBDebit += displayBal; } 
                    else { tbHtml += `<tr><td>${gl[acc].code} - ${acc}</td><td></td><td class="val">${formatCurrency(displayBal)}</td></tr>`; totalTBCredit += displayBal; }
                }
            });
            tbHtml += `<tr><td><strong>TOTALS</strong></td><td class="val grand-total">${formatCurrency(totalTBDebit)}</td><td class="val grand-total">${formatCurrency(totalTBCredit)}</td></tr>`;
            document.getElementById('fs-tb-table').innerHTML = tbHtml;
            document.getElementById('fs-notes-section').innerHTML = `<h4>Notes to Financial Statements</h4><p><strong>Note 1: Accounting Policy</strong><br>These statements conform to Double-Entry Bookkeeping. Revenues are recognized when earned (Credit normal), and expenses when incurred (Debit normal).</p><p><strong>Note 2: System Architecture</strong><br>The Unadjusted Trial Balance derives balances intrinsically from standard Debit/Credit mapping ensuring mathematical proof of A = L + E at any given period.</p>`;
        }

        function printFS() { document.body.classList.add('is-printing-fs'); window.print(); setTimeout(() => { document.body.classList.remove('is-printing-fs'); }, 500); }
        function generateAuditorPDF() { populateReportView(); document.getElementById('auditorPrintArea').classList.add('active-print'); document.getElementById('printArea').classList.remove('active-print'); window.print(); }
        function generateBIRPrint() { updateDashboard(); document.getElementById('printArea').classList.add('active-print'); document.getElementById('auditorPrintArea').classList.remove('active-print'); window.print(); }

        function drawChart(labels, salesData, expData, title) { const canvas = document.getElementById('financeChart') || document.getElementById('dashboardChart') || document.getElementById('salesChart') || document.getElementById('purchaseChart'); if (!canvas) return; const ctx = canvas.getContext('2d'); if(myChart) myChart.destroy(); const isDark = document.body.classList.contains('dark-mode'); Chart.defaults.color = isDark ? '#94a3b8' : '#64748b'; myChart = new Chart(ctx, { type: 'bar', data: { labels: labels, datasets: [ { label: 'Gross Sales', data: salesData, backgroundColor: '#059669', borderRadius: 4 }, { label: 'Gross Purchases', data: expData, backgroundColor: '#dc2626', borderRadius: 4 } ] }, options: { responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: title + ' Performance', font: {size: 14} } }, scales: { x: { grid: { color: isDark ? '#334155' : '#e2e8f0' } }, y: { grid: { color: isDark ? '#334155' : '#e2e8f0' } } } } }); }
        function drawPieChart(catData, title) { const canvas = document.getElementById('categoryChart') || document.getElementById('dashboardCategoryChart') || document.getElementById('salesBreakdownChart') || document.getElementById('purchaseBreakdownChart'); if (!canvas) return; const ctx = canvas.getContext('2d'); if(categoryChart) categoryChart.destroy(); const isDark = document.body.classList.contains('dark-mode'); Chart.defaults.color = isDark ? '#94a3b8' : '#64748b'; categoryChart = new Chart(ctx, { type: 'doughnut', data: { labels: Object.keys(catData), datasets: [{ data: Object.values(catData), backgroundColor: ['#dc2626', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b', '#94a3b8'], borderColor: isDark ? '#1e293b' : '#ffffff', borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: title + ' Expense Categories', font: {size: 14} }, legend: { position: 'right', labels: {boxWidth: 12} } } } }); }
        
               function renderTable() {
            const tbody = document.getElementById('tableBody');
            
            // FIX 1: Kung nabura na ang lumang tableBody ng bagong UI, itigil ang function para hindi mag-crash!
            if (!tbody) return; 

            const yearFilter = document.getElementById('filterYear').value; 
            const monthFilter = document.getElementById('filterMonth').value; 
            const searchTerm = document.getElementById('searchBar').value.toLowerCase(); 
            tbody.innerHTML = '';
            
            let filteredData = ledgerData.filter(row => inPeriod(row, yearFilter, monthFilter));
            if (currentTabView !== 'ALL' && currentTabView !== 'Dashboard' && currentTabView !== 'Accounting' && currentTabView !== 'Reports' && currentTabView !== 'FS' && currentTabView !== 'Breakdown') filteredData = filteredData.filter(row => row.type === currentTabView);
            if (searchTerm) { filteredData = filteredData.filter(row => String(row.payor || "").toLowerCase().includes(searchTerm) || String(row.tin || "").toLowerCase().includes(searchTerm) || String(row.ref || "").toLowerCase().includes(searchTerm) || String(row.particulars || "").toLowerCase().includes(searchTerm) || String(row.category || "").toLowerCase().includes(searchTerm) ); }
            
            let totSales = 0, totExp = 0;
            filteredData.sort((a, b) => { let valA = a[sortCol], valB = b[sortCol]; if(typeof valA === 'string') valA = valA.toLowerCase(); if(typeof valB === 'string') valB = valB.toLowerCase(); if (valA < valB) return sortAsc ? -1 : 1; if (valA > valB) return sortAsc ? 1 : -1; return 0; });
            
            filteredData.forEach(row => {
                const isVoid = row.status === 'Void'; const isClosing = row.type === 'Closing'; const isSetup = row.type === 'Setup';
                if (!isVoid && !isClosing && !isSetup) { if (row.type === 'Sales') totSales += row.gross; if (row.type === 'Expense') totExp += row.gross; }
                const tr = document.createElement('tr'); if(isVoid) tr.className = 'row-void'; if(isClosing) tr.className = 'row-closing';
                let bStyle = row.type === 'Sales' ? 'background:#dcfce7; color:#064e3b; border: 1px solid #10b981;' : (isClosing ? 'background:#e2e8f0; color:#334155; border: 1px solid #94a3b8;' : (isSetup ? 'background:#e0e7ff; color:#3730a3; border: 1px solid #6366f1;' : 'background:#fee2e2; color:#7f1d1d; border: 1px solid #dc2626;'));
                let linkHTML = row.attachment ? `<a href="${row.attachment}" target="_blank" style="color:var(--accent); text-decoration:none; margin-right:8px;">📎</a>` : ''; 
                const isLocked = isMonthLocked(row.month, row.date); let actionHTML = "";
                if (currentUserRole === 'admin') { if (isClosing) { actionHTML = `<span class="locked-badge" style="background:var(--primary-light)">System</span>`; } else if (isLocked) { actionHTML = `<span class="locked-badge">🔒 Locked</span>`; } else if (isVoid) { actionHTML = `<span class="locked-badge" style="background:var(--danger)">🚫 Voided</span>`; } else { actionHTML = `<button class="btn-action" style="background:#fef08a; color:#854d0e; padding: 6px; margin-right:5px; box-shadow:none;" onclick="editRecord('${row.id}')">✏️</button><button class="btn-action" style="background:#fee2e2; color:#991b1b; padding: 6px; box-shadow:none;" onclick="voidRecord('${row.id}')" title="Void Record">🗑️</button>`; } } else { actionHTML = `<span class="locked-badge" style="background:var(--primary-light)">👀 View</span>`; }
                const auditTrail = `<div style="font-size:0.7rem; color:var(--text-muted)">📝 ${row.createdBy || 'Sys'}</div>` + (row.modifiedBy ? `<div style="font-size:0.7rem; color:var(--danger)">✏️ ${row.modifiedBy}</div>` : '');
                let typeDisplay = row.type === 'Expense' ? 'Purchase' : row.type;
                if(row.taxType === 'Exempt') typeDisplay += ` <span style="font-size:0.6rem; background:#cbd5e1; color:#0f172a; padding:2px 4px; border-radius:4px; margin-left:5px;">EXEMPT</span>`;
                if(row.taxType === 'ZeroRated') typeDisplay += ` <span style="font-size:0.6rem; background:#38bdf8; color:#fff; padding:2px 4px; border-radius:4px; margin-left:5px;">ZERO</span>`;
                let displayDate = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date; let paymentRender = row.paymentMode || 'Cash';
                if(row.payRef && paymentRender !== 'Cash') paymentRender += `<br><span style="font-size:0.75rem; color:var(--accent); font-weight:bold;">#${row.payRef}</span>`;

                tr.innerHTML = `<td>${actionHTML}</td><td><strong>${displayDate}</strong></td><td><span style="font-size:0.8rem; color:var(--text-muted); font-weight:bold;">${row.month}</span></td><td><span style="${bStyle}; padding:4px 8px; border-radius:4px; font-weight:bold; font-size: 0.8rem;">${typeDisplay}</span></td><td><span style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">${row.category || ''}</span></td><td><strong>${row.payor}</strong></td><td style="font-size:0.85rem;">${row.particulars}</td><td style="font-family:monospace; font-size:0.85rem;">${row.tin}</td><td style="font-family:monospace; font-size:0.85rem; font-weight:bold;">${row.ref}</td><td>${paymentRender}</td><td style="text-align:right; font-family:'Courier New', monospace; font-weight:800; font-size:1.05rem;">${formatCurrency(row.gross)}</td><td style="text-align:right; font-family:'Courier New', monospace; font-weight:bold;">${formatCurrency(row.net)}</td><td style="text-align:right; font-family:'Courier New', monospace; color:var(--text-muted);">${formatCurrency(row.vat)}</td><td style="text-align:right; font-family:'Courier New', monospace; color:var(--accent); font-weight:bold;">${formatCurrency(row.ewt)}</td><td style="text-align:right; font-family:'Courier New', monospace; font-weight:bold;">${formatCurrency(row.cash)}</td><td>${isVoid ? '<span style="color:var(--danger); font-weight:bold;">VOID</span>' : auditTrail}</td><td style="text-align:center;">${linkHTML}</td>`;
                tbody.appendChild(tr);
            });

            // FIX 2: Check muna kung nag-e-exist ang mga filters bago palitan ang text
            if (document.getElementById('filt-sales')) document.getElementById('filt-sales').innerText = '₱ ' + formatCurrency(totSales); 
            if (document.getElementById('filt-expenses')) document.getElementById('filt-expenses').innerText = '₱ ' + formatCurrency(totExp); 
            if (document.getElementById('filt-net')) document.getElementById('filt-net').innerText = '₱ ' + formatCurrency(totSales - totExp);
        }


        function importExcel(event) {
            if(currentUserRole !== 'admin') return showToast("Admins Only", "error"); const file = event.target.files[0]; if (!file) return; 
            showLoading("AI Smart Matrix: Scanning File..."); const reader = new FileReader();
            
            reader.onload = function(e) {
                try {
                    const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, {type: 'array'}); let newRecords = []; let imported = 0;
                    const smartMap = { date: ["DATE", "TRANSACTION DATE", "PETSA"], payor: ["CUSTOMER NAME", "SUPPLIER NAME", "PAID TO", "RECEIVED FROM", "CONTACT", "NAME", "PAYOR", "CLIENT", "VENDOR"], particulars: ["PARTICULARS", "DESCRIPTION", "MEMO", "DETAILS"], ref: ["INVOICE NO.", "REFERENCE", "REF", "S.I.", "VOUCHER/REF NO.", "OR/REF NO.", "NUM", "NO."], tin: ["TIN", "TAX REGISTRATION NUMBER", "CLIENT_TIN", "VENDOR_TIN"], gross: ["GROSS SALES", "GROSS PURCHASE", "GROSS AMOUNT", "GROSS", "TOTAL", "AMOUNT", "TOTAL SALES", "TOTAL PURCHASES"], net: ["VATABLE SALES", "VATABLE PURCHASE", "NET", "SUBTOTAL", "TAXABLENETOFVAT", "OTHERTHANCAPITALGOODS"], vat: ["OUTPUT VAT", "INPUT VAT", "VAT", "TAX AMOUNT", "TAX"], ewt: ["EWT", "CWT", "CREDITABLE WITHHOLDING TAX", "EXPANDED WITHHOLDING TAX"], cash: ["CASH", "NET CASH", "PAYABLE", "DEBIT CASH", "CREDIT CASH"] };
                    const findCol = (headers, keys) => { return headers.findIndex(h => h && keys.includes(String(h).toUpperCase().replace(/[^A-Z]/g, '').trim())); };

                    function parseExcelDate(val) { if (!val) return ""; if (typeof val === 'string' && val.match(/^\d{4}-\d{2}-\d{2}$/)) return val; try { if (typeof val === 'number') { const date = new Date(Math.round((val - 25569) * 86400 * 1000)); if (isNaN(date.getTime())) return val.toString(); return date.toISOString().split('T')[0]; } const d = new Date(val); if (!isNaN(d.getTime())) { const offset = d.getTimezoneOffset() * 60000; const localDate = new Date(d.getTime() - offset); return localDate.toISOString().split('T')[0]; } } catch(e) { return val.toString(); } return val.toString(); }

                    workbook.SheetNames.forEach(sheetName => {
                        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {header: 1, defval: ""});
                        if (rows.length < 2) return;
                        let colMap = {}; let headers = rows[0]; let currentMode = null;
                        const sheetUpper = sheetName.toUpperCase();
                        if (sheetUpper.includes("SALES") || sheetUpper.includes("RECEIPT") || sheetUpper.includes("INCOME")) currentMode = 'Sales';
                        else if (sheetUpper.includes("PURCHASE") || sheetUpper.includes("DISBURSE") || sheetUpper.includes("EXPENSE") || sheetUpper.includes("VENDOR")) currentMode = 'Expense';

                        const cleanHeaders = headers.map(h => String(h).toUpperCase().replace(/[^A-Z]/g, ''));
                        Object.keys(smartMap).forEach(key => { let idx = findCol(cleanHeaders, smartMap[key].map(k => k.replace(/[^A-Z]/g, ''))); if (idx !== -1) colMap[key] = idx; });
                        if (Object.keys(colMap).length < 3 && rows.length > 2) { headers = rows[1]; const cleanHeaders2 = headers.map(h => String(h).toUpperCase().replace(/[^A-Z]/g, '')); Object.keys(smartMap).forEach(key => { let idx = findCol(cleanHeaders2, smartMap[key].map(k => k.replace(/[^A-Z]/g, ''))); if (idx !== -1) colMap[key] = idx; }); }

                        if (Object.keys(colMap).length >= 3 && colMap.gross !== undefined) {
                            const startRow = (headers === rows[1]) ? 2 : 1;
                            for (let i = startRow; i < rows.length; i++) {
                                const row = rows[i]; if (!row[colMap.date] || row[colMap.date] === "") continue;
                                let grossVal = parseNum(row[colMap.gross]); if (grossVal === 0 && colMap.cash !== undefined) grossVal = parseNum(row[colMap.cash]); if (grossVal === 0) continue;
                                const dateStr = parseExcelDate(row[colMap.date]); let calculatedMonth = "UNKNOWN";
                                if (dateStr.includes('-')) { calculatedMonth = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"][parseInt(dateStr.split('-')[1], 10) - 1] || "UNKNOWN"; }
                                let netVal = colMap.net !== undefined ? parseNum(row[colMap.net]) : 0; let vatVal = colMap.vat !== undefined ? parseNum(row[colMap.vat]) : 0;
                                if (netVal === 0) netVal = grossVal / 1.12; if (vatVal === 0 && netVal !== grossVal) vatVal = grossVal - netVal;

                                newRecords.push({ id: new Date().getTime() + imported + Math.floor(Math.random() * 1000), date: dateStr, month: calculatedMonth, type: currentMode || 'Sales', payor: String(row[colMap.payor] || "Unknown"), address: String(row[colMap.address] || ""), particulars: String(row[colMap.particulars] || "Imported via AI Smart Matrix"), tin: String(row[colMap.tin] || ""), ref: String(row[colMap.ref] || ""), taxType: vatVal > 0.1 ? 'Vatable' : 'Exempt', category: currentMode === 'Expense' ? "Miscellaneous Expense" : "Sales Revenue", gross: r2(grossVal), net: r2(netVal), vat: r2(vatVal), ewt: colMap.ewt !== undefined ? r2(parseNum(row[colMap.ewt])) : 0, cash: colMap.cash !== undefined ? r2(parseNum(row[colMap.cash])) : r2(grossVal), paymentMode: 'Cash', payRef: '', status: 'Active', createdBy: currentUserRole, createdAt: new Date().toISOString() });
                                imported++;
                            }
                        }
                    });
                    
                    if (imported === 0) { hideLoading(); return showToast("AI Error: Cannot recognize format.", "error"); } 
                    ledgerData.push(...newRecords); window.ledgerData = ledgerData; logAudit('SYSTEM', 'SYS-IMPORT', `Imported ${imported} records via Excel.`);
                    document.getElementById('filterYear').value = 'ALL'; document.getElementById('filterMonth').value = 'ALL'; switchTab('ALL', document.querySelectorAll('.tab-btn')[0]);
                    updateDashboard(); syncLocalCache();
                    if (isSupabaseCloud) { showLoading("Syncing Cloud Database..."); window.supabaseBridge.withSuccessHandler(function() { hideLoading(); showToast(`✅ Success: ${imported} records imported!`, "success"); }).saveMultipleRecords(newRecords); } else { hideLoading(); showToast(`✅ Offline Success: ${imported} records imported!`, "success"); }
                } catch (error) { hideLoading(); showToast("Import Failed: " + error.message, "error"); console.error(error); } 
                event.target.value = ""; 
            }; 
            reader.readAsArrayBuffer(file);
        }
        
        function exportExcel() {
            if (ledgerData.length === 0) return showToast("No data to export", "error"); 
            const yearFilter = document.getElementById('filterYear').value; const monthFilter = document.getElementById('filterMonth').value; 
            let baseData = ledgerData.filter(r => r.status !== 'Void' && r.type !== 'Closing' && r.type !== 'Setup');
            if (yearFilter !== 'ALL') baseData = baseData.filter(row => row.date && String(row.date).includes(yearFilter)); if (monthFilter !== 'ALL') baseData = baseData.filter(row => row.month === monthFilter);
            const quarterFilter = document.getElementById('quarterSelect')?.value || 'ALL';
            if (quarterFilter !== 'ALL') {
                const quarterMonths = { Q1: ['JANUARY','FEBRUARY','MARCH'], Q2: ['APRIL','MAY','JUNE'], Q3: ['JULY','AUGUST','SEPTEMBER'], Q4: ['OCTOBER','NOVEMBER','DECEMBER'] };
                baseData = baseData.filter(row => (quarterMonths[quarterFilter] || []).includes(String(row.month || '').toUpperCase()));
            }
            
            const cleanStr = (str) => { if (!str) return ""; return String(str).toUpperCase().replace(/Ñ/g, 'N').replace(/ñ/g, 'N').replace(/,/g, '').replace(/[\r\n]+/g, ' ').replace(/[^A-Z0-9\s.\-]/g, '').substring(0, 50).trim(); };
            let salesFormat = []; let purchaseFormat = [];

            baseData.forEach(row => {
                let tin = (row.tin && String(row.tin).trim() !== "") ? String(row.tin).replace(/[^0-9]/g, '') : "000000000"; if(tin.length < 9) tin = tin.padEnd(9, '0'); if(tin.length > 14) tin = tin.substring(0, 14); 
                let isCorp = String(row.payor).toUpperCase().includes('CORP') || String(row.payor).toUpperCase().includes('INC') || String(row.payor).toUpperCase().includes('LTD') || String(row.payor).toUpperCase().includes('CO');
                let companyName = isCorp ? cleanStr(row.payor) : ""; let lastName = !isCorp ? cleanStr(String(row.payor).split(' ').pop()) : ""; let firstName = !isCorp ? cleanStr(String(row.payor).split(' ').slice(0, -1).join(' ')) : ""; let address = cleanStr(row.address) || "NONE";
                let exempt = row.taxType === 'Exempt' ? row.gross : 0.00; let zeroRated = row.taxType === 'ZeroRated' ? row.gross : 0.00; let taxable = row.taxType === 'Vatable' ? row.net : 0.00;

                if (row.type === 'Sales') { salesFormat.push({ "client_TIN": tin, "companyName": companyName, "lastName": lastName, "firstName": firstName, "middleName": "", "address1": address, "address2": "", "exempt": parseFloat(exempt.toFixed(2)), "zeroRated": parseFloat(zeroRated.toFixed(2)), "taxableNetofVat": parseFloat(taxable.toFixed(2)), "vatRate": 12.0, "outputVat": parseFloat(row.vat.toFixed(2)), "totalSales": parseFloat((row.net + row.vat).toFixed(2)), "grossTaxable": parseFloat(row.gross.toFixed(2)) }); } 
                else if (row.type === 'Expense') { if (row.category !== 'Salaries & Wages') { purchaseFormat.push({ "Vendor_TIN": tin, "companyName": companyName, "lastName": lastName, "firstName": firstName, "middleName": "", "address1": address, "address2": "", "exempt": parseFloat(exempt.toFixed(2)), "zeroRated": parseFloat(zeroRated.toFixed(2)), "services": 0.00, "capitalGoods": 0.00, "otherThancapitalGoods": parseFloat(taxable.toFixed(2)), "taxableNetofVat": parseFloat(taxable.toFixed(2)), "vatRate": 12.0, "inputVat": parseFloat(row.vat.toFixed(2)), "totalPurchases": parseFloat((row.net + row.vat).toFixed(2)) }); } }
            });

            const workbook = XLSX.utils.book_new(); 
            if (salesFormat.length > 0) XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(salesFormat), "R_Sales");
            if (purchaseFormat.length > 0) XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(purchaseFormat), "R_Purchases");
            if (workbook.SheetNames.length === 0) return showToast("No valid data matches your filter", "error"); 
            XLSX.writeFile(workbook, `Relief_Template_Export_${yearFilter}_${monthFilter}.xlsx`); showToast("Excel Template Ready for Upload!", "success");
        }

        function exportBooksOfAccounts() {
            const yearFilter = document.getElementById('filterYear').value; const monthFilter = document.getElementById('filterMonth').value;
            let baseData = ledgerData.filter(r => r.status !== 'Void' && r.type !== 'Closing');
            if (yearFilter !== 'ALL') { baseData = baseData.filter(row => { let cleanDate = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date; return cleanDate && String(cleanDate).includes(yearFilter); }); }
            if (monthFilter !== 'ALL') baseData = baseData.filter(row => row.month === monthFilter);
            if (baseData.length === 0) return showToast("No valid data to generate Books of Accounts", "error");
            
            baseData.sort((a, b) => new Date(a.date) - new Date(b.date));
            let generalJournal = [], generalLedger = [], salesBook = [], purchaseBook = [], crj = [], cdj = [];
            
            baseData.forEach(row => {
                let strictGross = parseNum(row.gross); let strictEwt = parseNum(row.ewt); let strictCash = strictGross - strictEwt; 
                let strictNet = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? strictGross : parseNum(row.net);
                let strictVat = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? 0 : parseNum(row.vat);
                if (Math.abs((strictNet + strictVat) - strictGross) > 0.1) { strictNet = strictGross - strictVat; }
                let vatable = 0, exempt = 0, zeroRated = 0; if (row.taxType === 'Exempt') exempt = strictNet; else if (row.taxType === 'ZeroRated') zeroRated = strictNet; else vatable = strictNet;
                let refNo = row.ref || "SYS-GEN"; let particulars = row.particulars || "To record transaction"; let categoryName = row.category || (row.type === 'Sales' ? "Sales Revenue" : "Miscellaneous Expense"); let coaInfo = getCoaDetails(categoryName, row.type); let isDebitSetup = coaInfo.normal === 'Debit'; let cleanDateStr = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date;

                if (row.type === 'Setup') {
                    generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": categoryName, "Debit": isDebitSetup ? strictGross : 0, "Credit": !isDebitSetup ? strictGross : 0 }); generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Retained Earnings", "Debit": !isDebitSetup ? strictGross : 0, "Credit": isDebitSetup ? strictGross : 0 });
                } else if (row.type === 'Sales') {
                    salesBook.push({ "Date": cleanDateStr, "Invoice No.": refNo, "Customer Name": row.payor, "TIN": row.tin, "Address": row.address, "Particulars": particulars, "Gross Sales": strictGross, "Vatable Sales": vatable, "Output VAT": strictVat, "Exempt Sales": exempt, "Zero-Rated Sales": zeroRated }); 
                    crj.push({ "Date": cleanDateStr, "OR/Ref No.": refNo, "Received From": row.payor, "Particulars": particulars, "Debit Cash": strictCash, "Debit CWT": strictEwt, "Credit Sales": strictNet, "Credit Output VAT": strictVat });
                    generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Cash in Bank / on Hand", "Debit": strictCash, "Credit": 0 }); if (strictEwt > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Creditable Withholding Tax (CWT)", "Debit": strictEwt, "Credit": 0 }); generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": categoryName, "Debit": 0, "Credit": strictNet }); if (strictVat > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Output VAT Payable", "Debit": 0, "Credit": strictVat });
                } else if (row.type === 'Expense') {
                    if (categoryName !== 'Salaries & Wages') { purchaseBook.push({ "Date": cleanDateStr, "Reference": refNo, "Supplier Name": row.payor, "TIN": row.tin, "Address": row.address, "Particulars": particulars, "Gross Purchase": strictGross, "Vatable Purchase": vatable, "Input VAT": strictVat, "Exempt Purchase": exempt, "Zero-Rated Purchase": zeroRated, "EWT": strictEwt }); }
                    cdj.push({ "Date": cleanDateStr, "Voucher/Ref No.": refNo, "Paid To": row.payor, "Particulars": particulars, "Debit Expense": strictNet, "Debit Input VAT": strictVat, "Credit Cash": strictCash, "Credit EWT Payable": strictEwt });
                    generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": categoryName, "Debit": strictNet, "Credit": 0 }); if (strictVat > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Input VAT", "Debit": strictVat, "Credit": 0 }); generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Cash in Bank / on Hand", "Debit": 0, "Credit": strictCash }); if (strictEwt > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "EWT Payable", "Debit": 0, "Credit": strictEwt });
                }
            });

            let ledgerMap = {}; generalJournal.forEach(entry => { if (!entry["Account Title"]) return; const acc = entry["Account Title"]; if(!ledgerMap[acc]) ledgerMap[acc] = []; ledgerMap[acc].push(entry); });
            Object.keys(ledgerMap).sort().forEach(acc => {
                let balance = 0; const isDebitNormal = ["Cash", "Receivable", "Tax", "Expense", "Input VAT", "Cost", "Supplies", "Utilities", "Transportation", "Salaries", "Rent", "Miscellaneous", "Fees", "Creditable", "Drawings", "Inventory", "Equipment", "Property"].some(term => acc.includes(term)) && !acc.includes("Payable");
                ledgerMap[acc].forEach(entry => { if (isDebitNormal) balance += (entry.Debit - entry.Credit); else balance += (entry.Credit - entry.Debit); generalLedger.push({ "Account Title": acc, "Date": entry.Date, "Ref": entry.Ref, "Debit": entry.Debit || 0, "Credit": entry.Credit || 0, "Running Balance": r2(balance) }); });
                generalLedger.push({ "Account Title": "", "Date": "", "Ref": "", "Debit": null, "Credit": null, "Running Balance": null }); 
            });

            const periodStr = monthFilter !== 'ALL' ? `${monthFilter} ${yearFilter}` : `Year ${yearFilter}`;
            function createFormattedSheet(dataArray, bookTitle) {
                if (dataArray.length === 0) return null; let keys = Object.keys(dataArray[0]);
                if (bookTitle !== "General Ledger") { let totals = {}; keys.forEach((k, i) => totals[k] = i === 0 ? "TOTAL" : null); dataArray.forEach(row => { keys.forEach(k => { if (typeof row[k] === 'number') { totals[k] = (totals[k] || 0) + row[k]; } }); }); dataArray.push({}); dataArray.push(totals); }
                const ws = XLSX.utils.json_to_sheet(dataArray, { origin: "A6" }); XLSX.utils.sheet_add_aoa(ws, [ [SYS_COMP_NAME], ["TIN: " + SYS_COMP_TIN], [bookTitle.toUpperCase()], ["For the Period: " + periodStr], [] ], { origin: "A1" });
                let colWidths = keys.map(key => { let maxLen = key.length; dataArray.forEach(row => { let val = row[key]; if (val !== null && val !== undefined) { let len = val.toString().length; if (typeof val === 'number') len += 4; if (len > maxLen) maxLen = len; } }); return { wch: Math.min(maxLen + 3, 50) }; }); ws['!cols'] = colWidths; return ws;
            }

            const workbook = XLSX.utils.book_new();
            let wsGJ = createFormattedSheet(generalJournal, "General Journal"); if(wsGJ) XLSX.utils.book_append_sheet(workbook, wsGJ, "General Journal");
            let wsGL = createFormattedSheet(generalLedger, "General Ledger"); if(wsGL) XLSX.utils.book_append_sheet(workbook, wsGL, "General Ledger");
            let wsSJ = createFormattedSheet(salesBook, "Sales Journal"); if(wsSJ) XLSX.utils.book_append_sheet(workbook, wsSJ, "Sales Journal");
            let wsPJ = createFormattedSheet(purchaseBook, "Purchase Journal"); if(wsPJ) XLSX.utils.book_append_sheet(workbook, wsPJ, "Purchase Journal");
            let wsCRJ = createFormattedSheet(crj, "Cash Receipts Journal"); if(wsCRJ) XLSX.utils.book_append_sheet(workbook, wsCRJ, "Cash Receipts");
            let wsCDJ = createFormattedSheet(cdj, "Cash Disbursements Journal"); if(wsCDJ) XLSX.utils.book_append_sheet(workbook, wsCDJ, "Cash Disbursements");

            if (workbook.SheetNames.length === 0) return showToast("No generated books to export.", "error");
            XLSX.writeFile(workbook, `BIR_Books_of_Accounts_${yearFilter}_${monthFilter}.xlsx`); showToast("Books of Accounts exported in Excel!", "success");
        }

        function generateLooseLeafPDF() {
            const yearFilter = document.getElementById('filterYear').value; const monthFilter = document.getElementById('filterMonth').value;
            let baseData = ledgerData.filter(r => r.status !== 'Void' && r.type !== 'Closing');
            if (yearFilter !== 'ALL') { baseData = baseData.filter(row => { let cleanDate = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date; return cleanDate && String(cleanDate).includes(yearFilter); }); }
            if (monthFilter !== 'ALL') baseData = baseData.filter(row => row.month === monthFilter);
            if (baseData.length === 0) return showToast("No valid data to generate PDF Books of Accounts", "error");
            baseData.sort((a, b) => new Date(a.date) - new Date(b.date));
            let generalJournal = [], generalLedger = [], salesBook = [], purchaseBook = [], crj = [], cdj = [];
            
            baseData.forEach(row => {
                let strictGross = parseNum(row.gross); let strictEwt = parseNum(row.ewt); let strictCash = strictGross - strictEwt; let strictNet = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? strictGross : parseNum(row.net); let strictVat = (row.taxType === 'Exempt' || row.taxType === 'ZeroRated') ? 0 : parseNum(row.vat);
                if (Math.abs((strictNet + strictVat) - strictGross) > 0.1) { strictNet = strictGross - strictVat; }
                let vatable = 0, exempt = 0, zeroRated = 0; if (row.taxType === 'Exempt') exempt = strictNet; else if (row.taxType === 'ZeroRated') zeroRated = strictNet; else vatable = strictNet;
                let refNo = row.ref || "SYS-GEN"; let particulars = row.particulars || "To record transaction"; let categoryName = row.category || (row.type === 'Sales' ? "Sales Revenue" : "Miscellaneous Expense"); let coaInfo = getCoaDetails(categoryName, row.type); let isDebitSetup = coaInfo.normal === 'Debit'; let cleanDateStr = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date;

                if (row.type === 'Setup') {
                    generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": categoryName, "Debit": isDebitSetup ? strictGross : 0, "Credit": !isDebitSetup ? strictGross : 0 }); generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Retained Earnings", "Debit": !isDebitSetup ? strictGross : 0, "Credit": isDebitSetup ? strictGross : 0 });
                } else if (row.type === 'Sales') {
                    salesBook.push({ "Date": cleanDateStr, "Invoice No.": refNo, "Customer Name": row.payor, "TIN": row.tin, "Particulars": particulars, "Gross Sales": strictGross, "Vatable Sales": vatable, "Output VAT": strictVat, "Exempt": exempt, "Zero-Rated": zeroRated }); 
                    crj.push({ "Date": cleanDateStr, "OR/Ref No.": refNo, "Received From": row.payor, "Particulars": particulars, "Debit Cash": strictCash, "Debit CWT": strictEwt, "Credit Sales": strictNet, "Credit Output VAT": strictVat });
                    generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Cash in Bank / on Hand", "Debit": strictCash, "Credit": 0 }); if (strictEwt > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Creditable Withholding Tax (CWT)", "Debit": strictEwt, "Credit": 0 }); generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": categoryName, "Debit": 0, "Credit": strictNet }); if (strictVat > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Output VAT Payable", "Debit": 0, "Credit": strictVat });
                } else if (row.type === 'Expense') {
                    if (categoryName !== 'Salaries & Wages') { purchaseBook.push({ "Date": cleanDateStr, "Reference": refNo, "Supplier Name": row.payor, "TIN": row.tin, "Particulars": particulars, "Gross Purchase": strictGross, "Vatable Purchase": vatable, "Input VAT": strictVat, "Exempt": exempt, "Zero-Rated": zeroRated, "EWT": strictEwt }); }
                    cdj.push({ "Date": cleanDateStr, "Voucher/Ref No.": refNo, "Paid To": row.payor, "Particulars": particulars, "Debit Expense": strictNet, "Debit Input VAT": strictVat, "Credit Cash": strictCash, "Credit EWT Payable": strictEwt });
                    generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": categoryName, "Debit": strictNet, "Credit": 0 }); if (strictVat > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Input VAT", "Debit": strictVat, "Credit": 0 }); generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "Cash in Bank / on Hand", "Debit": 0, "Credit": strictCash }); if (strictEwt > 0) generalJournal.push({ "Date": cleanDateStr, "Ref": refNo, "Account Title": "EWT Payable", "Debit": 0, "Credit": strictEwt });
                }
            });

            let ledgerMap = {}; generalJournal.forEach(entry => { if (!entry["Account Title"]) return; const acc = entry["Account Title"]; if(!ledgerMap[acc]) ledgerMap[acc] = []; ledgerMap[acc].push(entry); });
            Object.keys(ledgerMap).sort().forEach(acc => {
                let balance = 0; const isDebitNormal = ["Cash", "Receivable", "Tax", "Expense", "Input VAT", "Cost", "Supplies", "Utilities", "Transportation", "Salaries", "Rent", "Miscellaneous", "Fees", "Creditable", "Drawings", "Inventory", "Equipment", "Property"].some(term => acc.includes(term)) && !acc.includes("Payable");
                ledgerMap[acc].forEach(entry => { if (isDebitNormal) balance += (entry.Debit - entry.Credit); else balance += (entry.Credit - entry.Debit); generalLedger.push({ "Account Title": acc, "Date": entry.Date, "Ref": entry.Ref, "Debit": entry.Debit || 0, "Credit": entry.Credit || 0, "Running Balance": r2(balance) }); }); generalLedger.push({ "Account Title": "", "Date": "", "Ref": "", "Debit": null, "Credit": null, "Running Balance": null }); 
            });

            const periodStr = monthFilter !== 'ALL' ? `${monthFilter} ${yearFilter}` : `Year ${yearFilter}`;
            function buildHtmlTable(dataArray, bookTitle) {
                if (dataArray.length === 0) return ""; let keys = Object.keys(dataArray[0]); let html = `<div class="loose-leaf-book"><div class="loose-leaf-header"><h2>${SYS_COMP_NAME}</h2><p>VAT REG TIN: ${SYS_COMP_TIN}</p><p>${SYS_COMP_ADDRESS}</p><h3>${bookTitle}</h3><p>For the Period: ${periodStr}</p></div><table class="loose-leaf-table"><thead><tr>`; keys.forEach(k => html += `<th>${k}</th>`); html += `</tr></thead><tbody>`; let totals = {}; keys.forEach(k => totals[k] = 0);
                
                dataArray.forEach(row => {
                    if(row[keys[0]] === "") { html += `<tr><td colspan="${keys.length}">&nbsp;</td></tr>`; } 
                    else { html += `<tr>`; keys.forEach(k => { let val = row[k]; if (typeof val === 'number') { totals[k] += val; html += `<td class="val-col">${formatCurrency(val)}</td>`; } else { html += `<td>${val || ''}</td>`; } }); html += `</tr>`; }
                });

                if (bookTitle !== "General Ledger") { html += `<tr class="total-row">`; keys.forEach((k, i) => { if (i === 0) html += `<td>TOTAL</td>`; else if (typeof dataArray[0][k] === 'number') html += `<td class="val-col">${formatCurrency(totals[k])}</td>`; else html += `<td></td>`; }); html += `</tr>`; }
                html += `</tbody></table></div>`; return html;
            }

            let fullHtml = ""; fullHtml += buildHtmlTable(generalJournal, "General Journal"); fullHtml += buildHtmlTable(generalLedger, "General Ledger"); fullHtml += buildHtmlTable(salesBook, "Sales Journal"); fullHtml += buildHtmlTable(purchaseBook, "Purchase Journal"); fullHtml += buildHtmlTable(crj, "Cash Receipts Journal"); fullHtml += buildHtmlTable(cdj, "Cash Disbursements Journal");

            document.getElementById('looseLeafPrintArea').innerHTML = fullHtml; document.body.classList.add('is-printing-looseleaf');
            window.print(); setTimeout(() => { document.body.classList.remove('is-printing-looseleaf'); }, 500);
        }

        function openValidatorModal() { document.getElementById('validatorModal').style.display = 'block'; document.getElementById('datFileInput').value = ''; document.getElementById('valTotalLines').innerText = '0'; document.getElementById('valTotalErrors').innerText = '0'; document.getElementById('validatorLog').innerHTML = '<div style="text-align:center; color: var(--text-muted); padding: 20px;">Upload DAT file to begin strict validation.</div>'; }

        document.getElementById('datFileInput').addEventListener('change', function(e) {
            const file = e.target.files[0]; if (!file) return; const reader = new FileReader();
            reader.onload = function(e) {
                const lines = e.target.result.split('\n'); let errorCount = 0; let logHtml = ''; let validLines = 0; const invalidCharsRegex = /[ñÑ“”]/; 
                lines.forEach((rawLine, index) => {
                    const line = rawLine.replace(/\r/g, ''); if (line.trim() === '') return; validLines++; let lineErrors = []; const cols = line.split(',');
                    if (invalidCharsRegex.test(line)) lineErrors.push("Invalid character detected (e.g., ñ, Ñ). Palitan ng N.");
                    if (cols.length < 5) lineErrors.push(`Format Error: Kulang ang columns. Hindi ito standard RELIEF format.`); else { cols.forEach((col, colIndex) => { let val = col.trim(); if (col.length !== val.length && val !== '') lineErrors.push(`Col ${colIndex + 1}: May invisible space ("${col}").`); if (val.replace(/-/g, '').length === 9 && val.includes('-')) lineErrors.push(`Col ${colIndex + 1}: Bawal ang dash (-) sa TIN.`); if (val.includes('"') && /\d,\d{3}/.test(val)) lineErrors.push(`Col ${colIndex + 1}: Bawal ang comma (,) sa amount.`); }); }
                    if (lineErrors.length > 0) { errorCount++; logHtml += `<div style="border-bottom: 1px solid rgba(255,255,255,0.05); padding: 10px 0;"><span style="background: #334155; color:white; padding: 2px 6px; border-radius: 4px; font-weight: bold; margin-right: 5px;">Line ${index + 1}</span> <span style="color: #94a3b8; word-break: break-all;">${line.substring(0, 50)}...</span><br>${lineErrors.map(err => `<span style="color: #fca5a5; display: block; margin-top: 6px; font-weight: 600;">✖ ${err}</span>`).join('')}</div>`; }
                });
                document.getElementById('valTotalLines').innerText = validLines; const errElement = document.getElementById('valTotalErrors'); errElement.innerText = errorCount;
                if (errorCount === 0) { errElement.style.color = 'var(--success)'; document.getElementById('validatorLog').innerHTML = `<div style="text-align:center; padding: 30px; color: var(--success);"><span style="font-size: 1.2rem; font-weight: bold;">PERFECT! Walang format errors.</span><br>Ready to import sa BIR Validation Tool.</div>`; } else { errElement.style.color = 'var(--danger)'; document.getElementById('validatorLog').innerHTML = logHtml; }
            }; reader.readAsText(file);
        });

        function openBirProfileModal() {
            const savedProfile = JSON.parse(localStorage.getItem('degz_bir_profile') || "{}");
            document.getElementById('birTin').value = savedProfile.tin || ""; document.getElementById('birBranch').value = savedProfile.branch || "000"; document.getElementById('birRDO').value = savedProfile.rdo || "000"; document.getElementById('birClass').value = savedProfile.classification || "NON-INDIVIDUAL"; document.getElementById('birCycle').value = savedProfile.cycle || "Q"; document.getElementById('birCalendar').value = savedProfile.calendar || "C";
            document.getElementById('birRegName').value = savedProfile.regName || ""; document.getElementById('birLName').value = savedProfile.lName || ""; document.getElementById('birFName').value = savedProfile.fName || ""; document.getElementById('birMName').value = savedProfile.mName || ""; document.getElementById('birTradeName').value = savedProfile.tradeName || ""; document.getElementById('birSubSt').value = savedProfile.subSt || ""; document.getElementById('birStreet').value = savedProfile.street || ""; document.getElementById('birBrgy').value = savedProfile.brgy || ""; document.getElementById('birCity').value = savedProfile.city || ""; document.getElementById('birProv').value = savedProfile.prov || ""; document.getElementById('birZip').value = savedProfile.zip || "";
            toggleBirClass(); updateModalYearFilter(); document.getElementById('birProfileModal').style.display = 'block';
        }

        function toggleBirClass() { const cls = document.getElementById('birClass').value; if(cls === 'INDIVIDUAL') { document.getElementById('grpRegName').style.display = 'none'; document.getElementById('grpLName').style.display = 'flex'; document.getElementById('grpFName').style.display = 'flex'; document.getElementById('grpMName').style.display = 'flex'; } else { document.getElementById('grpRegName').style.display = 'flex'; document.getElementById('grpLName').style.display = 'none'; document.getElementById('grpFName').style.display = 'none'; document.getElementById('grpMName').style.display = 'none'; } }

        function executeRELIEFDat() {
            const yearFilter = document.getElementById('birModalYear').value; const qFilter = document.getElementById('birModalQuarter').value;
            if(yearFilter === 'ALL') return showToast("Pumili ng specific year para makagawa ng file.", "error");
            const profile = { tin: document.getElementById('birTin').value, branch: document.getElementById('birBranch').value, rdo: document.getElementById('birRDO').value, classification: document.getElementById('birClass').value, cycle: document.getElementById('birCycle').value, calendar: document.getElementById('birCalendar').value, regName: document.getElementById('birRegName').value, lName: document.getElementById('birLName').value, fName: document.getElementById('birFName').value, mName: document.getElementById('birMName').value, tradeName: document.getElementById('birTradeName').value, subSt: document.getElementById('birSubSt').value, street: document.getElementById('birStreet').value, brgy: document.getElementById('birBrgy').value, city: document.getElementById('birCity').value, prov: document.getElementById('birProv').value, zip: document.getElementById('birZip').value };
            if (!profile.tin) return showToast("Owner TIN is required!", "error"); localStorage.setItem('degz_bir_profile', JSON.stringify(profile)); document.getElementById('birProfileModal').style.display = 'none';
            
            let taxMonth = ""; let fileMonth = "";
            if (qFilter === 'Q1') { taxMonth = `03/31/${yearFilter}`; fileMonth = "03"; } else if (qFilter === 'Q2') { taxMonth = `06/30/${yearFilter}`; fileMonth = "06"; } else if (qFilter === 'Q3') { taxMonth = `09/30/${yearFilter}`; fileMonth = "09"; } else if (qFilter === 'Q4') { taxMonth = `12/31/${yearFilter}`; fileMonth = "12"; }
            const quarters = { 'Q1': ['JANUARY', 'FEBRUARY', 'MARCH'], 'Q2': ['APRIL', 'MAY', 'JUNE'], 'Q3': ['JULY', 'AUGUST', 'SEPTEMBER'], 'Q4': ['OCTOBER', 'NOVEMBER', 'DECEMBER'] }; const validMonths = quarters[qFilter];
            
            let salesSummary = {}, purchaseSummary = {}; let tsExempt = 0, tsZero = 0, tsTaxable = 0, tsVat = 0; let tpExempt = 0, tpZero = 0, tpTaxable = 0, tpVat = 0;
            const cleanStr = (str) => { if (!str) return ""; return String(str).toUpperCase().replace(/Ñ/g, 'N').replace(/ñ/g, 'N').replace(/,/g, '').replace(/"/g, '').replace(/[\r\n]+/g, ' ').replace(/[^A-Z0-9\s.\-]/g, ' ').substring(0, 50).trim(); };
            const fQTin = (val) => { let v = String(val).trim(); return v ? '"' + v + '"' : '""'; }; const fQStr = (val) => { let v = String(val).trim(); return v ? '"' + v + '"' : '""'; };

            let tinCln = cleanStr(profile.tin).replace(/[^0-9]/g, '').substring(0, 9).padEnd(9, '0'); let reg = cleanStr(profile.regName); let ln = cleanStr(profile.lName); let fn = cleanStr(profile.fName); let mn = cleanStr(profile.mName); let trd = cleanStr(profile.tradeName); let add1 = cleanStr([profile.subSt, profile.street, profile.brgy].filter(Boolean).join(' ')); let add2 = cleanStr([profile.city, profile.prov, profile.zip].filter(Boolean).join(' ')); let rdoCln = cleanStr(profile.rdo).replace(/[^0-9]/g, '').substring(0, 3); if (!rdoCln) rdoCln = "000";

            ledgerData.forEach(row => {
                let cleanDateStr = String(row.date).includes('T') ? String(row.date).split('T')[0] : row.date;
                if (row.status === 'Void' || row.type === 'Closing' || row.type === 'Setup' || !String(cleanDateStr).includes(yearFilter) || !validMonths.includes(row.month)) return;
                if (row.type === 'Expense' && row.category === 'Salaries & Wages') return;
                let tin = (row.tin && String(row.tin).trim() !== "") ? String(row.tin).replace(/[^0-9]/g, '') : "000000000"; if(tin.length > 9) tin = tin.substring(0, 9); if (tin === tinCln) { tin = ""; } 
                let isCorp = String(row.payor).toUpperCase().includes('CORP') || String(row.payor).toUpperCase().includes('INC') || String(row.payor).toUpperCase().includes('LTD') || String(row.payor).toUpperCase().includes('CO') || String(row.payor).toUpperCase().includes('ENT');
                let sRegName = isCorp ? cleanStr(row.payor) : ""; let sLastName = !isCorp ? cleanStr(String(row.payor).split(' ').pop()) : ""; let sFirstName = !isCorp ? cleanStr(String(row.payor).split(' ').slice(0, -1).join(' ')) : ""; let sAddress = cleanStr(row.address) || "";
                let tt = row.taxType || 'Vatable';

                if (row.type === 'Sales') {
                    if (!salesSummary[tin]) salesSummary[tin] = { regName: sRegName, lastName: sLastName, firstName: sFirstName, mName: "", address: sAddress, exempt: 0, zero: 0, taxable: 0, vat: 0 };
                    if(tt === 'Exempt') { salesSummary[tin].exempt += row.gross; tsExempt += row.gross; } else if(tt === 'ZeroRated') { salesSummary[tin].zero += row.gross; tsZero += row.gross; } else { salesSummary[tin].taxable += row.net; salesSummary[tin].vat += row.vat; tsTaxable += row.net; tsVat += row.vat; }
                } else {
                    if (!purchaseSummary[tin]) purchaseSummary[tin] = { regName: sRegName, lastName: sLastName, firstName: sFirstName, mName: "", address: sAddress, exempt: 0, zero: 0, taxable: 0, vat: 0 };
                    if(tt === 'Exempt') { purchaseSummary[tin].exempt += row.gross; tpExempt += row.gross; } else if(tt === 'ZeroRated') { purchaseSummary[tin].zero += row.gross; tpZero += row.gross; } else { purchaseSummary[tin].taxable += row.net; purchaseSummary[tin].vat += row.vat; tpTaxable += row.net; tpVat += row.vat; }
                }
            });
            
            let salesDatContent = ""; let purchDatContent = "";
            if (Object.keys(salesSummary).length > 0) {
                salesDatContent += `H,S,${fQTin(tinCln)},${fQStr(reg)},${fQStr(ln)},${fQStr(fn)},${fQStr(mn)},${fQStr(trd)},${fQStr(add1)},${fQStr(add2)},${tsExempt.toFixed(2)},${tsZero.toFixed(2)},${tsTaxable.toFixed(2)},${tsVat.toFixed(2)},"${rdoCln}","${taxMonth}",12\n`;
                Object.keys(salesSummary).forEach(tin => { const s = salesSummary[tin]; if (s.taxable > 0 || s.vat > 0 || s.exempt > 0 || s.zero > 0) { salesDatContent += `D,S,${fQTin(tin)},${fQStr(s.regName)},${fQStr(s.lastName)},${fQStr(s.firstName)},${fQStr(s.mName)},${fQStr(s.address)},"",${s.exempt.toFixed(2)},${s.zero.toFixed(2)},${s.taxable.toFixed(2)},${s.vat.toFixed(2)},"${tinCln}","${taxMonth}"\n`; } });
            }
            if (Object.keys(purchaseSummary).length > 0) {
                purchDatContent += `H,P,${fQTin(tinCln)},${fQStr(reg)},${fQStr(ln)},${fQStr(fn)},${fQStr(mn)},${fQStr(trd)},${fQStr(add1)},${fQStr(add2)},${tpExempt.toFixed(2)},${tpZero.toFixed(2)},0.00,0.00,${tpTaxable.toFixed(2)},${tpVat.toFixed(2)},${tpVat.toFixed(2)},0.00,"${rdoCln}","${taxMonth}",12\n`;
                Object.keys(purchaseSummary).forEach(tin => { const p = purchaseSummary[tin]; if (p.taxable > 0 || p.vat > 0 || p.exempt > 0 || p.zero > 0) { purchDatContent += `D,P,${fQTin(tin)},${fQStr(p.regName)},${fQStr(p.lastName)},${fQStr(p.firstName)},${fQStr(p.mName)},${fQStr(p.address)},"",${p.exempt.toFixed(2)},${p.zero.toFixed(2)},0.00,0.00,${p.taxable.toFixed(2)},${p.vat.toFixed(2)},"${tinCln}","${taxMonth}"\n`; } });
            }
            if (salesDatContent === "" && purchDatContent === "") return showToast(`Walang data na nakita para sa ${qFilter} ${yearFilter}`, "error");
            
            const downloadFile = (content, filename) => { const blob = new Blob([content], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); };
            const birFileNameDate = fileMonth + yearFilter; 
            
            if (salesDatContent !== "") downloadFile(salesDatContent, `${tinCln}S${birFileNameDate}.DAT`);
            if (purchDatContent !== "") setTimeout(() => { downloadFile(purchDatContent, `${tinCln}P${birFileNameDate}.DAT`); }, 800);
            
            showToast("✅ Dalawang hiwalay na BIR .dat files ang na-download!", "success");
        }

        setInterval(() => { document.getElementById('clock').innerText = new Date().toLocaleTimeString('en-US', { hour12: false }); }, 1000);
   
        function openAnnexCModal() { document.getElementById('annexCModal').style.display = 'block'; }

        function printAnnexC() {
            const axName = document.getElementById('axName').value.toUpperCase(); const axCivil = document.getElementById('axCivil').value;
            const axTitle = document.getElementById('axTitle').value; const axResAddress = document.getElementById('axResAddress').value || "_________________________________";
            const year = document.getElementById('filterYear').value;
            if(year === 'ALL') return showToast("Pumili muna ng Year sa dashboard bago mag-print ng Annex C.", "error");

            const savedProfile = JSON.parse(localStorage.getItem('degz_bir_profile') || "{}"); const rdo = savedProfile.rdo || "000";

            const html = `<div style="text-align: left; margin-bottom: 20px; font-weight: bold;">REPUBLIC OF THE PHILIPPINES<br>CITY/MUNICIPALITY OF ___________________ ) S.S.<br>PROVINCE OF ___________________</div><div class="annex-title">AFFIDAVIT</div><p class="annex-indent">I, <strong>${axName}</strong>, of legal age, ${axCivil}, Filipino, and a resident of ${axResAddress}, after having been duly sworn to in accordance with law hereby depose and state:</p><p class="annex-indent">That I am the <strong>${axTitle}</strong> of <strong>${SYS_COMP_NAME}</strong> with business address at ${SYS_COMP_ADDRESS} and TIN ${SYS_COMP_TIN};</p><p class="annex-indent">That the said business is a duly registered taxpayer of RDO No. <strong>${rdo}</strong>;</p><p class="annex-indent">That I am submitting the permanently bound Loose Leaf Books of Accounts for the taxable year <strong>${year}</strong>;</p><p class="annex-indent">That the said books consist of the following:</p><table class="annex-books"><tr><td>General Journal</td><td>Volume No. 1</td><td>Pages: <strong>${document.getElementById('axPgGJ').value}</strong></td></tr><tr><td>General Ledger</td><td>Volume No. 1</td><td>Pages: <strong>${document.getElementById('axPgGL').value}</strong></td></tr><tr><td>Sales Journal</td><td>Volume No. 1</td><td>Pages: <strong>${document.getElementById('axPgSJ').value}</strong></td></tr><tr><td>Purchase Journal</td><td>Volume No. 1</td><td>Pages: <strong>${document.getElementById('axPgPJ').value}</strong></td></tr><tr><td>Cash Receipts Book</td><td>Volume No. 1</td><td>Pages: <strong>${document.getElementById('axPgCR').value}</strong></td></tr><tr><td>Cash Disbursements Book</td><td>Volume No. 1</td><td>Pages: <strong>${document.getElementById('axPgCD').value}</strong></td></tr></table><p class="annex-indent">That this affidavit is executed to attest to the truth of the foregoing facts and for whatever legal purpose it may serve.</p><p class="annex-indent">IN WITNESS WHEREOF, I have hereunto set my hand this ____ day of ________________, 20____ at ___________________, Philippines.</p><br><br><div style="text-align: right; margin-right: 50px;">_________________________________<br><strong>${axName}</strong><br>Affiant</div><br><p>SUBSCRIBED AND SWORN to before me this ____ day of ________________, 20____ at ___________________, Philippines, affiant exhibiting to me his/her competent evidence of identity ___________________ issued on _________________ at _________________.</p><br><br><div style="width: 300px; float: left;">Doc. No. ______<br>Page No. ______<br>Book No. ______<br>Series of 20____</div><div style="width: 300px; float: right; text-align: center;">_________________________________<br>NOTARY PUBLIC</div><div style="clear:both;"></div>`;

            document.getElementById('annexCPrintArea').innerHTML = html; document.getElementById('annexCModal').style.display = 'none';
            document.body.classList.add('is-printing-annexc'); window.print(); setTimeout(() => { document.body.classList.remove('is-printing-annexc'); }, 500);
        }

        // --- NEW CHART INITIALIZERS ---
        function initReconChart() {
            if(reconChartInstance) reconChartInstance.destroy();
            const ctx = document.getElementById('reconChart').getContext('2d');
            reconChartInstance = new Chart(ctx, { type: 'line', data: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], datasets: [ { label: 'System Balance', data: [100, 150, 200, 250, 300, 350], borderColor: '#2563eb', fill: true, backgroundColor: 'rgba(37,99,235,0.1)' }, { label: 'Bank Statement', data: [100, 148, 195, 250, 305, 345], borderColor: '#059669', borderDash: [5, 5] } ] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } } } });
        }

        function initAssetsChart() {
            if(assetsChartInstance) assetsChartInstance.destroy();
            const ctx = document.getElementById('assetsChart').getContext('2d');
            assetsChartInstance = new Chart(ctx, { type: 'doughnut', data: { labels: ['Vehicles', 'IT Equipment', 'Furniture'], datasets: [{ data: [70, 20, 10], backgroundColor: ['#3b82f6', '#10b981', '#f59e0b'] }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: 'Asset Distribution' } } } });
        }

        function initContactsChart() {
            if(contactsChartInstance) contactsChartInstance.destroy();
            const ctx = document.getElementById('contactsChart').getContext('2d');
            contactsChartInstance = new Chart(ctx, { type: 'bar', data: { labels: ['Clients', 'Suppliers', 'Partners'], datasets: [{ label: 'Total Count', data: [45, 12, 5], backgroundColor: '#6366f1' }] }, options: { responsive: true, maintainAspectRatio: false } });
        }
    

    // Pigilan ang Right Click (Context Menu)
    document.addEventListener('contextmenu', function(e) { e.preventDefault(); });

    // Pigilan ang mga Keyboard Shortcuts
    document.onkeydown = function(e) {
        if (e.keyCode == 123) return false;
        if (e.ctrlKey && e.shiftKey && e.keyCode == 'I'.charCodeAt(0)) return false;
        if (e.ctrlKey && e.shiftKey && e.keyCode == 'C'.charCodeAt(0)) return false;
        if (e.ctrlKey && e.shiftKey && e.keyCode == 'J'.charCodeAt(0)) return false;
        if (e.ctrlKey && e.keyCode == 'U'.charCodeAt(0)) return false;
    };
    

(function () {
    const safeJsonParse = (value, fallback) => {
        try { return value ? JSON.parse(value) : fallback; } catch (e) { return fallback; }
    };
    const storeGet = (key, fallback) => safeJsonParse(localStorage.getItem(key), fallback);
    const storeSet = (key, value) => localStorage.setItem(key, JSON.stringify(value));

    const INDEX_DB_NAME = 'index.db';
    const INDEX_DB_STORE = 'kv';
    const __nativeSetItem = Storage.prototype.setItem;
    const __nativeRemoveItem = Storage.prototype.removeItem;
    let __indexDbPromise = null;

    function openIndexDb() {
        if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is not supported in this browser.'));
        if (__indexDbPromise) return __indexDbPromise;
        __indexDbPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(INDEX_DB_NAME, 1);
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(INDEX_DB_STORE)) {
                    db.createObjectStore(INDEX_DB_STORE, { keyPath: 'key' });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
        });
        return __indexDbPromise;
    }

    async function idbPut(key, value) {
        try {
            const db = await openIndexDb();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(INDEX_DB_STORE, 'readwrite');
                tx.objectStore(INDEX_DB_STORE).put({ key, value });
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => reject(tx.error || new Error('Failed to write IndexedDB value.'));
            });
        } catch (e) { return false; }
    }

    async function idbDelete(key) {
        try {
            const db = await openIndexDb();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(INDEX_DB_STORE, 'readwrite');
                tx.objectStore(INDEX_DB_STORE).delete(key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => reject(tx.error || new Error('Failed to delete IndexedDB value.'));
            });
        } catch (e) { return false; }
    }

    async function idbGetAll() {
        try {
            const db = await openIndexDb();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(INDEX_DB_STORE, 'readonly');
                const req = tx.objectStore(INDEX_DB_STORE).getAll();
                req.onsuccess = () => {
                    const map = {};
                    (req.result || []).forEach(item => { if (item && item.key !== undefined) map[item.key] = item.value; });
                    resolve(map);
                };
                req.onerror = () => reject(req.error || new Error('Failed to read IndexedDB values.'));
            });
        } catch (e) { return {}; }
    }

    async function hydrateLocalStorageFromIndexedDB() {
        const map = await idbGetAll();
        Object.entries(map).forEach(([key, value]) => {
            if (localStorage.getItem(key) === null && value !== undefined && value !== null) {
                __nativeSetItem.call(localStorage, key, typeof value === 'string' ? value : JSON.stringify(value));
            }
        });
    }

    if (typeof Storage !== 'undefined') {
        Storage.prototype.setItem = function(key, value) {
            __nativeSetItem.call(this, key, value);
            if (this === localStorage) void idbPut(key, value);
        };
        Storage.prototype.removeItem = function(key) {
            __nativeRemoveItem.call(this, key);
            if (this === localStorage) void idbDelete(key);
        };
    }

    let schedulerEditId = null;

    const monthNames = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const moduleViews = {
        Dashboard: "ledgerView",
        ALL: "ledgerView",
        Sales: "salesView",
        Expense: "purchaseView",
        Accounting: "accountingView",
        COA: "coaView",
        Breakdown: "breakdownWrapper",
        Reports: "reportWrapper",
        FS: "fsWrapper",
        Reconciliation: "reconciliationWrapper",
        FixedAssets: "fixedAssetsWrapper",
        ItemList: "itemListWrapper",
        Contacts: "contactsWrapper",
        Scheduler: "schedulerWrapper"
    };

    const moduleLabels = {
        Reconciliation: "Bank & System Reconciliation",
        FixedAssets: "Fixed Assets & Depreciation",
        ItemList: "Inventory & Item Master",
        Contacts: "CRM / Contacts",
        Scheduler: "Accounting Scheduler & Deadlines",
        Sales: "Sales Dashboard",
        Expense: "Purchase Dashboard",
        Accounting: "Accounting / Journals",
        COA: "Chart of Accounts"
    };

    const monthIndex = (m) => monthNames.indexOf(String(m || "").toUpperCase());
    const cleanDate = (d) => {
        const s = String(d || "");
        return s.includes("T") ? s.split("T")[0] : s;
    };
    const inPeriod = (row, year, month) => {
        const d = cleanDate(row.date);
        if (year !== "ALL" && (!d || !String(d).includes(year))) return false;
        if (month !== "ALL" && String(row.month || "").toUpperCase() !== String(month).toUpperCase()) return false;
        const quarter = document.getElementById('quarterSelect')?.value || 'ALL';
        const quarterMonths = {
            Q1: ['JANUARY', 'FEBRUARY', 'MARCH'],
            Q2: ['APRIL', 'MAY', 'JUNE'],
            Q3: ['JULY', 'AUGUST', 'SEPTEMBER'],
            Q4: ['OCTOBER', 'NOVEMBER', 'DECEMBER']
        };
        if (quarter !== 'ALL') {
            const rowMonth = String(row.month || '').toUpperCase();
            const qMonths = quarterMonths[quarter] || [];
            if (!qMonths.includes(rowMonth)) return false;
        }
        return true;
    };
    const activeLedger = () => (ledgerData || window.ledgerData || []).filter(r => r && r.status !== "Void" && r.type !== "Closing");
    const displayMoney = (n) => "₱ " + formatCurrency(r2(parseNum(n)));
    const textValue = (v, fallback = "") => {
        const s = String(v ?? "").trim();
        return s || fallback;
    };

    function showOnlyView(viewId) {
        const views = ['ledgerView', 'salesView', 'purchaseView', 'accountingView', 'coaView', 'reconciliationWrapper', 'fixedAssetsWrapper', 'itemListWrapper', 'contactsWrapper', 'schedulerWrapper', 'breakdownWrapper', 'fsWrapper', 'reportWrapper'];
        views.forEach(v => {
            const el = document.getElementById(v);
            if (el) {
                el.classList.remove('active');
                el.style.display = 'none';
            }
        });
        const target = document.getElementById(viewId);
        if (target) {
            target.style.display = 'block';
            target.classList.add('active');
        }
    }

    function monthlyBuckets(rows, year, month) {
        const buckets = monthNames.map(m => ({
            month: m, sales: 0, expenses: 0, vatOut: 0, vatIn: 0, cashIn: 0, cashOut: 0
        }));
        rows.forEach(r => {
            if (!inPeriod(r, year, month)) return;
            const idx = monthIndex(r.month);
            if (idx < 0) return;
            const gross = r2(parseNum(r.gross));
            const net = r2(parseNum(r.net) || (r.taxType === 'Vatable' ? gross / 1.12 : gross));
            const vat = r2(parseNum(r.vat));
            const ewt = r2(parseNum(r.ewt));
            if (r.type === "Sales") {
                buckets[idx].sales += net;
                buckets[idx].vatOut += vat;
                buckets[idx].cashIn += r2(gross - ewt);
            } else if (r.type === "Expense") {
                buckets[idx].expenses += net;
                buckets[idx].vatIn += vat;
                buckets[idx].cashOut += r2(gross - ewt);
            }
        });
        return buckets;
    }


function renderDashboardModule() {
        const wrapper = document.getElementById('ledgerView');
        if (!wrapper) return;

        const year = document.getElementById('filterYear')?.value || 'ALL';
        const month = document.getElementById('filterMonth')?.value || 'ALL';
        const rows = activeLedger().filter(r => inPeriod(r, year, month));
        const sales = rows.filter(r => r.type === 'Sales');
        const purchases = rows.filter(r => r.type === 'Expense');
        const totalSalesGross = sales.reduce((a, b) => a + r2(parseNum(b.gross)), 0);
        const totalSalesNet = sales.reduce((a, b) => a + r2(parseNum(b.net) || (b.taxType === 'Vatable' ? parseNum(b.gross) / 1.12 : parseNum(b.gross))), 0);
        const totalPurchGross = purchases.reduce((a, b) => a + r2(parseNum(b.gross)), 0);
        const totalPurchNet = purchases.reduce((a, b) => a + r2(parseNum(b.net) || (b.taxType === 'Vatable' ? parseNum(b.gross) / 1.12 : parseNum(b.gross))), 0);
        const outputVat = sales.reduce((a, b) => a + r2(parseNum(b.vat)), 0);
        const inputVat = purchases.reduce((a, b) => a + r2(parseNum(b.vat)), 0);
        const totalCash = rows.reduce((a, b) => a + r2(parseNum(b.cash || 0)), 0);

        const costOfSales = purchases.filter(r => {
            const ref = `${r.category || ''} ${r.particulars || ''}`.toLowerCase();
            return /cost of sales|cogs|inventory|materials|purchase/.test(ref);
        }).reduce((a, b) => a + r2(parseNum(b.net) || parseNum(b.gross)), 0);

        const operatingExpenses = Math.max(0, r2(totalPurchNet - costOfSales));
        const grossProfit = r2(totalSalesNet - costOfSales);
        const netIncome = r2(grossProfit - operatingExpenses);
        const recent = [...rows].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">🏠 Dashboard</h2>
                        <p class="module-subtitle">Company summary, profitability, recent activity, and performance charts.</p>
                    </div>
                    <span class="badge-soft">${textValue(year, 'ALL')} • ${textValue(month, 'ALL')}</span>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Company</span><div class="value">${SYS_COMP_NAME}</div><div class="note">${SYS_COMP_TIN}</div></div>
                    <div class="module-card"><span class="label">Sales Gross</span><div class="value">${displayMoney(totalSalesGross)}</div><div class="note">${sales.length} sale(s)</div></div>
                    <div class="module-card"><span class="label">Purchase / Cost of Sales</span><div class="value">${displayMoney(totalPurchGross)}</div><div class="note">${purchases.length} purchase(s)</div></div>
                    <div class="module-card"><span class="label">Gross Profit</span><div class="value">${displayMoney(grossProfit)}</div><div class="note">${grossProfit < 0 ? 'Gross loss' : 'Before operating expenses'}</div></div>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Operating Expenses</span><div class="value">${displayMoney(operatingExpenses)}</div><div class="note">Expenses excluding cost of sales</div></div>
                    <div class="module-card"><span class="label">Net Income / Loss</span><div class="value">${displayMoney(netIncome)}</div><div class="note">${netIncome < 0 ? 'Loss position' : 'Profit position'}</div></div>
                    <div class="module-card"><span class="label">Net Cash Flow</span><div class="value">${displayMoney(totalCash)}</div><div class="note">Posted cash impact</div></div>
                    <div class="module-card"><span class="label">VAT Net</span><div class="value">${displayMoney(outputVat - inputVat)}</div><div class="note">Output less input VAT</div></div>
                </div>

                <div class="dashboard-grid" style="grid-template-columns: 1.35fr 1fr;">
                    <div class="chart-container" style="height: 360px;">
                        <canvas id="dashboardChart"></canvas>
                    </div>
                    <div class="chart-container" style="height: 360px;">
                        <canvas id="dashboardCategoryChart"></canvas>
                    </div>
                </div>

                <div class="module-card">
                    <div class="module-toolbar" style="margin-bottom: .5rem;">
                        <div>
                            <h3 style="margin:0;">Recent Transactions</h3>
                            <p style="margin:.2rem 0 0; color:var(--text-muted);">Last 10 posted entries</p>
                        </div>
                    </div>
                    <div class="table-wrapper" style="max-height: 390px;">
                        <table style="min-width: 1400px;">
                            <thead>
                                <tr><th>Date</th><th>Type</th><th>Account</th><th>Party</th><th>Reference</th><th>Gross</th><th>Net</th><th>VAT</th><th>Cash</th></tr>
                            </thead>
                            <tbody>
                                ${recent.length ? recent.map(r => `
                                    <tr>
                                        <td>${cleanDate(r.date)}</td>
                                        <td>${r.type || ''}</td>
                                        <td>${r.category || ''}</td>
                                        <td>${r.payor || ''}</td>
                                        <td>${r.ref || ''}</td>
                                        <td style="text-align:right;">${displayMoney(r.gross)}</td>
                                        <td style="text-align:right;">${displayMoney(r.net)}</td>
                                        <td style="text-align:right;">${displayMoney(r.vat)}</td>
                                        <td style="text-align:right;">${displayMoney(r.cash)}</td>
                                    </tr>
                                `).join('') : `<tr><td colspan="9" style="text-align:center;">No data yet.</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (window.dashboardChartInstance) window.dashboardChartInstance.destroy();
        if (window.dashboardCategoryChartInstance) window.dashboardCategoryChartInstance.destroy();

        const dashCtx = document.getElementById('dashboardChart')?.getContext('2d');
        const catCtx = document.getElementById('dashboardCategoryChart')?.getContext('2d');

        if (dashCtx && typeof Chart !== 'undefined') {
            const months = monthNames.map(m => m.slice(0, 3));
            const salesSeries = monthNames.map(m => rows.filter(r => r.type === 'Sales' && String(r.month).toUpperCase() === m).reduce((a, b) => a + r2(parseNum(b.gross)), 0));
            const purchaseSeries = monthNames.map(m => rows.filter(r => r.type === 'Expense' && String(r.month).toUpperCase() === m).reduce((a, b) => a + r2(parseNum(b.gross)), 0));
            window.dashboardChartInstance = new Chart(dashCtx, {
                type: 'bar',
                data: {
                    labels: months,
                    datasets: [
                        { label: 'Sales', data: salesSeries },
                        { label: 'Purchases', data: purchaseSeries }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { title: { display: true, text: 'Monthly Sales vs Purchases' } }
                }
            });
        }

        if (catCtx && typeof Chart !== 'undefined') {
            const cats = {};
            rows.forEach(r => {
                const key = r.type === 'Sales' ? (r.category || 'Sales') : (r.category || 'Purchases');
                cats[key] = (cats[key] || 0) + r2(parseNum(r.gross));
            });
            const labels = Object.keys(cats).slice(0, 8);
            window.dashboardCategoryChartInstance = new Chart(catCtx, {
                type: 'doughnut',
                data: { labels, datasets: [{ data: labels.map(l => cats[l]) }] },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { title: { display: true, text: 'Top Categories' } }
                }
            });
        }
    }

    function renderSalesModule() {
        const wrapper = document.getElementById('salesView');
        if (!wrapper) return;
        const year = document.getElementById('filterYear')?.value || 'ALL';
        const month = document.getElementById('filterMonth')?.value || 'ALL';
        const rows = activeLedger().filter(r => r.type === 'Sales' && inPeriod(r, year, month));
        const total = rows.reduce((a,b) => a + r2(parseNum(b.gross)), 0);
        const vat = rows.reduce((a,b) => a + r2(parseNum(b.vat)), 0);

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">💰 Sales</h2>
                        <p class="module-subtitle">Invoices, sales dashboard, breakdown, chart, and customer aging.</p>
                    </div>
                    <div style="display:flex; gap:.5rem; flex-wrap:wrap;">
                        <button class="btn-action btn-new" onclick="openModal('Sales')">➕ New Sales Invoice</button>
                    </div>
                </div>
                <div class="module-grid">
                    <div class="module-card"><span class="label">Sales Gross</span><div class="value">${displayMoney(total)}</div></div>
                    <div class="module-card"><span class="label">Output VAT</span><div class="value">${displayMoney(vat)}</div></div>
                    <div class="module-card"><span class="label">Invoices</span><div class="value">${rows.length}</div></div>
                    <div class="module-card"><span class="label">Average Invoice</span><div class="value">${displayMoney(rows.length ? total / rows.length : 0)}</div></div>
                </div>
                <div class="dashboard-grid" style="grid-template-columns: 1.3fr 1fr;">
                    <div class="chart-container" style="height: 360px;"><canvas id="salesChart"></canvas></div>
                    <div class="chart-container" style="height: 360px;"><canvas id="salesBreakdownChart"></canvas></div>
                </div>
                <div class="table-wrapper">
                    <table>
                        <thead><tr><th>Date</th><th>Customer</th><th>Ref</th><th>Account</th><th>Gross</th><th>Net</th><th>VAT</th><th>Cash</th></tr></thead>
                        <tbody>${rows.length ? rows.map(r => `<tr><td>${cleanDate(r.date)}</td><td>${r.payor||''}</td><td>${r.ref||''}</td><td>${r.category||''}</td><td style="text-align:right;">${displayMoney(r.gross)}</td><td style="text-align:right;">${displayMoney(r.net)}</td><td style="text-align:right;">${displayMoney(r.vat)}</td><td style="text-align:right;">${displayMoney(r.cash)}</td></tr>`).join('') : `<tr><td colspan="8" style="text-align:center;">No sales records found.</td></tr>`}</tbody>
                    </table>
                </div>
            </div>`;
        if (window.salesChartInstance) window.salesChartInstance.destroy();
        if (window.salesBreakdownChartInstance) window.salesBreakdownChartInstance.destroy();
        const c1 = document.getElementById('salesChart')?.getContext('2d');
        const c2 = document.getElementById('salesBreakdownChart')?.getContext('2d');
        if (c1 && typeof Chart !== 'undefined') {
            const months = monthNames.map(m => m.slice(0,3));
            window.salesChartInstance = new Chart(c1, { type:'bar', data:{ labels: months, datasets:[{ label:'Gross Sales', data: monthNames.map(m => rows.filter(r => String(r.month).toUpperCase()===m).reduce((a,b)=>a+r2(parseNum(b.gross)),0)) }] }, options:{ responsive:true, maintainAspectRatio:false }});
        }
        if (c2 && typeof Chart !== 'undefined') {
            const cats = {};
            rows.forEach(r => { const k = r.category || 'Sales'; cats[k] = (cats[k] || 0) + r2(parseNum(r.gross)); });
            const labels = Object.keys(cats).slice(0,8);
            window.salesBreakdownChartInstance = new Chart(c2, { type:'doughnut', data:{ labels, datasets:[{ data: labels.map(l=>cats[l]) }] }, options:{ responsive:true, maintainAspectRatio:false }});
        }
    }

    function renderPurchaseModule() {
        const wrapper = document.getElementById('purchaseView');
        if (!wrapper) return;
        const year = document.getElementById('filterYear')?.value || 'ALL';
        const month = document.getElementById('filterMonth')?.value || 'ALL';
        const rows = activeLedger().filter(r => r.type === 'Expense' && inPeriod(r, year, month));
        const total = rows.reduce((a,b) => a + r2(parseNum(b.gross)), 0);
        const vat = rows.reduce((a,b) => a + r2(parseNum(b.vat)), 0);

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">🛒 Purchases</h2>
                        <p class="module-subtitle">Purchase dashboard, supplier ledger, and expense analysis.</p>
                    </div>
                    <div style="display:flex; gap:.5rem; flex-wrap:wrap;">
                        <button class="btn-action btn-scan" onclick="openModal('Expense'); setTimeout(scanReceiptFromCamera, 250);">📷 Scan SI</button>
                        <button class="btn-action btn-new" onclick="openModal('Expense')">➕ New Purchase</button>
                    </div>
                </div>
                <div class="module-grid">
                    <div class="module-card"><span class="label">Purchases Gross</span><div class="value">${displayMoney(total)}</div></div>
                    <div class="module-card"><span class="label">Input VAT</span><div class="value">${displayMoney(vat)}</div></div>
                    <div class="module-card"><span class="label">Purchases</span><div class="value">${rows.length}</div></div>
                    <div class="module-card"><span class="label">Average Purchase</span><div class="value">${displayMoney(rows.length ? total / rows.length : 0)}</div></div>
                </div>
                <div class="dashboard-grid" style="grid-template-columns: 1.3fr 1fr;">
                    <div class="chart-container" style="height: 360px;"><canvas id="purchaseChart"></canvas></div>
                    <div class="chart-container" style="height: 360px;"><canvas id="purchaseBreakdownChart"></canvas></div>
                </div>
                <div class="table-wrapper">
                    <table>
                        <thead><tr><th>Date</th><th>Supplier</th><th>Ref</th><th>Account</th><th>Gross</th><th>Net</th><th>VAT</th><th>Cash</th></tr></thead>
                        <tbody>${rows.length ? rows.map(r => `<tr><td>${cleanDate(r.date)}</td><td>${r.payor||''}</td><td>${r.ref||''}</td><td>${r.category||''}</td><td style="text-align:right;">${displayMoney(r.gross)}</td><td style="text-align:right;">${displayMoney(r.net)}</td><td style="text-align:right;">${displayMoney(r.vat)}</td><td style="text-align:right;">${displayMoney(r.cash)}</td></tr>`).join('') : `<tr><td colspan="8" style="text-align:center;">No purchase records found.</td></tr>`}</tbody>
                    </table>
                </div>
            </div>`;
        if (window.purchaseChartInstance) window.purchaseChartInstance.destroy();
        if (window.purchaseBreakdownChartInstance) window.purchaseBreakdownChartInstance.destroy();
        const c1 = document.getElementById('purchaseChart')?.getContext('2d');
        const c2 = document.getElementById('purchaseBreakdownChart')?.getContext('2d');
        if (c1 && typeof Chart !== 'undefined') {
            const months = monthNames.map(m => m.slice(0,3));
            window.purchaseChartInstance = new Chart(c1, { type:'bar', data:{ labels: months, datasets:[{ label:'Gross Purchases', data: monthNames.map(m => rows.filter(r => String(r.month).toUpperCase()===m).reduce((a,b)=>a+r2(parseNum(b.gross)),0)) }] }, options:{ responsive:true, maintainAspectRatio:false }});
        }
        if (c2 && typeof Chart !== 'undefined') {
            const cats = {};
            rows.forEach(r => { const k = r.category || 'Purchases'; cats[k] = (cats[k] || 0) + r2(parseNum(r.gross)); });
            const labels = Object.keys(cats).slice(0,8);
            window.purchaseBreakdownChartInstance = new Chart(c2, { type:'doughnut', data:{ labels, datasets:[{ data: labels.map(l=>cats[l]) }] }, options:{ responsive:true, maintainAspectRatio:false }});
        }
    }


    function renderAccountingModule() {
        const wrapper = document.getElementById('accountingView');
        if (!wrapper) return;

        const year = document.getElementById('filterYear')?.value || 'ALL';
        const month = document.getElementById('filterMonth')?.value || 'ALL';
        const search = document.getElementById('searchBar')?.value?.toLowerCase() || '';
        let rows = activeLedger().filter(r => inPeriod(r, year, month));
        if (search) {
            rows = rows.filter(row =>
                String(row.payor || '').toLowerCase().includes(search) ||
                String(row.tin || '').toLowerCase().includes(search) ||
                String(row.ref || '').toLowerCase().includes(search) ||
                String(row.particulars || '').toLowerCase().includes(search) ||
                String(row.category || '').toLowerCase().includes(search)
            );
        }

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">📒 Accounting / Journals</h2>
                        <p class="module-subtitle">General Journal, General Ledger, print books, loose leaf, RELIEF, import, and audit logs.</p>
                    </div>
                    <div style="display:flex; gap:.5rem; flex-wrap:wrap;">
                        <button class="btn-action btn-new" onclick="openModal('Setup')">➕ New Transaction</button>
                        <button class="btn-action" style="background:var(--primary); color:white;" onclick="exportExcel()">📤 Excel</button>
                        <button class="btn-action" style="background:#0f172a; color:white; border:1px solid #334155;" onclick="exportBooksOfAccounts()">📘 Print Books</button>
                        <button class="btn-action" style="background:#dc2626; color:white;" onclick="generateLooseLeafPDF()">📄 Loose Leaf</button>
                        <button class="btn-action" style="background:#7e22ce; color:white; font-weight:bold;" onclick="openBirProfileModal()">🗄️ Generate .DAT</button>
                    </div>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Journal Entries</span><div class="value">${rows.length}</div></div>
                    <div class="module-card"><span class="label">Sales Entries</span><div class="value">${rows.filter(r => r.type === 'Sales').length}</div></div>
                    <div class="module-card"><span class="label">Purchase Entries</span><div class="value">${rows.filter(r => r.type === 'Expense').length}</div></div>
                    <div class="module-card"><span class="label">Setup / Closing</span><div class="value">${rows.filter(r => r.type === 'Setup' || r.type === 'Closing').length}</div></div>
                </div>

                <div class="module-card">
                    <h3 style="margin-top:0;">Journal Tools</h3>
                    <div style="display:flex; gap:.6rem; flex-wrap:wrap;">
                        <button class="btn-action" onclick="exportBooksOfAccounts()">Print Books</button>
                        <button class="btn-action" onclick="generateLooseLeafPDF()">Loose Leaf</button>
                        <button class="btn-action" onclick="openBirProfileModal()">Generate .DAT</button>
                        <button class="btn-action" onclick="openAuditModal()">Audit Logs</button>
                    </div>
                    <p style="color:var(--text-muted); margin-bottom:0;">All books are grouped here so the dashboard stays clean.</p>
                </div>

                <div class="table-wrapper" style="max-height: 65vh;">
                    <table style="min-width: 1800px;">
                        <thead>
                            <tr>
                                <th>Action</th><th>Date</th><th>Month</th><th>Type</th><th>Account</th><th>Client/Payor</th><th>Particulars</th><th>TIN</th><th>S.I / Ref</th><th>Payment</th><th class="number-col">Gross</th><th class="number-col">Net</th><th class="number-col">VAT</th><th class="number-col">EWT</th><th class="number-col">Cash</th><th>Audit Trail</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows.length ? rows.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).map(row => {
                                const isVoid = row.status === 'Void';
                                const isClosing = row.type === 'Closing';
                                const isSetup = row.type === 'Setup';
                                const bStyle = row.type === 'Sales' ? 'background:#dcfce7; color:#064e3b; border: 1px solid #10b981;' : (isClosing ? 'background:#e2e8f0; color:#334155; border: 1px solid #94a3b8;' : (isSetup ? 'background:#e0e7ff; color:#3730a3; border: 1px solid #6366f1;' : 'background:#fee2e2; color:#7f1d1d; border: 1px solid #dc2626;'));
                                let typeDisplay = row.type === 'Expense' ? 'Purchase' : row.type;
                                if(row.taxType === 'Exempt') typeDisplay += ` <span style="font-size:0.6rem; background:#cbd5e1; color:#0f172a; padding:2px 4px; border-radius:4px; margin-left:5px;">EXEMPT</span>`;
                                if(row.taxType === 'ZeroRated') typeDisplay += ` <span style="font-size:0.6rem; background:#38bdf8; color:#fff; padding:2px 4px; border-radius:4px; margin-left:5px;">ZERO</span>`;
                                const auditTrail = `<div style="font-size:0.7rem; color:var(--text-muted)">📝 ${row.createdBy || 'Sys'}</div>` + (row.modifiedBy ? `<div style="font-size:0.7rem; color:var(--danger)">✏️ ${row.modifiedBy}</div>` : '');
                                const displayDate = cleanDate(row.date);
                                const paymentRender = row.payRef && row.paymentMode && row.paymentMode !== 'Cash'
                                    ? `${row.paymentMode}<br><span style="font-size:0.75rem; color:var(--accent); font-weight:bold;">#${row.payRef}</span>`
                                    : (row.paymentMode || 'Cash');
                                return `<tr class="${isVoid ? 'row-void' : (isClosing ? 'row-closing' : '')}">
                                    <td>${isVoid ? '<span class="locked-badge" style="background:var(--danger)">🚫 Voided</span>' : (isClosing ? '<span class="locked-badge" style="background:var(--primary-light)">System</span>' : '<span class="locked-badge" style="background:var(--primary-light)">View</span>')}</td>
                                    <td><strong>${displayDate}</strong></td>
                                    <td><span style="font-size:0.8rem; color:var(--text-muted); font-weight:bold;">${row.month || ''}</span></td>
                                    <td><span style="${bStyle}; padding:4px 8px; border-radius:4px; font-weight:bold; font-size: 0.8rem;">${typeDisplay}</span></td>
                                    <td><span style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">${row.category || ''}</span></td>
                                    <td><strong>${row.payor || ''}</strong></td>
                                    <td style="font-size:0.85rem;">${row.particulars || ''}</td>
                                    <td style="font-family:monospace; font-size:0.85rem;">${row.tin || ''}</td>
                                    <td style="font-family:monospace; font-size:0.85rem; font-weight:bold;">${row.ref || ''}</td>
                                    <td>${paymentRender}</td>
                                    <td style="text-align:right; font-family:'Courier New', monospace; font-weight:800; font-size:1.05rem;">${formatCurrency(row.gross)}</td>
                                    <td style="text-align:right; font-family:'Courier New', monospace; font-weight:bold;">${formatCurrency(row.net)}</td>
                                    <td style="text-align:right; font-family:'Courier New', monospace; color:var(--text-muted);">${formatCurrency(row.vat)}</td>
                                    <td style="text-align:right; font-family:'Courier New', monospace; color:var(--accent); font-weight:bold;">${formatCurrency(row.ewt)}</td>
                                    <td style="text-align:right; font-family:'Courier New', monospace; font-weight:bold;">${formatCurrency(row.cash)}</td>
                                    <td>${isVoid ? '<span style="color:var(--danger); font-weight:bold;">VOID</span>' : auditTrail}</td>
                                </tr>`;
                            }).join('') : `<tr><td colspan="16" style="text-align:center;">No journal entries found.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }


    function getCOABalances(rows) {
        const balances = {};
        Object.keys(CHART_OF_ACCOUNTS).forEach(code => {
            const acc = CHART_OF_ACCOUNTS[code];
            balances[code] = {
                code,
                name: acc.name,
                type: acc.type,
                normal: acc.normal,
                fs: acc.fs,
                cashFlow: acc.cashFlow,
                balance: 0,
                txCount: 0
            };
        });

        const codeByName = Object.keys(CHART_OF_ACCOUNTS).reduce((map, code) => {
            map[CHART_OF_ACCOUNTS[code].name.toLowerCase()] = code;
            return map;
        }, {});

        const aliasToCode = (label) => {
            const key = String(label || '').toLowerCase().trim();
            if (!key) return null;
            if (codeByName[key]) return codeByName[key];
            for (const code of Object.keys(CHART_OF_ACCOUNTS)) {
                const acc = CHART_OF_ACCOUNTS[code];
                const name = acc.name.toLowerCase();
                if (key === name) return code;
                if (key.includes(name) || name.includes(key)) return code;
            }
            return null;
        };

        const addBalance = (accountName, amount, side) => {
            const code = aliasToCode(accountName);
            if (!code) return;
            const item = balances[code];
            item.balance = r2(item.balance + (side === 'credit' ? -amount : amount));
            item.txCount += 1;
        };

        rows.forEach(r => {
            if (r.type === 'Sales') {
                const gross = r2(parseNum(r.gross));
                const net = r2(parseNum(r.net) || (gross / 1.12));
                const vat = r2(parseNum(r.vat));
                const cash = r2(parseNum(r.cash));
                const category = String(r.category || 'Sales Revenue').toLowerCase();

                if (category.includes('service')) {
                    addBalance('Service Income', net, 'credit');
                } else {
                    addBalance('Sales Revenue', net, 'credit');
                }
                addBalance('Output VAT Payable', vat, 'credit');
                addBalance('Cash in Bank / on Hand', cash, 'debit');
                if (gross > cash) addBalance('Accounts Receivable', r2(gross - cash), 'debit');
            } else if (r.type === 'Expense') {
                const gross = r2(parseNum(r.gross));
                const net = r2(parseNum(r.net) || (gross / 1.12));
                const vat = r2(parseNum(r.vat));
                const cash = r2(parseNum(r.cash));
                const category = String(r.category || r.particulars || 'Miscellaneous Expense').toLowerCase();

                let expenseAccount = 'Miscellaneous Expense';
                if (category.includes('cost of sales') || category.includes('cogs') || category.includes('inventory') || category.includes('purchase')) expenseAccount = 'Cost of Sales';
                else if (category.includes('salary')) expenseAccount = 'Salaries & Wages';
                else if (category.includes('rent')) expenseAccount = 'Rent Expense';
                else if (category.includes('util')) expenseAccount = 'Utilities';
                else if (category.includes('suppl')) expenseAccount = 'Supplies';
                else if (category.includes('transport')) expenseAccount = 'Transportation';
                else if (category.includes('license') || category.includes('tax')) expenseAccount = 'Taxes & Licenses';
                else if (category.includes('professional') || category.includes('consult')) expenseAccount = 'Professional Fees';
                else if (category.includes('repair')) expenseAccount = 'Repairs & Maintenance';

                addBalance(expenseAccount, net, 'debit');
                addBalance('Input VAT', vat, 'debit');
                addBalance('Cash in Bank / on Hand', cash, 'credit');
                if (gross > cash) addBalance('Accounts Payable', r2(gross - cash), 'credit');
            } else if (r.type === 'Setup') {
                const gross = r2(parseNum(r.gross));
                const category = String(r.category || '').trim();
                if (category) {
                    const code = aliasToCode(category);
                    if (code) {
                        balances[code].balance = r2(balances[code].balance + gross);
                        balances[code].txCount += 1;
                    }
                }
            }
        });

        return Object.values(balances).sort((a, b) => a.code.localeCompare(b.code));
    }

    function renderCOAModule() {
        const wrapper = document.getElementById('coaView');
        if (!wrapper) return;

        const year = document.getElementById('filterYear')?.value || 'ALL';
        const month = document.getElementById('filterMonth')?.value || 'ALL';
        const rows = activeLedger().filter(r => inPeriod(r, year, month));
        const balances = getCOABalances(rows);

        const typeTotals = CHART_OF_ACCOUNTS && Object.keys(CHART_OF_ACCOUNTS).length ? {
            Asset: 0, Liability: 0, Equity: 0, Income: 0, Expense: 0
        } : {};
        balances.forEach(a => {
            if (typeTotals.hasOwnProperty(a.type)) typeTotals[a.type] += a.balance;
        });

        const activeAccounts = balances.filter(a => Math.abs(a.balance) > 0.01 || a.txCount > 0);
        const summaryCards = [
            { label: 'Assets', value: typeTotals.Asset || 0 },
            { label: 'Liabilities', value: typeTotals.Liability || 0 },
            { label: 'Equity', value: typeTotals.Equity || 0 },
            { label: 'Income', value: typeTotals.Income || 0 },
            { label: 'Expenses', value: typeTotals.Expense || 0 }
        ];

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">🗂 Chart of Accounts</h2>
                        <p class="module-subtitle">Account balances, normal sides, and activity totals driven by saved transactions.</p>
                    </div>
                    <span class="badge-soft">${textValue(year, 'ALL')} • ${textValue(month, 'ALL')}</span>
                </div>

                <div class="module-grid">
                    ${summaryCards.map(card => `
                        <div class="module-card">
                            <span class="label">${card.label}</span>
                            <div class="value">${displayMoney(card.value)}</div>
                            <div class="note">Ledger total balance</div>
                        </div>
                    `).join('')}
                </div>

                <div class="dashboard-grid" style="grid-template-columns: 1.2fr .8fr;">
                    <div class="chart-container" style="height: 380px;">
                        <canvas id="coaChart"></canvas>
                    </div>
                    <div class="module-card" style="height: 380px; overflow:auto;">
                        <h3 style="margin-top:0;">COA Quick Notes</h3>
                        <p style="color:var(--text-muted); margin-top:0;">
                            Debit accounts stay positive when funded by transactions; credit accounts show negative balances when they are in normal credit position.
                        </p>
                        <div class="mini-summary-container" style="grid-template-columns: 1fr; margin-bottom: 0;">
                            ${activeAccounts.slice(0, 8).map(a => `
                                <div class="mini-card" style="padding: .9rem;">
                                    <div class="mini-card-title">${a.code} • ${a.name}</div>
                                    <div class="mini-card-value">${displayMoney(a.balance)}</div>
                                    <div class="note">${a.type} • ${a.normal} • ${a.txCount} tx</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <div class="module-card">
                    <div class="module-toolbar" style="margin-bottom: .75rem;">
                        <div>
                            <h3 style="margin:0;">Full Chart of Accounts</h3>
                            <p style="margin:.2rem 0 0; color:var(--text-muted);">Automatically computed from sales, purchases, and setup entries.</p>
                        </div>
                    </div>
                    <div class="table-wrapper" style="max-height: 470px;">
                        <table style="min-width: 1200px;">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Account Title</th>
                                    <th>Type</th>
                                    <th>Normal Side</th>
                                    <th>Balance</th>
                                    <th>Transactions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${balances.map(a => `
                                    <tr>
                                        <td>${a.code}</td>
                                        <td>${a.name}</td>
                                        <td>${a.type}</td>
                                        <td>${a.normal}</td>
                                        <td style="text-align:right; font-family:'Courier New', monospace; font-weight:bold; color:${a.balance < 0 ? 'var(--danger)' : 'var(--success)'};">${displayMoney(a.balance)}</td>
                                        <td style="text-align:right;">${a.txCount}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (window.coaChartInstance) window.coaChartInstance.destroy();
        const ctx = document.getElementById('coaChart')?.getContext('2d');
        if (ctx && typeof Chart !== 'undefined') {
            window.coaChartInstance = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['Assets', 'Liabilities', 'Equity', 'Income', 'Expenses'],
                    datasets: [{
                        label: 'Balance',
                        data: [
                            typeTotals.Asset || 0,
                            typeTotals.Liability || 0,
                            typeTotals.Equity || 0,
                            typeTotals.Income || 0,
                            typeTotals.Expense || 0
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { title: { display: true, text: 'COA Balance by Account Class' } }
                }
            });
        }
    }

    function renderReportsModule() {

        // existing reportWrapper handled by populateReportView
        populateReportView();
    }
    function renderReconciliationModule() {
        const wrapper = document.getElementById('reconciliationWrapper');
        if (!wrapper) return;

        const year = document.getElementById('filterYear')?.value || 'ALL';
        const month = document.getElementById('filterMonth')?.value || 'ALL';
        const rows = activeLedger();
        const buckets = monthlyBuckets(rows, year, month);

        const totalSales = buckets.reduce((a, b) => a + b.sales, 0);
        const totalExpenses = buckets.reduce((a, b) => a + b.expenses, 0);
        const totalVatOut = buckets.reduce((a, b) => a + b.vatOut, 0);
        const totalVatIn = buckets.reduce((a, b) => a + b.vatIn, 0);
        const netCash = buckets.reduce((a, b) => a + (b.cashIn - b.cashOut), 0);
        const netVat = r2(totalVatOut - totalVatIn);

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">⚖️ Bank & System Reconciliation</h2>
                        <p class="module-subtitle">Derived from posted ledger transactions. Not hardcoded.</p>
                    </div>
                    <span class="badge-soft">${textValue(year, 'ALL')} • ${textValue(month, 'ALL')}</span>
                </div>

                <div class="module-grid">
                    <div class="module-card">
                        <span class="label">Net Sales</span>
                        <div class="value">${displayMoney(totalSales)}</div>
                        <div class="note">Posting basis from Sales entries</div>
                    </div>
                    <div class="module-card">
                        <span class="label">Net Expenses</span>
                        <div class="value">${displayMoney(totalExpenses)}</div>
                        <div class="note">Posting basis from Expense entries</div>
                    </div>
                    <div class="module-card">
                        <span class="label">Cash Movement</span>
                        <div class="value">${displayMoney(netCash)}</div>
                        <div class="note">Sales cash in less expense cash out</div>
                    </div>
                    <div class="module-card">
                        <span class="label">Net VAT Payable</span>
                        <div class="value">${displayMoney(netVat)}</div>
                        <div class="note">Output VAT minus Input VAT</div>
                    </div>
                </div>

                <div class="dashboard-grid" style="grid-template-columns: 1.3fr 1fr; gap: 1rem;">
                    <div class="chart-container" style="height: 420px;">
                        <canvas id="reconChart"></canvas>
                    </div>
                    <div class="module-card" style="display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <h3 style="margin-top:0;">Reconciliation Notes</h3>
                            <p style="color:var(--text-muted); margin-top:0;">
                                Use this view as an operating reconciliation panel. It automatically follows ledger activity and can be extended later with bank-imported statement lines.
                            </p>
                        </div>
                        <table class="fs-table" style="min-width: auto;">
                            <tr><th>Indicator</th><th class="val">Amount</th></tr>
                            <tr><td>Output VAT</td><td class="val">${displayMoney(totalVatOut)}</td></tr>
                            <tr><td>Input VAT</td><td class="val">${displayMoney(totalVatIn)}</td></tr>
                            <tr class="grand-total"><td>Net VAT</td><td class="val">${displayMoney(netVat)}</td></tr>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (window.reconChartInstance) window.reconChartInstance.destroy();
        const ctx = document.getElementById('reconChart')?.getContext('2d');
        if (!ctx || typeof Chart === 'undefined') return;
        window.reconChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: buckets.map(b => b.month.substring(0, 3)),
                datasets: [
                    {
                        label: 'Sales',
                        data: buckets.map(b => r2(b.sales)),
                        fill: true
                    },
                    {
                        label: 'Expenses',
                        data: buckets.map(b => r2(b.expenses)),
                        borderDash: [6, 6]
                    },
                    {
                        label: 'Net Cash Movement',
                        data: buckets.map(b => r2(b.cashIn - b.cashOut))
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: { y: { beginAtZero: false } }
            }
        });
    }

    function assetNBV(asset) {
        const cost = r2(parseNum(asset.cost));
        const lifeYears = Math.max(parseNum(asset.lifeYears) || 5, 1);
        const acquired = new Date(asset.acquired || new Date().toISOString().slice(0, 10));
        const today = new Date();
        const months = Math.max(0, (today.getFullYear() - acquired.getFullYear()) * 12 + (today.getMonth() - acquired.getMonth()));
        const monthlyDep = cost / (lifeYears * 12);
        return Math.max(0, r2(cost - Math.min(cost, monthlyDep * months)));
    }

    function ledgerAssetCandidates() {
        return activeLedger().filter(r => {
            const hay = `${r.category || ''} ${r.particulars || ''}`.toLowerCase();
            return /equipment|asset|vehicle|furniture|computer|software|machinery|building|property/.test(hay);
        }).map(r => ({
            name: r.particulars || r.category || 'Capital Asset',
            acquired: cleanDate(r.date) || new Date().toISOString().slice(0, 10),
            cost: r.gross,
            lifeYears: 5,
            source: 'Ledger'
        }));
    }

    function loadAssets() {
        return [...storeGet('degz_assets', []), ...ledgerAssetCandidates()];
    }

    window.saveAssetItem = function () {
        const name = document.getElementById('assetName')?.value.trim();
        const acquired = document.getElementById('assetAcquired')?.value;
        const cost = parseNum(document.getElementById('assetCost')?.value);
        const lifeYears = parseNum(document.getElementById('assetLife')?.value) || 5;
        if (!name || !acquired || !cost) return showToast('Complete the asset details first.', 'error');
        const items = storeGet('degz_assets', []);
        items.unshift({ id: Date.now(), name, acquired, cost, lifeYears, source: 'Manual' });
        storeSet('degz_assets', items);
        showToast('Asset saved and connected to the registry.', 'success');
        renderFixedAssetsModule();
    };

    function renderFixedAssetsModule() {
        const wrapper = document.getElementById('fixedAssetsWrapper');
        if (!wrapper) return;

        const assets = loadAssets();
        const totalCost = assets.reduce((a, b) => a + r2(parseNum(b.cost)), 0);
        const totalNBV = assets.reduce((a, b) => a + assetNBV(b), 0);
        const totalDep = r2(totalCost - totalNBV);

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">🏢 Fixed Assets & Depreciation</h2>
                        <p class="module-subtitle">Asset register is driven by the accounting data and saved asset master.</p>
                    </div>
                    <span class="badge-soft">${assets.length} assets</span>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Gross Asset Cost</span><div class="value">${displayMoney(totalCost)}</div></div>
                    <div class="module-card"><span class="label">Accumulated Depreciation</span><div class="value">${displayMoney(totalDep)}</div></div>
                    <div class="module-card"><span class="label">Net Book Value</span><div class="value">${displayMoney(totalNBV)}</div></div>
                    <div class="module-card"><span class="label">Registry Items</span><div class="value">${assets.length}</div></div>
                </div>

                <div class="module-form">
                    <strong>Add Fixed Asset</strong>
                    <div class="form-grid">
                        <div class="form-group"><label>Asset Name</label><input id="assetName" type="text" placeholder="Office Laptop"></div>
                        <div class="form-group"><label>Acquired Date</label><input id="assetAcquired" type="date"></div>
                        <div class="form-group"><label>Cost</label><input id="assetCost" type="text" class="currency-input" onfocus="unformatInput(this)" onblur="formatInput(this)" placeholder="0.00"></div>
                        <div class="form-group"><label>Useful Life (Years)</label><input id="assetLife" type="number" min="1" value="5"></div>
                        <button type="button" class="btn-submit" onclick="saveAssetItem()">Save Asset</button>
                    </div>
                </div>

                <div class="dashboard-grid" style="grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div class="table-wrapper" style="max-height: 420px;">
                        <table>
                            <thead>
                                <tr><th>Asset</th><th>Acquired</th><th>Cost</th><th>Life</th><th>NBV</th><th>Source</th></tr>
                            </thead>
                            <tbody>
                                ${assets.length ? assets.map(a => `
                                    <tr>
                                        <td>${a.name || ''}</td>
                                        <td>${a.acquired || ''}</td>
                                        <td>${displayMoney(a.cost)}</td>
                                        <td>${parseNum(a.lifeYears) || 5} Yrs</td>
                                        <td>${displayMoney(assetNBV(a))}</td>
                                        <td>${a.source || 'Manual'}</td>
                                    </tr>
                                `).join('') : `<tr><td colspan="6" style="text-align:center;">No assets yet.</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                    <div class="chart-container" style="height: 420px;">
                        <canvas id="assetsChart"></canvas>
                    </div>
                </div>
            </div>
        `;

        if (window.assetsChartInstance) window.assetsChartInstance.destroy();
        const ctx = document.getElementById('assetsChart')?.getContext('2d');
        if (!ctx || typeof Chart === 'undefined') return;
        const buckets = assets.reduce((acc, asset) => {
            const label = (asset.source || 'Manual').toString();
            acc[label] = (acc[label] || 0) + r2(parseNum(asset.cost));
            return acc;
        }, {});
        window.assetsChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(buckets),
                datasets: [{ data: Object.values(buckets) }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: 'Asset Cost by Source' } } }
        });
    }

    function aggregateContacts() {
        const ledgerContacts = {};
        activeLedger().forEach(r => {
            const key = textValue(r.payor, 'Unknown');
            if (!ledgerContacts[key]) {
                ledgerContacts[key] = {
                    name: key,
                    type: r.type === 'Expense' ? 'Supplier' : 'Client',
                    email: '',
                    phone: '',
                    tin: textValue(r.tin),
                    address: textValue(r.address),
                    sales: 0,
                    purchases: 0,
                    lastTxn: cleanDate(r.date),
                    source: 'Ledger'
                };
            }
            const item = ledgerContacts[key];
            item.lastTxn = !item.lastTxn || cleanDate(r.date) > item.lastTxn ? cleanDate(r.date) : item.lastTxn;
            if (r.type === 'Sales') item.sales += r2(parseNum(r.gross));
            if (r.type === 'Expense') item.purchases += r2(parseNum(r.gross));
            if (!item.address && r.address) item.address = r.address;
            if (!item.tin && r.tin) item.tin = r.tin;
        });
        const manual = storeGet('degz_contacts', []);
        const merged = [...Object.values(ledgerContacts)];
        manual.forEach(c => merged.push({ ...c, source: 'Manual' }));
        const dedup = [];
        const seen = new Set();
        merged.forEach(c => {
            const key = c.name.toLowerCase();
            if (seen.has(key)) return;
            seen.add(key);
            dedup.push(c);
        });
        return dedup.sort((a, b) => (b.sales + b.purchases) - (a.sales + a.purchases));
    }

    window.saveContactItem = function () {
        const name = document.getElementById('contactName')?.value.trim();
        const type = document.getElementById('contactType')?.value || 'Client';
        const email = document.getElementById('contactEmail')?.value.trim();
        const phone = document.getElementById('contactPhone')?.value.trim();
        const tin = document.getElementById('contactTin')?.value.trim();
        const address = document.getElementById('contactAddress')?.value.trim();
        if (!name) return showToast('Please enter the contact name.', 'error');
        const contacts = storeGet('degz_contacts', []);
        contacts.unshift({ id: Date.now(), name, type, email, phone, tin, address });
        storeSet('degz_contacts', contacts);
        showToast('Contact saved and linked to CRM.', 'success');
        renderContactsModule();
    };

    function renderContactsModule() {
        const wrapper = document.getElementById('contactsWrapper');
        if (!wrapper) return;

        const contacts = aggregateContacts();
        const totalSales = contacts.reduce((a, b) => a + r2(parseNum(b.sales)), 0);
        const totalPurchases = contacts.reduce((a, b) => a + r2(parseNum(b.purchases)), 0);
        const clientCount = contacts.filter(c => String(c.type).toLowerCase().includes('client') || String(c.type).toLowerCase().includes('customer')).length;
        const supplierCount = contacts.filter(c => String(c.type).toLowerCase().includes('supplier') || String(c.type).toLowerCase().includes('vendor')).length;

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">👥 CRM / Contacts</h2>
                        <p class="module-subtitle">Aggregates payors and suppliers from the ledger, then lets you maintain a master contact list.</p>
                    </div>
                    <span class="badge-soft">${contacts.length} contacts</span>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Clients</span><div class="value">${clientCount}</div></div>
                    <div class="module-card"><span class="label">Suppliers</span><div class="value">${supplierCount}</div></div>
                    <div class="module-card"><span class="label">Total Sales</span><div class="value">${displayMoney(totalSales)}</div></div>
                    <div class="module-card"><span class="label">Total Purchases</span><div class="value">${displayMoney(totalPurchases)}</div></div>
                </div>

                <div class="module-form">
                    <strong>Add Contact</strong>
                    <div class="form-grid">
                        <div class="form-group"><label>Name / Company</label><input id="contactName" type="text"></div>
                        <div class="form-group"><label>Type</label>
                            <select id="contactType">
                                <option>Client</option>
                                <option>Supplier</option>
                                <option>Client & Supplier</option>
                            </select>
                        </div>
                        <div class="form-group"><label>Email</label><input id="contactEmail" type="email"></div>
                        <div class="form-group"><label>Phone</label><input id="contactPhone" type="text"></div>
                        <div class="form-group"><label>TIN</label><input id="contactTin" type="text"></div>
                        <div class="form-group"><label>Address</label><input id="contactAddress" type="text"></div>
                        <button type="button" class="btn-submit" onclick="saveContactItem()">Save Contact</button>
                    </div>
                </div>

                <div class="dashboard-grid" style="grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div class="chart-container" style="height: 420px;">
                        <canvas id="contactsChart"></canvas>
                    </div>
                    <div class="table-wrapper" style="max-height: 420px;">
                        <table>
                            <thead>
                                <tr><th>Name / Company</th><th>Type</th><th>TIN</th><th>Total Sales</th><th>Total Purchases</th><th>Source</th></tr>
                            </thead>
                            <tbody>
                                ${contacts.length ? contacts.map(c => `
                                    <tr>
                                        <td>${c.name || ''}</td>
                                        <td>${c.type || ''}</td>
                                        <td>${c.tin || ''}</td>
                                        <td>${displayMoney(c.sales || 0)}</td>
                                        <td>${displayMoney(c.purchases || 0)}</td>
                                        <td>${c.source || 'Manual'}</td>
                                    </tr>
                                `).join('') : `<tr><td colspan="6" style="text-align:center;">No contacts yet.</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (window.contactsChartInstance) window.contactsChartInstance.destroy();
        const ctx = document.getElementById('contactsChart')?.getContext('2d');
        if (!ctx || typeof Chart === 'undefined') return;
        window.contactsChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Clients', 'Suppliers'],
                datasets: [{ label: 'Count', data: [clientCount, supplierCount] }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }

    function itemCandidateRows() {
        const grouped = {};
        activeLedger().forEach(r => {
            if (r.type === 'Setup') return;
            const key = textValue(r.category, textValue(r.particulars, 'Uncategorized'));
            if (!grouped[key]) {
                grouped[key] = { sku: key.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 12), item: key, qty: 0, sold: 0, purchased: 0, revenue: 0, cost: 0 };
            }
            const rec = grouped[key];
            const gross = r2(parseNum(r.gross));
            if (r.type === 'Sales') { rec.sold += 1; rec.revenue += gross; rec.qty += 1; }
            if (r.type === 'Expense') { rec.purchased += 1; rec.cost += gross; rec.qty += 1; }
        });
        return Object.values(grouped).sort((a, b) => (b.revenue + b.cost) - (a.revenue + a.cost));
    }

    window.saveInventoryItem = function () {
        const sku = document.getElementById('invSku')?.value.trim();
        const item = document.getElementById('invItem')?.value.trim();
        const category = document.getElementById('invCategory')?.value.trim();
        const qty = parseNum(document.getElementById('invQty')?.value);
        const cost = parseNum(document.getElementById('invCost')?.value);
        const price = parseNum(document.getElementById('invPrice')?.value);
        const reorder = parseNum(document.getElementById('invReorder')?.value) || 0;
        if (!item) return showToast('Please enter the item description.', 'error');
        const items = storeGet('degz_inventory', []);
        items.unshift({ id: Date.now(), sku: sku || item.toUpperCase().slice(0, 12), item, category, qty, cost, price, reorder, source: 'Manual' });
        storeSet('degz_inventory', items);
        showToast('Inventory item saved.', 'success');
        renderInventoryModule();
    };

    function renderInventoryModule() {
        const wrapper = document.getElementById('itemListWrapper');
        if (!wrapper) return;

        const manual = storeGet('degz_inventory', []);
        const derived = itemCandidateRows();
        const rows = [...manual.map(x => ({ ...x, source: 'Manual' })), ...derived.map(x => ({ ...x, source: 'Ledger' }))];

        const totalItems = rows.length;
        const lowStock = rows.filter(r => parseNum(r.qty) <= parseNum(r.reorder || 0)).length;
        const stockValue = rows.reduce((a, b) => a + r2(parseNum(b.qty) * parseNum(b.cost)), 0);

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">📦 Inventory & Item Master</h2>
                        <p class="module-subtitle">Tracks stock and service items while reflecting ledger activity.</p>
                    </div>
                    <span class="badge-soft">${totalItems} items</span>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Items</span><div class="value">${totalItems}</div></div>
                    <div class="module-card"><span class="label">Low Stock Alerts</span><div class="value">${lowStock}</div></div>
                    <div class="module-card"><span class="label">Stock Value</span><div class="value">${displayMoney(stockValue)}</div></div>
                    <div class="module-card"><span class="label">Ledger-Tagged Items</span><div class="value">${derived.length}</div></div>
                </div>

                <div class="module-form">
                    <strong>Add Item</strong>
                    <div class="form-grid">
                        <div class="form-group"><label>SKU</label><input id="invSku" type="text"></div>
                        <div class="form-group"><label>Item / Service</label><input id="invItem" type="text"></div>
                        <div class="form-group"><label>Category</label><input id="invCategory" type="text"></div>
                        <div class="form-group"><label>Quantity</label><input id="invQty" type="number" value="0"></div>
                        <div class="form-group"><label>Unit Cost</label><input id="invCost" type="text" class="currency-input" onfocus="unformatInput(this)" onblur="formatInput(this)" value="0"></div>
                        <div class="form-group"><label>Selling Price</label><input id="invPrice" type="text" class="currency-input" onfocus="unformatInput(this)" onblur="formatInput(this)" value="0"></div>
                        <div class="form-group"><label>Reorder Level</label><input id="invReorder" type="number" value="0"></div>
                        <button type="button" class="btn-submit" onclick="saveInventoryItem()">Save Item</button>
                    </div>
                </div>

                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr><th>SKU</th><th>Item / Service</th><th>Category</th><th>Qty</th><th>Unit Cost</th><th>Selling Price</th><th>Value</th><th>Source</th></tr>
                        </thead>
                        <tbody>
                            ${rows.length ? rows.map(r => `
                                <tr>
                                    <td>${r.sku || ''}</td>
                                    <td>${r.item || ''}</td>
                                    <td>${r.category || ''}</td>
                                    <td>${parseNum(r.qty) || 0}</td>
                                    <td>${displayMoney(r.cost || 0)}</td>
                                    <td>${displayMoney(r.price || 0)}</td>
                                    <td>${displayMoney((parseNum(r.qty) || 0) * (parseNum(r.cost) || 0))}</td>
                                    <td>${r.source || 'Manual'}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="8" style="text-align:center;">No inventory records yet.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    function dueSoonText(dateStr) {
        if (!dateStr) return '';
        const due = new Date(dateStr);
        const diffDays = Math.ceil((due - new Date()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} day(s)`;
        if (diffDays === 0) return 'Due today';
        if (diffDays <= 7) return `Due in ${diffDays} day(s)`;
        return `Due in ${diffDays} days`;
    }

    
window.saveTaskItem = function () {
        const title = document.getElementById('taskTitle')?.value.trim();
        const dueDate = document.getElementById('taskDue')?.value;
        const module = document.getElementById('taskModule')?.value || 'General Ledger';
        const status = document.getElementById('taskStatus')?.value || 'Open';
        if (!title || !dueDate) return showToast('Please enter task title and due date.', 'error');

        const tasks = storeGet('degz_tasks', []);
        const payload = { id: schedulerEditId || Date.now(), title, dueDate, module, status };

        let nextTasks;
        if (schedulerEditId) {
            nextTasks = tasks.map(t => String(t.id) === String(schedulerEditId) ? payload : t);
            showToast('Task updated successfully.', 'success');
        } else {
            nextTasks = [payload, ...tasks];
            showToast('Task saved to the scheduler.', 'success');
        }

        schedulerEditId = null;
        storeSet('degz_tasks', nextTasks);
        renderSchedulerModule();
        checkSchedulerAlarms();
    };

    window.editTaskItem = function (taskId) {
        const tasks = storeGet('degz_tasks', []);
        const task = tasks.find(t => String(t.id) === String(taskId));
        if (!task) return;
        schedulerEditId = task.id;
        const setVal = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.value = value || '';
        };
        setVal('taskTitle', task.title);
        setVal('taskDue', task.dueDate);
        setVal('taskModule', task.module || 'General Ledger');
        setVal('taskStatus', task.status || 'Open');
        const titleEl = document.getElementById('taskFormTitle');
        const btnEl = document.getElementById('taskSaveBtn');
        const cancelEl = document.getElementById('taskCancelBtn');
        if (titleEl) titleEl.textContent = 'Edit Task';
        if (btnEl) btnEl.textContent = 'Update Task';
        if (cancelEl) cancelEl.style.display = 'inline-flex';
        document.getElementById('taskTitle')?.focus();
    };

    window.cancelTaskEdit = function () {
        schedulerEditId = null;
        clearSchedulerForm();
        renderSchedulerModule();
    };

    window.deleteTaskItem = function (taskId) {
        const tasks = storeGet('degz_tasks', []);
        const task = tasks.find(t => String(t.id) === String(taskId));
        if (!task) return;
        if (!confirm(`Delete task "${task.title}"?`)) return;
        const nextTasks = tasks.filter(t => String(t.id) !== String(taskId));
        storeSet('degz_tasks', nextTasks);
        if (schedulerEditId && String(schedulerEditId) === String(taskId)) schedulerEditId = null;
        showToast('Task deleted.', 'success');
        renderSchedulerModule();
    };

    function clearSchedulerForm() {
        ['taskTitle', 'taskDue'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const moduleEl = document.getElementById('taskModule');
        const statusEl = document.getElementById('taskStatus');
        if (moduleEl) moduleEl.value = 'General Ledger';
        if (statusEl) statusEl.value = 'Open';
        const titleEl = document.getElementById('taskFormTitle');
        const btnEl = document.getElementById('taskSaveBtn');
        const cancelEl = document.getElementById('taskCancelBtn');
        if (titleEl) titleEl.textContent = 'Add Task';
        if (btnEl) btnEl.textContent = 'Save Task';
        if (cancelEl) cancelEl.style.display = 'none';
    }

    function renderSchedulerModule() {
        const wrapper = document.getElementById('schedulerWrapper');
        if (!wrapper) return;

        const tasks = storeGet('degz_tasks', []);
        const ledgerRows = activeLedger();
        const dueToday = tasks.filter(t => {
            const note = dueSoonText(t.dueDate);
            return note === 'Due today' || note === 'Due in 1 day(s)' || note === 'Due in 1 days';
        });

        wrapper.innerHTML = `
            <div class="enterprise-shell">
                <div class="module-toolbar">
                    <div>
                        <h2 class="module-title">📅 Accounting Scheduler & Deadlines</h2>
                        <p class="module-subtitle">Manual tasks only. No hardcoded items; edit and delete are fully supported.</p>
                    </div>
                    <div style="display:flex; gap:.5rem; flex-wrap:wrap; align-items:center;">
                        <button type="button" class="btn-action" style="background:#0f2a6b;color:#fff;" onclick="enableSchedulerPush()">🔔 Push Alarm</button>
                        <span class="badge-soft">${tasks.length} task(s)</span>
                    </div>
                </div>

                <div class="module-grid">
                    <div class="module-card"><span class="label">Open Tasks</span><div class="value">${tasks.filter(t => String(t.status).toLowerCase() === 'open').length}</div></div>
                    <div class="module-card"><span class="label">Due Soon</span><div class="value">${dueToday.length}</div></div>
                    <div class="module-card"><span class="label">Ledger Records</span><div class="value">${ledgerRows.length}</div></div>
                    <div class="module-card"><span class="label">Current Module</span><div class="value">Scheduler</div></div>
                </div>

                <div class="module-form">
                    <strong id="taskFormTitle">Add Task</strong>
                    <div class="form-grid">
                        <div class="form-group"><label>Task Title</label><input id="taskTitle" type="text" placeholder="Prepare VAT summary"></div>
                        <div class="form-group"><label>Due Date</label><input id="taskDue" type="date"></div>
                        <div class="form-group"><label>Module</label>
                            <select id="taskModule">
                                <option>General Ledger</option>
                                <option>Sales Journal</option>
                                <option>Purchase Journal</option>
                                <option>Fixed Assets</option>
                                <option>Inventory</option>
                                <option>CRM</option>
                                <option>Tax</option>
                                <option>Reports</option>
                            </select>
                        </div>
                        <div class="form-group"><label>Status</label>
                            <select id="taskStatus">
                                <option>Open</option>
                                <option>In Progress</option>
                                <option>Done</option>
                            </select>
                        </div>
                        <button type="button" class="btn-submit" id="taskSaveBtn" onclick="saveTaskItem()">Save Task</button>
                        <button type="button" class="btn-action" id="taskCancelBtn" onclick="cancelTaskEdit()" style="display:none; background:#475569; color:#fff;">Cancel Edit</button>
                    </div>
                </div>

                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr><th>Task</th><th>Due Date</th><th>Status</th><th>Module</th><th>Deadline Note</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                            ${tasks.length ? tasks.map(t => `
                                <tr>
                                    <td>${t.title || ''}</td>
                                    <td>${t.dueDate || ''}</td>
                                    <td>${t.status || ''}</td>
                                    <td>${t.module || ''}</td>
                                    <td>${dueSoonText(t.dueDate)}</td>
                                    <td style="white-space:nowrap;">
                                        <button type="button" class="btn-action" style="background:#1d4ed8;color:#fff;" onclick="editTaskItem('${t.id}')">Edit</button>
                                        <button type="button" class="btn-action" style="background:#dc2626;color:#fff;" onclick="deleteTaskItem('${t.id}')">Delete</button>
                                    </td>
                                </tr>
                            `).join('') : `<tr><td colspan="6" style="text-align:center;">No tasks yet.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    function refreshEnterpriseModules() {

        if (currentTabView === 'Dashboard' || currentTabView === 'ALL') renderDashboardModule();
        if (currentTabView === 'Sales') renderSalesModule();
        if (currentTabView === 'Expense') renderPurchaseModule();
        if (currentTabView === 'Accounting') renderAccountingModule();
        if (currentTabView === 'COA') renderCOAModule();
        if (currentTabView === 'Reconciliation') renderReconciliationModule();
        if (currentTabView === 'FixedAssets') renderFixedAssetsModule();
        if (currentTabView === 'ItemList') renderInventoryModule();
        if (currentTabView === 'Contacts') renderContactsModule();
        if (currentTabView === 'Scheduler') renderSchedulerModule();
        checkSchedulerAlarms();
    }

    function smartSwitchTab(tabName, element) {
        currentTabView = tabName;
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        if (element) element.classList.add('active');

        showOnlyView(moduleViews[tabName] || 'ledgerView');

        if (tabName === 'Dashboard' || tabName === 'ALL') {
            renderDashboardModule();
        } else if (tabName === 'Sales') {
            renderSalesModule();
        } else if (tabName === 'Expense') {
            renderPurchaseModule();
        } else if (tabName === 'Accounting') {
            renderAccountingModule();
        } else if (tabName === 'COA') {
            renderCOAModule();
        } else if (tabName === 'Reports') {
            populateReportView();
        } else if (tabName === 'FS') {
            populateFSView();
        } else if (tabName === 'Breakdown') {
            populateBreakdownView();
        } else if (tabName === 'Reconciliation') {
            renderReconciliationModule();
        } else if (tabName === 'FixedAssets') {
            renderFixedAssetsModule();
        } else if (tabName === 'ItemList') {
            renderInventoryModule();
        } else if (tabName === 'Contacts') {
            renderContactsModule();
        } else if (tabName === 'Scheduler') {
            renderSchedulerModule();
            checkSchedulerAlarms();
        } else {
            renderDashboardModule();
        }
    }

    function patchExisting(fnName, afterFn) {
        const original = window[fnName];
        window[fnName] = function () {
            const result = typeof original === 'function' ? original.apply(this, arguments) : undefined;
            try { afterFn(); } catch (e) {}
            return result;
        };
    }

    window.switchTab = smartSwitchTab;

    patchExisting('renderTable', refreshEnterpriseModules);
    patchExisting('updateDashboard', refreshEnterpriseModules);

    window.initReconChart = renderReconciliationModule;
    window.initAssetsChart = renderFixedAssetsModule;
    window.initContactsChart = renderContactsModule;

    const originalLooseLeaf = window.generateLooseLeafPDF;
    window.generateLooseLeafPDF = function () {
        document.body.classList.add('is-printing-looseleaf');
        if (typeof originalLooseLeaf === 'function') {
            originalLooseLeaf.apply(this, arguments);
        }
        setTimeout(() => document.body.classList.remove('is-printing-looseleaf'), 700);
    };

    const originalFS = window.printFS;
    window.printFS = function () {
        document.body.classList.add('is-printing-fs');
        if (typeof originalFS === 'function') {
            originalFS.apply(this, arguments);
        } else {
            window.print();
        }
        setTimeout(() => document.body.classList.remove('is-printing-fs'), 700);
    };

    const originalBIR = window.generateBIRPrint;
    window.generateBIRPrint = function () {
        document.body.classList.add('is-printing-fs');
        if (typeof originalBIR === 'function') originalBIR.apply(this, arguments);
        setTimeout(() => document.body.classList.remove('is-printing-fs'), 700);
    };

    document.addEventListener('DOMContentLoaded', () => {
        renderDashboardModule();
        refreshEnterpriseModules();
    });

    setTimeout(() => { renderDashboardModule(); refreshEnterpriseModules(); }, 250);
})();
