import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Timer } from 'lucide-react'
import type { ScenarioTrigger } from '../game/types'

interface QuickQuizCardProps {
  trigger: ScenarioTrigger
  onAnswer: (optionId: string | null) => void
}

const TIME_LIMIT = 6

export function QuickQuizCard({ trigger, onAnswer }: QuickQuizCardProps) {
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT)
  const answered = useRef(false)

  useEffect(() => {
    const started = Date.now()
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, TIME_LIMIT - (Date.now() - started) / 1000)
      setTimeLeft(remaining)
      if (remaining <= 0 && !answered.current) {
        answered.current = true
        window.clearInterval(interval)
        onAnswer(null)
      }
    }, 100)
    return () => window.clearInterval(interval)
  }, [onAnswer])

  const choose = (optionId: string) => {
    if (answered.current) return
    answered.current = true
    onAnswer(optionId)
  }

  const progress = (timeLeft / TIME_LIMIT) * 100

  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className="pointer-events-auto absolute left-1/2 top-36 z-30 w-[min(92vw,30rem)] -translate-x-1/2 rounded-2xl border border-sky-300/40 bg-slate-950/80 p-4 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-300">
          <AlertTriangle className="h-3.5 w-3.5" /> {trigger.title}
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-amber-200 ring-1 ring-amber-300/30">
          <Timer className="h-3.5 w-3.5" />
          {timeLeft.toFixed(0)}s
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${timeLeft <= 2 ? 'bg-red-400' : 'bg-gradient-to-r from-emerald-400 to-sky-400'}`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-3 grid gap-1.5">
        {trigger.options.map((option, index) => (
          <button
            key={option.id}
            type="button"
            onClick={() => choose(option.id)}
            className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:border-sky-300/60 hover:bg-sky-500/15"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-[11px] font-black text-sky-200 ring-1 ring-white/10">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-slate-100">{option.label}</span>
              <span className="block truncate text-[10px] text-slate-400">{option.detail}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-[10px] text-slate-500">Xe vẫn lăn bánh — bấm nhanh hoặc nhấn phím 1/2/3</p>
    </motion.div>
  )
}
