// auth.js
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, sendPasswordResetEmail, updateProfile } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { auth, googleProvider, facebookProvider } from "./config.js";

// --- UI Toggle Elements ---
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const forgotForm = document.getElementById('forgot-form');
const authHeader = document.getElementById('auth-header');
const socialBox = document.getElementById('social-box');

// --- Tab Switching ---
document.getElementById('tab-login').addEventListener('click', () => {
    document.getElementById('tab-login').classList.add('active');
    document.getElementById('tab-signup').classList.remove('active');
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
});

document.getElementById('tab-signup').addEventListener('click', () => {
    document.getElementById('tab-signup').classList.add('active');
    document.getElementById('tab-login').classList.remove('active');
    signupForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
});

document.getElementById('go-forgot').addEventListener('click', () => {
    loginForm.classList.add('hidden');
    authHeader.classList.add('hidden');
    socialBox.classList.add('hidden');
    forgotForm.classList.remove('hidden');
});

document.getElementById('back-to-login').addEventListener('click', () => {
    forgotForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    authHeader.classList.remove('hidden');
    socialBox.classList.remove('hidden');
});

// --- Firebase Operations ---

// Login
document.getElementById('btn-login').addEventListener('click', async () => {
    const email = document.getElementById('l-email').value;
    const pass = document.getElementById('l-pass').value;
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        location.href = "index.html"; 
    } catch (e) { alert("Login Error: " + e.message); }
});

// Signup
document.getElementById('btn-signup').addEventListener('click', async () => {
    const name = document.getElementById('s-name').value;
    const email = document.getElementById('s-email').value;
    const pass = document.getElementById('s-pass').value;
    try {
        const res = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(res.user, { displayName: name });
        alert("Signup Successful!");
        location.href = "index.html";
    } catch (e) { alert("Signup Error: " + e.message); }
});

// Reset
document.getElementById('btn-reset').addEventListener('click', async () => {
    const email = document.getElementById('reset-email').value;
    if(!email) return alert("Email daalo pehle!");
    try {
        await sendPasswordResetEmail(auth, email);
        alert("Reset link bhej diya hai!");
        document.getElementById('back-to-login').click();
    } catch (e) { alert(e.message); }
});

// Socials
document.getElementById('g-login').onclick = () => signInWithPopup(auth, googleProvider).then(()=> location.href="index.html").catch(e=>alert(e.message));
document.getElementById('f-login').onclick = () => signInWithPopup(auth, facebookProvider).then(()=> location.href="index.html").catch(e=>alert(e.message));