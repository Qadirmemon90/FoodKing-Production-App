import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, FacebookAuthProvider } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCBk3dLsRzjsA8fc67VARPG40K_NY8JYU8",
    authDomain: "foodking-18656.firebaseapp.com",
    projectId: "foodking-18656",
    storageBucket: "foodking-18656.firebasestorage.app",
    messagingSenderId: "166227101524",
    appId: "1:166227101524:web:8b5b92dc8c6d7dd45aaac1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
export const fbProvider = new FacebookAuthProvider();