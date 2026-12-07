import { useCallback, useEffect, useRef } from 'react'
import type { Inputs } from './simulation'

export function useInputs() {
  const ref = useRef<Inputs>({
    forward: false,
    back: false,
    left: false,
    right: false,
    brake: false,
    leftSignal: false,
    rightSignal: false,
  })

  const setInput = useCallback((key: keyof Inputs, value: boolean) => {
    ref.current[key] = value
  }, [])

  const releaseAll = useCallback(() => {
    Object.assign(ref.current, { forward: false, back: false, left: false, right: false, brake: false, leftSignal: false, rightSignal: false })
  }, [])

  useEffect(() => {
    const inputs = ref.current
    const set = (code: string, value: boolean) => {
      if (code === 'KeyW' || code === 'ArrowUp') inputs.forward = value
      if (code === 'KeyS' || code === 'ArrowDown') inputs.back = value
      if (code === 'KeyA' || code === 'ArrowLeft') inputs.left = value
      if (code === 'KeyD' || code === 'ArrowRight') inputs.right = value
      if (code === 'Space') inputs.brake = value
      if (code === 'KeyQ') inputs.leftSignal = value
      if (code === 'KeyE') inputs.rightSignal = value
    }
    const down = (event: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault()
      set(event.code, true)
    }
    const up = (event: KeyboardEvent) => set(event.code, false)
    const clear = () => {
      Object.assign(inputs, { forward: false, back: false, left: false, right: false, brake: false, leftSignal: false, rightSignal: false })
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])

  return { ref, setInput, releaseAll }
}
