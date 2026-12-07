import { useI18n } from '../../i18n'

/**
 * Sarthi mark: a compass-guide icon — dark navy circle with a saffron north arrow,
 * representing "guidance" (saarthi = one who guides the chariot).
 * 3D effect via radial highlight. Drawn in pure SVG, no external assets.
 */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="lm-bg" x1="0.25" y1="0" x2="0.75" y2="1">
          <stop offset="0%" stopColor="#1d3b60" />
          <stop offset="100%" stopColor="#0a1f38" />
        </linearGradient>
        <radialGradient id="lm-shine" cx="35%" cy="28%" r="58%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      {/* Background */}
      <circle cx="20" cy="20" r="19.5" fill="url(#lm-bg)" />
      <circle cx="20" cy="20" r="19.5" fill="url(#lm-shine)" />
      {/* Outer decorative ring */}
      <circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      {/* Tick marks (compass degrees) */}
      {[0,45,90,135,180,225,270,315].map((deg, i) => {
        const r1 = 15, r2 = i % 2 === 0 ? 17 : 16
        const a = (deg - 90) * Math.PI / 180
        return (
          <line key={deg}
            x1={20 + r1 * Math.cos(a)} y1={20 + r1 * Math.sin(a)}
            x2={20 + r2 * Math.cos(a)} y2={20 + r2 * Math.sin(a)}
            stroke="rgba(255,255,255,0.3)" strokeWidth={i % 2 === 0 ? 1.2 : 0.8} />
        )
      })}
      {/* South arrow (white) */}
      <polygon points="20,34 22,22.5 20,25.5 18,22.5" fill="rgba(255,255,255,0.55)" />
      {/* East arrow (subtle) */}
      <polygon points="34,20 21.5,18 24.5,20 21.5,22" fill="rgba(255,255,255,0.28)" />
      {/* West arrow (subtle) */}
      <polygon points="6,20 18.5,22 15.5,20 18.5,18" fill="rgba(255,255,255,0.28)" />
      {/* North arrow (saffron — primary direction) */}
      <polygon points="20,5.5 22.5,19 20,15.5 17.5,19" fill="#c2410c" />
      {/* North tip glow */}
      <circle cx="20" cy="6" r="2" fill="#f97316" opacity="0.5" />
      {/* Center hub */}
      <circle cx="20" cy="20" r="3.8" fill="white" />
      <circle cx="20" cy="20" r="2.2" fill="#c2410c" />
      <circle cx="20" cy="20" r="0.9" fill="white" />
    </svg>
  )
}

export default function Logo({ inverted = false, showTagline = true }: { inverted?: boolean; showTagline?: boolean }) {
  const { t } = useI18n()
  return (
    <span className={`s-logo ${inverted ? 's-logo--inverted' : ''}`}>
      <LogoMark />
      <span className="s-logo__text">
        <span className="s-logo__name">{t('app.name')}</span>
        {showTagline && <span className="s-logo__tagline">{t('app.tagline')}</span>}
      </span>
    </span>
  )
}
