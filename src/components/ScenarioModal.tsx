import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Timer } from 'lucide-react'
import type { ScenarioTrigger } from '../game/types'

interface ScenarioModalProps {
  trigger: ScenarioTrigger
  onAnswer: (optionId: string | null) => void
}

const TIME_LIMIT = 5

export function ScenarioModal({ trigger, onAnswer }: ScenarioModalProps) {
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
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-3xl border border-sky-300/30 bg-slate-950/95 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
              <AlertTriangle className="h-4 w-4" /> Tình huống an toàn
            </div>
            <h2 className="mt-2 text-2xl font-black">{trigger.title}</h2>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-bold text-amber-200 ring-1 ring-amber-300/30">
            <Timer className="h-4 w-4" />
            {timeLeft.toFixed(1)}s
          </div>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-red-400 transition-[width] duration-100" style={{ width: `${progress}%` }} />
        </div>

        <p className="mt-5 text-base leading-7 text-slate-200">{trigger.prompt}</p>

        <div className="mt-5 grid gap-3">
          {trigger.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => choose(option.id)}
              className="group rounded-2xl border border-slate-700 bg-slate-900/80 p-4 text-left transition hover:border-sky-300/70 hover:bg-slate-800"
            >
              <div className="font-bold text-white group-hover:text-sky-200">{option.label}</div>
              <div className="mt-1 text-sm leading-6 text-slate-400">{option.detail}</div>
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs text-slate-500">Hết giờ sẽ tính là bỏ lỡ tình huống và bị trừ điểm an toàn.</p>
      </div>
    </div>
  )
}
