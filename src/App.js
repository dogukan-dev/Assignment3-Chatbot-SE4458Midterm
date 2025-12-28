import './App.css';

import { useState, useEffect, useRef } from 'react';
import { initializeApp } from "firebase/app";
import { getFirestore, Timestamp, collection, addDoc, orderBy, limit, onSnapshot, query } from 'firebase/firestore';
import axios from 'axios';


const loggedInStudent = 22070006070
const firebaseConfig = {
  apiKey: "AIzaSyDV_AMAJZ0n7un6ugoDFHEEqNxfAadLQSw",
  authDomain: "se4458-assignment3.firebaseapp.com",
  projectId: "se4458-assignment3",
  storageBucket: "se4458-assignment3.firebasestorage.app",
  messagingSenderId: "92966399434",
  appId: "1:92966399434:web:e950b4a79d5f5c57ca7333"
};


const firebase = initializeApp(firebaseConfig);
const firestore = getFirestore(firebase)

// const messages = collection(firestore, 'messages')

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <header className="App-header">
          <h2>Welcome Back {loggedInStudent}!!</h2>
        </header>
      </header>
      <section>
        <ChatRoom />
      </section>
    </div>
  );
}



function ChatRoom() {
  const [formValue, setFormValue] = useState('')
  const [chat, setChat] = useState([])

  const scrollObj = useRef()

  useEffect(() => {
    const q = query(
      collection(firestore, 'messages'),
      orderBy('createdAt'),
      limit(25)
    );

    const unsub = onSnapshot(q, snapshot => {
      setChat(
        snapshot.docs.map((doc) => {
          const { text, createdAt, sender } = doc.data();
          return { text, createdAt, sender };
        })
      );
    });


    return () => unsub();
  }
    , [])


  const sendMessage = async (e) => {
    e.preventDefault();
    const userMessage = formValue;
    setFormValue('');
    try {
      // Add user message to Firestore
      await addDoc(collection(firestore, 'messages'), {
        text: userMessage,
        createdAt: Timestamp.fromDate(new Date()),
        sender: 'user'
      });
      // Call backend
      const res = await axios.post('http://localhost:3002/api', { message: userMessage });
      // Add bot response to Firestore
      await addDoc(collection(firestore, 'messages'), {
        text: res.data.response,
        createdAt: Timestamp.fromDate(new Date()),
        sender: 'bot'
      });
    } catch (e) {
      console.error("Error: ", e);
    }

    scrollObj.current.scrollIntoView({ behaviour: 'smooth' })
  }

  return (
    <>

      <main>
        {chat.map((msg, index) => (
          <div key={index} className={`message ${msg.sender === 'bot' ? 'bot' : 'sent'}`}>
            <p>{msg.text}</p>
            <small>{msg.createdAt?.toDate().toLocaleString()}</small>
          </div>
        ))}
        <div ref={scrollObj}></div>
      </main>

      <form onSubmit={sendMessage}>
        <input value={formValue} onChange={(e) => setFormValue(e.target.value)} />
        <button type="submit">Submit</button>
      </form>
    </>
  )

}


export default App;
