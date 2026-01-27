import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { collection, doc, getDoc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let userData = { customers: [], vendors: [], pending: [] };

// --- TAB SWITCHING SYSTEM ---
window.showTab = (type) => {
    // UI Update
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`nav-${type}`).classList.add('active');
    
    const dashboardSec = document.getElementById('sec-dashboard');
    const tableSec = document.getElementById('sec-tables');

    if(type === 'dashboard') {
        dashboardSec.classList.add('active');
        tableSec.classList.remove('active');
    } else {
        dashboardSec.classList.remove('active');
        tableSec.classList.add('active');
        renderTableData(type);
    }
    // Close sidebar on mobile after click
    document.getElementById('sidebar').classList.remove('active');
};

// --- AUTH & DATA SYNC ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data().role === 'admin') {
            document.getElementById('admin-name').innerText = snap.data().name || "Admin";
            document.getElementById('admin-email').innerText = user.email;
            document.getElementById('admin-pic').src = snap.data().profilePic || `https://ui-avatars.com/api/?name=${snap.data().name}&background=ff007a&color=fff`;
            initRealTimeEngine();
        } else { window.location.replace("../403.html"); }
    } else { window.location.replace("../index.html"); }
});

function initRealTimeEngine() {
    // Revenue
    onSnapshot(collection(db, "orders"), (snap) => {
        let rev = 0;
        snap.forEach(d => rev += Number(d.data().totalPrice || 0));
        document.getElementById('stat-revenue').innerText = `Rs. ${rev.toLocaleString()}`;
    });

    // Users
    onSnapshot(collection(db, "users"), (snap) => {
        const all = snap.docs.map(d => ({id: d.id, ...d.data()}));
        userData.customers = all.filter(u => u.role === 'user');
        userData.vendors = all.filter(u => u.role === 'vendor');
        userData.pending = userData.vendors.filter(v => !v.isVerified);

        // Update Dashboard Stats
        document.getElementById('stat-users').innerText = userData.customers.length;
        document.getElementById('stat-vendors').innerText = userData.vendors.length;
        document.getElementById('stat-pending').innerText = userData.pending.length;
        
        // Update Sidebar Badge
        const badge = document.getElementById('approval-count');
        badge.innerText = userData.pending.length;
        userData.pending.length > 0 ? badge.classList.remove('d-none') : badge.classList.add('d-none');
    });
}

function renderTableData(type) {
    const list = document.getElementById('data-list-body');
    const head = document.getElementById('table-head');
    const title = document.getElementById('table-title');
    let data = [];

    if(type === 'approvals') {
        title.innerText = "Pending Vendor Approvals";
        head.innerHTML = `<th class="ps-4">VENDOR NAME</th><th>EMAIL</th><th class="text-end pe-4">ACTION</th>`;
        data = userData.pending;
    } else if (type === 'customers') {
        title.innerText = "Registered Customers";
        head.innerHTML = `<th class="ps-4">NAME</th><th>EMAIL</th><th class="text-end pe-4">ACTION</th>`;
        data = userData.customers;
    } else {
        title.innerText = "All Vendors";
        head.innerHTML = `<th class="ps-4">STORE NAME</th><th>STATUS</th><th class="text-end pe-4">ACTION</th>`;
        data = userData.vendors;
    }

    list.innerHTML = data.map(item => `
        <tr>
            <td class="ps-4 py-3 fw-bold">${item.name || 'Store Name'}</td>
            <td>${type === 'vendors' ? 
                `<span class="badge ${item.isVerified ? 'bg-success' : 'bg-warning text-dark'} rounded-pill">${item.isVerified ? 'Verified' : 'Pending'}</span>` : 
                item.email}
            </td>
            <td class="text-end pe-4">
                <button class="btn btn-sm btn-light border rounded-pill px-3" onclick="inspectItem('${item.id}', '${item.role}')">Manage</button>
            </td>
        </tr>
    `).join('');
}

