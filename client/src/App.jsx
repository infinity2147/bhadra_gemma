import { useState, useCallback } from 'react'
import ScreenCapture from './components/ScreenCapture'
import Controls from './components/Controls'
import Response from './components/Response'

export default function App() {
  const [stream, setStream] = useState(null)
  const [capturedFrame, setCapturedFrame] = useState(null)
  const [mode, setMode] = useState('explain')
  const [language, setLanguage] = useState('hi')
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCapture = useCallback((captureFn) => {
    const frame = captureFn()
    if (frame) setCapturedFrame(frame)
  }, [])

  const handleAnalyze = async (customQuestion) => {
    const screenshot = capturedFrame
    if (!screenshot) return

    const userQuery = customQuestion || question
    setLoading(true)
    setError('')
    setResponse('')

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ screenshot, mode, language, question: userQuery })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      setResponse(data.text)
      setQuestion('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleModeQuickAsk = (selectedMode) => {
    setMode(selectedMode)
    // Will use captured frame if available
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>AI Saathi</h1>
        <p className="tagline">Share your screen, ask anything</p>
      </header>

      <main className="app-main">
        <ScreenCapture
          stream={stream}
          onStreamChange={setStream}
          onCapture={handleCapture}
        />

        {stream && (
          <Controls
            mode={mode}
            onModeChange={handleModeQuickAsk}
            language={language}
            onLanguageChange={setLanguage}
            question={question}
            onQuestionChange={setQuestion}
            onSubmit={() => handleAnalyze()}
            disabled={!capturedFrame || loading}
          />
        )}

        {capturedFrame && !response && !loading && (
          <div className="captured-frame">
            <img src={capturedFrame} alt="Captured screen" />
            <button className="analyze-btn" onClick={() => handleAnalyze()}>
              {mode === 'explain' ? '💡 Explain This' : mode === 'simplify' ? '📝 Simplify This' : '🛡️ Is This Safe?'}
            </button>
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="spinner" />
            <p>Thinking...</p>
          </div>
        )}

        {error && (
          <div className="error">
            <p>{error}</p>
            <button onClick={() => handleAnalyze()}>Try again</button>
          </div>
        )}

        {response && (
          <Response
            text={response}
            language={language}
            onReset={() => { setResponse(''); setCapturedFrame(null); setError('') }}
          />
        )}
      </main>
    </div>
  )
}
