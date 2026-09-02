import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCMdiB3SN0J7NF_j8W2FGKMdHXzpkgMVO8",
  authDomain: "splitfare-3d6f7.firebaseapp.com",
  projectId: "splitfare-3d6f7",
  storageBucket: "splitfare-3d6f7.firebasestorage.app",
  messagingSenderId: "62512045964",
  appId: "1:62512045964:web:e393facc02ae3d13c100a9",
  measurementId: "G-TRX5DTGHJP"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
