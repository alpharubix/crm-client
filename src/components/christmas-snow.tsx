import { useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { useSnowEffect } from '@/hooks/use-snow-effect'

type FlakeKind = 'puff' | 'crystal' | 'sparkle'

interface Snowflake {
  x: number
  y: number
  vx: number
  vy: number
  breezeX: number
  breezeY: number
  size: number
  layer: 0 | 1 | 2
  kind: FlakeKind
  baseAlpha: number
  phase: number
  swayFreq: number
  swayAmp: number
  rotation: number
  spin: number
  twinkleFreq: number
}

interface SpriteSet {
  puff: HTMLCanvasElement
  crystal: HTMLCanvasElement
  sparkle: HTMLCanvasElement
}

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min
}

function createPuffSprite(isDark: boolean): HTMLCanvasElement {
  const size = 64
  const half = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  if (isDark) {
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.35, 'rgba(232, 243, 255, 0.85)')
    gradient.addColorStop(0.7, 'rgba(195, 224, 255, 0.25)')
    gradient.addColorStop(1, 'rgba(195, 224, 255, 0)')
  } else {
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
    gradient.addColorStop(0.28, 'rgba(176, 204, 238, 0.9)')
    gradient.addColorStop(0.68, 'rgba(118, 158, 212, 0.35)')
    gradient.addColorStop(1, 'rgba(118, 158, 212, 0)')
  }

  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(half, half, half, 0, Math.PI * 2)
  ctx.fill()
  return canvas
}

function createCrystalSprite(isDark: boolean): HTMLCanvasElement {
  const size = 96
  const half = size / 2
  const armLength = 34
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.translate(half, half)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, half * 0.9)
  if (isDark) {
    glow.addColorStop(0, 'rgba(225, 241, 255, 0.35)')
    glow.addColorStop(1, 'rgba(195, 224, 255, 0)')
  } else {
    glow.addColorStop(0, 'rgba(130, 168, 220, 0.22)')
    glow.addColorStop(1, 'rgba(130, 168, 220, 0)')
  }
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(0, 0, half * 0.9, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = isDark
    ? 'rgba(245, 250, 255, 0.96)'
    : 'rgba(104, 146, 202, 0.92)'
  ctx.lineWidth = 3.2

  for (let i = 0; i < 6; i += 1) {
    ctx.save()
    ctx.rotate((Math.PI / 3) * i)

    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -armLength)
    ctx.stroke()

    ctx.lineWidth = 2.4
    // Inner barbs
    ctx.beginPath()
    ctx.moveTo(-7, -armLength * 0.56)
    ctx.lineTo(0, -armLength * 0.42)
    ctx.lineTo(7, -armLength * 0.56)
    ctx.stroke()

    // Outer barbs
    ctx.beginPath()
    ctx.moveTo(-8.5, -armLength * 0.82)
    ctx.lineTo(0, -armLength * 0.68)
    ctx.lineTo(8.5, -armLength * 0.82)
    ctx.stroke()

    ctx.lineWidth = 3.2
    ctx.restore()
  }

  // Tiny bright center ring
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 1)' : 'rgba(255, 255, 255, 0.95)'
  ctx.beginPath()
  ctx.arc(0, 0, 3.6, 0, Math.PI * 2)
  ctx.fill()

  return canvas
}

function createSparkleSprite(isDark: boolean): HTMLCanvasElement {
  const size = 64
  const half = size / 2
  const outer = 24
  const inner = 4.2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.translate(half, half)

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, half * 0.78)
  if (isDark) {
    glow.addColorStop(0, 'rgba(255, 248, 220, 0.8)')
    glow.addColorStop(0.45, 'rgba(220, 238, 255, 0.3)')
    glow.addColorStop(1, 'rgba(220, 238, 255, 0)')
  } else {
    glow.addColorStop(0, 'rgba(245, 198, 92, 0.5)')
    glow.addColorStop(0.45, 'rgba(130, 170, 224, 0.25)')
    glow.addColorStop(1, 'rgba(130, 170, 224, 0)')
  }
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(0, 0, half * 0.78, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = isDark
    ? 'rgba(255, 252, 236, 0.96)'
    : 'rgba(116, 158, 214, 0.9)'
  ctx.beginPath()
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outer : inner
    const angle = (Math.PI / 4) * i
    const px = Math.cos(angle) * r
    const py = Math.sin(angle) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()

  return canvas
}

