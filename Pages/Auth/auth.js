import { auth, db, googleProvider } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/**
 * --- 1. THE BRAIN: REDIRECTION LOGIC ---
 * Ye function check karta hai ke user Admin hai, Vendor hai ya Customer.
 */
async function redirectBasedOnRole(user) {
    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log("User Role:", userData.role);

            // 1. ADMIN CHECK
            if (userData.role === 'admin') {
                window.location.href = "../admin/admin.html"; // Admin folder ke andar admin.html
            } 
            // 2. VENDOR CHECK
            else if (userData.role === 'vendor') {
                if (userData.isVerified === true) {
                    window.location.href = "../vendor/vendor.html"; // Vendor folder ke andar vendor.html
                } else {
                    alert("Account Pending: Admin will verify your store soon.");
                    window.location.href = "../../index.html"; // Wapis home par bhej do
                }
            } 
            // 3. REGULAR CUSTOMER
            else {
                window.location.href = "../../index.html"; // Main folder wali index file
            }
        } else {
            // New Social Logins (Default to User)
            const newUser = {
                uid: user.uid,
                name: user.displayName || "New User",
                email: user.email,
                role: "user",
                isVerified: true,
                createdAt: new Date().toISOString()
            };
            await setDoc(doc(db, "users", user.uid), newUser);
            window.location.href = "../../index.html";
        }
    } catch (error) {
        console.error("Redirect Error:", error);
        window.location.href = "../../index.html";
    }
}

/**
 * --- 2. LOGIN HANDLER ---
 */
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
            alert("Login Failed: " + err.message);
        }
    };
}

/**
 * --- 3. SIGNUP HANDLER ---
 */
const signupForm = document.getElementById('form-signup');
if(signupForm) {
    signupForm.onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const pass = document.getElementById('regPass').value;
        const role = document.getElementById('regRole').value; // User/Vendor selection dropdown

        try {
            const result = await createUserWithEmailAndPassword(auth, email, pass);
            
            const userData = {
                uid: result.user.uid,
                name: name,
                email: email,
                role: role,
                isVerified: role === "user" ? true : false, // Vendor ko approval chahiye
                createdAt: new Date().toISOString()
            };

            // Save in 'users' collection (Main Table)
            await setDoc(doc(db, "users", result.user.uid), userData);

            // Agar vendor hai to 'vendors' collection mein bhi entry karein for Admin visibility
            if (role === "vendor") {
                await setDoc(doc(db, "vendors", result.user.uid), {
                    ...userData,
                    storeName: name + "'s Store",
                    isApproved: false
                });
                alert("Vendor registration successful! Please wait for Admin approval.");
            }

            // Final Redirect
            if (role === 'vendor') {
                window.location.href = "../../index.html"; 
            } else {
                window.location.href = "../../index.html";
            }
        } catch (err) {
            alert("Signup Error: " + err.message);
        }
    };
}

/**
 * --- 4. GOOGLE LOGIN ---
 */
const googleBtn = document.getElementById('googleLogin');
if(googleBtn) {
    googleBtn.onclick = async () => {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            await redirectBasedOnRole(result.user);
        } catch (err) {
            alert("Google Login Error: " + err.message);
        }
    };

}
