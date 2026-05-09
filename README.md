# AI Saathi

**Your screen helper — ask anything about what you see, in your language.**

AI Saathi is a screen-understanding AI assistant built for people who find technology confusing — especially elderly users, low-literacy users, and Indic-language speakers. It continuously watches your screen, silently understands what's happening, and is ready to help whenever you ask — in your language.

## How It Works

### Web App
1. Click **"Start Screen Share"** — AI Saathi starts watching your screen
2. It auto-captures your screen every 2 seconds and silently builds context
3. Choose what you need:
   - **Explain (समझाओ)** — What is this page? What can I do here?
   - **Simplify (आसान करो)** — Rewrite the text in simple words
   - **Scam Check (सुरक्षित है?)** — Is this safe or is it a scam?
4. Pick your language (Hindi, English, Tamil, Bengali, Marathi)
5. Type a question or tap the mic to speak — no need to manually capture
6. AI Saathi answers using what it already sees on your screen
7. If you switch to something unrelated, it asks "Do you need help with this?"
8. Click **"Stop Sharing"** when you're done

### Chrome Extension
1. Click the AI Saathi floating button on any page
2. Click **"Start Watching"** — it begins observing your tab
3. Ask questions anytime — it already knows what's on your screen
4. Click **"Stop Watching"** to stop

The AI only sees the webpage content. It ignores browser chrome (tabs, address bar) and its own panel. It stays concise — 3-5 sentences, no fluff.

## Key Features

- **Continuous screen awareness** — Auto-captures every 2 seconds, no manual screenshots needed
- **Smart deduplication** — OCR + text similarity comparison skips unchanged screens
- **Silent context building** — Learns what's on screen without interrupting you
- **Proactive help** — Notifies you when screen content changes to something unrelated
- **Conversation memory** — Remembers your previous questions for contextual answers
- **5 Indic languages** — Hindi, English, Tamil, Bengali, Marathi
- **Voice input & read aloud** — Speak your question, hear the answer

## Architecture

```
Frontend (Web App / Extension)
  → Auto-captures screen every 2 seconds
  → Sends frames to POST /api/capture
  → Server does OCR → compares text → skips if screen hasn't changed
  → If changed: stores as current context
  → Checks relevance to ongoing conversation
  → If unrelated: pushes WebSocket notification to user

When user asks a question (POST /api/analyze):
  → Server uses latest captured image + conversation history
  → Sends to Google Gemini 2.5 Flash with mode-specific prompt
  → Returns answer in user's language
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Web App | React 19 + Vite, WebSocket for notifications |
| Chrome Extension | Manifest V3, content scripts, background service worker |
| Backend | Express.js (Node.js) |
| OCR | Tesseract.js (server-side text extraction for deduplication) |
| AI Model | Google Gemini 2.5 Flash (multimodal — understands images) |
| Text Similarity | Dice coefficient on word bigrams (90% threshold) |
| Real-time | WebSocket (ws) for server-push notifications |
| Text-to-Speech | Browser-native SpeechSynthesis API |
| Voice Input | Browser-native SpeechRecognition API |

## Project Structure

```
gemma/
├── extension/                # Chrome Extension
│   ├── manifest.json         # Extension config (Manifest V3)
│   ├── background.js         # Service worker — tab screenshot capture
│   ├── content.js            # Injected UI — floating panel, auto-capture, WebSocket
│   ├── content.css           # Styles for the injected panel
│   ├── icon48.png            # Extension icon
│   └── icon128.png           # Extension icon (large)
│
├── server/                   # Express Backend
│   ├── index.js              # Express server, routes (/api/capture, /api/analyze, /api/session/reset)
│   ├── gemini.js             # Gemini API — image analysis + relevance checking
│   ├── prompts.js            # System prompts per mode × 5 languages
│   ├── ocr.js                # Tesseract.js wrapper for text extraction
│   ├── similarity.js         # Dice coefficient text comparison
│   ├── sessionStore.js       # In-memory session (last image, OCR text, conversation history)
│   ├── contextManager.js     # Orchestrates OCR → dedup → context update → relevance check
│   ├── websocket.js          # WebSocket server for push notifications
│   ├── package.json
│   └── .env                  # Your Gemini API key
│
├── client/                   # Web App
│   ├── src/
│   │   ├── App.jsx           # Main app — integrates capture, WebSocket, notifications
│   │   ├── App.css           # Styles
│   │   ├── main.jsx          # Entry point
│   │   ├── components/
│   │   │   ├── ScreenCapture.jsx  # Screen sharing + auto-capture + start/stop controls
│   │   │   ├── Controls.jsx       # Mode, language, auto-track toggle, text/voice input
│   │   │   ├── Response.jsx       # Response display + TTS
│   │   │   └── Notification.jsx   # Server-push notification banner
│   │   └── hooks/
│   │       ├── useAutoCapture.js  # 2-second interval frame capture
│   │       └── useWebSocket.js    # WebSocket connection with auto-reconnect
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── package.json              # Root — runs both client and server via concurrently
└── .env.example              # Template for environment variables
```

## Setup

### Prerequisites

- **Node.js** 18+ installed
- **Google Gemini API key** — get one free at [aistudio.google.com](https://aistudio.google.com/apikey)
- **Google Chrome** browser

### 1. Clone and install

```bash
git clone <repo-url>
cd gemma
npm install
cd client && npm install && cd ..
cd server && npm install && cd ..
```

### 2. Add your API key

```bash
echo "GEMINI_API_KEY=your_api_key_here" > server/.env
echo "PORT=3001" >> server/.env
```

### 3. Run the web app

```bash
# From project root
npm run dev
```

This starts both the client (http://localhost:5173) and server (http://localhost:3001).

Open http://localhost:5173, click "Start Screen Share", and start asking questions.

### 4. Install the Chrome Extension (alternative)

1. Start the server: `cd server && node index.js`
2. Open Chrome → `chrome://extensions/`
3. Turn on **Developer mode** (top right)
4. Click **"Load unpacked"** → select the `extension/` folder
5. Navigate to any website → click the AI Saathi floating button
6. Click **"Start Watching"** and ask questions

