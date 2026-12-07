import type { HudState } from '../game/types'

interface MiniMapProps {
  hud: Pick<HudState, 'playerX' | 'playerZ' | 'playerHeading' | 'ai'>
  size?: number
}

const WORLD_RANGE = 32

export function MiniMap({ hud, size = 132 }: MiniMapProps) {
  const scale = size / (WORLD_RANGE * 2)
  const center = size / 2
  const mapX = (x: number) => center + x * scale
  const mapZ = (z: number) => center + z * scale
  const roadLength = WORLD_RANGE * 2
  const roadWidth = 12 * scale
  const headingDeg = (hud.playerHeading * 180) / Math.PI

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="h-24 w-24 rounded-2xl border border-slate-700/80 bg-slate-950/85 shadow-xl backdrop-blur sm:h-32 sm:w-32">
      <rect x={0} y={0} width={size} height={size} rx={14} fill="#14532d" opacity={0.35} />
      <rect x={mapX(-WORLD_RANGE)} y={mapZ(-6)} width={roadLength} height={roadWidth} fill="#334155" />
      <rect x={mapX(-6)} y={mapZ(-WORLD_RANGE)} width={roadWidth} height={roadLength} fill="#1e293b" />
      <rect x={mapX(-6)} y={mapZ(-6)} width={12 * scale} height={12 * scale} fill="#0f172a" />
      {hud.ai.map((vehicle, index) => {
        const radius = vehicle.type === 'bus' ? 5 : vehicle.type === 'truck' || vehicle.type === 'ambulance' ? 4.5 : vehicle.type === 'motorbike' ? 2.5 : 3
        const fill =
          vehicle.type === 'car' ? '#38bdf8'
          : vehicle.type === 'truck' ? '#f97316'
          : vehicle.type === 'bus' ? '#eab308'
          : vehicle.type === 'motorbike' ? '#94a3b8'
          : '#f87171'
        return <circle key={`${vehicle.type}-${index}`} cx={mapX(vehicle.x)} cy={mapZ(vehicle.z)} r={radius} fill={fill} opacity={0.9} />
      })}
      <g transform={`translate(${mapX(hud.playerX)} ${mapZ(hud.playerZ)}) rotate(${headingDeg})`}>
        <path d="M0 -8 L5.5 7 L0 3.5 L-5.5 7 Z" fill="#22c55e" stroke="#052e16" strokeWidth={1.2} />
      </g>
      <circle cx={mapX(8)} cy={mapZ(-14)} r={4} fill="#facc15" opacity={0.9} />
    </svg>
  )
}
