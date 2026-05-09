import { useState, useCallback, useRef } from 'react'
import ScreenCapture from './components/ScreenCapture'
import Controls from './components/Controls'
import Response from './components/Response'
import Notification from './components/Notification'
import useWebSocket from './hooks/useWebSocket'

export default function App() {
  const [stream, setStream] = useState(null)
  const [capturedFrame, setCapturedFrame] = useState(null)
  const [mode, setMode] = useState('explain')
  const [language, setLanguage] = useState('hi')
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [autoCapture, setAutoCapture] = useState(true)
  const [notification, setNotification] = useState(null)
  const captureFrameRef = useRef(null)

  const wsUrl = `ws://${window.location.hostname}:3001`
  const { lastMessage } = useWebSocket(wsUrl)

  if (lastMessage?.type === 'notification' && lastMessage.message !== notification) {
    setNotification(lastMessage.message)
  }

  const handleCapture = useCallback((captureFn) => {
    captureFrameRef.current = captureFn
    const frame = captureFn()
    if (frame) setCapturedFrame(frame)
  }, [])

  const handleAutoCapture = useCallback(async (base64Image) => {
    try {
      await fetch('/api/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ screenshot: base64Image })
      })
    } catch (err) {
      console.error('Auto-capture send failed:', err)
    }
  }, [])

  const handleAnalyze = async (customQuestion) => {
    const userQuery = customQuestion || question
    setLoading(true)
    setError('')
    setResponse('')

    // Capture a fresh frame if available, otherwise use stored frame
    let screenshot = capturedFrame
    if (captureFrameRef.current) {
      const fresh = captureFrameRef.current()
      if (fresh) screenshot = fresh
    }

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          screenshot: screenshot || undefined,
          mode,
          language,
          question: userQuery
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      setResponse(data.text)
      setQuestion('')
      setNotification(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleModeQuickAsk = (selectedMode) => {
    setMode(selectedMode)
  }

  const handleStopSharing = () => {
    fetch('/api/session/reset', { method: 'POST' }).catch(() => {})
    setNotification(null)
  }

  const handleNotificationAccept = () => {
    setNotification(null)
    handleAnalyze('Explain what is on the screen now.')
  }

  const handleNotificationDismiss = () => {
    setNotification(null)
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
          onStreamChange={(newStream) => {
            if (!newStream) handleStopSharing()
            setStream(newStream)
            if (!newStream) setCapturedFrame(null)
          }}
          onCapture={handleCapture}
          autoCaptureActive={autoCapture}
          onAutoCapture={handleAutoCapture}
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
            disabled={loading}
            autoCapture={autoCapture}
            onAutoCaptureChange={setAutoCapture}
          />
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

        {notification && (
          <Notification
            message={notification}
            onAccept={handleNotificationAccept}
            onDismiss={handleNotificationDismiss}
          />
        )}
      </main>
    </div>
  )
}