window.inspectItem = async (id, role) => {
    const snap = await getDoc(doc(db, "users", id));
    const v = snap.data();
    document.getElementById('modal-content-area').innerHTML = `
        <div class="mx-auto bg-light text-pink rounded-circle d-flex align-items-center justify-content-center mb-3" style="width:70px; height:70px; font-size: 1.5rem; font-weight: 800;">
            ${(v.name || 'V').charAt(0)}
        </div>
        <h3 class="fw-800 mb-1">${v.name || 'User'}</h3>
        <p class="text-muted small">${v.email}</p>
        <div class="p-3 bg-light rounded-4 text-start small">
            <b>Status:</b> ${v.isVerified ? 'Approved' : 'Awaiting Approval'}
        </div>
    `;
    
    let actions = `<button class="btn btn-outline-danger btn-pill px-4" onclick="deleteAcc('${id}')">Delete</button>`;
    if(role === 'vendor') {
        actions = `<button class="btn btn-dark btn-pill px-4 me-2" onclick="updateStatus('${id}', ${!v.isVerified})">${v.isVerified ? 'Revoke' : 'Approve'}</button>` + actions;
    }
    
    document.getElementById('modal-actions').innerHTML = actions;
    new bootstrap.Modal(document.getElementById('inspectModal')).show();
};

window.updateStatus = async (id, status) => {
    await updateDoc(doc(db, "users", id), { isVerified: status });
    bootstrap.Modal.getInstance(document.getElementById('inspectModal')).hide();
};

window.deleteAcc = async (id) => {
    if(confirm("Are you sure?")) {
        await deleteDoc(doc(db, "users", id));
        bootstrap.Modal.getInstance(document.getElementById('inspectModal')).hide();
    }
};

// Sidebar Toggle
document.getElementById('toggleMenu').onclick = () => document.getElementById('sidebar').classList.add('active');
document.getElementById('closeSidebar').onclick = () => document.getElementById('sidebar').classList.remove('active');
document.getElementById('logoutBtn').onclick = () => signOut(auth);


window.inspectItem = async (id, role) => {
    const snap = await getDoc(doc(db, "users", id));
    const v = snap.data();
    
    // Vendor profile with Documents
    let docHtml = '';
    if (role === 'vendor') {
        docHtml = `
            <div class="row g-3 mt-3">
                <div class="col-6 text-center">
                    <div class="doc-preview-card" onclick="window.open('${v.cnicFront || '#'}', '_blank')">
                        <img src="${v.cnicFront || 'https://placehold.co/300x200?text=No+Front+ID'}" class="doc-img">
                        <span class="doc-label">CNIC FRONT</span>
                    </div>
                </div>
                <div class="col-6 text-center">
                    <div class="doc-preview-card" onclick="window.open('${v.cnicBack || '#'}', '_blank')">
                        <img src="${v.cnicBack || 'https://placehold.co/300x200?text=No+Back+ID'}" class="doc-img">
                        <span class="doc-label">CNIC BACK</span>
                    </div>
                </div>
                <div class="col-12 text-center mt-3">
                    <div class="doc-preview-card" onclick="window.open('${v.licenseImg || '#'}', '_blank')">
                        <img src="${v.licenseImg || 'https://placehold.co/600x200?text=No+Shop+License'}" class="doc-img" style="height:100px;">
                        <span class="doc-label">SHOP LICENSE / PERMIT</span>
                    </div>
                </div>
            </div>
        `;
    }

    document.getElementById('modal-content-area').innerHTML = `
        <div class="row">
            <div class="col-md-4 text-center border-end">
                <img src="${v.profilePic || 'https://ui-avatars.com/api/?name=' + v.name}" class="rounded-circle border border-4 border-pink mb-3" width="100" height="100">
                <h4 class="fw-800 mb-0">${v.name}</h4>
                <p class="text-muted small">${v.email}</p>
                <span class="badge ${v.isVerified ? 'bg-success' : 'bg-warning text-dark'} rounded-pill px-3">
                    ${v.isVerified ? 'VERIFIED' : 'PENDING'}
                </span>
            </div>
            <div class="col-md-8">
                <h6 class="fw-800 mb-3"><i class="fa-solid fa-file-shield text-pink me-2"></i> Documents Submitted</h6>
                ${docHtml || '<p class="text-muted text-center py-5">No documents required for Customers.</p>'}
            </div>
        </div>
    `;
    
    let actions = `<button class="btn btn-outline-danger btn-pill px-4" onclick="deleteAcc('${id}')">Delete User</button>`;
    if(role === 'vendor') {
        actions = `<button class="btn ${v.isVerified ? 'btn-danger' : 'btn-success'} btn-pill px-5 me-2" onclick="updateStatus('${id}', ${!v.isVerified})">
            ${v.isVerified ? 'Revoke Access' : 'Approve Vendor'}
        </button>` + actions;
    }
    
    document.getElementById('modal-actions').innerHTML = actions;
    new bootstrap.Modal(document.getElementById('inspectModal')).show();
};