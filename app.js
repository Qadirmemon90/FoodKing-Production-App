// Cart Logic
let cart = JSON.parse(localStorage.getItem('foodking_cart')) || [];

// --- DYNAMIC MODAL SYSTEM ---
const showStatusModal = (type, productName = "") => {
    const existingModal = document.getElementById('statusPromptModal');
    if (existingModal) existingModal.remove();

    let modalContent = "";

    // 1. Empty Cart Modal (English)
    if (type === 'EMPTY_CART') {
        modalContent = `
            <div class="mb-4"><i class="bi bi-cart-x" style="font-size: 4rem; color: #6c757d;"></i></div>
            <h3 class="fw-bold mb-3">Your Basket is Empty!</h3>
            <p class="text-muted mb-4">Please add at least one item from our menu to proceed with your order.</p>
            <button type="button" class="btn w-100 py-3 rounded-pill text-white fw-bold" style="background: #FF007A;" data-bs-dismiss="modal">Browse Menu</button>`;
    } 
    // 2. Login Required Modal (English)
    else if (type === 'LOGIN_REQUIRED') {
        modalContent = `
            <div class="mb-4"><i class="bi bi-person-lock" style="font-size: 4rem; color: #FF007A;"></i></div>
            <h3 class="fw-bold mb-3">Login Required!</h3>
            <p class="text-muted mb-4">To confirm your order and provide delivery details, please log in to your account.</p>
            <div class="d-grid gap-2">
                <a href="./Pages/Auth/auth.html" class="btn py-3 rounded-pill text-white fw-bold" style="background: #FF007A;">Login Now</a>
                <button type="button" class="btn btn-light py-3 rounded-pill fw-bold" data-bs-dismiss="modal">Maybe Later</button>
            </div>`;
    }
    // 3. Item Added Success Modal (English)
    else if (type === 'ITEM_ADDED') {
        modalContent = `
            <div class="mb-4"><i class="bi bi-check2-circle" style="font-size: 4rem; color: #28a745;"></i></div>
            <h3 class="fw-bold mb-2">Added to Basket!</h3>
            <p class="text-muted mb-4"><strong>${productName}</strong> has been successfully added to your order.</p>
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

    // Success modal ko 2.5 seconds baad khud band karne ke liye (Optional)
    if(type === 'ITEM_ADDED') {
        setTimeout(() => {
            modalClose();
        }, 2500);
    }
};

window.modalClose = () => {
    const modalElement = document.getElementById('statusPromptModal');
    if (modalElement) {
        const modalInstance = bootstrap.Modal.getInstance(modalElement);
        if (modalInstance) modalInstance.hide();
    }
};

// Sidebar Toggle
window.toggleCart = () => {
    document.getElementById('cartSidebar').classList.toggle('active');
    document.getElementById('cartOverlay').classList.toggle('active');
};

// Add Item
window.addToCart = (id, name, price, img) => {
    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ id, name, price, img, qty: 1 });
    }
    updateUI();
    showStatusModal('ITEM_ADDED', name);
};

// Change Quantity
window.updateQty = (id, change) => {
    const index = cart.findIndex(i => i.id === id);
    if (index !== -1) {
        cart[index].qty += change;
        if (cart[index].qty <= 0) cart.splice(index, 1);
    }
    updateUI();
};

// Update UI
function updateUI() {
    const list = document.getElementById('cartItemsList');
    const headTotal = document.getElementById('headerCartTotal');
    const sideTotal = document.getElementById('sidebarTotalAmount');
    
    let total = 0;
    list.innerHTML = "";

    if (cart.length === 0) {
        list.innerHTML = `<div class="text-center mt-5 py-5 text-muted"><p>Your basket is currently empty.</p></div>`;
    }

    cart.forEach(item => {
        total += item.price * item.qty;
        list.innerHTML += `
            <div class="d-flex align-items-center mb-3 p-2 border-bottom">
                <img src="${item.img}" class="cart-item-img me-3">
                <div class="flex-grow-1">
                    <h6 class="mb-0 fw-bold" style="font-size:14px">${item.name}</h6>
                    <small style="color:#FF007A">$${item.price.toFixed(2)}</small>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <span class="qty-btn bg-light px-2 rounded" style="cursor:pointer" onclick="updateQty('${item.id}', -1)">-</span>
                    <span class="fw-bold">${item.qty}</span>
                    <span class="qty-btn bg-light px-2 rounded" style="cursor:pointer" onclick="updateQty('${item.id}', 1)">+</span>
                </div>
            </div>`;
    });

    if (headTotal) headTotal.innerText = `$${total.toFixed(2)}`;
    if (sideTotal) sideTotal.innerText = `$${total.toFixed(2)}`;
    localStorage.setItem('foodking_cart', JSON.stringify(cart));
}

// Checkout Protection
window.handleCheckout = () => {
    const user = localStorage.getItem('user_session'); 
    if (cart.length === 0) {
        showStatusModal('EMPTY_CART');
        return;
    }
    if (!user) {
        if(document.getElementById('cartSidebar').classList.contains('active')) toggleCart();
        showStatusModal('LOGIN_REQUIRED');
    } else {
        alert("Order Placed Successfully!");
        cart = []; updateUI();
    }
};

document.addEventListener('DOMContentLoaded', updateUI);