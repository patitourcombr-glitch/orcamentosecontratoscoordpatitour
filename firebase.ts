
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCYLoyNVVaFfIIzcvdJmAJlgKPxSCtcQIE",
  authDomain: "app-orcamentos-patitour.firebaseapp.com",
  projectId: "app-orcamentos-patitour",
  storageBucket: "app-orcamentos-patitour.firebasestorage.app",
  messagingSenderId: "165083237844",
  appId: "1:165083237844:web:a11091b4faca5f8cbeda41",
  measurementId: "G-7ZLNFQ6259"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
