import { useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { useSnowEffect } from '@/hooks/use-snow-effect'

interface TrailSpark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  color: string
  isStar: boolean
}

const REINDEER_CONFIGS = [
  { x: 146, y: 0, delay: '0s', isRudolph: false },
  { x: 236, y: -3, delay: '-0.22s', isRudolph: false },
  { x: 326, y: -1, delay: '-0.44s', isRudolph: true },
] as const

const DARK_TRAIL_COLORS = ['#fde68a', '#ffffff', '#bae6fd', '#fca5a5', '#86efac']
const LIGHT_TRAIL_COLORS = ['#d97706', '#2563eb', '#dc2626', '#059669', '#f59e0b']

function Reindeer({
  x,
  y,
  delay,
  isRudolph,
}: {
  x: number
  y: number
  delay: string
  isRudolph: boolean
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g
        className='reindeer-gallop'
        style={{
          animationDelay: delay,
          transformBox: 'fill-box',
          transformOrigin: 'center center',
        }}
      >
        {/* Back legs */}
        <g
          className='reindeer-legs-back'
          style={{
            transformBox: 'fill-box',
            transformOrigin: '82% 8%',
            animationDelay: delay,
          }}
        >
        <path
          d='M18 62 L10 75 L3 84'
          stroke='#7c4a26'
          strokeWidth='4.2'
          strokeLinecap='round'
          strokeLinejoin='round'
          fill='none'
        />
        <path
          d='M24 63 L18 77 L14 87'
          stroke='#5c3418'
          strokeWidth='3.8'
          strokeLinecap='round'
          strokeLinejoin='round'
          fill='none'
        />
        <circle cx='3' cy='84.5' r='2' fill='#29190e' />
        <circle cx='14' cy='87.5' r='2' fill='#29190e' />
      </g>

        {/* Front legs */}
        <g
          className='reindeer-legs-front'
          style={{
            transformBox: 'fill-box',
            transformOrigin: '15% 12%',
            animationDelay: delay,
          }}
        >
        <path
          d='M45 62 L53 74 L62 79'
          stroke='#5c3418'
          strokeWidth='3.8'
          strokeLinecap='round'
          strokeLinejoin='round'
          fill='none'
        />
        <path
          d='M49 61 L58 72 L67 74'
          stroke='#7c4a26'
          strokeWidth='4.2'
          strokeLinecap='round'
          strokeLinejoin='round'
          fill='none'
        />
        <circle cx='62.5' cy='79.5' r='2' fill='#29190e' />
        <circle cx='67.5' cy='74.5' r='2' fill='#29190e' />
      </g>

      {/* Fluffy tail */}
      <path d='M12 52 Q5 48 6 42 Q12 43 15 50 Z' fill='#e8dccb' />

      {/* Torso */}
      <path
        d='M14 55 Q17 44 35 45 Q50 45 55 54 Q52 66 34 65 Q17 65 14 55 Z'
        fill='#9c6137'
      />
      {/* Lighter belly shading */}
      <path
        d='M18 59 Q34 65 49 59 Q44 65 32 65 Q21 65 18 59 Z'
        fill='#c68f60'
        opacity='0.8'
      />

      {/* Neck & head */}
      <path
        d='M46 49 Q52 38 56 30 L64 31 Q62 43 55 55 Z'
        fill='#9c6137'
      />
      <ellipse cx='65' cy='30' rx='10.5' ry='6.2' transform='rotate(-8 65 30)' fill='#9c6137' />
      {/* Muzzle highlight */}
      <ellipse cx='71' cy='30.5' rx='5.2' ry='3.5' fill='#b97f52' />

      {/* Ear */}
      <path d='M57 25 Q50 18 54 14 Q60 17 61 24 Z' fill='#854f2a' />
      <path d='M57 24 Q53 19 55 16 Q58 18 59 23 Z' fill='#d6a37c' opacity='0.7' />

      {/* Antlers */}
      <g stroke='#4a2c16' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' fill='none'>
        <path d='M60 24 L56 12 M57.5 17 L51 15 M56.5 14 L60 9' />
        <path d='M63 23 L66 10 M64.8 16 L71 14 M65.5 12 L63 7' />
      </g>

      {/* Eye */}
      <circle cx='66' cy='28.2' r='1.35' fill='#1c110a' />
      <circle cx='66.4' cy='27.8' r='0.45' fill='#ffffff' />

      {/* Festive collar + jingle bells */}
      <path
        d='M46.5 46.5 Q53 50 57.5 46'
        stroke='#dc2626'
        strokeWidth='3.6'
        strokeLinecap='round'
        fill='none'
      />
      <circle cx='50' cy='50' r='2.1' fill='#fbbf24' stroke='#92400e' strokeWidth='0.6' />
      <circle cx='55.5' cy='49.2' r='2.1' fill='#fbbf24' stroke='#92400e' strokeWidth='0.6' />

      {/* Nose — glowing red for Rudolph */}
      {isRudolph ? (
        <g>
          <circle cx='76.2' cy='29.5' r='8.5' fill='rgba(239, 68, 68, 0.35)' className='rudolph-nose-glow' />
          <circle cx='76.2' cy='29.5' r='3.6' fill='#ef4444' />
          <circle cx='75.2' cy='28.3' r='1.1' fill='#fecaca' />
        </g>
      ) : (
        <circle cx='75.5' cy='29.5' r='2.3' fill='#2b1a10' />
      )}
      </g>
    </g>
  )
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  const inner = radius * 0.32
  ctx.beginPath()
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius : inner
    const angle = (Math.PI / 4) * i
    const px = x + Math.cos(angle) * r
    const py = y + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}

