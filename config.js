// config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getAuth, 
    GoogleAuthProvider, 
    FacebookAuthProvider, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// Firestore (Database) import karein
import { 
    getFirestore, 
    collection, 
    addDoc, 
    getDocs, 
    onSnapshot, 
    query, 
    orderBy, 
    doc, 
    updateDoc, 
    deleteDoc, 
    where 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
     apiKey: "AIzaSyBRsz7wh6Oj74qEv67Iw9vlzd2_ADw8th8",
    authDomain: "foodking-1fb49.firebaseapp.com",
    projectId: "foodking-1fb49",
    storageBucket: "foodking-1fb49.firebasestorage.app",
    messagingSenderId: "142287555317",
    appId: "1:142287555317:web:c496a4af309ae57f8f93bc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
const auth = getAuth(app);
const db = getFirestore(app); // Database initialize ho gaya

const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();

// Saaray modules export karein taake app.js aur vendor.js mein use ho sakein
export { 
    auth, 
    db, 
    googleProvider, 
    facebookProvider, 
    collection, 
    addDoc, 
    getDocs, 
    onSnapshot, 
    query, 
    orderBy, 
    doc, 
    updateDoc, 
    deleteDoc, 
    where,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged
};