import { auth, db, googleProvider, fbProvider } from './firebase-config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    onAuthStateChanged, 
    signOut, 
    signInWithPopup,
    sendPasswordResetEmail 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// UI Elements
const ui = {
    form: document.getElementById('auth-form'),
    mainBtn: document.getElementById('main-btn'),
    toggleAuth: document.getElementById('toggle-auth'),
    roleArea: document.getElementById('role-area'),
    passArea: document.getElementById('password-area'),
    tagline: document.getElementById('auth-tagline'),
    footerText: document.getElementById('footer-text'),
    forgotBtn: document.getElementById('forgot-trigger'),
    socialArea: document.getElementById('social-area')
};

let mode = 'login'; // login, signup, reset

// --- 1. ROUTE GUARD (The Heart of the System) ---
onAuthStateChanged(auth, async (user) => {
    const path = window.location.pathname;
    if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
            const data = snap.data();
            
            // Block Check
            if (data.status === 'blocked') {
                alert("This account is deactivated."); signOut(auth); return;
            }

            // Redirection Logic
            if (data.role === 'admin') {
                if (!path.includes('admin.html')) window.location.href = "admin.html";
            } else if (data.role === 'vendor') {
                if (data.status === 'pending') {
                    alert("Approval Pending! Admin will verify you soon."); signOut(auth);
                } else if (!path.includes('vendor.html')) window.location.href = "vendor.html";
            } else {
                if (!path.includes('user.html')) window.location.href = "user.html";
            }
        }
    } else {
        // Redirect if trying to access dashboard without login
        if (path.includes('user.html') || path.includes('vendor.html') || path.includes('admin.html')) {
            window.location.href = "index.html";
        }
    }
});

// --- 2. UI MODE SWITCHER ---
const setMode = (newMode) => {
    mode = newMode;
    if (mode === 'signup') {
        ui.mainBtn.innerText = "Create Account";
        ui.tagline.innerText = "Start your food journey today.";
        ui.roleArea.classList.remove('hidden');
        ui.passArea.classList.remove('hidden');
        ui.socialArea.classList.remove('hidden');
        ui.footerText.innerText = "Already have an account?";
        ui.toggleAuth.innerText = "Sign In";
    } else if (mode === 'login') {
        ui.mainBtn.innerText = "Sign In";
        ui.tagline.innerText = "Welcome back! Please enter your details.";
        ui.roleArea.classList.add('hidden');
        ui.passArea.classList.remove('hidden');
        ui.socialArea.classList.remove('hidden');
        ui.footerText.innerText = "Don't have an account?";
        ui.toggleAuth.innerText = "Sign Up";
    } else if (mode === 'reset') {
        ui.mainBtn.innerText = "Send Reset Link";
        ui.tagline.innerText = "Enter your email to reset password.";
        ui.roleArea.classList.add('hidden');
        ui.passArea.classList.add('hidden');
        ui.socialArea.classList.add('hidden');
        ui.footerText.innerText = "Remembered password?";
        ui.toggleAuth.innerText = "Sign In";
    }
};

ui.toggleAuth.onclick = () => setMode(mode === 'login' ? 'signup' : 'login');
ui.forgotBtn.onclick = () => setMode('reset');

// --- 3. AUTH LOGIC ---
ui.form.onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const pass = document.getElementById('password').value;

    try {
        if (mode === 'signup') {
            const role = document.getElementById('role-select').value;
            const res = await createUserWithEmailAndPassword(auth, email, pass);
            await setDoc(doc(db, "users", res.user.uid), {
                email, role, status: role === 'vendor' ? 'pending' : 'active', createdAt: new Date()
            });
            alert(role === 'vendor' ? "Vendor account created! Wait for approval." : "Welcome!");
        } else if (mode === 'login') {
            await signInWithEmailAndPassword(auth, email, pass);
        } else {
            await sendPasswordResetEmail(auth, email);
            alert("Reset email sent!"); setMode('login');
        }
    } catch (err) { alert(err.message); }
};

// Social Handlers
document.getElementById('google-btn').onclick = () => signInWithPopup(auth, googleProvider);
document.getElementById('fb-btn').onclick = () => signInWithPopup(auth, fbProvider);