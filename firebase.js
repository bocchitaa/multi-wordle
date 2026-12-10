import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDGutJOgOC4yz-2HCJ7_Mdq8ewDg0zDT28",
  authDomain: "wordle-multiplayer-a1554.firebaseapp.com",
  projectId: "wordle-multiplayer-a1554",
  storageBucket: "wordle-multiplayer-a1554.firebasestorage.app",
  messagingSenderId: "908569978579",
  appId: "1:908569978579:web:151b5f58159837ad8b9626"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);