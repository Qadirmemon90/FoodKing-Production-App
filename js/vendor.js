import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, query, where, doc, getDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

const firebaseConfig = {
    apiKey: "AIzaSyBRsz7wh6Oj74qEv67Iw9vlzd2_ADw8th8",
    authDomain: "foodking-1fb49.firebaseapp.com",
    projectId: "foodking-1fb49",
    storageBucket: "foodking-1fb49.firebasestorage.app",
    messagingSenderId: "142287555317",
    appId: "1:142287555317:web:c496a4af309ae57f8f93bc"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

let vID = null;
const modalObj = new bootstrap.Modal(document.getElementById('itemModal'));

onAuthStateChanged(auth, async (user) => {
    if (user) {
        vID = user.uid;
        const uSnap = await getDoc(doc(db, "users", vID));
        if (uSnap.exists() && uSnap.data().role === 'vendor') {
            document.getElementById('v-status').innerHTML = '<span class="badge bg-success">Online</span>';
            initDashboard();
            loadSettings(uSnap.data());
        } else { window.location.href = "login.html"; }
    } else { window.location.href = "login.html"; }
});

function initDashboard() {
    renderMenu();
    renderOrders();
    setupEventListeners();
}

function setupEventListeners() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const tab = this.getAttribute('data-tab');
            const targetSec = document.getElementById('sec-' + tab);
            
            if(targetSec) {
                document.querySelectorAll('.v-section').forEach(s => s.classList.remove('active'));
                targetSec.classList.add('active');
                document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                this.classList.add('active');
                document.getElementById('tab-title').innerText = tab.charAt(0).toUpperCase() + tab.slice(1);
            } else {
                console.error("Section not found: sec-" + tab);
            }
        });
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
        signOut(auth).then(() => window.location.href = "login.html");
    });

    document.getElementById('addBtn').addEventListener('click', () => {
        document.getElementById('edit-id').value = '';
        document.getElementById('product-form').reset();
        modalObj.show();
    });
}

// --- PRODUCT UPLOAD FIX ---
document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('saveBtn');
    const editId = document.getElementById('edit-id').value;
    const file = document.getElementById('pFile').files[0];
    
    saveBtn.disabled = true;
    saveBtn.innerText = "Processing...";

    try {
        let pData = {
            shopId: vID,
            name: document.getElementById('pName').value,
            price: Number(document.getElementById('pPrice').value),
            category: document.getElementById('pCat').value,
            updatedAt: serverTimestamp()
        };

        if (file) {
            // Unique path taake overwrite na ho
            const fileName = `products/${vID}/${Date.now()}_${file.name}`;
            const sRef = ref(storage, fileName);
            const uploadTask = await uploadBytes(sRef, file);
            pData.imageUrl = await getDownloadURL(uploadTask.ref);
        }

        if (editId) {
            await updateDoc(doc(db, "items", editId), pData);
        } else {
            if(!pData.imageUrl) pData.imageUrl = 'https://via.placeholder.com/300';
            await addDoc(collection(db, "items"), pData);
        }

        modalObj.hide();
        e.target.reset();
    } catch (err) {
        console.error("Upload Error:", err);
        alert("Firebase Error: " + err.message);
    }
    saveBtn.disabled = false;
    saveBtn.innerText = "Save to Database";
});

function renderMenu() {
    const grid = document.getElementById('product-grid');
    onSnapshot(query(collection(db, "items"), where("shopId", "==", vID)), (snap) => {
        grid.innerHTML = '';
        document.getElementById('stat-items').innerText = snap.size;
        snap.forEach(d => {
            const item = d.data();
            const card = document.createElement('div');
            card.className = 'col-md-4 mb-4';
            card.innerHTML = `
                <div class="card product-card h-100 shadow-sm border-0" style="border-radius:15px; overflow:hidden;">
                    <img src="${item.imageUrl || 'https://via.placeholder.com/150'}" class="card-img-top" style="height:180px; object-fit:cover;">
                    <div class="card-body">
                        <small class="text-pink fw-bold">${item.category}</small>
                        <h6 class="fw-800">${item.name}</h6>
                        <p class="text-muted">PKR ${item.price}</p>
                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-dark w-100 edit-trigger">Edit</button>
                            <button class="btn btn-sm btn-outline-danger w-100 del-trigger">Delete</button>
                        </div>
                    </div>
                </div>`;
            
            card.querySelector('.edit-trigger').onclick = () => {
                document.getElementById('edit-id').value = d.id;
                document.getElementById('pName').value = item.name;
                document.getElementById('pPrice').value = item.price;
                document.getElementById('pCat').value = item.category;
                modalObj.show();
            };
            card.querySelector('.del-trigger').onclick = async () => {
                if(confirm("Confirm Delete?")) await deleteDoc(doc(db, "items", d.id));
            };
            grid.appendChild(card);
        });
    });
}

function renderOrders() {
    const list = document.getElementById('orders-list');
    onSnapshot(query(collection(db, "orders"), where("vendorId", "==", vID)), (snap) => {
        list.innerHTML = '';
        let pending = 0;
        snap.forEach(d => {
            const o = d.data();
            if(o.status === 'pending') pending++;
            const orderCard = document.createElement('div');
            orderCard.className = 'col-md-6 mb-3';
            orderCard.innerHTML = `
                <div class="card p-3 border-start border-4 border-pink">
                    <div class="d-flex justify-content-between mb-2">
                        <h6 class="fw-bold">#${d.id.slice(-5)}</h6>
                        <span class="badge bg-light text-dark">${o.status}</span>
                    </div>
                    <p class="small text-muted mb-2">${o.itemsSummary || 'No details'}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="fw-800">PKR ${o.total}</span>
                        ${o.status === 'pending' ? `<button class="btn btn-sm btn-pink accept-btn">Accept</button>` : ''}
                    </div>
                </div>`;
            
            if(orderCard.querySelector('.accept-btn')) {
                orderCard.querySelector('.accept-btn').onclick = async () => {
                    await updateDoc(doc(db, "orders", d.id), { status: 'preparing' });
                };
            }
            list.appendChild(orderCard);
        });
        document.getElementById('pending-badge').innerText = pending;
        document.getElementById('stat-orders').innerText = pending;
    });
}

// Settings Logic
function loadSettings(data) {
    document.getElementById('set-store-name').value = data.shopName || '';
    document.getElementById('set-store-phone').value = data.phone || '';
}

document.getElementById('save-settings-btn').addEventListener('click', async () => {
    const btn = document.getElementById('save-settings-btn');
    btn.disabled = true;
    try {
        await updateDoc(doc(db, "users", vID), {
            shopName: document.getElementById('set-store-name').value,
            phone: document.getElementById('set-store-phone').value
        });
        alert("Settings Updated!");
    } catch(e) { alert(e.message); }
    btn.disabled = false;
});

// Vendor upload logic mein ye line ensure karein
let pData = {
    shopId: vID,
    name: document.getElementById('pName').value,
    price: Number(document.getElementById('pPrice').value),
    category: document.getElementById('pCat').value,
    imageUrl: downloadURL,
    updatedAt: serverTimestamp() // Isse Index page par latest item upar ayega
};