import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'

/**
 * Hình minh họa biển báo QCVN 41:2024 và sơ đồ sa hình (SVG đơn giản hóa)
 * cho ngân hàng câu hỏi lý thuyết. Key được gán qua `illustration` trong theoryQuestions.ts.
 */

interface IllustrationProps {
  name?: string
  className?: string
}

const INK = '#0f172a'
const RED = '#dc2626'
const BLUE = '#1d4ed8'
const YELLOW = '#facc15'

function Svg({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className ?? 'h-24 w-24'} role="img" aria-hidden="true">
      {children}
    </svg>
  )
}

/** Khung biển tròn cấm: viền đỏ, nền trắng */
function ProhibitSign({ children }: { children?: ReactNode }) {
  return (
    <>
      <circle cx="48" cy="48" r="42" fill="#ffffff" stroke={RED} strokeWidth="9" />
      {children}
    </>
  )
}

/** Khung biển tam giác cảnh báo: viền đỏ, nền vàng */
function WarnSign({ children }: { children?: ReactNode }) {
  return (
    <>
      <polygon points="48,8 88,82 8,82" fill={YELLOW} stroke={RED} strokeWidth="6" strokeLinejoin="round" />
      {children}
    </>
  )
}

/** Khung biển vuông xanh chỉ dẫn */
function BlueSign({ children }: { children?: ReactNode }) {
  return (
    <>
      <rect x="10" y="10" width="76" height="76" rx="10" fill={BLUE} />
      {children}
    </>
  )
}

const CarGlyph = ({ fill = INK }: { fill?: string }) => (
  <g fill={fill}>
    <rect x="24" y="38" width="48" height="20" rx="6" />
    <rect x="32" y="30" width="30" height="12" rx="4" fill={fill === INK ? '#94a3b8' : '#cbd5e1'} />
    <circle cx="34" cy="62" r="6" fill={fill === INK ? '#334155' : '#64748b'} />
    <circle cx="62" cy="62" r="6" fill={fill === INK ? '#334155' : '#64748b'} />
  </g>
)

const TruckGlyph = () => (
  <g>
    <rect x="14" y="34" width="52" height="24" rx="3" fill={INK} />
    <rect x="66" y="42" width="18" height="16" rx="4" fill={INK} />
    <rect x="18" y="38" width="20" height="8" rx="2" fill="#94a3b8" />
    <circle cx="28" cy="62" r="6" fill="#334155" />
    <circle cx="58" cy="62" r="6" fill="#334155" />
    <circle cx="74" cy="62" r="5" fill="#334155" />
  </g>
)

const MotorGlyph = () => (
  <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
    <circle cx="32" cy="60" r="9" fill={INK} stroke="none" />
    <circle cx="64" cy="60" r="9" fill={INK} stroke="none" />
    <path d="M32 60 L44 42 H56 L64 60 M44 42 L40 32 H52" />
    <path d="M52 32 h10" />
  </g>
)

const PersonGlyph = ({ fill = INK, scale = 1 }: { fill?: string; scale?: number }) => (
  <g fill={fill} transform={`translate(48 48) scale(${scale}) translate(-48 -48)`}>
    <circle cx="48" cy="30" r="8" />
    <rect x="43" y="40" width="10" height="24" rx="5" />
    <rect x="34" y="44" width="10" height="4" rx="2" />
    <rect x="52" y="44" width="10" height="4" rx="2" />
    <rect x="44" y="64" width="8" height="16" rx="4" />
    <rect x="48" y="64" width="8" height="16" rx="4" />
  </g>
)

const ArrowUpWhite = () => <polygon points="48,16 66,52 56,52 56,80 40,80 40,52 30,52" fill="#ffffff" />

