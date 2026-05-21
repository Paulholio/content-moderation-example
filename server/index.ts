import 'dotenv/config'
import cors from 'cors'
import express, { type Request, type Response } from 'express'
import type { ModerateRequest, ModerateResponse } from '../src/types/moderation.js'
import { moderateUrls, validateUrls } from './moderate.js'

const PORT = Number(process.env.PORT) || 3001

const app = express()
app.use(cors())
app.use(express.json())

app.post('/api/moderate', async (req: Request, res: Response) => {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    res.status(500).json({
      error: 'OPENAI_API_KEY is not configured. Add it to your .env file.',
    })
    return
  }

  const body = req.body as ModerateRequest
  const rawUrls = Array.isArray(body?.urls) ? body.urls : []

  const urls = [
    ...new Set(
      rawUrls
        .filter((u): u is string => typeof u === 'string')
        .map((u) => u.trim())
        .filter(Boolean),
    ),
  ]

  if (urls.length === 0) {
    res.status(400).json({ error: 'Provide at least one image URL.' })
    return
  }

  const { valid, invalid } = validateUrls(urls)

  if (valid.length === 0) {
    res.status(400).json({
      error: 'No valid image URLs. Each URL must use http:// or https://.',
      invalidUrls: invalid,
    })
    return
  }

  const moderated = await moderateUrls(valid, apiKey)

  const invalidResults = invalid.map((url) => ({
    url,
    error: 'Invalid URL. Each URL must use http:// or https://.',
  }))

  const response: ModerateResponse = {
    results: [...invalidResults, ...moderated],
  }

  res.json(response)
})

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`)
})
