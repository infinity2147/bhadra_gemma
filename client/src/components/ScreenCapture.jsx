import { useRef, useState, useEffect, useCallback } from 'react'

export default function ScreenCapture({ stream, onStreamChange, onCapture }) {
  const videoRef = useRef(null)
  const [sharing, setSharing] = useState(false)

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop())
      }
    }
  }, [])

  const startSharing = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false
      })

      // Handle user stopping share via browser UI
      mediaStream.getVideoTracks()[0].onended = () => {
        setSharing(false)
        onStreamChange(null)
      }

      onStreamChange(mediaStream)
      setSharing(true)
    } catch (err) {
      console.error('Screen share cancelled or failed:', err)
    }
  }

  const stopSharing = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop())
    }
    onStreamChange(null)
    setSharing(false)
  }

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !stream) return null

    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)
    return canvas.toDataURL('image/png')
  }, [stream])

  if (!sharing) {
    return (
      <div className="screen-share-prompt" onClick={startSharing}>
        <div className="upload-icon">🖥️</div>
        <h2>Share Your Screen</h2>
        <p>Tap here, then select the screen or app you want help with</p>
      </div>
    )
  }

  return (
    <div className="screen-preview">
      <video ref={videoRef} autoPlay playsInline muted />
      <div className="preview-bar">
        <span className="live-dot" /> Live
        <button className="stop-share-btn" onClick={stopSharing}>Stop Sharing</button>
      </div>
      <button className="capture-btn" onClick={() => onCapture(captureFrame)}>
        📸 Capture & Ask
      </button>
    </div>
  )
}
