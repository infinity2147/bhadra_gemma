import { useState, useRef } from 'react'

const MODES = [
  { id: 'explain', label: 'Explain', labelHi: 'समझाओ', icon: '💡' },
  { id: 'simplify', label: 'Simplify', labelHi: 'आसान करो', icon: '📝' },
  { id: 'scam_check', label: 'Scam Check', labelHi: 'सुरक्षित है?', icon: '🛡️' }
]

const LANGUAGES = [
  { id: 'hi', label: 'हिन्दी', flag: '🇮🇳' },
  { id: 'en', label: 'English', flag: '🇬🇧' },
  { id: 'ta', label: 'தமிழ்', flag: '🇮🇳' },
  { id: 'bn', label: 'বাংলা', flag: '🇮🇳' },
  { id: 'mr', label: 'मराठी', flag: '🇮🇳' }
]

export default function Controls({ mode, onModeChange, language, onLanguageChange, question, onQuestionChange, onSubmit, disabled, autoCapture, onAutoCaptureChange }) {
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = language === 'hi' ? 'hi-IN' : language === 'ta' ? 'ta-IN' : language === 'bn' ? 'bn-IN' : language === 'mr' ? 'mr-IN' : 'en-IN'
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      onQuestionChange(transcript)
      setListening(false)
    }

    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit()
  }

  return (
    <div className="controls">
      <div className="auto-capture-toggle">
        <label className="toggle-label">
          <input
            type="checkbox"
            checked={autoCapture}
            onChange={(e) => onAutoCaptureChange(e.target.checked)}
          />
          <span className="toggle-text">Auto-track screen</span>
          {autoCapture && <span className="live-dot" />}
        </label>
      </div>

      <form className="question-bar" onSubmit={handleSubmit}>
        <input
          type="text"
          value={question}
          onChange={(e) => onQuestionChange(e.target.value)}
          placeholder="Ask anything about your screen..."
          className="question-input"
          disabled={disabled}
        />
        <button
          type="button"
          className={`voice-btn ${listening ? 'listening' : ''}`}
          onClick={startVoice}
          title="Voice input"
        >
          {listening ? '⏹' : '🎤'}
        </button>
        <button
          type="submit"
          className="ask-btn"
          disabled={disabled || !question.trim()}
        >
          Ask
        </button>
      </form>

      <div className="control-group">
        <div className="mode-buttons">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mode-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => onModeChange(m.id)}
              disabled={disabled}
            >
              <span className="mode-icon">{m.icon}</span>
              <span className="mode-label">{m.labelHi}</span>
              <span className="mode-sublabel">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="control-group">
        <div className="lang-buttons">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`lang-btn ${language === l.id ? 'active' : ''}`}
              onClick={() => onLanguageChange(l.id)}
            >
              <span>{l.flag}</span>
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
