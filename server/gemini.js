import { GoogleGenAI } from '@google/genai'
import { getSystemPrompt } from './prompts.js'

let genAI = null

function getClient() {
  if (!genAI) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not set')
    }
    genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  }
  return genAI
}

function getDefaultPrompt(mode) {
  if (mode === 'scam_check') return 'Is this safe? Please check for scams.'
  if (mode === 'simplify') return 'Please simplify the text on this screen.'
  return 'What is on this screen? Please explain.'
}

export async function analyzeScreenshot(screenshot, mode, language, question) {
  const client = getClient()
  const systemPrompt = getSystemPrompt(mode, language)

  const base64Match = screenshot.match(/^data:image\/[^;]+;base64,(.+)$/)
  const base64Data = base64Match ? base64Match[1] : screenshot

  const userText = question?.trim() || getDefaultPrompt(mode)

  const response = await client.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType: 'image/png', data: base64Data } },
          { text: userText }
        ]
      }
    ],
    config: {
      systemInstruction: systemPrompt,
      temperature: 0.4,
      maxOutputTokens: 1024
    }
  })

  return response.text
}
