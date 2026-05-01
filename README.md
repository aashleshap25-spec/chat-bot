<<<<<<< HEAD
# ChatApp 💬

A full-stack real-time chat application with sentiment analysis.

## Stack
| Service | Tech | Port |
|---|---|---|
| Frontend | React + Vite | 5173 |
| Backend | Node.js + Express + Socket.io | 5000 |
| AI Service | Python + Flask + TextBlob | 8000 |
| Database | MongoDB | 27017 |

## Features
- ✅ JWT Authentication (register / login)
- ✅ One-to-one real-time messaging (Socket.io)
- ✅ Online / offline user status
- ✅ Typing indicators
- ✅ Message timestamps
- ✅ Read receipts (sent → delivered → seen)
- ✅ Sentiment analysis (positive / negative / neutral)
- ✅ Responsive design (mobile + desktop)
- ✅ Dark glassmorphism UI

## Quick Start

> **Prerequisites**: Node.js, Python 3.9+, MongoDB running locally on port 27017.

### Terminal 1 — AI Service
```bash
cd ai-service
python app.py
```

### Terminal 2 — Backend
```bash
cd server
npm run dev
```

### Terminal 3 — Frontend
```bash
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

## Project Structure
```
chatapp/
├── ai-service/          # Python Flask sentiment analysis
│   ├── app.py
│   └── requirements.txt
├── client/              # React Vite frontend
│   └── src/
│       ├── api/         # Axios instance
│       ├── components/  # UI components
│       ├── context/     # Auth + Socket contexts
│       ├── hooks/       # useChat hook
│       └── pages/       # Auth + Chat pages
└── server/              # Node.js Express backend
    └── src/
        ├── middleware/  # JWT auth
        ├── models/      # Mongoose schemas
        ├── routes/      # REST API routes
        └── socket/      # Socket.io handlers
```

## Environment Variables (`server/.env`)
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/chatapp
JWT_SECRET=your_secret_here
AI_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:5173
```
=======
# chat-bot
A real-time chat application with AI sentiment analysis that enables seamless user communication while detecting message emotions. Built with React (Vite) for frontend, Node.js + Express + Socket.io for backend, MongoDB for data storage, and Python for sentiment analysis.
>>>>>>> 07e59e82268c01c2dad72ade96a41903db5f2af6
