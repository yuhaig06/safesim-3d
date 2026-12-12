import type { HudState } from '../game/types'

interface MiniMapProps {
  hud: Pick<HudState, 'playerX' | 'playerZ' | 'playerHeading' | 'ai'>
  size?: number
}

const WORLD_RANGE = 32

const vehicleDims: Record<string, { length: number; width: number }> = {
  car: { length: 4.4, width: 1.9 },
  truck: { length: 8.5, width: 2.5 },
  bus: { length: 11, width: 2.6 },
  motorbike: { length: 2.1, width: 0.8 },
  ambulance: { length: 5.4, width: 2.1 },
}

const vehicleFill: Record<string, string> = {
  car: '#38bdf8',
  truck: '#f97316',
  bus: '#eab308',
  motorbike: '#94a3b8',
  ambulance: '#f87171',
}

function clampMap(value: number, size: number) {
  return Math.max(3, Math.min(size - 3, value))
}

export function MiniMap({ hud, size = 132 }: MiniMapProps) {
  const scale = size / (WORLD_RANGE * 2)
  const center = size / 2
  // Bản đồ bám theo người chơi: đại lộ 1 chiều 3 làn trục Bắc–Nam (z âm = hướng đi, hiện lên trên)
  const mapX = (x: number) => clampMap(center + (x - hud.playerX) * scale, size)
  const mapZ = (z: number) => clampMap(center + (z - hud.playerZ) * scale, size)
  const headingDeg = (hud.playerHeading * 180) / Math.PI

  const roadLeft = mapX(-6.6)
  const roadRight = mapX(6.6)
  const roadW = Math.max(6, roadRight - roadLeft)
  const roadCx = (roadLeft + roadRight) / 2

  return (
    <div
      className="rounded-2xl border border-slate-700/80 bg-slate-950/85 shadow-xl backdrop-blur"
      style={{ transform: 'perspective(620px) rotateX(14deg)', transformOrigin: '50% 100%' }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block rounded-2xl">
        <rect x={0} y={0} width={size} height={size} rx={14} fill="#14532d" opacity={0.35} />
        {/* vỉa hè hai bên đại lộ */}
        <rect x={mapX(-8.4)} y={0} width={Math.max(0, roadLeft - mapX(-8.4))} height={size} fill="#cbd5e1" opacity={0.4} />
        <rect x={roadRight} y={0} width={Math.max(0, mapX(8.4) - roadRight)} height={size} fill="#cbd5e1" opacity={0.4} />
        {/* mặt đường 1 chiều */}
        <rect x={roadLeft} y={0} width={roadW} height={size} fill="#334155" />
        {/* vạch phân làn (tâm làn: -4.5 | 0 | 4.5) + vạch mép */}
        {[-2.25, 2.25].map((x) => (
          <rect key={`div-${x}`} x={mapX(x) - 0.7} y={0} width={1.4} height={size} fill="#f8fafc" opacity={0.55} />
        ))}
        {[-6.35, 6.35].map((x) => (
          <rect key={`edge-${x}`} x={mapX(x) - 0.5} y={0} width={1} height={size} fill="#f8fafc" opacity={0.3} />
        ))}
        {/* mũi tên chỉ chiều đi (-Z, trôi về phía trên theo thế giới) */}
        {[10, 24, 38].map((d) => (
          <path
            key={`chev-${d}`}
            d="M0 -5 L4.5 3 L0 0.8 L-4.5 3 Z"
            fill="#7dd3fc"
            opacity={0.55}
            transform={`translate(${roadCx} ${mapZ(hud.playerZ - d)})`}
          />
        ))}
        {/* vạch qua đường + vạch dừng */}
        <rect x={roadLeft} y={mapZ(-8) - 1.6} width={roadW} height={3.2} fill="#f8fafc" opacity={0.7} />
        <rect x={roadLeft} y={mapZ(7.4) - 0.8} width={roadW} height={1.6} fill="#f8fafc" opacity={0.45} />
        {hud.ai.map((vehicle, index) => {
          const dims = vehicleDims[vehicle.type] ?? vehicleDims.car
          const deg = (vehicle.h * 180) / Math.PI
          const cx = mapX(vehicle.x)
          const cy = mapZ(vehicle.z)
          const isHeavy = vehicle.type === 'truck' || vehicle.type === 'bus'
          return (
            <g key={`${vehicle.type}-${index}`} transform={`translate(${cx} ${cy}) rotate(${deg})`}>
              {isHeavy && (
                <BlindZone length={dims.length} width={dims.width} scale={scale} />
              )}
              <rect
                x={-(dims.width / 2) * scale}
                y={-(dims.length / 2) * scale}
                width={dims.width * scale}
                height={dims.length * scale}
                rx={vehicle.type === 'motorbike' ? 3 : 2}
                fill={vehicleFill[vehicle.type] ?? '#94a3b8'}
                stroke="#0f172a"
                strokeWidth={1}
                opacity={0.95}
              />
            </g>
          )
        })}
        <g transform={`translate(${mapX(hud.playerX)} ${mapZ(hud.playerZ)}) rotate(${headingDeg})`}>
          <path d="M0 -9 L6 8 L0 4.5 L-6 8 Z" fill="#22c55e" stroke="#052e16" strokeWidth={1.4} />
        </g>
      </svg>
    </div>
  )
}

function BlindZone({ length, width, scale }: { length: number; width: number; scale: number }) {
  const halfWidth = width / 2
  const frontNear = length / 2 - 0.4
  const frontFar = length / 2 + 3.8
  const sideLength = Math.max(3.5, length * 0.62)
  const frontW = (halfWidth + 0.9) * 2 * scale
  const frontH = (frontFar - frontNear) * scale
  const sideW = 2.05 * scale
  const sideH = (sideLength + 0.6) * scale
  const sideX = (halfWidth + 0.15 + 1.025) * scale
  const frontY = -frontFar * scale
  return (
    <g fill="#ef4444" opacity={0.28}>
      <rect x={-frontW / 2} y={frontY} width={frontW} height={frontH} />
      <rect x={sideX - sideW / 2} y={-(sideLength / 2 + 0.3) * scale} width={sideW} height={sideH} />
      <rect x={-sideX - sideW / 2} y={-(sideLength / 2 + 0.3) * scale} width={sideW} height={sideH} />
    </g>
  )
}
