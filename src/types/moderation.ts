export interface ModerationResult {
  url: string
  flagged?: boolean
  categories?: Record<string, boolean>
  category_scores?: Record<string, number>
  category_applied_input_types?: Record<string, Array<'text' | 'image'>>
  error?: string
}

export interface ModerateRequest {
  urls: string[]
}

export interface ModerateResponse {
  results: ModerationResult[]
}
