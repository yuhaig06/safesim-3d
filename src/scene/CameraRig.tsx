import { useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getAiPose, type SimState } from '../game/simulation'
import type { Role } from '../game/types'

interface CameraRigProps {
  simRef: RefObject<SimState | null>
  role: Role
  viewMode: 'student' | 'driver'
  orbitCenter?: { x: number; z: number } | null
}

function forwardFromHeading(heading: number) {
  return new THREE.Vector3(Math.sin(heading), 0, -Math.cos(heading))
}

function nearestHeavyVehicle(sim: SimState) {
  const p = sim.player
  let best: { x: number; z: number; heading: number; type: string; distance: number } | null = null
  for (const vehicle of sim.ai) {
    if (vehicle.type !== 'truck' && vehicle.type !== 'bus') continue
    const pose = getAiPose(vehicle)
    const distance = Math.hypot(p.x - pose.x, p.z - pose.z)
    if (!best || distance < best.distance) best = { ...pose, type: vehicle.type, distance }
  }
  return best
}

export function CameraRig({ simRef, role, viewMode, orbitCenter = null }: CameraRigProps) {
  const camera = useThree((state) => state.camera)
  const gl = useThree((state) => state.gl)
  const smoothedPos = useRef<THREE.Vector3 | null>(null)
  const smoothedLook = useRef<THREE.Vector3 | null>(null)
  const orbit = useRef({ azimuth: 0.6, elevation: 0.42, radius: 15, dragging: false, lastX: 0, lastY: 0 })

  useEffect(() => {
    const dom = gl.domElement
    dom.style.touchAction = 'none'
    const down = (event: PointerEvent) => {
      orbit.current.dragging = true
      orbit.current.lastX = event.clientX
      orbit.current.lastY = event.clientY
      dom.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (!orbit.current.dragging) return
      const dx = event.clientX - orbit.current.lastX
      const dy = event.clientY - orbit.current.lastY
      orbit.current.lastX = event.clientX
      orbit.current.lastY = event.clientY
      orbit.current.azimuth -= dx * 0.006
      orbit.current.elevation = THREE.MathUtils.clamp(orbit.current.elevation + dy * 0.004, 0.12, 1.35)
    }
    const up = () => {
      orbit.current.dragging = false
    }
    const wheel = (event: WheelEvent) => {
      if (!orbitCenter) return
      event.preventDefault()
      orbit.current.radius = THREE.MathUtils.clamp(orbit.current.radius + event.deltaY * 0.02, 7, 34)
    }
    dom.addEventListener('pointerdown', down)
    dom.addEventListener('pointermove', move)
    dom.addEventListener('pointerup', up)
    dom.addEventListener('pointercancel', up)
    dom.addEventListener('wheel', wheel, { passive: false })
    return () => {
      dom.removeEventListener('pointerdown', down)
      dom.removeEventListener('pointermove', move)
      dom.removeEventListener('pointerup', up)
      dom.removeEventListener('pointercancel', up)
      dom.removeEventListener('wheel', wheel)
    }
  }, [gl, orbitCenter])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)

    if (orbitCenter) {
      const o = orbit.current
      const center = new THREE.Vector3(orbitCenter.x, 1, orbitCenter.z)
      const cam = new THREE.Vector3(
        center.x + Math.sin(o.azimuth) * Math.cos(o.elevation) * o.radius,
        center.y + Math.sin(o.elevation) * o.radius,
        center.z + Math.cos(o.azimuth) * Math.cos(o.elevation) * o.radius,
      )
      camera.position.lerp(cam, 1 - Math.exp(-dt * 6))
      camera.lookAt(center)
      return
    }

    const sim = simRef.current
    if (!sim) return
    const p = sim.player
    const playerPos = new THREE.Vector3(p.x, 0, p.z)
    const forward = forwardFromHeading(p.heading)

    let desiredPos = new THREE.Vector3()
    let desiredLook = new THREE.Vector3()

    if (viewMode === 'driver') {
      const ownHeavy = role === 'truck' || role === 'bus' || role === 'car'
      const target = ownHeavy
        ? { x: p.x, z: p.z, heading: p.heading, type: role }
        : nearestHeavyVehicle(sim)

      if (target) {
        const targetForward = forwardFromHeading(target.heading)
        const seatOffset = target.type === 'bus' ? 4.4 : target.type === 'truck' ? 1.6 : 0.4
        desiredPos = new THREE.Vector3(target.x, 0, target.z)
          .addScaledVector(targetForward, seatOffset)
          .add(new THREE.Vector3(0, target.type === 'bus' ? 2.55 : 2.25, 0))
        desiredLook = new THREE.Vector3(target.x, 0, target.z)
          .addScaledVector(targetForward, 18)
          .add(new THREE.Vector3(0, 1.4, 0))
      } else {
        desiredPos = playerPos.clone().add(new THREE.Vector3(0, 4, 7))
        desiredLook = playerPos.clone().add(new THREE.Vector3(0, 1, 0))
      }
    } else {
      const distance = role === 'pedestrian' ? 5.2 : role === 'truck' || role === 'bus' ? 10.5 : 7.2
      const height = role === 'pedestrian' ? 3.8 : role === 'truck' || role === 'bus' ? 5.2 : 4.2
      desiredPos = playerPos.clone().addScaledVector(forward, -distance).add(new THREE.Vector3(0, height, 0))
      desiredLook = playerPos.clone().addScaledVector(forward, 5).add(new THREE.Vector3(0, 1.1, 0))
    }

    if (smoothedPos.current && smoothedLook.current) {
      const alpha = 1 - Math.exp(-dt * 4.5)
      smoothedPos.current.lerp(desiredPos, alpha)
      smoothedLook.current.lerp(desiredLook, alpha)
    } else {
      smoothedPos.current = desiredPos.clone()
      smoothedLook.current = desiredLook.clone()
    }

    const position = smoothedPos.current
    const look = smoothedLook.current
    if (!position || !look) return
    camera.position.copy(position)
    camera.lookAt(look)
  })

  return null
}