function buildSprites(isDark: boolean): SpriteSet {
  return {
    puff: createPuffSprite(isDark),
    crystal: createCrystalSprite(isDark),
    sparkle: createSparkleSprite(isDark),
  }
}

function createFlake(width: number, height: number, scatterY: boolean): Snowflake {
  const roll = Math.random()
  let layer: 0 | 1 | 2
  let kind: FlakeKind
  let size: number
  let vy: number
  let baseAlpha: number
  let swayAmp: number
  let swayFreq: number

  if (roll < 0.52) {
    // Far background layer — soft delicate snow dust
    layer = 0
    kind = 'puff'
    size = randomBetween(3.2, 6.2)
    vy = randomBetween(18, 34)
    baseAlpha = randomBetween(0.24, 0.44)
    swayAmp = randomBetween(6, 14)
    swayFreq = randomBetween(0.35, 0.75)
  } else if (roll < 0.84) {
    // Midground layer — soft bokeh snowflakes
    layer = 1
    kind = 'puff'
    size = randomBetween(6.2, 10.5)
    vy = randomBetween(34, 58)
    baseAlpha = randomBetween(0.4, 0.68)
    swayAmp = randomBetween(12, 24)
    swayFreq = randomBetween(0.5, 1.0)
  } else {
    // Foreground layer — crisp rotating crystals + occasional winter sparkles
    layer = 2
    kind = Math.random() < 0.72 ? 'crystal' : 'sparkle'
    size = kind === 'crystal' ? randomBetween(13, 21) : randomBetween(10, 16)
    vy = randomBetween(46, 76)
    baseAlpha = kind === 'crystal' ? randomBetween(0.48, 0.8) : randomBetween(0.4, 0.72)
    swayAmp = randomBetween(18, 34)
    swayFreq = randomBetween(0.55, 1.1)
  }

  return {
    x: randomBetween(-20, width + 20),
    y: scatterY ? randomBetween(-20, height + 20) : randomBetween(-60, -size),
    vx: randomBetween(-6, 6),
    vy,
    breezeX: 0,
    breezeY: 0,
    size,
    layer,
    kind,
    baseAlpha,
    phase: randomBetween(0, Math.PI * 2),
    swayFreq,
    swayAmp,
    rotation: randomBetween(0, Math.PI * 2),
    spin: randomBetween(-0.6, 0.6),
    twinkleFreq: randomBetween(1.4, 3.0),
  }
}