export default function ChristmasSanta() {
  const [enabled] = useSnowEffect()
  const { resolvedTheme } = useTheme()
  const isDarkRef = useRef(true)
  const actorRef = useRef<HTMLDivElement | null>(null)
  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    isDarkRef.current = resolvedTheme !== 'light'
  }, [resolvedTheme])

  useEffect(() => {
    if (!enabled) return

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionQuery.matches) return

    const actor = actorRef.current
    const canvas = trailCanvasRef.current
    if (!actor || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let lastTime = 0
    let isStopped = false

    // Flight state
    let direction: 1 | -1 = 1
    let spriteW = 290
    let spriteH = 76
    let posX = -spriteW - 20
    let baseY = 74
    let speed = 92
    let pauseTimer = 0
    let elapsed = 0
    let sparkAccum = 0
    const sparks: TrailSpark[] = []

    function updateSizing() {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight

      canvas!.width = Math.floor(width * dpr)
      canvas!.height = Math.floor(height * dpr)
      canvas!.style.width = `${width}px`
      canvas!.style.height = `${height}px`
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)

      const isCompact = width < 640
      spriteW = isCompact ? 210 : 292
      spriteH = Math.round(spriteW * (110 / 420))
      actor!.style.width = `${spriteW}px`
      actor!.style.height = `${spriteH}px`
      speed = isCompact ? 76 : Math.max(88, Math.min(130, width / 14))
    }

    function startNewPass(nextDir: 1 | -1) {
      direction = nextDir
      const maxLane = Math.max(72, Math.min(156, height * 0.18))
      baseY = 52 + Math.random() * (maxLane - 52)
      posX = direction === 1 ? -spriteW - 24 : width + 24
      pauseTimer = 0
    }

    function spawnTrailSpark(tailX: number, tailY: number) {
      const palette = isDarkRef.current ? DARK_TRAIL_COLORS : LIGHT_TRAIL_COLORS
      const color = palette[Math.floor(Math.random() * palette.length)]
      const maxLife = 0.55 + Math.random() * 0.65
      sparks.push({
        x: tailX + (Math.random() - 0.5) * 14,
        y: tailY + (Math.random() - 0.5) * 16,
        vx: -direction * (14 + Math.random() * 24) + (Math.random() - 0.5) * 10,
        vy: -8 + Math.random() * 22,
        size: 1.8 + Math.random() * 3.2,
        life: maxLife,
        maxLife,
        color,
        isStar: Math.random() < 0.48,
      })
      if (sparks.length > 90) {
        sparks.splice(0, sparks.length - 90)
      }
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
      window.removeEventListener('resize', updateSizing)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange)
    }

    function onReducedMotionChange(event: MediaQueryListEvent) {
      if (event.matches) {
        actor!.style.visibility = 'hidden'
        ctx!.clearRect(0, 0, width, height)
        cleanup()
      }
    }

    function animate(now: number) {
      if (isStopped || !ctx || !actor) return

      if (document.hidden) {
        rafId = window.requestAnimationFrame(animate)
        return
      }

      if (lastTime === 0) lastTime = now
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      elapsed += dt

      if (pauseTimer > 0) {
        pauseTimer -= dt
        actor.style.visibility = 'hidden'
        if (pauseTimer <= 0) {
          startNewPass(direction === 1 ? -1 : 1)
        }
      } else {
        actor.style.visibility = 'visible'
        posX += direction * speed * dt
        const bobY = Math.sin(elapsed * 2.15) * 9 + Math.sin(elapsed * 0.9) * 4
        const curY = baseY + bobY
        const tilt = Math.cos(elapsed * 2.15) * 2.4

        actor.style.transform = `translate3d(${posX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scaleX(${direction}) rotate(${tilt.toFixed(2)}deg)`

        // Emit shimmering stardust behind the sleigh runners
        sparkAccum += dt
        const emitInterval = 0.032
        while (sparkAccum >= emitInterval) {
          sparkAccum -= emitInterval
          const tailX = direction === 1 ? posX + spriteW * 0.05 : posX + spriteW * 0.95
          const tailY = curY + spriteH * 0.72
          spawnTrailSpark(tailX, tailY)
        }

        // Check off-screen boundary to turn around for next pass
        if (direction === 1 && posX > width + 36) {
          pauseTimer = 2.0 + Math.random() * 1.8
        } else if (direction === -1 && posX < -spriteW - 36) {
          pauseTimer = 2.0 + Math.random() * 1.8
        }
      }

      // Render stardust trail
      ctx.clearRect(0, 0, width, height)
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i]
        spark.life -= dt
        if (spark.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        spark.vy += 12 * dt

        const progress = spark.life / spark.maxLife
        ctx.globalAlpha = progress * (isDarkRef.current ? 0.85 : 0.7)
        ctx.fillStyle = spark.color
        if (spark.isStar) {
          drawFourPointStar(ctx, spark.x, spark.y, spark.size * (0.65 + progress * 0.6))
        } else {
          ctx.beginPath()
          ctx.arc(spark.x, spark.y, spark.size * 0.55 * progress, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1

      rafId = window.requestAnimationFrame(animate)
    }

    updateSizing()
    // Start smoothly near the left edge so Santa appears right away
    baseY = 68
    posX = Math.max(-spriteW * 0.6, -120)
    actor.style.visibility = 'visible'

    window.addEventListener('resize', updateSizing)
    document.addEventListener('visibilitychange', onVisibilityChange)
    reducedMotionQuery.addEventListener('change', onReducedMotionChange)
    rafId = window.requestAnimationFrame(animate)

    return cleanup
  }, [enabled])

  if (!enabled) return null

  return (
    <>
      <canvas
        ref={trailCanvasRef}
        aria-hidden='true'
        className='fixed inset-0 pointer-events-none z-[41]'
      />
      <div
        ref={actorRef}
        aria-hidden='true'
        className='fixed top-0 left-0 pointer-events-none z-[42] will-change-transform drop-shadow-[0_4px_12px_rgba(250,204,21,0.28)] dark:drop-shadow-[0_4px_14px_rgba(253,224,71,0.34)]'
        style={{ visibility: 'hidden' }}
      >
        <svg
          viewBox='0 0 420 110'
          className='w-full h-full overflow-visible'
          fill='none'
          xmlns='http://www.w3.org/2000/svg'
        >
          {/* Reins connecting sleigh and reindeer team */}
          <path
            d='M90 50 Q140 62 194 48 Q242 60 286 46 Q334 57 376 47'
            stroke='#f59e0b'
            strokeWidth='1.7'
            strokeLinecap='round'
            fill='none'
            opacity='0.9'
          />
          <path
            d='M104 60 Q148 67 194 50'
            stroke='#d97706'
            strokeWidth='1.2'
            strokeLinecap='round'
            fill='none'
            opacity='0.75'
          />

          {/* Three prancing reindeer (front lead is Rudolph) */}
          {REINDEER_CONFIGS.map((deer) => (
            <Reindeer
              key={deer.x}
              x={deer.x}
              y={deer.y}
              delay={deer.delay}
              isRudolph={deer.isRudolph}
            />
          ))}

          {/* Sleigh + overflowing gift sack + Santa */}
          <g className='santa-sleigh-group'>
            {/* Curved golden runners */}
            <path
              d='M16 82 Q7 84 11 90 Q17 94 26 93 L98 93 Q114 93 119 78 Q121 71 114 70 Q109 70 110 76'
              stroke='#fbbf24'
              strokeWidth='3.6'
              strokeLinecap='round'
              strokeLinejoin='round'
              fill='none'
            />
            <path
              d='M34 93 L38 77 M80 93 L84 77'
              stroke='#d97706'
              strokeWidth='3.2'
              strokeLinecap='round'
            />

            {/* Gift sack and colorful wrapped presents */}
            <path
              d='M20 71 Q13 54 24 46 Q36 42 46 53 L46 72 Z'
              fill='#15803d'
            />
            <path
              d='M23 47 Q20 40 26 39 Q31 40 31 46'
              stroke='#166534'
              strokeWidth='2'
              fill='#15803d'
            />
            {/* Red gift box */}
            <rect x='25' y='34' width='13' height='12' rx='1.5' fill='#ef4444' transform='rotate(-12 31 40)' />
            <path d='M30.5 34 L32 45.5 M25.5 39 L37 40' stroke='#fde047' strokeWidth='1.8' transform='rotate(-12 31 40)' />
            {/* Blue/gold gift box */}
            <rect x='36' y='39' width='11' height='10' rx='1.5' fill='#3b82f6' transform='rotate(14 41 44)' />
            <path d='M41.5 39 L41.5 49 M36 44 L47 44' stroke='#fde68a' strokeWidth='1.6' transform='rotate(14 41 44)' />

            {/* Santa Claus */}
            <g>
              {/* Waving back arm */}
              <g
                className='santa-wave-arm'
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: '20% 87%',
                }}
              >
                <path
                  d='M72 46 L81 30'
                  stroke='#dc2626'
                  strokeWidth='7'
                  strokeLinecap='round'
                />
                <circle cx='81' cy='30' r='3.8' fill='#ffffff' />
                <circle cx='83' cy='26.5' r='3.4' fill='#991b1b' />
              </g>

              {/* Torso */}
              <path
                d='M50 66 Q50 45 64 43 Q78 44 79 66 Z'
                fill='#dc2626'
              />
              {/* Coat front white fur strip */}
              <rect x='62' y='44' width='5' height='21' rx='2' fill='#ffffff' opacity='0.95' />
              {/* Black belt & gold buckle */}
              <rect x='50' y='56' width='29' height='4.5' rx='1.5' fill='#1f2937' />
              <rect x='62' y='55.2' width='6.5' height='6' rx='1' fill='none' stroke='#fbbf24' strokeWidth='1.6' />

              {/* Forward arm holding reins */}
              <path
                d='M70 49 L89 50'
                stroke='#b91c1c'
                strokeWidth='6.5'
                strokeLinecap='round'
              />
              <circle cx='89' cy='50' r='3.4' fill='#ffffff' />
              <circle cx='91.5' cy='50' r='3' fill='#7f1d1d' />

              {/* Head */}
              <circle cx='66' cy='35.5' r='8.2' fill='#fde2c4' />
              {/* Rosy cheek & cheerful eye */}
              <circle cx='69.5' cy='36.5' r='1.7' fill='#f87171' opacity='0.55' />
              <circle cx='69.8' cy='33.5' r='1.1' fill='#1f2937' />

              {/* Fluffy white beard & mustache */}
              <path
                d='M58 37 Q56 49 67 51 Q77 49 75 37 Q70 41 66 40 Q62 41 58 37 Z'
                fill='#ffffff'
              />
              <path
                d='M62 37.5 Q66 35.5 72.5 37.5'
                stroke='#f3f4f6'
                strokeWidth='2.4'
                strokeLinecap='round'
              />

              {/* Santa hat */}
              <path
                d='M57 31 Q54 18 46 21 Q52 13 64 16 Q72 19 73.5 30 Z'
                fill='#dc2626'
              />
              {/* Hat fur brim */}
              <rect x='56.2' y='28.2' width='18.5' height='5.2' rx='2.6' fill='#ffffff' />
              {/* Hat pom-pom */}
              <circle cx='46' cy='21' r='3.4' fill='#ffffff' />
            </g>

            {/* Classic crimson sleigh body */}
            <path
              d='M13 40 Q18 35 23 42 Q26 57 42 60 L78 60 Q95 60 105 49 Q111 43 113 48 Q112 63 102 74 Q94 82 78 82 L31 82 Q16 82 14 66 Q12 52 13 40 Z'
              fill='#b91c1c'
            />
            {/* Inner bevel shine */}
            <path
              d='M20 67 L81 67 Q94 67 101 58'
              stroke='#ef4444'
              strokeWidth='3'
              strokeLinecap='round'
              opacity='0.6'
              fill='none'
            />
            {/* Golden sleigh trim */}
            <path
              d='M13 40 Q18 35 23 42 Q26 57 42 60 L78 60 Q95 60 105 49 Q111 43 113 48'
              stroke='#fbbf24'
              strokeWidth='2.8'
              strokeLinecap='round'
              fill='none'
            />
            {/* Golden decorative scroll */}
            <path
              d='M26 74 Q42 79 58 73 Q74 68 90 74'
              stroke='#fde047'
              strokeWidth='1.8'
              strokeLinecap='round'
              fill='none'
              opacity='0.85'
            />
          </g>
        </svg>
      </div>
    </>
  )
}
