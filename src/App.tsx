import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, CloudRain, Moon, Sun } from 'lucide-react'
import { AgeGate } from './components/AgeGate'
import { GameHud } from './components/GameHud'
import { ReportModal } from './components/ReportModal'
import { ScenarioModal } from './components/ScenarioModal'
import { QuickQuizCard } from './components/QuickQuizCard'
import { SafeSimScene, type ReplayData } from './scene/SafeSimScene'
import { getMap } from './data/maps'
import { LeaderboardModal } from './components/LeaderboardModal'
import { analyzeRound, type PracticeSuggestion } from './services/aiCoach'
import { saveScore } from './services/leaderboard'
import { saveSession } from './services/sessionStats'
import { roleLabels } from './game/content'
const AnalyticsDashboard = lazy(() =>
  import('./components/AnalyticsDashboard').then((m) => ({ default: m.AnalyticsDashboard })),
)
const LiveClassroomModal = lazy(() =>
  import('./components/LiveClassroomModal').then((m) => ({ default: m.LiveClassroomModal })),
)
import { useInputs } from './game/useInputs'
import { playBlindBeep, playCollision, playCorrect, playHorn, playScreech, playWrong, setBlindSpotAlarm, setSiren, spatialPan, spatialVolume, unlockAudio } from './game/sound'
import { isVoiceEnabled, setVoiceEnabled, speak } from './game/voiceCoach'
import type { SimEvent, SimStats, SkidMark } from './game/simulation'
import type { GamePhase, HudState, Mistake, PlayerProfile, RoundStats, ScenarioTrigger, WeatherMode } from './game/types'

const initialHud: HudState = {
  speedKmh: 0,
  light: 'red',
  lightLabel: 'Đang khởi tạo',
  distanceMeters: 0,
  signal: 'none',
  inSchoolZone: false,
  viewMode: 'student',
  playerX: 0,
  playerZ: 26,
  playerHeading: 0,
  ai: [],
}

function clampScore(score: number) {
  return Math.max(0, Math.min(100, score))
}

