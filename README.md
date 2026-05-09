# AI Saathi

**Your screen helper — ask anything about what you see, in your language.**

AI Saathi is a screen-understanding AI assistant built for people who find technology confusing — especially elderly users, low-literacy users, and Indic-language speakers. It lives inside your browser and can see whatever you see. Just click and ask "ye kya hai?" (what is this?) in your language.

## How It Works

1. You browse any website normally
2. Click the AI Saathi floating button on any page
3. A compact panel appears — choose what you need:
   - **Explain (समझाओ)** — What is this page? What can I do here?
   - **Simplify (आसान करो)** — Rewrite the text in simple words
   - **Scam Check (सुरक्षित है?)** — Is this safe or is it a scam?
4. Pick your language (Hindi, English, Tamil, Bengali, Marathi)
5. Type a question or tap the mic to speak
6. Hit **Capture & Ask** — it grabs a screenshot of your current tab and sends it to the AI
7. Get a short, clear answer in your language — with a "Read Aloud" button

The AI only sees the webpage content. It ignores browser chrome (tabs, address bar) and its own panel. It stays concise — 3-5 sentences, no fluff.

## Architecture

```
Chrome Extension (content.js)
  → Captures current tab screenshot via chrome.tabs.captureVisibleTab()
  → Sends screenshot + mode + language + question to backend

Express Backend (server/)
  → Receives request at POST /api/analyze
  → Builds a mode-specific system prompt in the target language
  → Sends screenshot + prompt to Google Gemini 2.5 Flash API
  → Returns the AI response

Chrome Extension (content.js)
  → Displays response in floating panel
  → Optional: reads it aloud via browser SpeechSynthesis
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Chrome Extension | Manifest V3, content scripts, background service worker |
| Backend | Express.js (Node.js) |
| AI Model | Google Gemini 2.5 Flash (multimodal — understands images) |
| Text-to-Speech | Browser-native SpeechSynthesis API |
| Voice Input | Browser-native SpeechRecognition API |

## Project Structure

```
gemma/
├── extension/                # Chrome Extension
│   ├── manifest.json         # Extension config (Manifest V3)
│   ├── background.js         # Service worker — handles tab screenshot capture
│   ├── content.js            # Injected into pages — floating button + panel UI
│   ├── content.css           # Styles for the injected panel
│   ├── icon48.png            # Extension icon
│   └── icon128.png           # Extension icon (large)
│
├── server/                   # Express Backend
│   ├── index.js              # Express server, POST /api/analyze endpoint
│   ├── gemini.js             # Gemini API integration — sends screenshot + prompt
│   ├── prompts.js            # System prompts per mode (explain, simplify, scam_check) × 5 languages
│   ├── package.json
│   └── .env                  # Your Gemini API key (not committed to git)
│
├── client/                   # Standalone web app (alternative to extension)
│   ├── src/
│   │   ├── App.jsx           # Main app shell
│   │   ├── App.css           # Styles
│   │   ├── main.jsx          # Entry point
│   │   └── components/
│   │       ├── ScreenCapture.jsx  # Screen sharing + frame capture
│   │       ├── Controls.jsx       # Mode, language, text/voice input
│   │       └── Response.jsx       # Response display + TTS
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
# Create the server .env file
echo "GEMINI_API_KEY=your_api_key_here" > server/.env
echo "PORT=3001" >> server/.env
```

Or copy the example file and edit it:

```bash
cp .env.example server/.env
# Then open server/.env and paste your Gemini API key
```

### 3. Start the backend server

```bash
cd server
node index.js
```

You should see: `AI Saathi server running on http://localhost:3001`

The server must be running for the extension to work — it's what calls the Gemini API.

### 4. Install the Chrome Extension

1. Open Chrome and go to `chrome://extensions/`
2. Turn on **Developer mode** (toggle in the top right)
3. Click **"Load unpacked"**
4. Select the `extension/` folder from this project
5. The AI Saathi extension icon appears in your extensions bar
6. You'll see a permission prompt — accept it (needed to capture screenshots on any site)

### 5. Use it

1. Navigate to any website
2. You'll see a blue floating button (bottom-right corner)
3. Click it → the AI Saathi panel opens
4. Choose mode, language, type your question
5. Click **Capture & Ask**

## API Reference

### `POST /api/analyze`

**Request body:**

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
| `screenshot` | Yes | base64 data URL | PNG screenshot of the tab |
| `mode` | Yes | `explain`, `simplify`, `scam_check` | What kind of help the user needs |
| `language` | Yes | `hi`, `en`, `ta`, `bn`, `mr` | Response language |
| `question` | No | any string | User's specific question (uses mode default if empty) |

**Response:**

```json
{
  "text": "यह PhonePe का पेमेंट पेज है। आप रु.500 Mummy को भेज रहे हैं। नीचे PAY बटन दबाने से पैसे चले जाएंगे।"
}
```

## Running the Web App (alternative to extension)

The project also includes a standalone web app with screen sharing. Useful for testing without installing the extension:

```bash
# From project root
npm run dev
```

This starts both the client (http://localhost:5173) and server (http://localhost:3001).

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

These features are planned but not yet built:

- **On-device inference** — Run Gemma locally so nothing leaves the device
- **Android app** — Native app with Accessibility Service for screen reading
- **Guided navigation** — "Tap this button to complete the payment" (highlight elements on screen)
- **Fine-tuned adapters** — LoRA adapters for better Indic language simplification and scam detection
- **Voice-only mode** — Hands-free: just speak, no clicking
- **More languages** — Gujarati, Telugu, Kannada, Urdu, etc.

## Privacy

- Screenshots are sent to the Google Gemini API for analysis. They are processed by Google's infrastructure under their API terms.
- The AI only sees the page content — it is instructed to ignore browser UI and the tool's own panel.
- No user data is stored on the server. No database, no logs, no analytics.
- Cloud mode is the default for this web version. The Android version (planned) will be fully offline.

## License

MIT
