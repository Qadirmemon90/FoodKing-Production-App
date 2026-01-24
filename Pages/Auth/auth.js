import { auth, db, googleProvider } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- 1. REDIRECTION LOGIC (The Brain) ---
async function redirectBasedOnRole(user) {
    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (userDoc.exists()) {
        const userData = userDoc.data();
        
        // Role check logic
        if (userData.role === 'admin') {
            window.location.href = "admin-dashboard.html";
        } 
        else if (userData.role === 'vendor') {
            // Check if vendor is verified by Admin
            if (userData.isVerified === true) {
                window.location.href = "vendor-dashboard.html";
            } else {
                window.location.href = "pending-verification.html"; // A page showing "Wait for Admin approval"
            }
        } 
        else {
            window.location.href = "index.html"; // Regular Customer
        }
    } else {
        // Fallback for new social logins (Default to User)
        await setDoc(doc(db, "users", user.uid), {
            name: user.displayName || "New User",
            email: user.email,
            role: "user",
            isVerified: true
        });
        window.location.href = "index.html";
    }
}

// --- 2. LOGIN HANDLER ---
const loginForm = document.getElementById('form-login');
if(loginForm) {
    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('logEmail').value;
        const pass = document.getElementById('logPass').value;
        
        try {
            const result = await signInWithEmailAndPassword(auth, email, pass);
            await redirectBasedOnRole(result.user);
        } catch (err) {
            alert("Error: " + err.message);
        }
    };
}

// --- 3. SIGNUP HANDLER (Role Selection Added) ---
const signupForm = document.getElementById('form-signup');
if(signupForm) {
    signupForm.onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const pass = document.getElementById('regPass').value;
        
        // Aapke signup UI mein ek select dropdown hona chahiye (ID: regRole)
        // Jisme options honge: "user" aur "vendor"
        const role = document.getElementById('regRole').value; 

        try {
            const result = await createUserWithEmailAndPassword(auth, email, pass);
            
            const userData = {
                uid: result.user.uid,
                name: name,
                email: email,
                role: role,
                isVerified: role === "user" ? true : false, // Vendor verified nahi hoga start mein
                createdAt: new Date().toISOString()
            };

            await setDoc(doc(db, "users", result.user.uid), userData);
            
            // Redirect logic after signup
            if (role === 'vendor') {
                window.location.href = "pending-verification.html";
            } else {
                window.location.href = "index.html";
            }
        } catch (err) {
            alert("Signup Error: " + err.message);
        }
    };
}

// --- 4. GOOGLE LOGIN ---
const googleBtn = document.getElementById('googleLogin');
if(googleBtn) {
    googleBtn.onclick = async () => {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            await redirectBasedOnRole(result.user);
        } catch (err) {
            alert(err.message);
        }
    };
}