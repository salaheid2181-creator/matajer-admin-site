const firebaseConfig = {
  apiKey: "AIzaSyA6wCyydN5SbC6CL5YYJ1yocIqn5A7ijm4",
  authDomain: "eid-cell.firebaseapp.com",
  projectId: "eid-cell",
  storageBucket: "eid-cell.firebasestorage.app",
  messagingSenderId: "166823919600",
  appId: "1:166823919600:web:4a6c62e394a0f64dd1e735",
  measurementId: "G-VDGLY0NSG0"
};

firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth ? firebase.auth() : null;