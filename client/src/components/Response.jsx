import { useState, useRef } from 'react'

const LANG_CODES = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  bn: 'bn-IN',
  mr: 'mr-IN'
}

export default function Response({ text, language, onReset }) {
  const [speaking, setSpeaking] = useState(false)
  const [speed, setSpeed] = useState(0.8)
  const utteranceRef = useRef(null)

  const speak = () => {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = LANG_CODES[language] || 'hi-IN'
    utterance.rate = speed
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)

    utteranceRef.current = utterance
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  return (
    <div className="response-section">
      <div className="response-card">
        <p className="response-text">{text}</p>
      </div>

      <div className="response-actions">
        <button className={`tts-btn ${speaking ? 'speaking' : ''}`} onClick={speak}>
          {speaking ? '⏹ Stop' : '🔊 Read Aloud'}
        </button>

        <div className="speed-control">
          <label>Speed:</label>
          <button
            className={`speed-btn ${speed === 0.6 ? 'active' : ''}`}
            onClick={() => setSpeed(0.6)}
          >
            Slow
          </button>
          <button
            className={`speed-btn ${speed === 0.8 ? 'active' : ''}`}
            onClick={() => setSpeed(0.8)}
          >
            Normal
          </button>
          <button
            className={`speed-btn ${speed === 1.0 ? 'active' : ''}`}
            onClick={() => setSpeed(1.0)}
          >
            Fast
          </button>
        </div>

        <button className="new-btn" onClick={onReset}>
          Upload New Screenshot
        </button>
      </div>
    </div>
  )
}