export default function Game() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null)
  const [phase, setPhase] = useState<GamePhase>('menu')
  const [gameId, setGameId] = useState(0)
  const [activeTrigger, setActiveTrigger] = useState<ScenarioTrigger | null>(null)
  const [quickTrigger, setQuickTrigger] = useState<ScenarioTrigger | null>(null)
  const [hud, setHud] = useState<HudState>(initialHud)
  const [score, setScore] = useState(100)
  const [roundStats, setRoundStats] = useState<RoundStats | null>(null)
  const [showBlindSpots, setShowBlindSpots] = useState(true)
  const [viewMode, setViewMode] = useState<'student' | 'driver'>('student')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [skidMarks, setSkidMarks] = useState<(SkidMark & { id: string })[]>([])
  const [weather, setWeather] = useState<WeatherMode>('sunny')
  const [replay, setReplay] = useState<ReplayData | null>(null)
  const [replayStage, setReplayStage] = useState<'play' | 'frozen' | null>(null)
  const [skipToken, setSkipToken] = useState(0)
  const [examStreak, setExamStreak] = useState(0)
  const [examPassed, setExamPassed] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [voiceEnabled, setVoiceEnabledState] = useState(isVoiceEnabled)
  const [classroomJoin, setClassroomJoin] = useState<{ code: string; name: string } | null>(null)
  const [showClassroom, setShowClassroom] = useState(false)
  const { ref: inputsRef, setInput, releaseAll } = useInputs()

  const scoreRef = useRef(100)
  const mistakesRef = useRef<Mistake[]>([])
  const feedbackTimer = useRef<number | null>(null)
  const startTimeRef = useRef(0)
  const replayStatsRef = useRef<SimStats | null>(null)
  const hudRef = useRef(hud)
  const quickTriggerRef = useRef<ScenarioTrigger | null>(null)
  useEffect(() => {
    hudRef.current = hud
  }, [hud])

  const addScore = useCallback((delta: number) => {
    scoreRef.current = clampScore(scoreRef.current + delta)
    setScore(scoreRef.current)
  }, [])

  const addMistake = useCallback((mistake: Mistake) => {
    mistakesRef.current = [...mistakesRef.current, mistake]
  }, [])

  const addSkidMark = useCallback((mark: SkidMark) => {
    const id = `skid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setSkidMarks((marks) => [...marks.slice(-14), { ...mark, id }])
    window.setTimeout(() => {
      setSkidMarks((marks) => marks.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  const showFeedback = useCallback((message: string) => {
    setFeedback(message)
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current)
    feedbackTimer.current = window.setTimeout(() => setFeedback(null), 2600)
  }, [])

  const startGame = useCallback((nextProfile: PlayerProfile) => {
    const merged: PlayerProfile = classroomJoin
      ? { ...nextProfile, roomCode: classroomJoin.code, roomName: classroomJoin.name }
      : nextProfile
    setProfile(merged)
    setPhase('playing')
    setGameId((id) => id + 1)
    setActiveTrigger(null)
    quickTriggerRef.current = null
    setQuickTrigger(null)
    setRoundStats(null)
    setHud({ ...initialHud, viewMode: 'student' })
    setScore(100)
    scoreRef.current = 100
    mistakesRef.current = []
    setShowBlindSpots(true)
    setViewMode('student')
    setFeedback(null)
    setSkidMarks([])
    setReplay(null)
    setReplayStage(null)
    setSkipToken(0)
    replayStatsRef.current = null
    setWeather(getMap(nextProfile.mapId).defaultWeather)
    setExamStreak(0)
    setExamPassed(false)
    setShowLeaderboard(false)
    setShowAnalytics(false)
    setBlindSpotAlarm(false)
    setSiren(false)
    unlockAudio()
    if (nextProfile.ageGroup === 1) {
      speak('Chào các bạn nhỏ. Hãy đi bộ thật chậm, quan sát đèn tín hiệu và chỉ sang đường khi an toàn.', 'greeting', true)
    }
    startTimeRef.current = Date.now()
  }, [classroomJoin])

  const finishRound = useCallback(
    (stats: SimStats) => {
      const durationSeconds = (Date.now() - startTimeRef.current) / 1000
      setRoundStats({
        score: scoreRef.current,
        durationSeconds,
        distanceMeters: stats.distanceMeters,
        maxSpeedKmh: stats.maxSpeed * 3.6,
        mistakes: mistakesRef.current,
        collisions: stats.collisions,
        redLightViolations: stats.redLightViolations,
        telemetry: stats.telemetry,
      })
      if (profile) {
        saveScore({
          score: scoreRef.current,
          role: profile.role,
          mapId: profile.mapId,
          exam: profile.exam === true,
          name: '',
          date: Date.now(),
        })
        saveSession({
          date: Date.now(),
          score: scoreRef.current,
          role: profile.role,
          mapId: profile.mapId,
          exam: profile.exam === true,
          examPassed,
          mistakes: mistakesRef.current.map((mistake) => mistake.title),
          collisions: stats.collisions,
          redLight: stats.redLightViolations,
          telemetry: stats.telemetry,
          maxSpeedKmh: stats.maxSpeed * 3.6,
          durationSeconds: (Date.now() - startTimeRef.current) / 1000,
        })
        if (profile.roomCode) {
          const payload = {
            id: `stu-${profile.roomCode}-${(profile.roomName ?? 'hs').toLowerCase().replace(/\s+/g, '-')}`,
            name: profile.roomName ?? 'Học sinh',
            role: roleLabels[profile.role],
            score: scoreRef.current,
            examPassed,
          }
          void import('./services/classroom').then((m) => m.sendClassScore(payload))
        }
      }
      setPhase('finished')
      setActiveTrigger(null)
    },
    [examPassed, profile],
  )

  const addAutomaticMistake = useCallback(
    (kind: 'red-light' | 'collision', label: string) => {
      if (profile?.exam) setExamStreak(0)
      if (kind === 'red-light') {
        speak('Cảnh báo! Bạn vừa vượt đèn đỏ. Hãy dừng lại và chờ tín hiệu xanh.', 'red-light')
        addScore(-12)
        addMistake({
          triggerId: `auto-red-light-${Date.now()}`,
          title: 'Vượt đèn đỏ',
          prompt: 'Bạn đã đi qua ngã tư khi tín hiệu không an toàn.',
          selected: 'Tiếp tục di chuyển',
          correct: 'Giảm tốc, quan sát và dừng chờ tín hiệu phù hợp',
          consequence: 'Tăng nguy cơ va chạm tại ngã tư, đặc biệt với xe tải/xe buýt có quãng phanh dài.',
          law: 'Luật TTATGTĐB 2024, Điều 11: phải chấp hành tín hiệu đèn giao thông.',
        })
      } else {
        speak('Cảnh báo va chạm! Giảm tốc độ và giữ khoảng cách an toàn.', 'collision')
        addScore(-25)
        addMistake({
          triggerId: `auto-collision-${Date.now()}`,
          title: label,
          prompt: 'Phương tiện của bạn tiếp xúc/vượt quá gần phương tiện khác.',
          selected: 'Giữ tốc độ và khoảng cách hiện tại',
          correct: 'Giảm tốc, giữ khoảng cách an toàn và quan sát điểm mù',
          consequence: 'Va chạm có thể gây thương tích, hư hỏng phương tiện và ùn tắc giao thông.',
          law: 'Luật TTATGTĐB 2024, Điều 12: phải chấp hành tốc độ và khoảng cách an toàn tối thiểu.',
        })
      }
      showFeedback(kind === 'red-light' ? 'Cảnh báo: vượt tín hiệu không an toàn (-12 điểm)' : `Cảnh báo: ${label} (-25 điểm)`)
    },
    [addMistake, addScore, profile?.exam, showFeedback],
  )

  const handleEvent = useCallback(
    (event: SimEvent) => {
      if (event.type === 'trigger') {
        if (profile?.exam || !profile?.quickQuiz) {
          setActiveTrigger(event.trigger)
          setPhase('question')
          setBlindSpotAlarm(false)
          if (profile?.ageGroup === 1) speak(event.trigger.prompt, `prompt-${event.trigger.id}`, true)
        } else if (!quickTriggerRef.current) {
          quickTriggerRef.current = event.trigger
          setQuickTrigger(event.trigger)
          setBlindSpotAlarm(false)
          speak(event.trigger.prompt, `qprompt-${event.trigger.id}`, true)
        }
      } else if (event.type === 'finish') {
        finishRound(event.stats)
      } else if (event.type === 'red-light') {
        addAutomaticMistake('red-light', 'Vượt đèn đỏ')
        playWrong()
      } else if (event.type === 'collision') {
        quickTriggerRef.current = null
        setQuickTrigger(null)
        addAutomaticMistake('collision', event.label)
        playCollision()
        playScreech()
        addSkidMark(event.mark)
        replayStatsRef.current = event.stats
        setReplay({ history: event.history, final: event.final })
        setReplayStage('play')
        setPhase('replay')
        releaseAll()
        setSiren(false)
      } else if (event.type === 'blind-spot') {
        setBlindSpotAlarm(event.inside)
        if (event.inside) {
          speak(
            profile?.ageGroup === 1
              ? 'Cảnh báo! Bạn đang ở trong điểm mù của xe lớn. Hãy giảm tốc độ và quan sát thêm.'
              : 'Cảnh báo: bạn đang trong điểm mù xe tải/xe buýt — giảm tốc độ ngay.',
            'blind-spot',
          )
        }
      } else if (event.type === 'horn') {
        const h = hudRef.current
        const dx = event.x - h.playerX
        const dz = event.z - h.playerZ
        const fx = Math.sin(h.playerHeading)
        const fz = -Math.cos(h.playerHeading)
        const lateral = dx * -fz + dz * fx
        playHorn({
          volume: 0.04 + spatialVolume(event.distance) * 0.14,
          pan: spatialPan(lateral, event.distance),
        })
      } else if (event.type === 'siren') {
        setSiren(event.inside, spatialVolume(event.distance) * 0.17)
      } else if (event.type === 'ambulance-yield') {
        addScore(15)
        playCorrect()
        showFeedback('Tuyệt vời: bạn đã nhường đường đúng cách cho xe cứu thương (+15 điểm)')
      } else if (event.type === 'ambulance-block') {
        speak('Cảnh báo: xe cứu thương đang ưu tiên — hãy nhường đường ngay!', 'ambulance')
        addScore(-15)
        playWrong()
        addMistake({
          triggerId: `ambulance-block-${Date.now()}`,
          title: 'Cản trở xe cứu thương',
          prompt: 'Xe cứu thương đang phát tín hiệu ưu tiên và bạn không nhường đường.',
          selected: 'Tiếp tục di chuyển trên làn đường',
          correct: 'Giảm tốc, quan sát gương và nép sát lề phải nhường đường',
          consequence: 'Cản trở xe ưu tiên làm chậm thời gian cấp cứu và có thể bị xử phạt.',
          law: 'Luật TTATGTĐB 2024: người tham gia giao thông phải nhường đường cho xe được ưu tiên đang phát tín hiệu ưu tiên.',
        })
        showFeedback('Cảnh báo: cản trở xe cứu thương (-15 điểm)')
      } else if (event.type === 'radar-warn') {
        playBlindBeep()
        speak('Radar cảnh báo: phía trước có xe lớn — kiểm tra điểm mù.', 'radar')
      }
    },
    [addAutomaticMistake, addMistake, addScore, addSkidMark, finishRound, profile?.ageGroup, profile?.exam, profile?.quickQuiz, releaseAll, showFeedback],
  )

  const answerScenario = useCallback(
    (trigger: ScenarioTrigger, optionId: string | null) => {
      const correctOption = trigger.options.find((option) => option.correct)
      const selectedOption = optionId ? trigger.options.find((option) => option.id === optionId) : undefined
      const isCorrect = selectedOption?.correct === true

      if (isCorrect) {
        addScore(5)
        playCorrect()
        showFeedback(`Chính xác: ${correctOption?.consequence ?? ''}`)
        if (correctOption) speak(`Chính xác! ${correctOption.consequence}`, `correct-${trigger.id}`)
      } else {
        addScore(optionId === null ? -10 : -15)
        addMistake({
          triggerId: trigger.id,
          title: trigger.title,
          prompt: trigger.prompt,
          selected: selectedOption?.label ?? 'Hết giờ / bỏ lỡ',
          correct: correctOption?.label ?? 'Không xác định',
          consequence: selectedOption?.consequence ?? 'Bỏ lỡ tình huống khiến bạn không rèn được phản xạ an toàn.',
          law: selectedOption?.law ?? correctOption?.law ?? 'Luật TTATGTĐB 2024.',
        })
        playWrong()
        showFeedback(`Chưa đúng: ${correctOption?.consequence ?? 'Hãy giảm tốc, quan sát và giữ khoảng cách an toàn.'}`)
        if (correctOption) speak(`Chưa đúng. Đáp án đúng là: ${correctOption.label}. ${correctOption.consequence}`, `wrong-${trigger.id}`)
      }

      if (profile?.exam) {
        if (isCorrect) {
          const next = examStreak + 1
          setExamStreak(next)
          if (next >= 5 && !examPassed) {
            setExamPassed(true)
            speak('Chúc mừng! Bạn đã đỗ sát hạch SafeSim 3D với 5 trên 5 tình huống chuẩn xác!', 'exam-pass', true)
            showFeedback('ĐỖ SÁT HẠCH! 5/5 tình huống chuẩn xác — huy hiệu & chứng nhận QR đã mở khóa!')
          } else {
            showFeedback(`Sát hạch: ${next}/5 tình huống đúng — tiếp tục giữ phong độ!`)
          }
        } else {
          setExamStreak(0)
          showFeedback('Sát hạch: mất chuỗi — phải trả lời đúng 5 tình huống liên tiếp!')
        }
      }
    },
    [addMistake, addScore, examPassed, examStreak, profile?.exam, showFeedback],
  )

  const handleAnswer = useCallback(
    (optionId: string | null) => {
      if (!activeTrigger) return
      const trigger = activeTrigger
      setActiveTrigger(null)
      setPhase((current) => (current === 'finished' ? 'finished' : 'playing'))
      answerScenario(trigger, optionId)
    },
    [activeTrigger, answerScenario],
  )

  const answerQuick = useCallback(
    (optionId: string | null) => {
      const trigger = quickTriggerRef.current
      quickTriggerRef.current = null
      setQuickTrigger(null)
      if (trigger) answerScenario(trigger, optionId)
    },
    [answerScenario],
  )

  useEffect(() => {
    if (!quickTrigger) return
    const onKey = (event: KeyboardEvent) => {
      const index = ['Digit1', 'Digit2', 'Digit3'].indexOf(event.code)
      const option = index >= 0 ? quickTrigger.options[index] : undefined
      if (option) answerQuick(option.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [quickTrigger, answerQuick])

  const quitToMenu = useCallback(() => {
    setProfile(null)
    setPhase('menu')
    setClassroomJoin(null)
    void import('./services/classroom').then((m) => m.leaveClassroom())
    setActiveTrigger(null)
    quickTriggerRef.current = null
    setQuickTrigger(null)
    setRoundStats(null)
    setFeedback(null)
    setSkidMarks([])
    setReplay(null)
    setReplayStage(null)
    replayStatsRef.current = null
    setBlindSpotAlarm(false)
    setSiren(false)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])

  const toggleVoice = useCallback(() => {
    setVoiceEnabledState((value) => {
      const next = !value
      setVoiceEnabled(next)
      return next
    })
  }, [])

  const handleJoinClassroom = useCallback(async (code: string, name: string) => {
    const trimmedName = name.trim()
    if (trimmedName.length < 2) return false
    const { joinClassroom } = await import('./services/classroom')
    const result = await joinClassroom(code, trimmedName)
    if (result === 'ok') setClassroomJoin({ code: code.trim().toUpperCase(), name: trimmedName })
    return result
  }, [])

  const handleLeaveClassroom = useCallback(() => {
    setClassroomJoin(null)
    void import('./services/classroom').then((m) => m.leaveClassroom())
  }, [])

  const restart = useCallback(() => {
    if (profile) startGame(profile)
    else quitToMenu()
  }, [profile, quitToMenu, startGame])

  const canTogglePov = profile !== null && profile.ageGroup !== 1
  const paused = phase === 'question' || phase === 'finished' || phase === 'replay'
  const replayActive = phase === 'replay'

  const cycleWeather = useCallback(() => {
    setWeather((current) => {
      const next = current === 'sunny' ? 'rain' : current === 'rain' ? 'night' : 'sunny'
      if (next === 'rain') speak('Trời đang mưa lớn, mặt đường trơn — quãng đường phanh tăng mạnh, hãy giảm tốc độ và giữ khoảng cách.', 'weather-rain')
      return next
    })
  }, [])

  const weatherMeta = {
    sunny: { label: 'Ban ngày', Icon: Sun },
    rain: { label: 'Mưa lớn', Icon: CloudRain },
    night: { label: 'Ban đêm', Icon: Moon },
  } as const

  const showReport = useCallback(() => {
    const stats = replayStatsRef.current
    if (stats) finishRound(stats)
  }, [finishRound])

  const coach = useMemo(
    () => (roundStats && profile ? analyzeRound(roundStats, profile, weather) : undefined),
    [roundStats, profile, weather],
  )

  const handlePractice = useCallback(
    (suggestion: PracticeSuggestion) => {
      if (!profile) return
      startGame({ ...profile, mapId: suggestion.mapId })
      if (suggestion.weather) setWeather(suggestion.weather)
    },
    [profile, startGame],
  )

  if (!profile || phase === 'menu') {
    return (
      <>
        <AgeGate
          onStart={startGame}
          onShowLeaderboard={() => setShowLeaderboard(true)}
          onShowAnalytics={() => setShowAnalytics(true)}
          onCreateClassroom={() => setShowClassroom(true)}
          onJoinClassroom={handleJoinClassroom}
          onLeaveClassroom={handleLeaveClassroom}
        />
        {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
        {showClassroom && (
          <Suspense fallback={null}>
            <LiveClassroomModal onClose={() => setShowClassroom(false)} />
          </Suspense>
        )}
        {showAnalytics && (
          <Suspense fallback={null}>
            <AnalyticsDashboard onClose={() => setShowAnalytics(false)} />
          </Suspense>
        )}
      </>
    )
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <SafeSimScene
        key={gameId}
        profile={profile}
        inputsRef={inputsRef}
        skidMarks={skidMarks}
        paused={paused}
        showBlindSpots={showBlindSpots}
        viewMode={viewMode}
        weather={weather}
        replay={replay}
        replayStage={replayStage}
        skipToken={skipToken}
        onReplayFrozen={() => setReplayStage('frozen')}
        onEvent={handleEvent}
        onHud={setHud}
      />

      <GameHud
        hud={{ ...hud, viewMode }}
        onInput={setInput}
        onReleaseAll={releaseAll}
        score={score}
        showBlindSpots={showBlindSpots}
        canTogglePov={canTogglePov}
        weather={weather}
        replayActive={replayActive}
        onToggleBlindSpots={() => setShowBlindSpots((value) => !value)}
        onTogglePov={() => setViewMode((value) => (value === 'student' ? 'driver' : 'student'))}
        onCycleWeather={cycleWeather}
        voiceEnabled={voiceEnabled}
        onToggleVoice={toggleVoice}
        onRestart={restart}
        onQuit={quitToMenu}
      />

      {replayActive && (
        <div className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-red-400/50 bg-slate-950/90 px-5 py-3 shadow-2xl backdrop-blur">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
            </span>
            <div className="text-sm font-bold text-red-100">
              {replayStage === 'frozen' ? 'Đóng băng va chạm — kéo để xoay camera 360°' : 'Phát lại va chạm — tốc độ 0.25x'}
            </div>
            {replayStage === 'play' ? (
              <button
                type="button"
                onClick={() => setSkipToken((value) => value + 1)}
                className="rounded-xl border border-slate-600 bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                Bỏ qua
              </button>
            ) : (
              <button
                type="button"
                onClick={showReport}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-1.5 text-xs font-black text-emerald-950 hover:bg-emerald-300"
              >
                Xem Báo Cáo <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {(() => {
            const Meta = weatherMeta[weather].Icon
            return (
              <div className="hidden items-center gap-2 rounded-full border border-slate-700/70 bg-slate-950/70 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur">
                <Meta className="h-3.5 w-3.5" />
                {weatherMeta[weather].label} — replay không ảnh hưởng điểm số
              </div>
            )
          })()}
        </div>
      )}

      {feedback && phase === 'playing' && (
        <div className="absolute left-1/2 top-24 z-20 w-[min(92vw,42rem)] -translate-x-1/2 rounded-2xl border border-slate-600 bg-slate-950/90 px-4 py-3 text-center text-sm font-medium text-slate-100 shadow-2xl backdrop-blur">
          {feedback}
        </div>
      )}

      {phase === 'question' && activeTrigger && <ScenarioModal trigger={activeTrigger} onAnswer={handleAnswer} />}
      {phase === 'playing' && quickTrigger && <QuickQuizCard trigger={quickTrigger} onAnswer={answerQuick} />}
      {phase === 'finished' && roundStats && profile && (
        <ReportModal
          stats={roundStats}
          profile={profile}
          coach={coach}
          examPassed={examPassed}
          examStreak={examStreak}
          onPractice={handlePractice}
          onOpenAnalytics={() => setShowAnalytics(true)}
          onRestart={restart}
          onQuit={quitToMenu}
        />
      )}
      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
      {showAnalytics && (
        <Suspense fallback={null}>
          <AnalyticsDashboard onClose={() => setShowAnalytics(false)} />
        </Suspense>
      )}
    </div>
  )
}
