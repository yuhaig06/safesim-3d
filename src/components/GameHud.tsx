import { useEffect, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowBigLeft, ArrowBigRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CloudRain, Eye, Gauge, Hand, Home, Moon, OctagonX, RotateCcw, Sun, Video, X } from 'lucide-react'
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
  examMode: boolean
  onToggleBlindSpots: () => void
  onTogglePov: () => void
  onCycleWeather: () => void
  onRestart: () => void
  onQuit: () => void
  onFinish?: () => void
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

const activeTones = {
  sky: 'border-sky-300/50 bg-sky-500/25 text-sky-100',
  red: 'border-red-300/50 bg-red-500/25 text-red-100',
  emerald: 'border-emerald-300/50 bg-emerald-500/25 text-emerald-100',
}

function HudIconButton({ title, onClick, active = false, tone = 'sky', children }: { title: string; onClick: () => void; active?: boolean; tone?: keyof typeof activeTones; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 sm:h-10 sm:w-10 ${
        active ? activeTones[tone] : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}

export function GameHud({ hud, onInput, onReleaseAll, score, showBlindSpots, canTogglePov, weather, replayActive, isPedestrian, examMode, onToggleBlindSpots, onTogglePov, onCycleWeather, onRestart, onQuit, onFinish }: GameHudProps) {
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
      <div className="safe-area-x safe-area-y pointer-events-none absolute inset-x-0 top-0 z-20 p-3 sm:p-4">
        <div className="pointer-events-auto mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl border border-white/15 bg-slate-950/75 px-3 py-2.5 shadow-2xl backdrop-blur-xl sm:px-4">
          <div className="flex items-center gap-3">
            <div className="leading-none">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-sky-300">
                <Gauge className="h-3.5 w-3.5" />
                SafeSim 3D
                {examMode && (
                  <span className="rounded-full bg-amber-400/20 px-1.5 py-px text-[9px] font-bold text-amber-200 ring-1 ring-amber-300/40">THI SÁT HẠCH</span>
                )}
              </div>
              <div className="mt-1.5 flex items-end gap-2.5">
                <span className="text-xl font-black leading-none text-white sm:text-2xl">
                  {Math.round(hud.speedKmh)}
                  <span className="ml-1 text-[10px] font-semibold text-slate-400">km/h</span>
                </span>
                <span className="hidden text-[11px] font-semibold text-slate-400 md:inline">{Math.round(hud.distanceMeters)} m</span>
                <span title={hud.lightLabel} className={`rounded-lg px-2 py-1 text-[10px] font-black ring-1 ${lightStyles[hud.light]}`}>
                  {hud.light === 'green' ? 'XANH' : hud.light === 'yellow' ? 'VÀNG' : 'ĐỎ'}
                </span>
              </div>
            </div>
          </div>

          <div className="hidden h-9 w-px bg-white/10 sm:block" />

          <div className="flex items-center gap-2">
            <div className="leading-none">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Điểm AT</div>
              <div className={`mt-0.5 text-lg font-black leading-none ${score >= 70 ? 'text-emerald-300' : score >= 40 ? 'text-amber-300' : 'text-red-300'}`}>{score}</div>
            </div>
            <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-800 sm:w-24">
              <div
                className={`h-full rounded-full transition-all duration-300 ${score >= 70 ? 'bg-emerald-400' : score >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                style={{ width: `${scorePercent}%` }}
              />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            {canTogglePov && (
              <HudIconButton title={hud.viewMode === 'driver' ? 'Góc tài xế' : 'Góc học sinh'} onClick={onTogglePov} active={hud.viewMode === 'driver'}>
                <Video className="h-4 w-4" />
              </HudIconButton>
            )}
            <HudIconButton title={`Thời tiết: ${weatherMeta[weather].label}`} onClick={onCycleWeather}>
              <Meta className={`h-4 w-4 ${weatherMeta[weather].iconClass}`} />
            </HudIconButton>
            <HudIconButton title={`Vùng mù ${showBlindSpots ? 'BẬT' : 'TẮT'}`} onClick={onToggleBlindSpots} active={showBlindSpots} tone="red">
              <Eye className="h-4 w-4" />
            </HudIconButton>
            <HudIconButton title={`Touch ${forceTouch ? 'ON' : 'OFF'}`} onClick={() => setForceTouch((value) => !value)} active={forceTouch} tone="emerald">
              <Hand className="h-4 w-4" />
            </HudIconButton>
            {onFinish && (
              <button
                type="button"
                title="Kết thúc sớm"
                onClick={onFinish}
                className="flex h-9 items-center justify-center rounded-xl border border-rose-300/50 bg-rose-500/20 px-3 text-xs font-bold text-rose-200 transition active:scale-95 sm:h-10 hover:bg-rose-500/30"
              >
                Kết thúc
              </button>
            )}
            <HudIconButton title="Chơi lại" onClick={onRestart}>
              <RotateCcw className="h-4 w-4" />
            </HudIconButton>
            <HudIconButton title="Về menu" onClick={onQuit}>
              <Home className="h-4 w-4" />
            </HudIconButton>
          </div>
        </div>

        {(hud.signal !== 'none' || hud.inSchoolZone) && (
          <div className="pointer-events-none mt-2 flex justify-center gap-2">
            {hud.signal !== 'none' && <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/30 backdrop-blur">Xi-nhan {hud.signal === 'left' ? 'TRÁI' : 'PHẢI'}</span>}
            {hud.inSchoolZone && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-300/30 backdrop-blur">
                <AlertTriangle className="h-3.5 w-3.5" /> Khu vực trường học
              </span>
            )}
          </div>
        )}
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

      <div className="absolute right-3 top-[7rem] z-20 sm:right-4 sm:top-[5.5rem]">
        <MiniMap hud={hud} size={112} />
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
