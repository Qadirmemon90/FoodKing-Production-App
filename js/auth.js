import { auth, db, googleProvider } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/**
 * --- DYNAMIC MODAL INJECTION (REFINE VERSION) ---
 */
const injectAndShowModal = (title, message) => {
    const modalId = 'fk-refined-modal';
    if (document.getElementById(modalId)) document.getElementById(modalId).remove();

    const modalWrapper = document.createElement('div');
    modalWrapper.id = modalId;
    
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes fk-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fk-slide-up { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .fk-modal-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(26, 26, 46, 0.95); z-index: 10000;
            display: flex; align-items: center; justify-content: center;
            backdrop-filter: blur(8px); animation: fk-fade-in 0.4s ease;
            font-family: 'Outfit', sans-serif;
        }
        .fk-modal-card {
            background: #ffffff; width: 95%; max-width: 420px;
            padding: 40px; border-radius: 24px; text-align: center;
            position: relative; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
            animation: fk-slide-up 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            border: 1px solid rgba(255, 0, 122, 0.1);
        }
        .fk-modal-card::before {
            content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 6px;
            background: linear-gradient(90deg, #ff007a, #ff4d97);
            border-radius: 24px 24px 0 0;
        }
        .fk-icon-circle {
            width: 80px; height: 80px; background: #fff0f5;
            color: #ff007a; border-radius: 50%; display: flex;
            align-items: center; justify-content: center; margin: 0 auto 20px;
            font-size: 2rem;
        }
        .fk-btn-main {
            background: #ff007a; color: white; border: none;
            padding: 14px 30px; border-radius: 50px; font-weight: 800;
            width: 100%; cursor: pointer; transition: 0.3s ease;
            text-transform: uppercase; letter-spacing: 1px;
        }
        .fk-btn-main:hover { transform: translateY(-3px); opacity: 0.9; }
    `;
    document.head.appendChild(style);

    modalWrapper.className = 'fk-modal-overlay';
    modalWrapper.innerHTML = `
        <div class="fk-modal-card">
            <div class="fk-icon-circle"><i class="fas fa-user-shield"></i></div>
            <h2 style="font-weight: 800; color: #1a1a2e; margin-bottom: 15px;">${title}</h2>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 16px; margin-bottom: 25px; border-left: 4px solid #ff007a;">
                <p style="color: #4b4b4b; font-size: 0.95rem; margin: 0; line-height: 1.6;">${message}</p>
            </div>
            <button id="closeFkModal" class="fk-btn-main">Ok, I'll Wait</button>
        </div>
    `;
    document.body.appendChild(modalWrapper);

    document.getElementById('closeFkModal').onclick = () => {
        modalWrapper.remove();
        window.location.reload(); 
    };
};

/**
 * --- ROLE & VERIFICATION REDIRECTOR ---
 */
async function checkAccess(user) {
    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
            const data = userDoc.data();
            
            // Case 1: Admin
            if (data.role === 'admin') {
                window.location.href = "../Admin/admin.html";
            } 
            // Case 2: Vendor (The Strict Part)
            else if (data.role === 'vendor') {
                if (data.isVerified === true) {
                    window.location.href = "../Vendor/vendor.html";
                } else {
                    // Agar verified nahi hai to logout karo or modal dikhao
                    await signOut(auth); 
                    injectAndShowModal(
                        "Verification Pending", 
                        "Your vendor account is still under review. You cannot login until the Admin approves your store."
                    );
                }
            } 
            // Case 3: Standard User
            else {
                window.location.href = "../../index.html";
            }
        } else {
            // New Social User Fallback
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                name: user.displayName || "FoodKing User",
                email: user.email,
                role: "user",
                isVerified: true,
                createdAt: new Date().toISOString()
            });
            window.location.href = "../../index.html";
        }
    } catch (error) {
        console.error("Auth Error:", error);
    }
}

/**
 * --- EVENT LISTENERS ---
 */

// 1. Login Handler
const loginForm = document.getElementById('form-login');
if (loginForm) {
    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await signInWithEmailAndPassword(auth, document.getElementById('logEmail').value, document.getElementById('logPass').value);
            await checkAccess(res.user);
        } catch (err) { alert("Login Error: " + err.message); }
    };
}

// 2. Signup Handler
const signupForm = document.getElementById('form-signup');
if (signupForm) {
    signupForm.onsubmit = async (e) => {
        e.preventDefault();
        const role = document.getElementById('regRole').value;
        try {
            const res = await createUserWithEmailAndPassword(auth, document.getElementById('regEmail').value, document.getElementById('regPass').value);
            await setDoc(doc(db, "users", res.user.uid), {
                uid: res.user.uid,
                name: document.getElementById('regName').value,
                email: res.user.email,
                role: role,
                isVerified: role === 'user', // User direct verified, vendor is false
                createdAt: new Date().toISOString()
            });

            if (role === 'vendor') {
                await signOut(auth);
                injectAndShowModal("Success", "Registration successful! Please wait for Admin approval to access your dashboard.");
            } else {
                window.location.href = "../../index.html";
            }
        } catch (err) { alert("Signup Error: " + err.message); }
    };
}

// 3. Auth Observer
onAuthStateChanged(auth, async (user) => {
    const isAuthPage = window.location.pathname.includes('login') || window.location.pathname.includes('signup');
    if (user && isAuthPage) {
        await checkAccess(user);
    }
});

// 4. Social Logins
const socialLogin = async (provider) => {
    try {
        const result = await signInWithPopup(auth, provider);
        await checkAccess(result.user);
    } catch (e) { console.error(e); }
};

document.getElementById('googleLogin').onclick = () => socialLogin(googleProvider);