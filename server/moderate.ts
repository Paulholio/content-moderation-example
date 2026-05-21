import OpenAI from 'openai'
import type { ModerationResult } from '../src/types/moderation.js'

const CONCURRENCY = 3

function booleansRecord(
  values: Record<string, boolean | null | undefined>,
): Record<string, boolean> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, Boolean(value)]),
  )
}

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function friendlyError(error: unknown): string {
  if (error instanceof OpenAI.APIError) {
    const msg = error.message.toLowerCase()
    if (
      msg.includes('fetch') ||
      msg.includes('download') ||
      msg.includes('url') ||
      msg.includes('image')
    ) {
      return 'OpenAI could not access this image URL — ensure it is publicly reachable over HTTPS.'
    }
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Moderation request failed.'
}

async function moderateOneUrl(
  client: OpenAI,
  url: string,
): Promise<ModerationResult> {
  try {
    const response = await client.moderations.create({
      model: 'omni-moderation-latest',
      input: [
        {
          type: 'image_url',
          image_url: { url },
        },
      ],
    })

    const result = response.results[0]
    if (!result) {
      return { url, error: 'No moderation result returned.' }
    }

    return {
      url,
      flagged: result.flagged,
      categories: booleansRecord(
        result.categories as unknown as Record<string, boolean | null>,
      ),
      category_scores: { ...result.category_scores },
      category_applied_input_types: {
        ...result.category_applied_input_types,
      },
    }
  } catch (err) {
    return { url, error: friendlyError(err) }
  }
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let index = 0

  async function worker() {
    while (index < items.length) {
      const current = index++
      results[current] = await fn(items[current]!)
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker(),
  )
  await Promise.all(workers)
  return results
}

export function validateUrls(urls: string[]): {
  valid: string[]
  invalid: string[]
} {
  const valid: string[] = []
  const invalid: string[] = []

  for (const url of urls) {
    if (isValidHttpUrl(url)) {
      valid.push(url)
    } else {
      invalid.push(url)
    }
  }

  return { valid, invalid }
}

export async function moderateUrls(
  urls: string[],
  apiKey: string,
): Promise<ModerationResult[]> {
  const client = new OpenAI({ apiKey })
  return runWithConcurrency(urls, CONCURRENCY, (url) =>
    moderateOneUrl(client, url),
  )
}
