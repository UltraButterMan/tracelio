'use client'

import { useState, useEffect } from 'react'

interface Trade {
  id: string
  asset: string
  direction: 'long' | 'short'
  entry_price: number
  exit_price: number
  size: number
  pnl: number
  pnl_percent: number
  is_winner: boolean
  emotion: string | null
  notes: string | null
  trade_date: string
  trade_time: string
  followed_plan: boolean
}

interface TradeStats {
  total_trades: number
  winners: number
  losers: number
  win_rate: number
  total_pnl: number
  avg_win: number
  avg_loss: number
  profit_factor: number
  best_trade: number
  worst_trade: number
}

const EMOTIONS = [
  { value: 'calm', label: 'Calm', emoji: '😌' },
  { value: 'confident', label: 'Confident', emoji: '💪' },
  { value: 'fomo', label: 'FOMO', emoji: '😰' },
  { value: 'revenge', label: 'Revenge', emoji: '😤' },
  { value: 'anxious', label: 'Anxious', emoji: '😟' },
  { value: 'bored', label: 'Bored', emoji: '😐' },
]

const EMOTION_EMOJI: Record<string, string> = {
  calm: '😌', confident: '💪', fomo: '😰',
  revenge: '😤', anxious: '😟', bored: '😐'
}

function StatCards({ stats }: { stats: TradeStats }) {
  const cards = [
    { label: 'Total P&L', value: `${stats.total_pnl >= 0 ? '+' : ''}$${stats.total_pnl.toFixed(2)}`, color: stats.total_pnl >= 0 ? 'text-green-600' : 'text-red-500' },
    { label: 'Win rate', value: `${stats.win_rate}%`, color: stats.win_rate >= 50 ? 'text-green-600' : 'text-red-500' },
    { label: 'Profit factor', value: stats.profit_factor.toFixed(2), color: stats.profit_factor >= 1 ? 'text-green-600' : 'text-red-500' },
    { label: 'Total trades', value: stats.total_trades.toString(), color: 'text-gray-800' },
  ]
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      {cards.map(card => (
        <div key={card.label} className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-400 mb-1">{card.label}</p>
          <p className={`text-2xl font-semibold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  )
}

function TradeList({ trades, onDelete }: { trades: Trade[], onDelete: (id: string) => void }) {
  if (trades.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-4xl mb-3">📓</p>
        <p className="font-medium text-gray-500">No trades yet</p>
        <p className="text-sm mt-1">Log your first trade to get started</p>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      {trades.map(trade => (
        <div key={trade.id} className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-xl hover:border-gray-200 transition-colors group">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${trade.direction === 'long' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {trade.direction.toUpperCase()}
          </span>
          <span className="font-medium text-sm text-gray-800 min-w-[80px]">{trade.asset}</span>
          <span className="text-xs text-gray-400 hidden sm:block">{trade.trade_date} {trade.trade_time}</span>
          {trade.emotion && <span className="text-sm">{EMOTION_EMOJI[trade.emotion]}</span>}
          {!trade.followed_plan && <span className="text-xs bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full hidden sm:block">Off plan</span>}
          <span className={`ml-auto font-semibold text-sm ${trade.is_winner ? 'text-green-600' : 'text-red-500'}`}>
            {trade.is_winner ? '+' : ''}${Number(trade.pnl).toFixed(2)}
          </span>
          <span className={`text-xs ${trade.is_winner ? 'text-green-500' : 'text-red-400'}`}>
            ({trade.is_winner ? '+' : ''}{Number(trade.pnl_percent).toFixed(2)}%)
          </span>
          <button onClick={() => onDelete(trade.id)} className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all ml-2 text-lg leading-none">×</button>
        </div>
      ))}
    </div>
  )
}

function TradeForm({ onSuccess }: { onSuccess: (trade: Trade) => void }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    asset: '', direction: 'long' as 'long' | 'short',
    entry_price: '', exit_price: '', size: '',
    emotion: '', notes: '',
    trade_date: new Date().toISOString().split('T')[0],
    trade_time: new Date().toTimeString().slice(0, 5),
    followed_plan: true,
  })

  const set = (key: string, value: any) => setForm(prev => ({ ...prev, [key]: value }))

  const previewPnl = () => {
    const entry = parseFloat(form.entry_price)
    const exit = parseFloat(form.exit_price)
    const size = parseFloat(form.size)
    if (!entry || !exit || !size) return null
    return (form.direction === 'long' ? 1 : -1) * ((exit - entry) / entry) * size
  }
  const pnl = previewPnl()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          entry_price: parseFloat(form.entry_price),
          exit_price: parseFloat(form.exit_price),
          size: parseFloat(form.size),
          emotion: form.emotion || null,
          notes: form.notes || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      onSuccess(data.trade)
      setForm(prev => ({ ...prev, asset: '', entry_price: '', exit_price: '', size: '', emotion: '', notes: '', followed_plan: true }))
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Asset</label>
          <input type="text" placeholder="BTC/USD, AAPL..." value={form.asset} onChange={e => set('asset', e.target.value.toUpperCase())}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" required />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Direction</label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => set('direction', 'long')}
              className={`py-2 rounded-lg text-sm font-medium border transition-colors ${form.direction === 'long' ? 'bg-green-50 border-green-300 text-green-700' : 'border-gray-200 text-gray-500'}`}>Long</button>
            <button type="button" onClick={() => set('direction', 'short')}
              className={`py-2 rounded-lg text-sm font-medium border transition-colors ${form.direction === 'short' ? 'bg-red-50 border-red-300 text-red-700' : 'border-gray-200 text-gray-500'}`}>Short</button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Entry price</label>
          <input type="number" step="any" placeholder="0.00" value={form.entry_price} onChange={e => set('entry_price', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" required />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Exit price</label>
          <input type="number" step="any" placeholder="0.00" value={form.exit_price} onChange={e => set('exit_price', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" required />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Size ($)</label>
          <input type="number" step="any" placeholder="1000" value={form.size} onChange={e => set('size', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" required />
        </div>
      </div>
      {pnl !== null && (
        <div className={`rounded-lg px-4 py-3 text-sm font-medium ${pnl >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} ({((pnl / parseFloat(form.size)) * 100).toFixed(2)}%)
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
          <input type="date" value={form.trade_date} onChange={e => set('trade_date', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" required />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Time</label>
          <input type="time" value={form.trade_time} onChange={e => set('trade_time', e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" required />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-2">How were you feeling?</label>
        <div className="flex flex-wrap gap-2">
          {EMOTIONS.map(e => (
            <button key={e.value} type="button" onClick={() => set('emotion', form.emotion === e.value ? '' : e.value)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${form.emotion === e.value ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-gray-200 text-gray-500'}`}>
              {e.emoji} {e.label}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={form.followed_plan} onChange={e => set('followed_plan', e.target.checked)}
          className="w-4 h-4 rounded border-gray-300 text-purple-600" />
        <span className="text-sm text-gray-600">I followed my trading plan</span>
      </label>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Notes (optional)</label>
        <textarea placeholder="Why did you enter? What happened?" value={form.notes} onChange={e => set('notes', e.target.value)}
          rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
      </div>
      <button type="submit" disabled={loading}
        className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors">
        {loading ? 'Saving...' : 'Log trade'}
      </button>
    </form>
  )
}

export default function Dashboard() {
  const [trades, setTrades] = useState<Trade[]>([])
  const [stats, setStats] = useState<TradeStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const fetchTrades = async () => {
    const res = await fetch('/api/trades')
    const data = await res.json()
    setTrades(data.trades || [])
    setStats(data.stats || null)
    setLoading(false)
  }

  useEffect(() => { fetchTrades() }, [])

  const handleTradeAdded = (trade: Trade) => {
    setTrades(prev => [trade, ...prev])
    setShowForm(false)
    fetchTrades()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this trade?')) return
    await fetch(`/api/trades?id=${id}`, { method: 'DELETE' })
    setTrades(prev => prev.filter(t => t.id !== id))
    fetchTrades()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center">
              <span className="text-white text-xs font-bold">T</span>
            </div>
            <span className="font-semibold text-gray-800">Tracelio</span>
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            {showForm ? 'Cancel' : '+ Log trade'}
          </button>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-6">
        {showForm && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6 shadow-sm">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Log a trade</h2>
            <TradeForm onSuccess={handleTradeAdded} />
          </div>
        )}
        {stats && stats.total_trades > 0 && <StatCards stats={stats} />}
        {trades.length >= 5 && (
          <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 mb-6 flex items-center gap-3">
            <div className="text-2xl">🤖</div>
            <div>
              <p className="text-sm font-medium text-purple-800">AI coaching available</p>
              <p className="text-xs text-purple-600 mt-0.5">You have {trades.length} trades. Upgrade to Pro for AI insights.</p>
            </div>
            <button className="ml-auto text-xs font-medium bg-purple-600 text-white px-3 py-1.5 rounded-lg">Upgrade</button>
          </div>
        )}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-800">Trade history</h2>
            <span className="text-xs text-gray-400">{trades.length} trades</span>
          </div>
          {loading ? <div className="text-center py-12 text-gray-400 text-sm">Loading...</div> : <TradeList trades={trades} onDelete={handleDelete} />}
        </div>
      </main>
    </div>
  )
}