import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { analyzeScreenshot } from './gemini.js'
import { initOCR } from './ocr.js'
import { processIncomingCapture } from './contextManager.js'
import { getSession, updateSession, addToHistory, resetSession } from './sessionStore.js'
import { createWSS, sendToClient } from './websocket.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '10mb' }))

app.post('/api/capture', async (req, res) => {
  try {
    const { screenshot } = req.body
    if (!screenshot) return res.status(400).json({ error: 'Screenshot required' })

    const result = await processIncomingCapture(screenshot)

    if (result.action === 'notify') {
      sendToClient({ type: 'notification', message: result.message })
    }

    res.json({ action: result.action })
  } catch (err) {
    console.error('Capture processing failed:', err)
    res.status(500).json({ error: 'Processing failed' })
  }
})

app.post('/api/analyze', async (req, res) => {
  try {
    const { screenshot, mode, language, question } = req.body
    const session = getSession()

    const imageToAnalyze = screenshot || session.lastImage
    if (!imageToAnalyze) {
      return res.status(400).json({ error: 'No screenshot available. Share your screen first.' })
    }

    const validModes = ['explain', 'simplify', 'scam_check']
    const validLangs = ['en', 'hi', 'ta', 'bn', 'mr']
    if (!validModes.includes(mode)) {
      return res.status(400).json({ error: `Mode must be one of: ${validModes.join(', ')}` })
    }
    if (!validLangs.includes(language)) {
      return res.status(400).json({ error: `Language must be one of: ${validLangs.join(', ')}` })
    }

    const userQuery = question?.trim() || 'What is on this screen? Please explain.'
    addToHistory('user', userQuery)

    const text = await analyzeScreenshot(
      imageToAnalyze, mode, language, userQuery, session.conversationHistory
    )

    addToHistory('assistant', text)
    res.json({ text })
  } catch (err) {
    console.error('Analysis failed:', err)
    res.status(500).json({ error: 'Failed to analyze screenshot. Please try again.' })
  }
})

app.post('/api/session/reset', (req, res) => {
  resetSession()
  res.json({ success: true })
})

const server = app.listen(PORT, async () => {
  await initOCR()
  console.log(`AI Saathi server running on http://localhost:${PORT}`)
})

createWSS(server)
