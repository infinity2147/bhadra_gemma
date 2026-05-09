import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { analyzeScreenshot } from './gemini.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '10mb' }))

app.post('/api/analyze', async (req, res) => {
  try {
    const { screenshot, mode, language, question } = req.body

    if (!screenshot) {
      return res.status(400).json({ error: 'Screenshot is required' })
    }

    const validModes = ['explain', 'simplify', 'scam_check']
    if (!validModes.includes(mode)) {
      return res.status(400).json({ error: `Mode must be one of: ${validModes.join(', ')}` })
    }

    const validLangs = ['en', 'hi', 'ta', 'bn', 'mr']
    if (!validLangs.includes(language)) {
      return res.status(400).json({ error: `Language must be one of: ${validLangs.join(', ')}` })
    }

    const text = await analyzeScreenshot(screenshot, mode, language, question)
    res.json({ text })
  } catch (err) {
    console.error('Analysis failed:', err)
    res.status(500).json({ error: 'Failed to analyze screenshot. Please try again.' })
  }
})

app.listen(PORT, () => {
  console.log(`AI Saathi server running on http://localhost:${PORT}`)
})
