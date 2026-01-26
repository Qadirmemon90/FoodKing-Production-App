import { auth, db } from "./auth/firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { collection, query, where, getDocs, doc, getDoc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

const storage = getStorage();
let currentUserData = null;

// --- 1. ACCESS CONTROL ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists() && userSnap.data().role === 'admin') {
            currentUserData = userSnap.data();
            updateAdminUI(user, currentUserData);
            loadAnalytics();
            loadVendors();
        } else {
            alert("Unauthorized Access!");
            window.location.href = "index.html";
        }
    } else {
        window.location.href = "login.html";
    }
});

// --- 2. UPDATE UI ---
function updateAdminUI(user, data) {
    const name = data.fullName || "Admin Account";
    const photo = data.profilePic || "https://via.placeholder.com/100";
    
    document.getElementById('admin-name-sidebar').innerText = name;
    document.getElementById('admin-email-sidebar').innerText = user.email;
    document.getElementById('display-profile-pic').src = photo;
    document.getElementById('modal-profile-pic').src = photo;
    document.getElementById('admin-name-input').value = name;
}

// --- 3. ANALYTICS ---
async function loadAnalytics() {
    const usersSnap = await getDocs(collection(db, "users"));
    const vendorsSnap = await getDocs(query(collection(db, "users"), where("role", "==", "vendor")));
    
    document.getElementById('stat-total-users').innerText = usersSnap.size;
    document.getElementById('stat-active-vendors').innerText = vendorsSnap.size;

    // Revenue Logic (Placeholder - needs orders collection)
    const ordersSnap = await getDocs(collection(db, "orders"));
    let revenue = 0;
    ordersSnap.forEach(doc => revenue += doc.data().totalPrice || 0);
    document.getElementById('stat-revenue').innerText = `$${revenue.toFixed(2)}`;
}

// --- 4. VENDOR MANAGEMENT ---
async function loadVendors() {
    const table = document.getElementById('vendor-list');
    const q = query(collection(db, "users"), where("role", "==", "vendor"));
    const snap = await getDocs(q);
    
    table.innerHTML = '';
    snap.forEach(vDoc => {
        const vendor = vDoc.data();
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="p-3 fw-bold">${vendor.email}</td>
            <td><span class="badge rounded-pill ${vendor.isVerified ? 'bg-success' : 'bg-warning text-dark'} px-3">${vendor.isVerified ? 'Verified' : 'Pending'}</span></td>
            <td class="text-end p-3">
                <button class="btn-inspect" onclick="inspectVendor('${vDoc.id}')"><i class="fa-solid fa-eye"></i></button>
            </td>`;
        table.appendChild(tr);
    });
}

// --- 5. MODAL & LIFECYCLE ACTIONS ---
window.inspectVendor = async (id) => {
    const snap = await getDoc(doc(db, "users", id));
    const data = snap.data();
    
    document.getElementById('vendor-modal-body').innerHTML = `
        <div class="info-box">
            <p class="small text-muted mb-1">Email</p><h6 class="fw-bold mb-0">${data.email}</h6>
        </div>
        <div class="info-box">
            <p class="small text-muted mb-1">Status</p><h6 class="fw-bold mb-0">${data.isVerified ? 'Approved' : 'Unverified'}</h6>
        </div>`;

    const actions = document.getElementById('status-action-btns');
    actions.innerHTML = data.isVerified 
        ? `<button class="btn btn-pill btn-dark btn-sm px-4" onclick="updateStatus('${id}', false)">Unverify</button>`
        : `<button class="btn btn-pill btn-pink btn-sm px-4" onclick="updateStatus('${id}', true)">Verify Now</button>`;
    
    document.getElementById('btn-terminate').onclick = () => terminate(id);
    new bootstrap.Modal(document.getElementById('vendorDetailsModal')).show();
};

window.updateStatus = async (id, status) => {
    await updateDoc(doc(db, "users", id), { isVerified: status });
    location.reload();
};

window.terminate = async (id) => {
    if(confirm("Confirm account termination? This action is permanent.")) {
        await deleteDoc(doc(db, "users", id));
        location.reload();
    }
};

// --- 6. PROFILE UPDATE ---
document.getElementById('saveProfileBtn').addEventListener('click', async () => {
    const btn = document.getElementById('saveProfileBtn');
    const file = document.getElementById('file-upload').files[0];
    const name = document.getElementById('admin-name-input').value;
    
    btn.disabled = true; btn.innerText = "Saving...";
    let url = currentUserData.profilePic || "";

    if (file) {
        const sRef = ref(storage, `profiles/${auth.currentUser.uid}`);
        await uploadBytes(sRef, file);
        url = await getDownloadURL(sRef);
    }

    await updateDoc(doc(db, "users", auth.currentUser.uid), { fullName: name, profilePic: url });
    location.reload();
});

// --- 7. LOGOUT ---
document.getElementById('logoutBtn').addEventListener('click', () => {
    signOut(auth).then(() => window.location.href = "./auth/auth.html");
});