const renderers: Record<string, () => ReactNode> = {
  // ===== Biển cấm P-series =====
  'p101': () => <Svg><ProhibitSign /></Svg>,
  'p102': () => (
    <Svg>
      <ProhibitSign>
        <rect x="16" y="43" width="64" height="11" rx="2" fill="#ffffff" />
      </ProhibitSign>
    </Svg>
  ),
  'p103': () => <Svg><ProhibitSign><CarGlyph /></ProhibitSign></Svg>,
  'p108': () => <Svg><ProhibitSign><MotorGlyph /></ProhibitSign></Svg>,
  'p110': () => <Svg><ProhibitSign><PersonGlyph /></ProhibitSign></Svg>,
  'p115': () => (
    <Svg>
      <ProhibitSign>
        <text x="48" y="66" textAnchor="middle" fontSize="42" fontWeight="900" fill={INK} fontFamily="system-ui">P</text>
        <line x1="20" y1="22" x2="76" y2="74" stroke={RED} strokeWidth="9" strokeLinecap="round" />
      </ProhibitSign>
    </Svg>
  ),
  'p116': () => (
    <Svg>
      <ProhibitSign>
        <text x="48" y="66" textAnchor="middle" fontSize="46" fontWeight="900" fill={INK} fontFamily="system-ui">P</text>
      </ProhibitSign>
    </Svg>
  ),
  'p117': () => (
    <Svg>
      <ProhibitSign>
        <path d="M30 66 a18 18 0 1 1 36 0" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <polygon points="62,52 78,58 62,64" fill={INK} />
      </ProhibitSign>
    </Svg>
  ),
  'p118': () => (
    <Svg>
      <ProhibitSign>
        <path d="M66 34 L30 34 L30 58 L44 58 L44 70 L58 58 L72 58" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="30,28 22,34 30,40" fill={INK} />
      </ProhibitSign>
    </Svg>
  ),
  'p119': () => (
    <Svg>
      <ProhibitSign>
        <CarGlyph fill={INK} />
        <g transform="translate(0 -14) scale(0.62) translate(-48 -48)"><CarGlyph fill="#64748b" /></g>
      </ProhibitSign>
    </Svg>
  ),
  'p121': () => <Svg><ProhibitSign><TruckGlyph /></ProhibitSign></Svg>,
  'p123': () => (
    <Svg>
      <ProhibitSign>
        <rect x="12" y="44" width="34" height="16" rx="4" fill={INK} />
        <rect x="50" y="44" width="34" height="16" rx="4" fill="#64748b" />
        <line x1="46" y1="52" x2="50" y2="52" stroke={RED} strokeWidth="4" />
      </ProhibitSign>
    </Svg>
  ),
  'p125': () => (
    <Svg>
      <ProhibitSign>
        <TruckGlyph />
        <CarGlyph fill="#64748b" />
      </ProhibitSign>
    </Svg>
  ),
  'p127': () => (
    <Svg>
      <circle cx="48" cy="48" r="42" fill="#ffffff" stroke={RED} strokeWidth="9" />
      <circle cx="48" cy="48" r="30" fill="#ffffff" stroke={INK} strokeWidth="3" />
      <text x="48" y="62" textAnchor="middle" fontSize="30" fontWeight="900" fill={INK} fontFamily="system-ui">50</text>
    </Svg>
  ),
  'no-left': () => (
    <Svg>
      <ProhibitSign>
        <path d="M62 30 L34 48 L62 66" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="66,22 84,48 66,74" fill={INK} />
      </ProhibitSign>
    </Svg>
  ),
  'wrong-way': () => (
    <Svg>
      <ProhibitSign>
        <CarGlyph />
        <path d="M30 74 L66 74" stroke={RED} strokeWidth="6" strokeLinecap="round" />
        <polygon points="70,68 82,74 70,80" fill={RED} />
      </ProhibitSign>
    </Svg>
  ),
  'no-race': () => (
    <Svg>
      <ProhibitSign>
        <rect x="16" y="36" width="30" height="16" rx="5" fill={INK} />
        <rect x="52" y="46" width="30" height="16" rx="5" fill="#64748b" />
        <path d="M40 44 L56 58 M56 44 L40 58" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      </ProhibitSign>
    </Svg>
  ),
  'no-pillions': () => (
    <Svg>
      <ProhibitSign>
        <PersonGlyph scale={0.85} />
        <circle cx="48" cy="48" r="30" fill="none" stroke={RED} strokeWidth="5" opacity="0.85" />
        <text x="48" y="90" textAnchor="middle" fontSize="14" fontWeight="800" fill={RED} fontFamily="system-ui">TỐI ĐA 2 NGƯỜI</text>
      </ProhibitSign>
    </Svg>
  ),

  // ===== Biển xanh / vàng / chỉ dẫn =====
  'r301a': () => (
    <Svg>
      <circle cx="48" cy="48" r="42" fill={BLUE} />
      <ArrowUpWhite />
    </Svg>
  ),
  'r306': () => (
    <Svg>
      <circle cx="48" cy="48" r="42" fill={BLUE} />
      <path d="M48 18 v60 M48 30 l-10 -8 M48 30 l10 -8 M48 66 l-10 8 M48 66 l10 8" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  ),
  'r412': () => (
    <Svg>
      <BlueSign>
        <g stroke="#ffffff" strokeWidth="6" fill="none" strokeLinecap="round">
          <path d="M22 30 h52 M22 48 h52 M22 66 h52" opacity="0.5" />
          <path d="M30 74 V56 l8 -10 8 10 v18" fill="#ffffff" stroke="none" />
          <path d="M48 74 V50 h12 v24" fill="#ffffff" stroke="none" opacity="0.85" />
          <path d="M68 74 v-8 M74 74 v-8 M80 74 v-8" />
        </g>
      </BlueSign>
    </Svg>
  ),
  'r420': () => (
    <Svg>
      <BlueSign>
        <path d="M24 66 C24 40 40 30 48 30 s24 10 24 36" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
        <polygon points="48,14 58,32 38,32" fill="#fff" />
      </BlueSign>
    </Svg>
  ),
  'w201': () => (
    <Svg>
      <BlueSign>
        <polygon points="48,18 68,46 58,46 58,78 38,78 38,46 28,46" fill="#ffffff" />
      </BlueSign>
    </Svg>
  ),
  'w207': () => (
    <Svg>
      <WarnSign><PersonGlyph fill={RED} scale={0.9} /></WarnSign>
    </Svg>
  ),
  'w209': () => (
    <Svg>
      <WarnSign>
        <g fill={RED}>
          <rect x="26" y="58" width="7" height="14" />
          <rect x="36" y="58" width="7" height="14" />
          <rect x="46" y="58" width="7" height="14" />
          <rect x="56" y="58" width="7" height="14" />
          <rect x="66" y="58" width="7" height="14" />
          <rect x="30" y="44" width="36" height="6" rx="2" />
        </g>
        <PersonGlyph fill={INK} scale={0.55} />
      </WarnSign>
    </Svg>
  ),
  'w224': () => (
    <Svg>
      <WarnSign>
        <circle cx="44" cy="34" r="7" fill={INK} />
        <rect x="39" y="42" width="9" height="16" rx="4" fill={INK} />
        <rect x="31" y="46" width="8" height="3" rx="1.5" fill={INK} />
        <rect x="49" y="46" width="8" height="3" rx="1.5" fill={INK} />
        <rect x="41" y="58" width="7" height="14" rx="3" fill={INK} />
        <rect x="47" y="58" width="7" height="14" rx="3" fill={INK} />
        <circle cx="62" cy="34" r="5" fill={RED} />
      </WarnSign>
    </Svg>
  ),
  'w237': () => (
    <Svg>
      <polygon points="48,10 84,48 48,86 12,48" fill={YELLOW} stroke={RED} strokeWidth="5" />
      <ArrowUpWhite />
    </Svg>
  ),
  'w-risk': () => (
    <Svg>
      <WarnSign>
        <path d="M48 24 v34 M48 64 v6" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        <circle cx="48" cy="46" r="6" fill={INK} />
      </WarnSign>
    </Svg>
  ),
  'i407': () => (
    <Svg>
      <BlueSign>
        <rect x="22" y="34" width="52" height="28" rx="6" fill="#ffffff" />
        <rect x="28" y="40" width="18" height="10" rx="2" fill={BLUE} />
        <circle cx="62" cy="46" r="5" fill={BLUE} />
        <rect x="28" y="55" width="40" height="4" rx="2" fill="#cbd5e1" />
      </BlueSign>
    </Svg>
  ),

  // ===== Sơ đồ sa hình (nhìn từ trên) =====
  'road-lanes': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="28" width="96" height="40" fill="#64748b" />
      <line x1="0" y1="48" x2="96" y2="48" stroke="#f8fafc" strokeWidth="3" strokeDasharray="8 8" />
      <g fill="#f8fafc">
        <path d="M20 62 V44 l7 -8 7 8 v18 z" />
        <path d="M48 62 V40 h10 v22 z" opacity="0.9" />
        <path d="M74 62 v-6 M82 62 v-6" stroke="#f8fafc" strokeWidth="4" />
      </g>
    </Svg>
  ),
  'railway': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="30" width="96" height="36" fill="#94a3b8" />
      <g stroke="#334155" strokeWidth="4">
        <line x1="8" y1="14" x2="88" y2="82" />
        <line x1="20" y1="14" x2="96" y2="70" />
      </g>
      <g stroke="#78350f" strokeWidth="5" strokeLinecap="round">
        <line x1="30" y1="20" x2="66" y2="76" />
        <line x1="66" y1="20" x2="30" y2="76" />
      </g>
    </Svg>
  ),
  'crosswalk': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="30" width="96" height="36" fill="#64748b" />
      <g fill="#f8fafc">
        {[34, 44, 54].map((x) => (
          <rect key={x} x={x} y="34" width="6" height="28" rx="2" />
        ))}
      </g>
      <circle cx="70" cy="66" r="6" fill={INK} />
      <rect x="66" y="56" width="8" height="12" rx="3" fill={INK} />
    </Svg>
  ),
  'junction-left': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="30" y="0" width="36" height="96" fill="#94a3b8" />
      <rect x="0" y="30" width="96" height="36" fill="#64748b" />
      <line x1="48" y1="0" x2="48" y2="96" stroke="#f8fafc" strokeWidth="2" strokeDasharray="6 6" opacity="0.6" />
      <path d="M48 78 V52 Q48 34 32 34 H16" fill="none" stroke={BLUE} strokeWidth="7" strokeLinecap="round" />
      <polygon points="10,34 22,28 22,40" fill={BLUE} />
      <rect x="60" y="60" width="14" height="20" rx="4" fill="#f59e0b" transform="rotate(20 67 70)" />
    </Svg>
  ),
  'bus-stop': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="34" width="96" height="34" fill="#64748b" />
      <rect x="18" y="10" width="40" height="24" rx="5" fill={BLUE} />
      <rect x="22" y="14" width="12" height="8" rx="2" fill="#fff" />
      <circle cx="50" cy="36" r="4" fill="#fff" />
      <rect x="18" y="72" width="60" height="4" rx="2" fill="#94a3b8" />
    </Svg>
  ),
  'siren': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="28" width="96" height="40" fill="#64748b" />
      <rect x="24" y="40" width="48" height="16" rx="6" fill="#f8fafc" stroke={INK} strokeWidth="3" />
      <rect x="40" y="42" width="16" height="12" rx="2" fill={RED} />
      <circle cx="32" cy="60" r="5" fill={INK} />
      <circle cx="64" cy="60" r="5" fill={INK} />
    </Svg>
  ),
  'car-door': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="26" y="20" width="44" height="56" rx="8" fill="#94a3b8" stroke={INK} strokeWidth="3" />
      <rect x="32" y="26" width="32" height="14" rx="3" fill="#cbd5e1" />
      <rect x="50" y="30" width="14" height="44" rx="3" fill="#e2e8f0" stroke={RED} strokeWidth="3" transform="rotate(35 57 52)" />
      <circle cx="38" cy="70" r="5" fill={INK} />
      <circle cx="58" cy="70" r="5" fill={INK} />
    </Svg>
  ),
  'lane-change': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="14" y="8" width="68" height="80" fill="#64748b" />
      <line x1="48" y1="8" x2="48" y2="88" stroke="#f8fafc" strokeWidth="3" strokeDasharray="8 8" />
      <path d="M34 78 V40 Q34 26 48 26 Q62 26 62 40 V52" fill="none" stroke={BLUE} strokeWidth="7" strokeLinecap="round" />
      <polygon points="62,44 72,40 72,50" fill={BLUE} />
    </Svg>
  ),
  'narrow-bridge': () => (
    <Svg>
      <rect width="96" height="96" fill="#bae6fd" />
      <path d="M20 0 L40 96 M76 0 L56 96" fill="#94a3b8" />
      <rect x="40" y="0" width="16" height="96" fill="#64748b" />
      <line x1="48" y1="0" x2="48" y2="96" stroke="#f8fafc" strokeWidth="2" strokeDasharray="5 5" />
      <rect x="38" y="60" width="20" height="12" rx="4" fill="#f59e0b" />
    </Svg>
  ),
  'tunnel': () => (
    <Svg>
      <rect width="96" height="96" fill="#0f172a" />
      <rect x="18" y="26" width="60" height="44" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="4" />
      <circle cx="48" cy="48" r="14" fill="#fef3c7" />
      <rect x="18" y="70" width="60" height="10" fill="#334155" />
    </Svg>
  ),
  'wet-road': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="30" width="96" height="36" fill="#64748b" />
      <g stroke="#38bdf8" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M14 40 q5 -6 10 0 t10 0" />
        <path d="M52 44 q5 -6 10 0 t10 0" />
        <path d="M30 54 q5 -6 10 0 t10 0" />
      </g>
      <rect x="60" y="56" width="22" height="12" rx="4" fill="#f59e0b" />
    </Svg>
  ),
  'traffic-light': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="42" y="14" width="12" height="68" rx="6" fill={INK} />
      <circle cx="48" cy="26" r="9" fill={RED} />
      <circle cx="48" cy="48" r="9" fill={YELLOW} />
      <circle cx="48" cy="70" r="9" fill="#22c55e" />
      <rect x="0" y="78" width="96" height="18" fill="#94a3b8" />
    </Svg>
  ),
  'priority-road': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="0" y="30" width="96" height="36" fill="#64748b" />
      <rect x="34" y="66" width="28" height="30" fill="#94a3b8" />
      <line x1="48" y1="66" x2="48" y2="96" stroke="#f8fafc" strokeWidth="2" strokeDasharray="5 5" opacity="0.6" />
      <path d="M20 46 H76" stroke="#f8fafc" strokeWidth="4" strokeDasharray="10 8" />
      <rect x="58" y="38" width="14" height="20" rx="4" fill="#f59e0b" />
      <polygon points="48,14 58,30 38,30" fill={YELLOW} stroke={RED} strokeWidth="3" />
    </Svg>
  ),
  'headlight': () => (
    <Svg>
      <rect width="96" height="96" fill="#0f172a" />
      <path d="M20 70 L44 34 M76 70 L52 34" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" opacity="0.85" />
      <rect x="34" y="56" width="28" height="14" rx="6" fill="#475569" />
      <circle cx="40" cy="63" r="4" fill="#fef9c3" />
      <circle cx="56" cy="63" r="4" fill="#fef9c3" />
    </Svg>
  ),

  // ===== Biển/biểu tượng hành vi =====
  'alcohol': () => (
    <Svg>
      <ProhibitSign>
        <path d="M40 30 h16 v30 a8 8 0 0 1 -16 0 z" fill={INK} />
        <rect x="38" y="22" width="20" height="8" rx="3" fill={INK} />
        <line x1="56" y1="24" x2="64" y2="30" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </ProhibitSign>
    </Svg>
  ),
  'seatbelt': () => (
    <Svg>
      <circle cx="48" cy="48" r="42" fill="#ffffff" stroke={BLUE} strokeWidth="8" />
      <PersonGlyph fill={INK} scale={0.62} />
      <line x1="34" y1="66" x2="62" y2="36" stroke={RED} strokeWidth="6" strokeLinecap="round" />
    </Svg>
  ),
  'helmet': () => (
    <Svg>
      <circle cx="48" cy="48" r="42" fill="#ffffff" stroke={RED} strokeWidth="8" />
      <path d="M28 56 a20 20 0 0 1 40 0 z" fill={INK} />
      <rect x="24" y="54" width="48" height="6" rx="3" fill={INK} />
      <line x1="48" y1="36" x2="48" y2="56" stroke={RED} strokeWidth="4" />
    </Svg>
  ),
  'phone': () => (
    <Svg>
      <circle cx="48" cy="48" r="42" fill="#ffffff" stroke={RED} strokeWidth="8" />
      <rect x="38" y="26" width="20" height="44" rx="4" fill={INK} />
      <rect x="42" y="32" width="12" height="24" rx="2" fill="#94a3b8" />
      <circle cx="48" cy="64" r="3" fill="#94a3b8" />
    </Svg>
  ),
  'accident': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="10" y="38" width="36" height="20" rx="6" fill="#ef4444" transform="rotate(-15 28 48)" />
      <rect x="50" y="38" width="36" height="20" rx="6" fill="#64748b" transform="rotate(15 68 48)" />
      <path d="M44 30 l8 18 M52 30 l-8 18" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
    </Svg>
  ),
  'child-seat': () => (
    <Svg>
      <rect width="96" height="96" fill="#e2e8f0" />
      <rect x="20" y="24" width="56" height="48" rx="8" fill="#94a3b8" stroke={INK} strokeWidth="3" />
      <rect x="30" y="34" width="36" height="20" rx="5" fill="#f59e0b" />
      <circle cx="48" cy="30" r="8" fill="#fbbf24" stroke={INK} strokeWidth="2" />
      <rect x="26" y="72" width="10" height="12" rx="3" fill={INK} />
      <rect x="60" y="72" width="10" height="12" rx="3" fill={INK} />
    </Svg>
  ),
  'motorway': () => (
    <Svg>
      <BlueSign>
        <CarGlyph fill="#ffffff" />
        <path d="M20 82 H76" stroke="#ffffff" strokeWidth="4" strokeDasharray="8 6" />
      </BlueSign>
    </Svg>
  ),
}

export function SignIllustration({ name, className }: IllustrationProps) {
  if (!name) return null
  const renderer = renderers[name]
  if (!renderer) return null
  const el = renderer()
  if (className && isValidElement(el)) {
    return <>{cloneElement(el as ReactElement<{ className?: string }>, { className })}</>
  }
  return <>{el}</>
}
