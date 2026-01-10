import { auth, db, googleProvider } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- REDIRECTION LOGIC ---
async function redirectBasedOnRole(user) {
    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.role === 'admin') {
            window.location.href = "admin-dashboard.html";
        } else {
            window.location.href = "index.html"; // Regular User Home
        }
    } else {
        // If user document doesn't exist (e.g., first time social login)
        // Default to 'user' role
        await setDoc(doc(db, "users", user.uid), {
            name: user.displayName || "New User",
            email: user.email,
            role: "user"
        });
        window.location.href = "index.html";
    }
}

// --- LOGIN HANDLER ---
document.getElementById('form-login').onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById('logEmail').value;
    const pass = document.getElementById('logPass').value;
    
    try {
        const result = await signInWithEmailAndPassword(auth, email, pass);
        await redirectBasedOnRole(result.user);
    } catch (err) {
        alert("Login Error: " + err.message);
    }
};

// --- SIGNUP HANDLER ---
document.getElementById('form-signup').onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const pass = document.getElementById('regPass').value;

    try {
        const result = await createUserWithEmailAndPassword(auth, email, pass);
        // Save user to Firestore with 'user' role by default
        await setDoc(doc(db, "users", result.user.uid), {
            name: name,
            email: email,
            role: "user" // Hardcoded for safety, change manually in Firebase for Admins
        });
        window.location.href = "index.html";
    } catch (err) {
        alert("Signup Error: " + err.message);
    }
};

// --- GOOGLE LOGIN ---
document.getElementById('googleLogin').onclick = async () => {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        await redirectBasedOnRole(result.user);
    } catch (err) {
        alert(err.message);
    }
};