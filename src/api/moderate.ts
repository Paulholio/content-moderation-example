import type { ModerateResponse, ModerationResult } from '../types/moderation'

export async function moderateImages(
  urls: string[],
): Promise<ModerationResult[]> {
  const response = await fetch('/api/moderate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ urls }),
  })

  const data = (await response.json()) as ModerateResponse & { error?: string }

  if (!response.ok) {
    throw new Error(data.error ?? 'Moderation request failed.')
  }

  return data.results
}
