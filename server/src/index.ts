import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key_if_not_set');
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join-room', (roomId: string, userId: string) => {
    socket.join(roomId);
    socket.to(roomId).emit('user-connected', userId);

    socket.on('disconnect', () => {
      socket.to(roomId).emit('user-disconnected', userId);
    });
  });

  socket.on('code-change', (roomId: string, code: string) => {
    socket.to(roomId).emit('code-change', code);
  });

  socket.on('ask-ai', async (roomId: string, question: string, code: string) => {
    try {
      const prompt = `You are an expert technical interviewer. The candidate is writing code and asks: "${question}". Here is their current code:\n\n${code}\n\nProvide a helpful, concise hint or explanation without giving away the full solution immediately.`;
      const result = await model.generateContent(prompt);
      const response = result.response.text();
      io.to(roomId).emit('ai-response', response);
    } catch (error) {
      console.error('AI Error:', error);
      io.to(roomId).emit('ai-response', 'Sorry, there was an error processing your request with AI.');
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
