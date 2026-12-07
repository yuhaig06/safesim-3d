import { useEffect, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowBigLeft, ArrowBigRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CloudRain, Eye, EyeOff, Gauge, Hand, Home, Moon, OctagonX, RotateCcw, Sun, Timer, Video, X } from 'lucide-react'
import type { Inputs } from '../game/simulation'
import type { HudState, WeatherMode } from '../game/types'
import { MiniMap } from './MiniMap'

interface GameHudProps {
  hud: HudState
  onInput: (key: keyof Inputs, value: boolean) => void
  onReleaseAll: () => void
  score: number
  showBlindSpots: boolean
  canTogglePov: boolean
  weather: WeatherMode
  replayActive: boolean
  isPedestrian: boolean
  onToggleBlindSpots: () => void
  onTogglePov: () => void
  onCycleWeather: () => void
  onRestart: () => void
  onQuit: () => void
}

const weatherMeta: Record<WeatherMode, { label: string; icon: typeof Sun; iconClass: string }> = {
  sunny: { label: 'Ban ngày', icon: Sun, iconClass: 'text-amber-300' },
  rain: { label: 'Mưa lớn', icon: CloudRain, iconClass: 'text-sky-300' },
  night: { label: 'Ban đêm', icon: Moon, iconClass: 'text-indigo-300' },
}

const lightStyles = {
  green: 'bg-emerald-400/15 text-emerald-200 ring-emerald-300/40',
  yellow: 'bg-amber-400/15 text-amber-200 ring-amber-300/40',
  red: 'bg-red-400/15 text-red-200 ring-red-300/40',
}

function TouchButton({
  label,
  children,
  onPress,
  onRelease,
  className = '',
}: {
  label: string
  children: ReactNode
  onPress: () => void
  onRelease: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`pointer-events-auto flex h-14 w-14 touch-none select-none items-center justify-center rounded-2xl border border-white/15 bg-slate-950/60 text-slate-100 shadow-xl backdrop-blur-xl transition active:scale-95 active:border-sky-300 active:bg-sky-500/30 ${className}`}
      onPointerDown={(event) => {
        event.preventDefault()
        onPress()
      }}
      onPointerUp={onRelease}
      onPointerLeave={onRelease}
      onPointerCancel={onRelease}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  )
}

