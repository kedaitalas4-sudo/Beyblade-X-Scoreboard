import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCgBd9PYzZ6xFxUPIF4W2xNmFpFpmTgjJo",
  authDomain: "scoreboard-beyblade-x-lampung.firebaseapp.com",
  databaseURL: "https://scoreboard-beyblade-x-lampung-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "scoreboard-beyblade-x-lampung",
  storageBucket: "scoreboard-beyblade-x-lampung.firebasestorage.app",
  messagingSenderId: "36095898484",
  appId: "1:36095898484:web:83d3c2b6433c35fc6ff221",
  measurementId: "G-XVT63ZMWCY"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
