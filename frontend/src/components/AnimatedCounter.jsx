import { useEffect, useState } from 'react'

function AnimatedCounter({ value = 0, duration = 550, suffix = '' }) {
  const numericTarget = Number(value) || 0
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    let frameId
    const startTime = performance.now()
    const startVal = 0

    function tick(now) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(Math.round(startVal + (numericTarget - startVal) * eased))

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [numericTarget, duration])

  return (
    <span>
      {displayValue}
      {suffix}
    </span>
  )
}

export default AnimatedCounter