export function GameHud({ hud, onInput, onReleaseAll, score, showBlindSpots, canTogglePov, weather, replayActive, isPedestrian, onToggleBlindSpots, onTogglePov, onCycleWeather, onRestart, onQuit }: GameHudProps) {
  const [coarsePointer, setCoarsePointer] = useState(false)
  const [forceTouch, setForceTouch] = useState(false)
  const [hintVisible, setHintVisible] = useState(true)
  const scorePercent = Math.max(0, Math.min(100, score))
  const showTouch = coarsePointer || forceTouch

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse)')
    const update = () => setCoarsePointer(media.matches || window.innerWidth < 860)
    update()
    media.addEventListener('change', update)
    window.addEventListener('resize', update)
    return () => {
      media.removeEventListener('change', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  useEffect(() => {
    if (!hintVisible) return
    const timer = window.setTimeout(() => setHintVisible(false), 3500)
    const dismiss = () => setHintVisible(false)
    window.addEventListener('keydown', dismiss)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', dismiss)
    }
  }, [hintVisible])

  const handleInput = (key: keyof Inputs, value: boolean) => {
    setHintVisible(false)
    onInput(key, value)
  }

  const Meta = weatherMeta[weather].icon

  return (
    <>
      <div className="safe-area-x safe-area-y pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto rounded-2xl border border-white/10 bg-slate-950/55 backdrop-blur-xl px-4 py-3 text-slate-100 shadow-xl backdrop-blur">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Gauge className="h-4 w-4 text-sky-300" />
              SafeSim 3D
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div>
                <div className="text-2xl font-black leading-none">{Math.round(hud.speedKmh)}</div>
                <div className="text-[11px] text-slate-400">km/h</div>
              </div>
              <div className="h-10 w-px bg-slate-700" />
              <div>
                <div className="text-sm font-bold">{Math.round(hud.distanceMeters)} m</div>
                <div className="text-[11px] text-slate-400">quãng đường</div>
              </div>
              <div className={`rounded-xl px-3 py-2 text-xs font-bold ring-1 ${lightStyles[hud.light]}`}>
                <div>{hud.light === 'green' ? 'XANH' : hud.light === 'yellow' ? 'VÀNG' : 'ĐỎ'}</div>
                <div className="mt-0.5 font-medium opacity-80">{hud.lightLabel}</div>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="rounded-2xl border border-white/10 bg-slate-950/55 backdrop-blur-xl px-4 py-3 text-slate-100 shadow-xl backdrop-blur">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="font-semibold uppercase tracking-wider text-slate-400">Điểm an toàn</span>
                <span className="font-black text-emerald-300">{score}</span>
              </div>
              <div className="mt-2 h-2.5 w-44 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${score >= 70 ? 'bg-emerald-400' : score >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                  style={{ width: `${scorePercent}%` }}
                />
              </div>
            </div>
            {canTogglePov && (
              <button
                type="button"
                onClick={onTogglePov}
                title={hud.viewMode === 'driver' ? 'Góc tài xế' : 'Góc học sinh'}
                className="flex items-center gap-2 rounded-2xl border border-sky-300/40 bg-slate-950/75 px-3.5 py-3 text-sm font-bold text-sky-100 shadow-xl backdrop-blur-xl transition hover:bg-sky-500/20 md:px-4"
              >
                <Video className="h-4 w-4" />
                <span className="hidden md:inline">{hud.viewMode === 'driver' ? 'Góc tài xế' : 'Góc học sinh'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCycleWeather}
              title={`Thời tiết: ${weatherMeta[weather].label}`}
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-3 text-sm font-bold text-white shadow-xl backdrop-blur-xl transition hover:bg-slate-900/80 md:px-4"
            >
              <Meta className={`h-4 w-4 ${weatherMeta[weather].iconClass}`} />
              <span className="hidden md:inline">{weatherMeta[weather].label}</span>
            </button>
          </div>
        </div>

        {(hud.signal !== 'none' || hud.inSchoolZone) && (
          <div className="pointer-events-none mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {hud.signal !== 'none' && <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/30 backdrop-blur">Xi-nhan {hud.signal === 'left' ? 'TRÁI' : 'PHẢI'}</span>}
            {hud.inSchoolZone && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-300/30 backdrop-blur">
                <AlertTriangle className="h-3.5 w-3.5" /> Khu vực trường học
              </span>
            )}
          </div>
        )}

        <div className="pointer-events-none absolute bottom-4 left-4 hidden rounded-2xl border border-white/10 bg-slate-950/50 px-3 py-2 text-[11px] text-slate-400 backdrop-blur sm:block">
          <Timer className="mr-1 inline h-3.5 w-3.5" />
          Chế độ Thi Sát Hạch: tình huống sẽ tạm dừng 5 giây.
        </div>
      </div>

      <div className="absolute bottom-[calc(5.6rem+env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 transition-opacity duration-500 sm:bottom-[calc(4.5rem+env(safe-area-inset-bottom))]" style={{ opacity: hintVisible ? 1 : 0, pointerEvents: hintVisible ? 'auto' : 'none' }}>
        <div className="pointer-events-auto flex max-w-[92vw] flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-2 text-[11px] text-slate-300 shadow-lg backdrop-blur-xl">
          <span className="font-semibold text-slate-100">Điều khiển:</span>
          {isPedestrian ? (
            <>
              <span>W/↑ tiến</span><span>S/↓ lùi</span><span>A/D hoặc ←/→ di chuyển</span>
            </>
          ) : (
            <>
              <span>W/↑ tiến</span><span>S/↓ lùi</span><span>A/D hoặc ←/→ lái</span><span>Space phanh</span><span>Q xi-nhan trái</span><span>E xi-nhan phải</span>
            </>
          )}
        </div>
      </div>

      <div className="absolute right-[calc(0.75rem+env(safe-area-inset-right))] top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 sm:flex">
        <button
          type="button"
          onClick={onToggleBlindSpots}
          title={`Vùng mù ${showBlindSpots ? 'BẬT' : 'TẮT'}`}
          className={`flex h-11 w-11 items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition active:scale-95 ${
            showBlindSpots ? 'border-red-300/50 bg-red-500/25 text-red-100' : 'border-white/10 bg-slate-950/55 text-slate-300 hover:text-white'
          }`}
        >
          {showBlindSpots ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => setForceTouch((value) => !value)}
          title={`Touch ${forceTouch ? 'ON' : 'OFF'}`}
          className={`flex h-11 w-11 items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition active:scale-95 ${
            forceTouch ? 'border-emerald-300/50 bg-emerald-500/25 text-emerald-100' : 'border-white/10 bg-slate-950/55 text-slate-300 hover:text-white'
          }`}
        >
          <Hand className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onRestart}
          title="Chơi lại"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/55 text-slate-300 shadow-xl backdrop-blur-xl transition hover:text-white active:scale-95"
        >
          <RotateCcw className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onQuit}
          title="Về menu"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/55 text-slate-300 shadow-xl backdrop-blur-xl transition hover:text-white active:scale-95"
        >
          <Home className="h-5 w-5" />
        </button>
      </div>

      <div className="absolute right-[calc(0.75rem+env(safe-area-inset-right))] top-[calc(11.5rem+env(safe-area-inset-top))] z-20 sm:right-[calc(1rem+env(safe-area-inset-right))] sm:top-[calc(8rem+env(safe-area-inset-top))]">
        <MiniMap hud={hud} size={118} />
      </div>

      {showTouch && !replayActive && (
        <>
          <div className="safe-area-x absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-5 z-30 flex flex-col gap-3">
            <TouchButton label="Tiến" onPress={() => handleInput('forward', true)} onRelease={() => handleInput('forward', false)} className="bg-emerald-500/15 border-emerald-300/50">
              <ChevronUp className="h-7 w-7" />
            </TouchButton>
            <TouchButton label="Lùi" onPress={() => handleInput('back', true)} onRelease={() => handleInput('back', false)} className="bg-amber-500/15 border-amber-300/50">
              <ChevronDown className="h-7 w-7" />
            </TouchButton>
          </div>

          <div className="safe-area-x absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-30 flex max-w-[70vw] flex-wrap items-end justify-end gap-3">
            {!isPedestrian && (
              <div className="flex flex-col gap-2">
                <TouchButton label="Xi-nhan trai" onPress={() => handleInput('leftSignal', true)} onRelease={() => handleInput('leftSignal', false)} className="h-11 w-11">
                  <ArrowBigLeft className="h-5 w-5" />
                </TouchButton>
                <TouchButton label="Xi-nhan phai" onPress={() => handleInput('rightSignal', true)} onRelease={() => handleInput('rightSignal', false)} className="h-11 w-11">
                  <ArrowBigRight className="h-5 w-5" />
                </TouchButton>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <TouchButton label="Rẽ trái" onPress={() => handleInput('left', true)} onRelease={() => handleInput('left', false)}>
                <ChevronLeft className="h-6 w-6" />
              </TouchButton>
              {!isPedestrian && (
                <TouchButton label="Phanh" onPress={() => handleInput('brake', true)} onRelease={() => handleInput('brake', false)} className="border-red-400/70 bg-red-500/20 text-red-100">
                  <OctagonX className="h-6 w-6" />
                </TouchButton>
              )}
              <TouchButton label="Rẽ phải" onPress={() => handleInput('right', true)} onRelease={() => handleInput('right', false)}>
                <ChevronRight className="h-6 w-6" />
              </TouchButton>
              <span />
              <TouchButton label="Nhả tất cả phím" onPress={onReleaseAll} onRelease={() => {}} className="col-span-1 h-10 w-full">
                <X className="h-5 w-5" />
              </TouchButton>
              <span />
            </div>
          </div>
        </>
      )}
    </>
  )
}
