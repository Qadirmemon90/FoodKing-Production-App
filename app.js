/**
 * FoodKing Pakistan - Final Optimized Logic
 * Integration: Firebase Auth + Firestore + Legacy Modal System + Cart
 */

// --- 1. IMPORTS ---
import { auth, db } from './js/firebase-config.js'; 
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Cart State
let cart = JSON.parse(localStorage.getItem('foodking_cart')) || [];

// --- 2. DYNAMIC MODAL SYSTEM (RE-INTEGRATED) ---
window.showStatusModal = (type, productName = "") => {
    const existingModal = document.getElementById('statusPromptModal');
    if (existingModal) existingModal.remove();

    let modalContent = "";

    if (type === 'EMPTY_CART') {
        modalContent = `
            <div class="mb-4"><i class="bi bi-cart-x" style="font-size: 4rem; color: #6c757d;"></i></div>
            <h3 class="fw-bold mb-3">Your Basket is Empty!</h3>
            <p class="text-muted mb-4">Please add at least one item from our menu to proceed.</p>
            <button type="button" class="btn w-100 py-3 rounded-pill text-white fw-bold" style="background: #FF007A;" data-bs-dismiss="modal">Browse Menu</button>`;
    } 
    else if (type === 'LOGIN_REQUIRED') {
        modalContent = `
            <div class="mb-4"><i class="bi bi-person-lock" style="font-size: 4rem; color: #FF007A;"></i></div>
            <h3 class="fw-bold mb-3">Login Required!</h3>
            <p class="text-muted mb-4">Please log in to confirm your order and delivery details.</p>
            <div class="d-grid gap-2">
                <a href="./auth.html" class="btn py-3 rounded-pill text-white fw-bold" style="background: #FF007A;">Login Now</a>
                <button type="button" class="btn btn-light py-3 rounded-pill fw-bold" data-bs-dismiss="modal">Maybe Later</button>
            </div>`;
    }
    else if (type === 'ITEM_ADDED') {
        modalContent = `
            <div class="mb-4"><i class="bi bi-check2-circle" style="font-size: 4rem; color: #28a745;"></i></div>
            <h3 class="fw-bold mb-2">Added to Basket!</h3>
            <p class="text-muted mb-4"><strong>${productName}</strong> has been added successfully.</p>
            <div class="d-flex gap-2">
                <button type="button" class="btn btn-light flex-grow-1 py-3 rounded-pill fw-bold" data-bs-dismiss="modal">Continue</button>
                <button type="button" class="btn flex-grow-1 py-3 rounded-pill text-white fw-bold" style="background: #FF007A;" onclick="toggleCart(); modalClose();">View Basket</button>
            </div>`;
    }

    const modalHTML = `
    <div class="modal fade" id="statusPromptModal" tabindex="-1" aria-hidden="true" style="z-index: 9999;">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg" style="border-radius: 20px;">
                <div class="modal-body text-center p-5">
                    ${modalContent}
                </div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
    const modalElement = document.getElementById('statusPromptModal');
    const myModal = new bootstrap.Modal(modalElement);
    myModal.show();

    if(type === 'ITEM_ADDED') {
        setTimeout(() => { window.modalClose(); }, 2500);
    }
};

window.modalClose = () => {
    const modalElement = document.getElementById('statusPromptModal');
    if (modalElement) {
        const modalInstance = bootstrap.Modal.getInstance(modalElement);
        if (modalInstance) modalInstance.hide();
    }
};

// --- 3. CART ACTIONS ---
window.toggleCart = () => {
    document.getElementById('cartSidebar')?.classList.toggle('active');
    document.getElementById('cartOverlay')?.classList.toggle('active');
};

window.updateQty = (id, change) => {
    const index = cart.findIndex(i => i.id === id);
    if (index !== -1) {
        cart[index].qty += change;
        if (cart[index].qty <= 0) cart.splice(index, 1);
    }
    updateUI();
};

window.addToCart = (id, name, price, img) => {
    const existing = cart.find(item => item.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ id, name, price, img, qty: 1 });
    updateUI();
    window.showStatusModal('ITEM_ADDED', name);
};

function updateUI() {
    const list = document.getElementById('cartItemsList');
    const hTotal = document.getElementById('headerCartTotal');
    const sTotal = document.getElementById('sidebarTotalAmount');
    if (!list) return;

    let total = 0;
    list.innerHTML = cart.length === 0 ? `<div class="text-center mt-5 text-muted">Basket is Empty</div>` : "";

    cart.forEach(item => {
        total += item.price * item.qty;
        list.innerHTML += `
            <div class="d-flex align-items-center mb-3 p-2 border-bottom">
                <img src="${item.img}" class="cart-item-img me-3" width="50" style="border-radius:8px;">
                <div class="flex-grow-1">
                    <h6 class="mb-0 fw-bold">${item.name}</h6>
                    <small style="color:#FF007A">Rs. ${item.price.toFixed(2)}</small>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <button class="btn btn-sm btn-light border" onclick="updateQty('${item.id}', -1)">-</button>
                    <span class="fw-bold">${item.qty}</span>
                    <button class="btn btn-sm btn-light border" onclick="updateQty('${item.id}', 1)">+</button>
                </div>
            </div>`;
    });

    if (hTotal) hTotal.innerText = `Rs. ${total.toFixed(2)}`;
    if (sTotal) sTotal.innerText = `Rs. ${total.toFixed(2)}`;
    localStorage.setItem('foodking_cart', JSON.stringify(cart));
}

// --- 4. CHECKOUT LOGIC (LINKED TO FIREBASE) ---
window.handleCheckout = () => {
    if (cart.length === 0) {
        window.showStatusModal('EMPTY_CART');
        return;
    }
    // Checking Firebase Auth instead of local storage session
    if (!auth.currentUser) {
        if(document.getElementById('cartSidebar').classList.contains('active')) window.toggleCart();
        window.showStatusModal('LOGIN_REQUIRED');
    } else {
        alert("Order Placed Successfully!");
        cart = []; 
        updateUI();
    }
};

// --- 5. ROLE-BASED UI ---
const initRoleBasedUI = () => {
    const loginBtn = document.getElementById('login-btn');
    const userActions = document.getElementById('user-actions');

    onAuthStateChanged(auth, async (user) => {
        if (user) {
            if(loginBtn) loginBtn.style.display = 'none';
            if(userActions) userActions.style.display = 'block';

            try {
                const docSnap = await getDoc(doc(db, "users", user.uid));
                let role = "user";
                let name = user.email.split('@')[0];

                if (docSnap.exists()) {
                    role = docSnap.data().role || "user";
                    name = docSnap.data().name || name;
                }

                let targetPath = role === "admin" ? "./admin/admin.html" : (role === "vendor" ? "./vendor/dashboard.html" : "./user/marketplace.html");
                let label = role.toUpperCase();

                userActions.innerHTML = `
                    <button class="btn-pill btn-login">
                        <a href="${targetPath}" class="text-decoration-none text-light">
                            <i class="fa-solid fa-user-shield"></i> Hi, ${name} (${label})
                        </a>
                    </button>`;

            } catch (err) {
                console.error("Role Sync Error:", err);
            }
        } else {
            if(loginBtn) loginBtn.style.display = 'block';
            if(userActions) userActions.style.display = 'none';
        }
    });
};

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
    updateUI();
    initRoleBasedUI();
});