import { useMemo, useState } from 'react'
import { Medal, Share2, Trash2, Trophy, X } from 'lucide-react'
import { MAP_LIST } from '../data/maps'
import { roleLabels } from '../game/content'
import { clearScores, loadScores, type ScoreEntry } from '../services/leaderboard'
import type { MapId } from '../game/types'

interface LeaderboardModalProps {
  onClose: () => void
}

const rankMedals = ['🥇', '🥈', '🥉']

export function LeaderboardModal({ onClose }: LeaderboardModalProps) {
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores())
  const [shared, setShared] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const best = useMemo(() => scores[0], [scores])

  const shareText = best
    ? `🏆 SafeSim 3D — ${roleLabels[best.role]} • ${MAP_LIST.find((m) => m.id === best.mapId)?.title ?? best.mapId} • ${best.score}đ${best.exam ? ' • ĐỖ SÁT HẠCH' : ''}`
    : '🏆 SafeSim 3D — mô phỏng an toàn giao thông Việt Nam'

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SafeSim 3D', text: shareText })
        return
      } catch {
        /* user cancelled */
      }
    }
    try {
      await navigator.clipboard.writeText(shareText)
      setShared(true)
      window.setTimeout(() => setShared(false), 2000)
    } catch {
      /* clipboard unavailable */
    }
  }

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    clearScores()
    setScores([])
    setConfirmClear(false)
  }

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-700 bg-slate-950/95 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
              <Trophy className="h-4 w-4" /> Bảng xếp hạng học đường
            </div>
            <h2 className="mt-2 text-2xl font-black">Top điểm an toàn SafeSim 3D</h2>
            <p className="mt-1 text-sm text-slate-400">Lưu trên thiết bị — thách đấu bạn bè cùng trường nào!</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={handleShare}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-sky-300/40 bg-sky-500/15 px-4 py-3 text-sm font-bold text-sky-200 transition hover:bg-sky-500/25"
          >
            <Share2 className="h-4 w-4" /> {shared ? 'Đã sao chép!' : 'Chia sẻ thành tích'}
          </button>
          {scores.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                confirmClear
                  ? 'border-rose-300/60 bg-rose-500/25 text-rose-100'
                  : 'border-slate-600 bg-slate-900/70 text-slate-300 hover:border-rose-300/40 hover:text-rose-200'
              }`}
            >
              <Trash2 className="h-4 w-4" /> {confirmClear ? 'Xác nhận xóa?' : 'Xóa lịch sử'}
            </button>
          )}
        </div>

        {scores.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center text-sm text-slate-400">
            <Medal className="mx-auto mb-2 h-8 w-8 text-slate-600" />
            Chưa có điểm nào — hoàn thành một chặng mô phỏng kèm tên người chơi để ghi danh bảng vàng!
          </div>
        ) : (
          <div className="mt-5 grid gap-2">
            {scores.slice(0, 10).map((entry, index) => (
              <div
                key={`${entry.date}-${index}`}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                  index === 0 ? 'border-amber-300/40 bg-amber-400/10' : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <span className="w-8 text-center text-lg font-black">{index < 3 ? rankMedals[index] : index + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-bold text-white">{entry.name}</span>
                    {entry.exam && <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">ĐỖ SÁT HẠCH</span>}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {roleLabels[entry.role]} • {MAP_LIST.find((m) => m.id === (entry.mapId as MapId))?.title ?? entry.mapId} •{' '}
                    {new Date(entry.date).toLocaleDateString('vi-VN')}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`block text-xl font-black ${index === 0 ? 'text-amber-300' : 'text-slate-200'}`}>{entry.score}đ</span>
                  {typeof entry.timeSeconds === 'number' && entry.timeSeconds > 0 && (
                    <span className="text-[11px] font-semibold text-slate-400">{Math.round(entry.timeSeconds)}s</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
