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

import { 
    getFirestore, 
    collection, 
    addDoc, 
    setDoc, // Add kiya
    getDocs, 
    onSnapshot, 
    query, 
    orderBy, 
    doc, 
    updateDoc, 
    deleteDoc, 
    where,
    serverTimestamp // Add kiya (Time tracking ke liye)
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Storage import karein (Images ke liye)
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
const storage = getStorage(app); // Storage initialize ho gaya

const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();

export { 
    auth, 
    db, 
    storage, // Exported for vendor.js
    ref, uploadBytes, getDownloadURL, // Exported for image uploads
    googleProvider, 
    facebookProvider, 
    collection, 
    addDoc, 
    setDoc,
    getDocs, 
    onSnapshot, 
    query, 
    orderBy, 
    doc, 
    updateDoc, 
    deleteDoc, 
    where,
    serverTimestamp,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged
};