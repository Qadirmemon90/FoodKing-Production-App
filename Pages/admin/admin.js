import { 
    auth, db, doc, getDoc, onAuthStateChanged, signOut, 
    collection, onSnapshot, updateDoc, deleteDoc, query, where 
} from './Auth/firebase-config.js';

// --- ROLE-BASED SECURITY GUARD ---
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.replace("../../index.html");
        return;
    }

    try {
        // Check Admin Role in 'admins' collection or 'users' collection (wherever you store roles)
        const adminRef = doc(db, "admins", user.uid); // Ek alag collection 'admins' banayein
        const adminSnap = await getDoc(adminRef);

        if (adminSnap.exists() && adminSnap.data().role === "super_admin") {
            document.body.style.display = "block"; // Access Granted
            initAdminPanel();
        } else {
            alert("Security Alert: Only Authorized Admins can access this area!");
            window.location.replace("../../index.html");
        }
    } catch (error) {
        window.location.replace("../../index.html");
    }
});

function initAdminPanel() {
    loadStats();
    loadVendorRequests();
    loadUsers();
}

// --- TAB SYSTEM ---
window.switchTab = (tab) => {
    const sections = ['overview', 'vendors', 'users'];
    sections.forEach(s => document.getElementById(`${s}-sec`).classList.add('d-none'));
    document.getElementById(`${tab}-sec`).classList.remove('d-none');

    document.querySelectorAll('.nav-link').forEach(l => {
        l.classList.remove('active');
        if(l.onclick.toString().includes(tab)) l.classList.add('active');
    });
};

// --- DATA LOADERS ---
const loadStats = () => {
    onSnapshot(collection(db, "users"), (snap) => document.getElementById('stat-total-users').innerText = snap.size);
    onSnapshot(collection(db, "vendors"), (snap) => {
        let active = 0, pending = 0;
        snap.forEach(d => d.data().isApproved ? active++ : pending++);
        document.getElementById('stat-total-vendors').innerText = active;
        document.getElementById('stat-total-pending').innerText = pending;
    });
};

const loadVendorRequests = () => {
    onSnapshot(collection(db, "vendors"), (snap) => {
        const table = document.getElementById('vendorRequestTable');
        table.innerHTML = "";
        snap.forEach(d => {
            const v = d.data();
            table.innerHTML += `
                <tr>
                    <td class="ps-4"><strong>${v.storeName || 'Unnamed Store'}</strong><br><small class="text-muted">${v.address || 'No Address'}</small></td>
                    <td>${v.email}<br><small>${v.phone || ''}</small></td>
                    <td><span class="badge ${v.isApproved ? 'badge-approved' : 'badge-pending'}">${v.isApproved ? 'Approved' : 'Pending'}</span></td>
                    <td class="text-end pe-4">
                        <button class="btn btn-sm ${v.isApproved ? 'btn-outline-danger' : 'btn-success'} rounded-pill" onclick="toggleVendorStatus('${d.id}', ${v.isApproved})">
                            ${v.isApproved ? 'Suspend' : 'Approve'}
                        </button>
                    </td>
                </tr>`;
        });
    });
};

const loadUsers = () => {
    onSnapshot(collection(db, "users"), (snap) => {
        const table = document.getElementById('userManagementTable');
        table.innerHTML = "";
        snap.forEach(d => {
            const u = d.data();
            table.innerHTML += `
                <tr>
                    <td class="ps-4 fw-bold">${u.name || 'Customer'}</td>
                    <td>${u.email}</td>
                    <td><span class="badge bg-light text-dark border">Customer</span></td>
                    <td class="text-end pe-4">
                        <button class="btn btn-sm btn-outline-danger border-0" onclick="terminateUser('${d.id}')">
                            <i class="bi bi-trash-fill"></i> Terminate
                        </button>
                    </td>
                </tr>`;
        });
    });
};

// --- MASTER ACTIONS ---
window.toggleVendorStatus = async (id, currentStatus) => {
    const msg = currentStatus ? "Suspend this vendor?" : "Approve this vendor to sell?";
    if(confirm(msg)) {
        await updateDoc(doc(db, "vendors", id), { isApproved: !currentStatus });
    }
};

window.terminateUser = async (id) => {
    if(confirm("Permanently delete this user account? This cannot be undone.")) {
        await deleteDoc(doc(db, "users", id));
    }
};

window.handleLogout = () => signOut(auth).then(() => window.location.replace("../../index.html"));
