import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { motion } from 'framer-motion'
import { Copy, GraduationCap, QrCode, Users, X } from 'lucide-react'
import { classroomUrl, closeClassroom, createClassroom, subscribeClassroom, type ClassScore } from '../services/classroom'
import { roleLabels } from '../game/content'
import type { Role } from '../game/types'

interface LiveClassroomModalProps {
  onClose: () => void
}

export function LiveClassroomModal({ onClose }: LiveClassroomModalProps) {
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scores, setScores] = useState<ClassScore[]>([])
  const [copied, setCopied] = useState(false)
  const [qrUrl, setQrUrl] = useState('')

  useEffect(() => {
    let cancelled = false
    void createClassroom().then((result) => {
      if (cancelled) return
      if (result.error || !result.code) {
        setError('Không tạo được phòng — kiểm tra kết nối mạng rồi thử lại.')
        return
      }
      setCode(result.code)
    })
    const unsubscribe = subscribeClassroom(setScores)
    return () => {
      cancelled = true
      unsubscribe()
      closeClassroom()
    }
  }, [])

  const joinUrl = useMemo(() => (code ? classroomUrl(code) : ''), [code])

  useEffect(() => {
    if (!joinUrl) return
    let cancelled = false
    QRCode.toDataURL(joinUrl, { width: 320, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrUrl(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [joinUrl])

  const avgScore = scores.length ? Math.round(scores.reduce((sum, entry) => sum + entry.score, 0) / scores.length) : 0
  const passed = scores.filter((entry) => entry.examPassed).length

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#EADFD9] bg-[#FAF7F5] text-[#2B1219] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EADFD9] bg-[#F3EAE6] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4A1525] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">Phòng thi Lớp học Trực tuyến</h2>
              <p className="text-[11px] text-[#7D5A63]">Học sinh quét QR để vào cùng kịch bản — điểm tự động đổ về đây theo thời gian thực</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFE6E2] text-[#4A1525] transition hover:bg-[#E2D3CD]"
            aria-label="Đóng phòng lớp"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-6 md:grid-cols-2">
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#E5D6D0] bg-white p-5">
            {error ? (
              <p className="py-10 text-center text-sm text-red-700">{error}</p>
            ) : code ? (
              <>
                {qrUrl && <img src={qrUrl} alt="QR vào phòng lớp" className="h-44 w-44 rounded-xl border border-[#EADFD9]" />}
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-[#4A1525] px-4 py-2 font-mono text-xl font-black tracking-[0.3em] text-white">{code}</span>
                </div>
                <p className="flex items-center gap-1.5 text-[11px] text-[#8E6D76]">
                  <QrCode className="h-3.5 w-3.5" /> Quét mã hoặc nhập mã phòng trên điện thoại
                </p>
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="flex items-center gap-1.5 rounded-full bg-[#EFE6E2] px-4 py-2 text-xs font-bold text-[#4A1525] transition hover:bg-[#E2D3CD]"
                >
                  <Copy className="h-3.5 w-3.5" /> {copied ? 'Đã sao chép!' : 'Sao chép link lớp'}
                </button>
              </>
            ) : (
              <p className="py-10 text-sm text-[#8E6D76]">Đang tạo phòng…</p>
            )}
          </div>

          <div className="flex flex-col rounded-2xl border border-[#E5D6D0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-extrabold">
                <Users className="h-4 w-4 text-[#4A1525]" /> Kết quả thời gian thực
              </h3>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                {scores.length} học sinh
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#FAF7F5] px-3 py-2 text-center">
                <div className="text-xl font-black">{avgScore || '—'}</div>
                <div className="text-[10px] text-[#8E6D76]">Điểm TB lớp</div>
              </div>
              <div className="rounded-xl bg-[#FAF7F5] px-3 py-2 text-center">
                <div className="text-xl font-black text-emerald-700">{passed}</div>
                <div className="text-[10px] text-[#8E6D76]">Đỗ sát hạch</div>
              </div>
            </div>
            <div className="mt-3 max-h-64 flex-1 space-y-2 overflow-y-auto pr-1">
              {scores.length === 0 && (
                <div className="flex h-32 items-center justify-center rounded-xl bg-[#FAF7F5] text-xs text-[#8E6D76]">
                  Chưa có kết quả — chờ học sinh hoàn thành lượt mô phỏng…
                </div>
              )}
              {scores.map((entry, index) => (
                <div key={entry.id} className="flex items-center justify-between rounded-xl bg-[#FAF7F5] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${
                      index === 0 ? 'bg-amber-300 text-amber-950' : index === 1 ? 'bg-slate-300 text-slate-800' : index === 2 ? 'bg-orange-300 text-orange-950' : 'bg-[#EFE6E2] text-[#5C3A43]'
                    }`}>
                      {index + 1}
                    </span>
                    <div>
                      <div className="font-bold">{entry.name || 'Học sinh'}</div>
                      <div className="text-[10px] text-[#8E6D76]">
                        {roleLabels[entry.role as Role] ?? entry.role}
                        {entry.examPassed && <span className="ml-1 font-bold text-emerald-700">• ĐỖ SÁT HẠCH</span>}
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-black text-[#4A1525]">{entry.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[#EADFD9] bg-[#F3EAE6] px-6 py-3 text-center text-[11px] text-[#8E6D76]">
          Peer-to-peer WebRTC — không cần server, dữ liệu chỉ truyền trực tiếp giữa các thiết bị trong phòng.
        </div>
      </motion.div>
    </div>
  )
}