export default function ChristmasSnow() {
  const [enabled] = useSnowEffect()
  const { resolvedTheme } = useTheme()
  const isDarkRef = useRef(true)

  useEffect(() => {
    isDarkRef.current = resolvedTheme !== 'light'
  }, [resolvedTheme])

  useEffect(() => {
    if (!enabled) return

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionQuery.matches) return

    const isCoarsePointer =
      window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
    const maxDpr = isCoarsePointer ? 1.5 : 2

    const canvas = document.createElement('canvas')
    canvas.id = 'christmas-snow-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.position = 'fixed'
    canvas.style.inset = '0'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '40'

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    document.body.appendChild(canvas)

    const darkSprites = buildSprites(true)
    const lightSprites = buildSprites(false)

    let width = 0
    let height = 0
    let rafId = 0
    let lastTime = 0
    let elapsed = 0
    let isStopped = false
    const flakes: Snowflake[] = []

    // Pointer breeze state (desktop only)
    let pointerX = -9999
    let pointerY = -9999
    let pointerVx = 0
    let pointerVy = 0
    let lastPointerTime = 0

    function getTargetFlakeCount(w: number, h: number): number {
      const area = w * h
      const density = isCoarsePointer ? 26000 : 16500
      const minCount = isCoarsePointer ? 24 : 42
      const maxCount = isCoarsePointer ? 48 : 96
      return Math.min(maxCount, Math.max(minCount, Math.round(area / density)))
    }

    function syncFlakePool(scatterY: boolean) {
      const target = getTargetFlakeCount(width, height)
      while (flakes.length < target) {
        flakes.push(createFlake(width, height, scatterY))
      }
      if (flakes.length > target) {
        flakes.length = target
      }
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      const prevWidth = width
      width = window.innerWidth
      height = window.innerHeight

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)

      if (prevWidth === 0) {
        syncFlakePool(true)
      } else {
        syncFlakePool(false)
      }
    }

    function onPointerMove(event: PointerEvent) {
      const now = performance.now()
      const dtMs = Math.max(8, now - (lastPointerTime || now - 16))
      if (lastPointerTime > 0) {
        pointerVx = Math.max(-180, Math.min(180, ((event.clientX - pointerX) / dtMs) * 160))
        pointerVy = Math.max(-120, Math.min(120, ((event.clientY - pointerY) / dtMs) * 120))
      }
      pointerX = event.clientX
      pointerY = event.clientY
      lastPointerTime = now
    }

    function onPointerLeave() {
      pointerX = -9999
      pointerY = -9999
      pointerVx = 0
      pointerVy = 0
      lastPointerTime = 0
    }

    function onVisibilityChange() {
      if (!document.hidden) {
        lastTime = 0
      }
    }

    function cleanup() {
      isStopped = true
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange)
      canvas.remove()
    }

    function onReducedMotionChange(event: MediaQueryListEvent) {
      if (event.matches) {
        cleanup()
      }
    }

    function animate(now: number) {
      if (isStopped || !ctx) return

      if (document.hidden) {
        rafId = window.requestAnimationFrame(animate)
        return
      }

      if (lastTime === 0) {
        lastTime = now
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      elapsed += dt

      // Decay pointer impulse smoothly
      pointerVx *= Math.pow(0.08, dt)
      pointerVy *= Math.pow(0.08, dt)

      const globalWind = Math.sin(elapsed * 0.24) * 16 + Math.sin(elapsed * 0.085) * 9
      const sprites = isDarkRef.current ? darkSprites : lightSprites
      const radiusSq = 115 * 115

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i]
        const layerFactor = flake.layer === 0 ? 0.45 : flake.layer === 1 ? 0.85 : 1.2

        // Gentle pointer breeze interaction
        if (!isCoarsePointer && pointerX > -999) {
          const dx = flake.x - pointerX
          const dy = flake.y - pointerY
          const distSq = dx * dx + dy * dy
          if (distSq < radiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const strength = (1 - dist / 115) * layerFactor * dt * 2.4
            flake.breezeX += (dx / dist) * 58 * strength + pointerVx * 0.22 * strength
            flake.breezeY += (dy / dist) * 30 * strength + pointerVy * 0.14 * strength
          }
        }

        // Dampen breeze back to calm
        const damp = Math.pow(0.18, dt)
        flake.breezeX *= damp
        flake.breezeY *= damp

        const sway = Math.sin(elapsed * flake.swayFreq + flake.phase) * flake.swayAmp
        flake.x += (flake.vx + globalWind * layerFactor + sway + flake.breezeX) * dt
        flake.y += (flake.vy + flake.breezeY) * dt
        flake.rotation += flake.spin * dt

        // Wrap around horizontally and respawn at top
        if (flake.y > height + flake.size) {
          const fresh = createFlake(width, height, false)
          flakes[i] = fresh
          continue
        }
        if (flake.x > width + flake.size + 24) {
          flake.x = -flake.size - 16
        } else if (flake.x < -flake.size - 24) {
          flake.x = width + flake.size + 16
        }

        let alpha = flake.baseAlpha
        if (flake.kind === 'sparkle') {
          alpha *= 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * flake.twinkleFreq + flake.phase))
        } else if (flake.kind === 'crystal') {
          alpha *= 0.8 + 0.2 * Math.sin(elapsed * (flake.twinkleFreq * 0.6) + flake.phase)
        }

        ctx.globalAlpha = isDarkRef.current ? alpha : alpha * 0.88
        const sprite = sprites[flake.kind]
        const drawSize = flake.size

        if (flake.kind === 'puff') {
          ctx.drawImage(sprite, flake.x - drawSize / 2, flake.y - drawSize / 2, drawSize, drawSize)
        } else {
          ctx.save()
          ctx.translate(flake.x, flake.y)
          ctx.rotate(flake.rotation)
          ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
          ctx.restore()
        }
      }

      ctx.globalAlpha = 1
      rafId = window.requestAnimationFrame(animate)
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    if (!isCoarsePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onPointerLeave, { passive: true })
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    reducedMotionQuery.addEventListener('change', onReducedMotionChange)

    rafId = window.requestAnimationFrame(animate)

    return cleanup
  }, [enabled])

  return null
}
