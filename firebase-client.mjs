// Public Firebase web configuration, not a service-account credential.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getDatabase, ref, get, push, set, update } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js';
const app = initializeApp({
  apiKey: 'AIzaSyBWXv6o9Rbi_5QRaI1rdrpk1oSpTkHUSDg',
  authDomain: 'player-9746d.firebaseapp.com',
  databaseURL: 'https://player-9746d-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'player-9746d',
  storageBucket: 'player-9746d.firebasestorage.app',
  messagingSenderId: '413663412660',
  appId: '1:413663412660:web:d724b1b689c492c7ba32e1'
});
const auth = getAuth(app), db = getDatabase(app);
export const watchAuth = callback => onAuthStateChanged(auth,callback);
export const register = (email,password) => createUserWithEmailAndPassword(auth,email,password);
export const login = (email,password) => signInWithEmailAndPassword(auth,email,password);
export const logout = () => signOut(auth);
export const resetPassword = email => sendPasswordResetEmail(auth,email);
export const fetchSeries = async id => (await get(ref(db,'series/'+id))).val();
export async function saveSeries(id, value) {
  if (!auth.currentUser || auth.currentUser.uid !== value.ownerUid) throw new Error('Brak uprawnień do zapisu.');
  if (id) {
    await update(ref(db,'series/'+id), {title:value.title,episodes:value.episodes,updatedAt:Date.now()});
    return id;
  }
  const node = push(ref(db,'series'));
  await set(node,{...value,createdAt:Date.now(),updatedAt:Date.now()});
  return node.key;
}
