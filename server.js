require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Groq = require('groq-sdk');

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(cors());
app.use(express.static('.'));

const GROQ_API_KEY = process.env.GROQ_API_KEY; // ✅ Secure API key from .env

if (!GROQ_API_KEY) {
  console.error("❌ Error: GROQ_API_KEY missing in .env file");
  process.exit(1);
}

// Initialize Groq client
const client = new Groq({
  apiKey: GROQ_API_KEY
});

// Store chats in memory
let chats = [];

// --- 🧠 ASK API ---
app.post('/api/ask', async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: 'Question is required' });

    console.log('🤖 User asked:', question);

    // Call Groq API
    const chatCompletion = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant', // ✅ updated supported model
      messages: [
        {
          role: 'system',
          content:
            'You are GoSoft AI, a smart assistant created by Baryab Mustafa and Mustafa Nawaz. Help users with friendly, clear answers.',
        },
        { role: 'user', content: question },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    });

    const aiResponse = chatCompletion.choices[0]?.message?.content || 'No response received.';

    // Save chat in memory
    const chatEntry = {
      id: 'chat_' + Date.now(),
      question,
      answer: aiResponse,
      timestamp: new Date(),
      title: question.substring(0, 30) + (question.length > 30 ? '...' : ''),
    };

    chats.unshift(chatEntry);

    res.json({
      answer: aiResponse,
      chatId: chatEntry.id,
    });
  } catch (error) {
    console.error('❌ Groq API Error:', error.message);
    res.json({
      answer:
        "⚠️ I'm having trouble connecting to the AI service. Please check your API key or try again later.",
      details: error.message,
    });
  }
});

// --- 🗂️ Chat history ---
app.get('/api/chats', (req, res) => {
  res.json({ chats });
});

// --- 🗑️ Delete all chats ---
app.delete('/api/chats', (req, res) => {
  chats = [];
  res.json({ message: 'All chats cleared successfully.' });
});

// --- ❌ Delete specific chat ---
app.delete('/api/chats/:chatId', (req, res) => {
  try {
    const { chatId } = req.params;
    const before = chats.length;
    chats = chats.filter(c => c.id !== chatId);

    if (chats.length === before) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    res.json({ message: 'Chat deleted successfully.', deletedChatId: chatId });
  } catch (err) {
    console.error('Delete chat error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// --- 🏠 Serve main HTML file ---
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

// --- 🚀 Start the Server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`🤖 GoSoft AI is ready!`);
});
