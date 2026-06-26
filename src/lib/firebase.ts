import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

// Substitua pelos valores do seu projeto Firebase
// Firebase Console → Project Settings → Your apps → SDK setup and configuration
const firebaseConfig = {
  apiKey: "AIzaSyC4gE9LtohfCRui0iP9I-DmBeHEjtaXeAs",
  authDomain: "copa-com-os-guri.firebaseapp.com",
  projectId: "copa-com-os-guri",
  storageBucket: "copa-com-os-guri.firebasestorage.app",
  messagingSenderId: "321147502049",
  appId: "1:321147502049:web:82a35414e733d5ab72e6a0",
  measurementId: "G-Z0JTCMJ6JV"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)
