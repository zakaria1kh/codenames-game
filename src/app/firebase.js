// firebase.js
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCwTaPpqZeBNq4SBHx-VuqZYBO67hq3hIU",
  authDomain: "codenames-68146.firebaseapp.com",
  databaseURL: "https://codenames-68146-default-rtdb.firebaseio.com",
  projectId: "codenames-68146",
  storageBucket: "codenames-68146.appspot.com",
  messagingSenderId: "1068437692383",
  appId: "1:1068437692383:web:7fc4aed970d5e92cbeee6a",
  measurementId: "G-SG883ND4JF"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);