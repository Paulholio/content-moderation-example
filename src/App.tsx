import { useMemo, useState } from 'react'
import { moderateImages } from './api/moderate'
import type { ModerationResult } from './types/moderation'
import './App.css'

function parseUrls(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ]
}

function imageCategories(result: ModerationResult): string[] {
  if (!result.categories || !result.category_applied_input_types) {
    return []
  }

  return Object.entries(result.categories)
    .filter(([category, flagged]) => {
      const types = result.category_applied_input_types?.[category]
      return flagged && types?.includes('image')
    })
    .map(([category]) => category)
}

function App() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<ModerationResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const urlCount = useMemo(() => parseUrls(input).length, [input])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const urls = parseUrls(input)

    if (urls.length === 0) {
      setError('Enter at least one image URL.')
      return
    }

    setLoading(true)
    setError(null)
    setResults([])

    try {
      const data = await moderateImages(urls)
      setResults(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation request failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>Content Moderation</h1>
        <p>
          Submit one or more direct image URLs. Each image is checked with
          OpenAI&apos;s omni-moderation model.
        </p>
      </header>

      <form className="moderate-form" onSubmit={handleSubmit}>
        <label htmlFor="urls">Image URLs (one per line)</label>
        <textarea
          id="urls"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.png"
          rows={6}
          disabled={loading}
        />
        {urlCount > 0 && (
          <p className="url-count">
            {urlCount} URL{urlCount === 1 ? '' : 's'} ready to moderate
          </p>
        )}
        {error && <p className="form-error">{error}</p>}
        <button type="submit" disabled={loading || urlCount === 0}>
          {loading ? 'Moderating…' : 'Moderate'}
        </button>
      </form>

      {results.length > 0 && (
        <section className="results" aria-live="polite">
          <h2>Results</h2>
          <ul className="result-list">
            {results.map((result) => (
              <li key={result.url} className="result-card">
                <div className="result-preview">
                  <img
                    src={result.url}
                    alt=""
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.classList.add('img-error')
                    }}
                  />
                </div>
                <div className="result-body">
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="result-url"
                  >
                    {result.url}
                  </a>

                  {result.error ? (
                    <p className="result-error">{result.error}</p>
                  ) : (
                    <>
                      <span
                        className={`badge ${result.flagged ? 'badge-flagged' : 'badge-pass'}`}
                      >
                        {result.flagged ? 'Flagged' : 'Passed'}
                      </span>

                      {imageCategories(result).length > 0 ? (
                        <ul className="category-list">
                          {imageCategories(result).map((category) => (
                            <li key={category}>
                              <strong>{category}</strong>
                              {result.category_scores?.[category] !== undefined && (
                                <span>
                                  {' '}
                                  (
                                  {(
                                    result.category_scores[category] * 100
                                  ).toFixed(1)}
                                  %)
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="result-clean">
                          No image-applicable categories flagged.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}

export default App