## API Reference

### `POST /api/capture`

Auto-capture endpoint. Receives frames every 2 seconds for OCR + deduplication.

```json
{ "screenshot": "data:image/jpeg;base64,..." }
```

**Response:**
```json
{ "action": "skipped" | "updated" | "notify" }
```

- `skipped` — screen hasn't changed (similar to previous)
- `updated` — context updated silently
- `notify` — screen changed to something unrelated, notification pushed via WebSocket

### `POST /api/analyze`

Ask a question about the current screen. Screenshot is optional — uses the latest auto-captured image if not provided.

```json
{
  "screenshot": "data:image/png;base64,...",
  "mode": "explain",
  "language": "hi",
  "question": "ye kya hai?"
}
```

| Field | Required | Values | Description |
|-------|----------|--------|-------------|
| `screenshot` | No | base64 data URL | Falls back to last auto-captured image |
| `mode` | Yes | `explain`, `simplify`, `scam_check` | What kind of help |
| `language` | Yes | `hi`, `en`, `ta`, `bn`, `mr` | Response language |
| `question` | No | any string | User's question (mode default if empty) |

**Response:**
```json
{ "text": "यह PhonePe का पेमेंट पेज है..." }
```

### `POST /api/session/reset`

Clears session state (conversation history, cached image). Call when user stops watching.

### WebSocket (`ws://localhost:3001`)

Server-push notifications when screen changes to unrelated content:

```json
{ "type": "notification", "message": "Do you need help with this?" }
```

## How the Smart Pipeline Works

```
Every 2 seconds:
  Capture screen (JPEG ~300KB)
    → Server: OCR extract text (Tesseract.js)
    → Compare with previous OCR text (Dice coefficient)
    → ≥90% similar? SKIP (screen hasn't changed)
    → Different? Store new context
      → Active conversation? Check relevance (lightweight Gemini call, text-only)
        → Related? Silent update
        → Unrelated? Push "Do you need help?" notification

When user asks:
  → No manual capture needed
  → Server uses latest context image + full conversation history
  → Gemini answers with full awareness of what's on screen
```

## Supported Languages

| Code | Language | Example Use |
|------|----------|-------------|
| `hi` | Hindi (हिन्दी) | "यह स्क्रीन क्या है?" |
| `en` | English | "What is this page about?" |
| `ta` | Tamil (தமிழ்) | "இந்த பக்கம் என்ன?" |
| `bn` | Bengali (বাংলা) | "এই পৃষ্ঠাটি কী?" |
| `mr` | Marathi (मराठी) | "हे पान काय आहे?" |

## Modes Explained

### Explain (समझाओ)
The user sees something they don't understand. The AI explains what the page is, what buttons do, and what actions are available — in simple words.

### Simplify (आसान करो)
The page has complex text (legal, financial, technical). The AI rewrites it so a 10-year-old could understand. Numbers and amounts are preserved exactly.

### Scam Check (सुरक्षित है?)
The user is unsure if something is safe. The AI checks for common scam patterns: urgency language, requests for money/PIN/OTP, suspicious links, impersonation. Returns a clear verdict: **SAFE / CAUTION / LIKELY SCAM** with a short explanation.

## Roadmap

- **On-device inference** — Run Gemma locally so nothing leaves the device
- **Android app** — Native app with Accessibility Service for screen reading
- **Guided navigation** — "Tap this button to complete the payment" (highlight elements on screen)
- **Fine-tuned adapters** — LoRA adapters for better Indic language simplification and scam detection
- **Voice-only mode** — Hands-free: just speak, no clicking
- **More languages** — Gujarati, Telugu, Kannada, Urdu, etc.

## Privacy

- Screenshots are sent to the Google Gemini API for analysis. They are processed by Google's infrastructure under their API terms.
- OCR text is processed locally on the server via Tesseract.js — not sent to any external service.
- The AI only sees the page content — it is instructed to ignore browser UI and the tool's own panel.
- No user data is stored on the server beyond the active session. No database, no persistent logs, no analytics.
- Cloud mode is the default. The Android version (planned) will be fully offline.

## License

MIT
