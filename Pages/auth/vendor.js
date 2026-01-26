import { 
    auth, db, doc, getDoc, onAuthStateChanged, signOut, 
    collection, onSnapshot, query, orderBy, updateDoc, addDoc, deleteDoc 
} from './config.js';

// --- STRICT REDIRECT GUARD ---
onAuthStateChanged(auth, async (user) => {
    // 1. Agar user logged in nahi hai
    if (!user) {
        window.location.replace("../../index.html");
        return;
    }

    try {
        const vendorRef = doc(db, "vendors", user.uid);
        const vendorSnap = await getDoc(vendorRef);

        // 2. Check if Vendor exists and is Approved
        if (vendorSnap.exists() && vendorSnap.data().isApproved === true) {
            document.body.style.display = "block"; // Only show if approved
            initDashboard(vendorSnap.data());
        } else {
            // Unapproved or Regular User tries to access
            alert("Unauthorized: Access Restricted to Approved Vendors.");
            window.location.replace("../../index.html");
        }
    } catch (error) {
        console.error("Auth Guard Failure:", error);
        window.location.replace("../../index.html");
    }
});

// --- DASHBOARD INITIALIZATION ---
function initDashboard(vendorData) {
    loadOrders();
    loadMenu();
    setupProfile(vendorData);
}

// --- TAB SWITCHER ---
window.switchTab = (tab) => {
    const tabs = ['dashboard', 'orders', 'menu', 'profile'];
    tabs.forEach(t => document.getElementById(`${t}-sec`).classList.add('d-none'));
    document.getElementById(`${tab}-sec`).classList.remove('d-none');

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if(link.onclick.toString().includes(tab)) link.classList.add('active');
    });
};

// --- REAL-TIME ORDERS & REVENUE ---
const loadOrders = () => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const sound = document.getElementById('orderNotification');
    let isInitialLoad = true;

    onSnapshot(q, (snapshot) => {
        if (!isInitialLoad && snapshot.docChanges().some(c => c.type === "added")) {
            sound.play().catch(() => {});
        }

        const table = document.getElementById('liveOrdersTable');
        table.innerHTML = "";
        let revenue = 0, active = 0;

        snapshot.forEach(doc => {
            const order = doc.data();
            revenue += order.totalAmount;
            if(order.status === "Pending") active++;

            table.innerHTML += `
                <tr>
                    <td class="ps-4 fw-bold">#${doc.id.slice(-6)}</td>
                    <td>${order.customerName}</td>
                    <td><small class="text-muted">${order.items.map(i => i.name).join(', ')}</small></td>
                    <td class="fw-bold text-pink">$${order.totalAmount.toFixed(2)}</td>
                    <td>
                        <span class="order-badge ${order.status === 'Pending' ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'}">
                            ${order.status}
                        </span>
                    </td>
                    <td class="text-end pe-4">
                        <button class="btn btn-sm btn-outline-dark rounded-pill px-3" onclick="updateOrderStatus('${doc.id}', '${order.status}')">
                            ${order.status === 'Pending' ? 'Complete' : 'Re-open'}
                        </button>
                    </td>
                </tr>`;
        });

        document.getElementById('stat-revenue').innerText = `$${revenue.toFixed(2)}`;
        document.getElementById('stat-orders').innerText = active;
        isInitialLoad = false;
    });
};

// --- MENU MANAGER ---
const loadMenu = () => {
    onSnapshot(collection(db, "products"), (snap) => {
        const menuContainer = document.getElementById('menuList');
        menuContainer.innerHTML = "";
        snap.forEach(d => {
            const p = d.data();
            menuContainer.innerHTML += `
                <div class="col-md-3">
                    <div class="card card-custom h-100 overflow-hidden">
                        <img src="${p.img}" class="card-img-top" style="height:160px; object-fit:cover">
                        <div class="card-body p-3 text-center">
                            <h6 class="fw-bold mb-1">${p.name}</h6>
                            <p class="text-pink fw-bold mb-3">$${p.price.toFixed(2)}</p>
                            <button class="btn btn-sm btn-outline-danger w-100 rounded-pill" onclick="deleteDish('${d.id}')">Delete Dish</button>
                        </div>
                    </div>
                </div>`;
        });
    });
};

// --- PROFILE SETUP & UPDATE ---
function setupProfile(data) {
    document.getElementById('storeName').value = data.storeName || "";
    document.getElementById('storePhone').value = data.phone || "";
    document.getElementById('storeAddress').value = data.address || "";
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await updateDoc(doc(db, "vendors", auth.currentUser.uid), {
            storeName: document.getElementById('storeName').value,
            phone: document.getElementById('storePhone').value,
            address: document.getElementById('storeAddress').value
        });
        alert("Store Profile Updated Successfully!");
    } catch (err) { alert("Error updating profile."); }
});

// --- CORE ACTIONS ---
window.updateOrderStatus = async (id, currentStatus) => {
    const next = currentStatus === "Pending" ? "Completed" : "Pending";
    await updateDoc(doc(db, "orders", id), { status: next });
};

window.deleteDish = async (id) => {
    if(confirm("Are you sure you want to remove this dish?")) {
        await deleteDoc(doc(db, "products", id));
    }
};

window.handleLogout = () => signOut(auth).then(() => window.location.replace("../../index.html"));

document.getElementById('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "products"), {
        name: document.getElementById('pName').value,
        price: parseFloat(document.getElementById('pPrice').value),
        img: document.getElementById('pImg').value,
        createdAt: Date.now()
    });
    bootstrap.Modal.getInstance(document.getElementById('addItemModal')).hide();
    e.target.reset();
});