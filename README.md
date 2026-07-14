# AI Interview Pro & Collaborative Coding Platform

A real-time platform for coding interviews with AI assistance.

## Features
- Real-time collaborative code editor (Monaco Editor)
- Live Video/Audio capability
- AI Interviewer powered by Google Gemini 2.5 Flash
- Premium Dark Mode UI with Tailwind CSS

## Running Locally

1. **Start the Backend:**
   ```bash
   cd server
   npm install
   npm run build
   npm run start
   # Note: Ensure you set GEMINI_API_KEY in server/.env
   ```

2. **Start the Frontend:**
   ```bash
   cd client
   npm install
   npm run dev
   ```

## Tech Stack
- Frontend: React, Vite, Tailwind CSS, Monaco Editor, Socket.IO Client, Lucide React
- Backend: Node.js, Express, Socket.IO, Google GenAI SDK
