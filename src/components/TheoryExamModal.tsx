import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Clock3, GraduationCap, RotateCcw, ShieldAlert, X, XCircle } from 'lucide-react'
import { theoryQuestions, type TheoryQuestion } from '../data/theoryQuestions'

interface TheoryExamModalProps {
  onClose: () => void
}

type Mode = 'select' | 'exam' | 'review' | 'result'

const EXAM_COUNT = 25
const EXAM_SECONDS = 19 * 60
const PASS_SCORE = 21

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function formatTime(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function TheoryExamModal({ onClose }: TheoryExamModalProps) {
  const [mode, setMode] = useState<Mode>('select')
  const [examQuestions, setExamQuestions] = useState<TheoryQuestion[]>([])
  const [examIndex, setExamIndex] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [timeLeft, setTimeLeft] = useState(EXAM_SECONDS)

  const [reviewIndex, setReviewIndex] = useState(0)
  const [reviewAnswers, setReviewAnswers] = useState<(number | null)[]>(() => theoryQuestions.map(() => null))

  const currentExamQuestion = examQuestions[examIndex]
  const currentReviewQuestion = theoryQuestions[reviewIndex]

  const examResults = useMemo(() => {
    return examQuestions.map((question, i) => ({
      question,
      picked: answers[i] ?? null,
      correct: answers[i] === question.answer,
    }))
  }, [examQuestions, answers])

  const score = useMemo(() => examResults.filter((r) => r.correct).length, [examResults])
  const criticalFails = useMemo(() => examResults.filter((r) => r.question.critical && !r.correct), [examResults])
  const passed = examResults.length > 0 && score >= PASS_SCORE && criticalFails.length === 0

  const reviewCorrect = useMemo(
    () => reviewAnswers.reduce<number>((acc, a, i) => acc + (a === theoryQuestions[i].answer ? 1 : 0), 0),
    [reviewAnswers],
  )
  const reviewAnswered = reviewAnswers.filter((a) => a !== null).length

  // Đồng hồ đếm ngược cho chế độ thi thử
  useEffect(() => {
    if (mode !== 'exam') return
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          setMode('result')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [mode])

  const startExam = () => {
    const picked = shuffle(theoryQuestions).slice(0, EXAM_COUNT)
    setExamQuestions(picked)
    setExamIndex(0)
    setAnswers(picked.map(() => null))
    setTimeLeft(EXAM_SECONDS)
    setMode('exam')
  }

  const startReview = () => {
    setReviewIndex(0)
    setReviewAnswers(theoryQuestions.map(() => null))
    setMode('review')
  }

  const submitExam = () => setMode('result')

  const answerExam = (optionIndex: number) => {
    setAnswers((prev) => {
      const next = [...prev]
      next[examIndex] = optionIndex
      return next
    })
  }

  const answerReview = (optionIndex: number) => {
    setReviewAnswers((prev) => {
      const next = [...prev]
      next[reviewIndex] = optionIndex
      return next
    })
  }

  const examOptionClass = (optionIndex: number) => {
    const picked = answers[examIndex]
    if (picked === null) return 'border-slate-600 bg-slate-900/70 hover:border-sky-300/60 hover:bg-sky-400/10'
    if (picked === optionIndex) return 'border-sky-300 bg-sky-400/15 ring-1 ring-sky-300/50'
    return 'border-slate-700 bg-slate-900/50 opacity-60'
  }

  const gridCellClass = (i: number) => {
    const answered = answers[i] !== null
    if (i === examIndex) return 'border-violet-300 bg-violet-400/20 text-white ring-2 ring-violet-300'
    if (answered) return 'border-emerald-300/50 bg-emerald-400/15 text-emerald-200'
    return 'border-rose-300/40 bg-rose-500/10 text-rose-200'
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm md:p-6">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-sky-300/30 bg-slate-950/95 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-400/15 text-violet-300 ring-1 ring-violet-300/30">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-white">Thi Lý Thuyết ATGT</h2>
              <p className="text-[11px] text-slate-400">
                {mode === 'select' && `Ngân hàng ${theoryQuestions.length} câu hỏi sát hạch CSGT`}
                {mode === 'exam' && `Đề thi thử — Câu ${examIndex + 1}/${examQuestions.length}`}
                {mode === 'review' && `Ôn tập — Câu ${reviewIndex + 1}/${theoryQuestions.length}`}
                {mode === 'result' && 'Kết quả bài thi'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {mode === 'exam' && (
              <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-bold ring-1 ${
                timeLeft <= 120
                  ? 'bg-rose-500/15 text-rose-200 ring-rose-300/40'
                  : 'bg-sky-400/10 text-sky-200 ring-sky-300/30'
              }`}>
                <Clock3 className="h-4 w-4" /> {formatTime(timeLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Nội dung */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {mode === 'select' && (
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-violet-300/25 bg-violet-400/5 p-4 text-sm leading-6 text-slate-300">
                <BookOpen className="mb-2 h-5 w-5 text-violet-300" />
                Ôn luyện lý thuyết giao thông đường bộ chuẩn sát hạch: quy tắc giao thông, biển báo QCVN41,
                tình huống sa hình, đạo đức người lái và các điểm liệt vi phạm nghiêm trọng.
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <button
                  type="button"
                  onClick={startExam}
                  className="group flex flex-col rounded-2xl border border-sky-300/40 bg-sky-500/10 p-5 text-left transition hover:border-sky-300 hover:bg-sky-500/20"
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-sky-200">
                    <GraduationCap className="h-5 w-5" /> Thi Thử Đề Chuẩn
                  </span>
                  <span className="mt-2 text-xs leading-5 text-slate-400">
                    Rút ngẫu nhiên {EXAM_COUNT} câu trong ngân hàng • thời gian {Math.floor(EXAM_SECONDS / 60)} phút •
                    Đạt khi ≥ {PASS_SCORE}/{EXAM_COUNT} điểm và không sai câu điểm liệt.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={startReview}
                  className="group flex flex-col rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-5 text-left transition hover:border-emerald-300 hover:bg-emerald-500/20"
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-emerald-200">
                    <BookOpen className="h-5 w-5" /> Ôn Tập Bộ Đề
                  </span>
                  <span className="mt-2 text-xs leading-5 text-slate-400">
                    Đi tuần tự toàn bộ {theoryQuestions.length} câu hỏi • xem giải thích và điều luật ngay sau khi chọn.
                  </span>
                </button>
              </div>
              <div className="rounded-2xl border border-amber-300/25 bg-amber-400/5 p-4 text-xs leading-5 text-amber-100/90">
                <ShieldAlert className="mb-1 h-4 w-4 text-amber-300" />
                Lưu ý: sai bất kỳ câu hỏi "Điểm liệt" nào trong bài thi thử → TRƯỢT ngay, bất kể tổng điểm.
              </div>
            </div>
          )}

          {mode === 'exam' && currentExamQuestion && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-300">{currentExamQuestion.category}</span>
                {currentExamQuestion.critical && (
                  <span className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-300 ring-1 ring-rose-300/40">
                    Câu điểm liệt
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold leading-7 text-white">{currentExamQuestion.question}</h3>
              <div className="grid gap-2">
                {currentExamQuestion.options.map((option, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => answerExam(i)}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${examOptionClass(i)}`}
                  >
                    <span className="mr-2 font-bold text-slate-500">{String.fromCharCode(65 + i)}.</span>
                    {option}
                  </button>
                ))}
              </div>
              {/* Lưới chuyển câu */}
              <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                {examQuestions.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setExamIndex(i)}
                    className={`flex h-8 items-center justify-center rounded-lg border text-xs font-bold transition ${gridCellClass(i)}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={examIndex === 0}
                  onClick={() => setExamIndex((i) => Math.max(0, i - 1))}
                  className="flex items-center gap-1 rounded-xl border border-slate-600 px-4 py-2 text-sm font-bold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Câu trước
                </button>
                <div className="text-xs text-slate-400">
                  Đã trả lời {answers.filter((a) => a !== null).length}/{examQuestions.length}
                </div>
                {examIndex < examQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setExamIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
                    className="flex items-center gap-1 rounded-xl bg-sky-400 px-5 py-2 text-sm font-black text-sky-950 transition hover:bg-sky-300"
                  >
                    Câu tiếp <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={submitExam}
                    className="rounded-xl bg-emerald-400 px-5 py-2 text-sm font-black text-emerald-950 transition hover:bg-emerald-300"
                  >
                    Nộp bài
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === 'review' && currentReviewQuestion && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-300">{currentReviewQuestion.category}</span>
                {currentReviewQuestion.critical && (
                  <span className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-300 ring-1 ring-rose-300/40">
                    Câu điểm liệt
                  </span>
                )}
                <span className="rounded-full bg-violet-400/10 px-3 py-1 text-violet-300 ring-1 ring-violet-300/30">
                  {reviewIndex + 1}/{theoryQuestions.length}
                </span>
              </div>
              <h3 className="text-lg font-bold leading-7 text-white">{currentReviewQuestion.question}</h3>
              <div className="grid gap-2">
                {currentReviewQuestion.options.map((option, i) => {
                  const picked = reviewAnswers[reviewIndex]
                  const isPicked = picked === i
                  const isCorrect = currentReviewQuestion.answer === i
                  let cls = 'border-slate-600 bg-slate-900/70 hover:border-sky-300/60 hover:bg-sky-400/10'
                  if (picked !== null) {
                    if (isCorrect) cls = 'border-emerald-300 bg-emerald-400/15 ring-1 ring-emerald-300/50'
                    else if (isPicked) cls = 'border-rose-300 bg-rose-500/15 ring-1 ring-rose-300/50'
                    else cls = 'border-slate-700 bg-slate-900/50 opacity-60'
                  }
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => answerReview(i)}
                      className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${cls}`}
                    >
                      <span className="font-bold text-slate-500">{String.fromCharCode(65 + i)}.</span>
                      <span>{option}</span>
                      {picked !== null && isCorrect && <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-300" />}
                      {picked !== null && isPicked && !isCorrect && <XCircle className="ml-auto h-4 w-4 shrink-0 text-rose-300" />}
                    </button>
                  )
                })}
              </div>
              {reviewAnswers[reviewIndex] !== null && (
                <div className="rounded-2xl border border-sky-300/25 bg-sky-400/5 p-4 text-sm leading-6 text-slate-200">
                  <div className="font-bold text-sky-200">Giải thích</div>
                  <p className="mt-1">{currentReviewQuestion.explain}</p>
                  {currentReviewQuestion.law && (
                    <p className="mt-2 text-xs font-semibold text-amber-200/90">{currentReviewQuestion.law}</p>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={reviewIndex === 0}
                  onClick={() => setReviewIndex((i) => Math.max(0, i - 1))}
                  className="flex items-center gap-1 rounded-xl border border-slate-600 px-4 py-2 text-sm font-bold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Câu trước
                </button>
                <div className="text-xs text-slate-400">
                  Đã trả lời {reviewAnswered}/{theoryQuestions.length} • đúng {reviewCorrect}
                </div>
                {reviewIndex < theoryQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setReviewIndex((i) => Math.min(theoryQuestions.length - 1, i + 1))}
                    className="flex items-center gap-1 rounded-xl bg-sky-400 px-5 py-2 text-sm font-black text-sky-950 transition hover:bg-sky-300"
                  >
                    Câu tiếp <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-400/10 px-4 py-2 text-sm font-bold text-emerald-200">
                    <CheckCircle2 className="h-4 w-4" /> Hoàn thành bộ đề
                  </div>
                )}
              </div>
            </div>
          )}

          {mode === 'result' && (
            <div className="flex flex-col gap-4">
              <div className={`rounded-3xl border p-6 text-center ${passed ? 'border-emerald-300/40 bg-emerald-400/10' : 'border-rose-300/40 bg-rose-500/10'}`}>
                <div className={`text-4xl font-black ${passed ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {score}/{examQuestions.length}
                </div>
                <div className="mt-1 text-sm font-bold text-slate-200">
                  {passed ? '🎉 ĐẠT — Chúc mừng bạn đã vượt qua bài thi thử!' : 'TRƯỢT — Hãy ôn tập lại và thử lần nữa.'}
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Đạt yêu cầu: ≥ {PASS_SCORE}/{examQuestions.length} điểm và không sai câu điểm liệt
                </div>
              </div>

              {criticalFails.length > 0 && (
                <div className="rounded-2xl border border-rose-300/40 bg-rose-500/10 p-4">
                  <div className="flex items-center gap-2 font-bold text-rose-200">
                    <ShieldAlert className="h-5 w-5" /> Sai {criticalFails.length} câu điểm liệt — TRƯỢT ngay
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs leading-5 text-rose-100/90">
                    {criticalFails.map((r, i) => (
                      <li key={i}>• {r.question.question}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
                <div className="mb-2 text-sm font-bold text-slate-200">Chi tiết từng câu</div>
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {examResults.map((r, i) => (
                    <div key={i} className={`rounded-xl border px-3 py-2 text-xs leading-5 ${r.correct ? 'border-emerald-300/25 bg-emerald-400/5 text-slate-300' : 'border-rose-300/30 bg-rose-500/10 text-slate-300'}`}>
                      <div className="flex items-start gap-2">
                        {r.correct ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                        )}
                        <div>
                          <span className="font-semibold">Câu {i + 1}.</span> {r.question.question}
                          {!r.correct && (
                            <div className="mt-1 text-rose-200/90">
                              Đáp án đúng: {String.fromCharCode(65 + r.question.answer)}. {r.question.options[r.question.answer]}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startExam}
                  className="flex items-center gap-2 rounded-2xl bg-sky-400 px-6 py-2.5 text-sm font-black text-sky-950 transition hover:bg-sky-300"
                >
                  <RotateCcw className="h-4 w-4" /> Thi lại
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl border border-slate-600 px-6 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-slate-800"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
