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

export async function analyzeScreenshot(screenshot, mode, language, question, conversationHistory = []) {
  const client = getClient()
  const systemPrompt = getSystemPrompt(mode, language)

  const base64Match = screenshot.match(/^data:image\/[^;]+;base64,(.+)$/)
  const base64Data = base64Match ? base64Match[1] : screenshot

  const userText = question?.trim() || getDefaultPrompt(mode)

  const contents = []

  for (const entry of conversationHistory) {
    contents.push({
      role: entry.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: entry.text }]
    })
  }

  contents.push({
    role: 'user',
    parts: [
      { inlineData: { mimeType: 'image/png', data: base64Data } },
      { text: userText }
    ]
  })

  const response = await client.models.generateContent({
    model: 'gemini-2.5-flash',
    contents,
    config: {
      systemInstruction: systemPrompt,
      temperature: 0.4,
      maxOutputTokens: 1024
    }
  })

  return response.text
}

export async function checkRelevance(newOcrText, conversationSummary) {
  const client = getClient()

  const response = await client.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [{ text: `Conversation:\n${conversationSummary}\n\nNew screen content:\n${newOcrText}` }]
      }
    ],
    config: {
      systemInstruction: 'You are a relevance classifier. Given a conversation and new screen content, determine if they are related. Reply with exactly one word: "related" or "unrelated".',
      temperature: 0,
      maxOutputTokens: 10
    }
  })

  const answer = response.text.trim().toLowerCase()
  return answer.includes('related') && !answer.includes('unrelated')
}
