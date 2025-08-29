'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/components/AuthProvider'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type ChatHistory = {
  id: string
  prompt: string
  models: string[]
  results: Array<{
    model: string
    output: string
    error?: string
  }>
  created_at: string
}

export default function HistoryPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [history, setHistory] = useState<ChatHistory[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth')
      return
    }

    if (user) {
      loadHistory()
    }
  }, [user, loading, router])

  const loadHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('chat_history')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading history:', error)
      } else {
        setHistory(data || [])
      }
    } catch (err) {
      console.error('Error loading history:', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {})
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading || loadingHistory) {
    return (
      <div className="min-h-screen bg-[#0b0f14] flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-[#0b0f14]">
      <header className="px-4 py-[23px] border-b border-white/10">
        <div className="max-w-[1200px] mx-auto flex items-center gap-3">
          <div className="text-sm font-semibold tracking-wide">AI Fiesta</div>
          <div className="ml-auto flex items-center gap-4">
            <button
              onClick={() => router.push('/')}
              className="text-sm text-white/70 hover:text-white"
            >
              Home
            </button>
            <button
              onClick={() => router.push('/auth')}
              className="text-sm text-white/70 hover:text-white"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Chat History</h1>
        
        {history.length === 0 ? (
          <div className="text-center text-white/70 py-12">
            No chat history yet. Start a conversation to see it here.
          </div>
        ) : (
          <div className="space-y-6">
            {history.map((chat) => (
              <div key={chat.id} className="card p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm text-white/70">
                    {formatDate(chat.created_at)}
                  </div>
                  <button
                    onClick={() => handleCopy(chat.prompt)}
                    className="text-xs border border-white/15 rounded px-2 py-1 hover:bg-white/10"
                  >
                    Copy Prompt
                  </button>
                </div>
                
                <div className="mb-4">
                  <div className="text-sm font-medium mb-2">Prompt:</div>
                  <div className="text-sm bg-black/20 rounded p-3">
                    {chat.prompt}
                  </div>
                </div>
                
                <div className="grid gap-4" style={{
                  gridTemplateColumns: `repeat(${Math.min(chat.models.length, 2)}, minmax(0, 1fr))`
                }}>
                  {chat.results.map((result, idx) => (
                    <div key={result.model} className="border border-white/10 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium">{result.model}</div>
                        <button
                          onClick={() => handleCopy(result.output)}
                          className="text-xs border border-white/15 rounded px-2 py-1 hover:bg-white/10"
                        >
                          Copy
                        </button>
                      </div>
                      <div className="text-sm whitespace-pre-wrap">
                        {result.error ? (
                          <span className="text-rose-400">{result.error}</span>
                        ) : (
                          result.output || <span className="opacity-60">No content</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
