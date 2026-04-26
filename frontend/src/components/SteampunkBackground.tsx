import React from 'react'

interface GearProps {
  x: number
  y: number
  r: number
  teeth: number
  speed: number
  reverse?: boolean
  opacity?: number
}

const Gear: React.FC<GearProps> = ({ x, y, r, teeth, speed, reverse = false, opacity = 0.12 }) => {
  const toothH = r * 0.22
  const innerR = r * 0.62
  const holeR = r * 0.22

  // Build gear path
  const points: string[] = []
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * Math.PI * 2
    const nextAngle = ((i + 0.5) / teeth) * Math.PI * 2
    const midAngle = ((i + 0.25) / teeth) * Math.PI * 2
    const midAngle2 = ((i + 0.75) / teeth) * Math.PI * 2

    const ox = Math.cos(angle) * innerR
    const oy = Math.sin(angle) * innerR
    const tx1 = Math.cos(midAngle) * (r + toothH)
    const ty1 = Math.sin(midAngle) * (r + toothH)
    const tx2 = Math.cos(midAngle2) * (r + toothH)
    const ty2 = Math.sin(midAngle2) * (r + toothH)
    const ex = Math.cos(nextAngle) * innerR
    const ey = Math.sin(nextAngle) * innerR

    if (i === 0) points.push(`M ${ox} ${oy}`)
    points.push(`L ${tx1} ${ty1} L ${tx2} ${ty2} L ${ex} ${ey}`)
  }
  points.push('Z')

  const animStyle: React.CSSProperties = {
    transformOrigin: `${x}px ${y}px`,
    animation: `${reverse ? 'gear-spin-reverse' : 'gear-spin'} ${speed}s linear infinite`,
  }

  return (
    <g style={animStyle} opacity={opacity}>
      <path
        d={points.join(' ')}
        transform={`translate(${x}, ${y})`}
        fill="none"
        stroke="#B87333"
        strokeWidth="1.5"
      />
      <circle cx={x} cy={y} r={innerR} fill="none" stroke="#B87333" strokeWidth="1" />
      <circle cx={x} cy={y} r={holeR} fill="none" stroke="#D4AF37" strokeWidth="0.8" />
      {/* Spokes */}
      {[0, 1, 2, 3].map(i => {
        const a = (i / 4) * Math.PI * 2
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * holeR}
            y1={y + Math.sin(a) * holeR}
            x2={x + Math.cos(a) * innerR * 0.85}
            y2={y + Math.sin(a) * innerR * 0.85}
            stroke="#B87333"
            strokeWidth="0.8"
            opacity="0.7"
          />
        )
      })}
    </g>
  )
}

const SteampunkBackground: React.FC = () => {
  return (
    <svg
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="bgGlow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#3D2010" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#1A1209" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bgGlow)" />

      {/* Large gears - corners */}
      <Gear x={-30}  y={80}   r={90}  teeth={18} speed={28} opacity={0.09} />
      <Gear x={120}  y={60}   r={45}  teeth={10} speed={14} reverse opacity={0.07} />
      <Gear x={1500} y={120}  r={110} teeth={22} speed={35} opacity={0.08} />
      <Gear x={1350} y={90}   r={55}  teeth={12} speed={18} reverse opacity={0.07} />

      {/* Bottom gears */}
      <Gear x={80}   y={900}  r={75}  teeth={15} speed={22} opacity={0.07} />
      <Gear x={1450} y={850}  r={95}  teeth={19} speed={30} reverse opacity={0.07} />
      <Gear x={1300} y={920}  r={48}  teeth={10} speed={15} opacity={0.06} />

      {/* Mid gears */}
      <Gear x={1480} y={450}  r={60}  teeth={13} speed={20} opacity={0.055} />
      <Gear x={20}   y={500}  r={50}  teeth={11} speed={17} reverse opacity={0.055} />

      {/* Decorative pipe lines */}
      <line x1="0" y1="160" x2="200" y2="160" stroke="#B87333" strokeWidth="2" opacity="0.07" />
      <line x1="0" y1="164" x2="200" y2="164" stroke="#D4AF37" strokeWidth="0.5" opacity="0.05" />
      <circle cx="200" cy="162" r="6" fill="none" stroke="#B87333" strokeWidth="1.5" opacity="0.08" />
    </svg>
  )
}

export default SteampunkBackground
