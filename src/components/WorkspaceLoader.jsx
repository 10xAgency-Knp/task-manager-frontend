import React from "react";

/**
 * Animated 10X CRM Workspace Loader (Obsidian Glass) displayed during app bootstrap.
 */
export default function WorkspaceLoader() {
  return (
    <div className="loader" role="status" aria-live="polite" aria-label="Loading CRM Workspace">
      <div className="fullpage-glass-bg" aria-hidden="true">
        <div className="page-orb page-orb-1" />
        <div className="page-orb page-orb-2" />
        <div className="page-orb page-orb-3" />
        <div className="page-gloss-tint" />
        <div className="page-gloss-sheen" />
      </div>

      <div style={{ position: "relative", zIndex: 1, width: "min(460px, 92vw)", height: "min(460px, 92vw)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg
          id="loader-svg"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 600 600"
          width="100%"
          height="100%"
          role="img"
          aria-label="10X CRM Workspace Loader"
        >
          <defs>
            <style>{`
              .svg-title {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-weight: 700;
                font-size: 20px;
                fill: #f1f5f9;
                letter-spacing: -0.02em;
              }
              .svg-subtitle {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-weight: 500;
                font-size: 13.5px;
                fill: #94a3b8;
                letter-spacing: -0.01em;
              }
              .svg-badge-text {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-weight: 800;
                font-size: 13.5px;
                fill: #0f3d6e;
                letter-spacing: -0.02em;
              }

              .intro-logo {
                transform-origin: 300px 265px;
                animation: logoIntro 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
              }
              @keyframes logoIntro {
                0% { opacity: 0; transform: scale(0.9); }
                100% { opacity: 1; transform: scale(1); }
              }

              .intro-arcs {
                stroke-dasharray: 1400;
                stroke-dashoffset: 0;
                animation: arcsDrawIn 0.6s cubic-bezier(0.25, 0.1, 0.25, 1) forwards;
              }
              @keyframes arcsDrawIn {
                0% { opacity: 0; stroke-dashoffset: 300; }
                100% { opacity: 1; stroke-dashoffset: 0; }
              }

              .orbit-hairline-ccw {
                transform-origin: 300px 272px;
                animation: spinCCW 20s linear infinite;
              }
              .orbit-sat-cw {
                transform-origin: 300px 272px;
                animation: spinCW 16s linear infinite;
              }
              .orbit-sat-ccw {
                transform-origin: 300px 272px;
                animation: spinCCW 22s linear infinite;
              }
              @keyframes spinCW {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
              }
              @keyframes spinCCW {
                from { transform: rotate(0deg); }
                to { transform: rotate(-360deg); }
              }

              .sat-twinkle-1 { animation: twinkleSoft 2.4s ease-in-out infinite; }
              .sat-twinkle-2 { animation: twinkleSoft 3.0s ease-in-out 0.6s infinite; }
              .sat-twinkle-3 { animation: twinkleSoft 2.2s ease-in-out 1.1s infinite; }
              .sat-twinkle-4 { animation: twinkleSoft 2.8s ease-in-out 1.6s infinite; }
              @keyframes twinkleSoft {
                0%, 100% { opacity: 0.4; }
                50% { opacity: 1; }
              }

              .orbit-comets-cw {
                transform-origin: 300px 272px;
                animation: spinCW 12s linear infinite;
              }
              .comet-tail-breathe {
                animation: cometBreathe 2.0s ease-in-out infinite;
              }
              @keyframes cometBreathe {
                0%, 100% { stroke-dashoffset: 0; }
                50% { stroke-dashoffset: -10; }
              }
              .comet-orb-pulse {
                animation: orbPulse 2.0s ease-in-out infinite;
              }
              @keyframes orbPulse {
                0%, 100% { opacity: 0.8; }
                50% { opacity: 1; }
              }

              .data-stem-1 { transform-origin: 288px 432px; animation: stemPulse 1.4s ease-in-out infinite; }
              .data-stem-2 { transform-origin: 296px 432px; animation: stemPulse 1.6s ease-in-out 0.3s infinite; }
              .data-stem-3 { transform-origin: 304px 432px; animation: stemPulse 1.3s ease-in-out 0.6s infinite; }
              .data-stem-4 { transform-origin: 312px 432px; animation: stemPulse 1.7s ease-in-out 0.2s infinite; }
              @keyframes stemPulse {
                0%, 100% { transform: scaleY(0.6); }
                50% { transform: scaleY(1); }
              }

              .data-dot-1 { animation: dotAscend 1.5s ease-out infinite; }
              .data-dot-2 { animation: dotAscend 1.5s ease-out 0.4s infinite; }
              .data-dot-3 { animation: dotAscend 1.5s ease-out 0.8s infinite; }
              .data-dot-4 { animation: dotAscend 1.5s ease-out 1.1s infinite; }
              @keyframes dotAscend {
                0% { transform: translateY(0px); opacity: 0.9; }
                100% { transform: translateY(-18px); opacity: 0; }
              }

              .hero-ellipse-streak {
                stroke-dasharray: 145 343;
                stroke-dashoffset: 488;
                animation: heroOrbitTravel 2.4s linear infinite;
              }
              .hero-ellipse-core {
                stroke-dasharray: 85 403;
                stroke-dashoffset: 488;
                animation: heroOrbitTravel 2.4s linear infinite;
              }
              @keyframes heroOrbitTravel {
                0% { stroke-dashoffset: 488; }
                100% { stroke-dashoffset: 0; }
              }

              .x-surface-glint {
                animation: xSurfaceSweep 2.4s linear infinite;
              }
              @keyframes xSurfaceSweep {
                0% { transform: translate(-75px, 35px); opacity: 0; }
                15% { opacity: 0.75; }
                45% { transform: translate(65px, -30px); opacity: 0.85; }
                55% { opacity: 0; }
                100% { transform: translate(65px, -30px); opacity: 0; }
              }

              .hero-secondary-trail {
                stroke-dasharray: 120 390;
                animation: secondaryTrailPulse 3.6s ease-in-out infinite;
              }
              @keyframes secondaryTrailPulse {
                0%, 100% { opacity: 0.3; stroke-dashoffset: 0; }
                50% { opacity: 0.7; stroke-dashoffset: -40; }
              }

              .logo-float {
                animation: floatY 4.0s ease-in-out infinite;
              }
              @keyframes floatY {
                0%, 100% { transform: translateY(-3px); }
                50% { transform: translateY(3px); }
              }

              .num1-sheen {
                animation: sheenSlide 4.0s ease-in-out infinite;
              }
              @keyframes sheenSlide {
                0%, 65% { transform: translateX(-60px); opacity: 0; }
                75% { opacity: 0.45; }
                95% { transform: translateX(70px); opacity: 0; }
                100% { transform: translateX(70px); opacity: 0; }
              }

              .px-in-1 { animation: pxTwinkle 1.4s ease-in-out infinite; }
              .px-in-2 { animation: pxTwinkle 1.8s ease-in-out 0.3s infinite; }
              .px-in-3 { animation: pxTwinkle 1.3s ease-in-out 0.7s infinite; }
              .px-in-4 { animation: pxTwinkle 1.9s ease-in-out 0.2s infinite; }
              .px-in-5 { animation: pxTwinkle 1.5s ease-in-out 0.9s infinite; }
              .px-in-6 { animation: pxTwinkle 2.0s ease-in-out 0.5s infinite; }
              @keyframes pxTwinkle {
                0%, 100% { opacity: 0.35; }
                50% { opacity: 1; }
              }

              .px-emit-1 { animation: pxEmitA 2.0s ease-out infinite; }
              .px-emit-2 { animation: pxEmitB 2.2s ease-out 0.4s infinite; }
              .px-emit-3 { animation: pxEmitA 1.9s ease-out 0.8s infinite; }
              .px-emit-4 { animation: pxEmitB 2.4s ease-out 1.2s infinite; }
              .px-emit-5 { animation: pxEmitA 2.1s ease-out 1.5s infinite; }
              .px-emit-6 { animation: pxEmitB 1.8s ease-out 0.2s infinite; }
              .px-emit-7 { animation: pxEmitA 2.3s ease-out 1.0s infinite; }
              @keyframes pxEmitA {
                0% { transform: translate(0px, 0px) scale(1); opacity: 1; }
                100% { transform: translate(14px, -14px) scale(0.2); opacity: 0; }
              }
              @keyframes pxEmitB {
                0% { transform: translate(0px, 0px) scale(1); opacity: 1; }
                100% { transform: translate(18px, -18px) scale(0.2); opacity: 0; }
              }

              .x-diag-streak {
                animation: xDiagSlide 4.0s ease-in-out infinite;
              }
              @keyframes xDiagSlide {
                0% { transform: translate(-45px, 60px); opacity: 0; }
                10% { opacity: 0.9; }
                38% { transform: translate(45px, -60px); opacity: 0.85; }
                42%, 100% { transform: translate(45px, -60px); opacity: 0; }
              }

              .x-sparkle-1 {
                transform-origin: 334px 232px;
                animation: sparkleSpin 1.8s ease-in-out infinite;
              }
              .x-sparkle-2 {
                transform-origin: 256px 320px;
                animation: sparkleSpin 2.1s ease-in-out 0.8s infinite;
              }
              @keyframes sparkleSpin {
                0%, 100% { transform: scale(0) rotate(0deg); opacity: 0; }
                50% { transform: scale(1) rotate(45deg); opacity: 1; }
              }

              .iso-cube-1 {
                transform-origin: 356px 282px;
                animation: cubeBob1 3.2s ease-in-out infinite;
              }
              .iso-cube-2 {
                transform-origin: 373px 294px;
                animation: cubeBob2 3.8s ease-in-out 0.6s infinite;
              }
              @keyframes cubeBob1 {
                0%, 100% { transform: translateY(-4px) rotate(-6deg); opacity: 0.72; }
                50% { transform: translateY(4px) rotate(6deg); opacity: 1; }
              }
              @keyframes cubeBob2 {
                0%, 100% { transform: translateY(4px) rotate(7deg); opacity: 1; }
                50% { transform: translateY(-4px) rotate(-7deg); opacity: 0.7; }
              }

              .main-ring-orbit {
                transform-origin: 300px 272px;
                animation: spinCW 2.4s linear infinite;
              }
              .white-overlay-shimmer {
                animation: overlayPulse 1.8s ease-in-out infinite;
              }
              @keyframes overlayPulse {
                0%, 100% { opacity: 0.75; }
                50% { opacity: 1; }
              }
              .tip-glow-pulse {
                transform-origin: 0px 0px;
                animation: tipBreath 1.6s ease-in-out infinite;
              }
              @keyframes tipBreath {
                0%, 100% { transform: scale(0.9); opacity: 0.75; }
                50% { transform: scale(1.2); opacity: 1; }
              }

              .badge-ripple {
                transform-origin: 300px 440px;
                fill: none;
                stroke: url(#rippleGrad);
                stroke-width: 1.8;
              }
              .ripple-1 { animation: rippleOut 2.1s ease-out 0s infinite; }
              .ripple-2 { animation: rippleOut 2.1s ease-out 0.7s infinite; }
              .ripple-3 { animation: rippleOut 2.1s ease-out 1.4s infinite; }
              @keyframes rippleOut {
                0% { transform: scale(1); opacity: 0.65; }
                100% { transform: scale(1.75); opacity: 0; }
              }

              .badge-idle {
                transform-origin: 300px 440px;
                animation: badgeBreath 2.4s ease-in-out infinite;
              }
              @keyframes badgeBreath {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.018); }
              }

              .dot-step-1 { animation: dot1 1.2s steps(1, end) infinite; }
              .dot-step-2 { animation: dot2 1.2s steps(1, end) infinite; }
              .dot-step-3 { animation: dot3 1.2s steps(1, end) infinite; }
              @keyframes dot1 {
                0%, 24.9% { opacity: 0; }
                25%, 100% { opacity: 1; }
              }
              @keyframes dot2 {
                0%, 49.9% { opacity: 0; }
                50%, 100% { opacity: 1; }
              }
              @keyframes dot3 {
                0%, 74.9% { opacity: 0; }
                75%, 100% { opacity: 1; }
              }
            `}</style>

            <filter id="badgeShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0ea5e9" floodOpacity="0.28" />
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#020617" floodOpacity="0.35" />
            </filter>

            <filter id="cyanBloom" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur1" />
              <feGaussianBlur stdDeviation="2" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="softOrbGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="softBackGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <linearGradient id="hairlineGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0.4" />
            </linearGradient>

            <linearGradient id="cometCyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="65%" stopColor="#22d3ee" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#e0f2fe" stopOpacity="1" />
            </linearGradient>

            <linearGradient id="cometBlueGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
              <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#e0f2fe" stopOpacity="1" />
            </linearGradient>

            <linearGradient id="cometGreenGrad" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0" />
              <stop offset="65%" stopColor="#4ade80" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#dcfce7" stopOpacity="1" />
            </linearGradient>

            <linearGradient id="num1Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>

            <linearGradient id="num0Grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#169be8" />
              <stop offset="55%" stopColor="#0c74c7" />
              <stop offset="100%" stopColor="#08488a" />
            </linearGradient>

            <linearGradient id="greenXGrad" x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#69e32c" />
              <stop offset="48%" stopColor="#43c627" />
              <stop offset="100%" stopColor="#29b22e" />
            </linearGradient>

            <linearGradient id="heroStreakGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="50%" stopColor="#a5f3fc" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>

            <radialGradient id="xSurfaceGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#22d3ee" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="progQ1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0b5fb8" />
              <stop offset="55%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
            <linearGradient id="progQ2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="45%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#43c627" />
            </linearGradient>
            <linearGradient id="progQ3" x1="100%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#43c627" />
              <stop offset="35%" stopColor="#14b8a6" />
              <stop offset="75%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0a4c94" />
            </linearGradient>
            <linearGradient id="progQ4" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0a4c94" />
              <stop offset="100%" stopColor="#0b5fb8" />
            </linearGradient>

            <linearGradient id="whiteOverlayGrad" x1="50%" y1="0%" x2="15%" y2="85%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
              <stop offset="45%" stopColor="#e0f2fe" stopOpacity="0.65" />
              <stop offset="85%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>

            <radialGradient id="tipGlowGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.85" />
              <stop offset="70%" stopColor="#0ea5e9" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="badgeFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e8f4fc" />
            </linearGradient>

            <linearGradient id="rippleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.3" />
            </linearGradient>

            <linearGradient id="dataStemGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.85" />
            </linearGradient>

            <clipPath id="dataColumnsClip">
              <rect x="275" y="340" width="50" height="80" />
            </clipPath>

            <mask id="heroBackMask">
              <rect x="0" y="0" width="600" height="600" fill="#000000" />
              <rect x="140" y="180" width="320" height="105" fill="#ffffff" transform="rotate(-26 300 285)" />
            </mask>

            <mask id="heroFrontMask">
              <rect x="0" y="0" width="600" height="600" fill="#000000" />
              <rect x="140" y="285" width="320" height="110" fill="#ffffff" transform="rotate(-26 300 285)" />
            </mask>

            <clipPath id="num1Clip">
              <path d="M 218 205 L 239 205 L 231 258 L 214 258 L 220 218 L 211 218 Z" />
            </clipPath>

            <clipPath id="greenXClip">
              <path d="M 320 205 L 368 205 L 328 268 L 366 336 L 317 336 L 296 294 L 266 336 L 218 336 L 273 266 L 320 205 Z" />
            </clipPath>

            <mask id="orbitArcMask">
              <rect x="0" y="0" width="600" height="600" fill="#000000" />
              <circle cx="300" cy="272" r="168" fill="none" stroke="#ffffff" strokeWidth="20" strokeLinecap="round" strokeDasharray="718.38 1055.58" strokeDashoffset="0" transform="rotate(-90 300 272)" />
            </mask>

            <path id="heroOrbitPath" d="M 188 285 A 112 34 0 1 0 412 285 A 112 34 0 1 0 188 285 Z" />
          </defs>

          <g id="layer-2-outer-hairlines" className="intro-arcs">
            <g className="orbit-hairline-ccw">
              <circle cx="300" cy="272" r="210" fill="none" stroke="url(#hairlineGrad1)" strokeWidth="1.2" strokeDasharray="145 185 110 220 90 570" strokeLinecap="round" opacity="0.7" />
              <circle cx="300" cy="272" r="196" fill="none" stroke="#64748b" strokeWidth="0.9" strokeDasharray="95 260 130 210 75 460" strokeLinecap="round" opacity="0.38" />
            </g>
            <g className="orbit-sat-cw">
              <circle cx="172" cy="116" r="3" fill="#38bdf8" className="sat-twinkle-1" />
              <circle cx="486" cy="196" r="2.5" fill="#22d3ee" className="sat-twinkle-2" />
              <circle cx="436" cy="436" r="3.2" fill="#4ade80" className="sat-twinkle-3" />
              <circle cx="122" cy="364" r="2.8" fill="#0ea5e9" className="sat-twinkle-4" />
            </g>
            <g className="orbit-sat-ccw">
              <circle cx="398" cy="86" r="2.2" fill="#0ea5e9" className="sat-twinkle-2" />
              <circle cx="512" cy="336" r="2.8" fill="#22c55e" className="sat-twinkle-4" />
              <circle cx="210" cy="460" r="2.4" fill="#38bdf8" className="sat-twinkle-1" />
              <circle cx="96" cy="216" r="3" fill="#0284c7" className="sat-twinkle-3" />
            </g>
          </g>

          <g id="layer-3-comet-arcs" className="orbit-comets-cw">
            <path d="M 342 82 A 194 194 0 0 1 464 170" fill="none" stroke="url(#cometCyanGrad)" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="170 40" className="comet-tail-breathe" />
            <g style={{ mixBlendMode: "screen" }} className="comet-orb-pulse">
              <circle cx="464" cy="170" r="7" fill="#22d3ee" filter="url(#softOrbGlow)" opacity="0.85" />
              <circle cx="464" cy="170" r="3" fill="#ffffff" />
            </g>
            <path d="M 114 328 A 194 194 0 0 1 162 134" fill="none" stroke="url(#cometBlueGrad)" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="210 40" className="comet-tail-breathe" />
            <g style={{ mixBlendMode: "screen" }} className="comet-orb-pulse">
              <circle cx="162" cy="134" r="7" fill="#38bdf8" filter="url(#softOrbGlow)" opacity="0.85" />
              <circle cx="162" cy="134" r="3" fill="#ffffff" />
            </g>
            <path d="M 488 320 A 194 194 0 0 1 398 440" fill="none" stroke="url(#cometGreenGrad)" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="165 40" className="comet-tail-breathe" />
            <g style={{ mixBlendMode: "screen" }} className="comet-orb-pulse">
              <circle cx="398" cy="440" r="7" fill="#4ade80" filter="url(#softOrbGlow)" opacity="0.85" />
              <circle cx="398" cy="440" r="3" fill="#ffffff" />
            </g>
          </g>

          <g id="layer-4-base-track">
            <circle cx="300" cy="272" r="168" fill="none" stroke="#152942" strokeWidth="18" />
            <circle cx="300" cy="272" r="176" fill="none" stroke="#1e3a5f" strokeWidth="1.5" />
            <circle cx="300" cy="272" r="160" fill="none" stroke="#0f1e33" strokeWidth="1" opacity="0.7" />
          </g>

          <g id="layer-5-data-columns" clipPath="url(#dataColumnsClip)">
            <rect x="286" y="376" width="3.2" height="56" rx="1.6" fill="url(#dataStemGrad)" className="data-stem-1" />
            <rect x="294.5" y="366" width="3.2" height="66" rx="1.6" fill="url(#dataStemGrad)" className="data-stem-2" />
            <rect x="302.5" y="372" width="3.2" height="60" rx="1.6" fill="url(#dataStemGrad)" className="data-stem-3" />
            <rect x="310.5" y="380" width="3.2" height="52" rx="1.6" fill="url(#dataStemGrad)" className="data-stem-4" />
            <rect x="286" y="366" width="3.2" height="3.2" rx="0.5" fill="#38bdf8" className="data-dot-1" />
            <rect x="294.5" y="356" width="3.2" height="3.2" rx="0.5" fill="#22d3ee" className="data-dot-2" />
            <rect x="302.5" y="362" width="3.2" height="3.2" rx="0.5" fill="#7dd3fc" className="data-dot-3" />
            <rect x="310.5" y="370" width="3.2" height="3.2" rx="0.5" fill="#38bdf8" className="data-dot-4" />
          </g>

          <g id="layer-6-hero-orbit-back" mask="url(#heroBackMask)" opacity="0.52">
            <g transform="rotate(-26 300 285)">
              <ellipse cx="300" cy="285" rx="112" ry="34" fill="none" stroke="#38bdf8" strokeWidth="2" opacity="0.35" />
              <ellipse cx="300" cy="285" rx="112" ry="34" fill="none" stroke="url(#heroStreakGrad)" strokeWidth="4" strokeLinecap="round" className="hero-ellipse-streak" filter="url(#softBackGlow)" />
              <ellipse cx="300" cy="285" rx="112" ry="34" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" className="hero-ellipse-core" opacity="0.7" />
            </g>
          </g>

          <g id="layer-7-logo-group" className="intro-logo">
            <g className="logo-float">
              <path d="M 218 205 L 239 205 L 231 258 L 214 258 L 220 218 L 211 218 Z" fill="url(#num1Grad)" />
              <g clipPath="url(#num1Clip)">
                <polygon points="205,200 220,200 208,265 193,265" fill="#ffffff" className="num1-sheen" />
              </g>
              <circle cx="268" cy="231" r="27" fill="url(#num0Grad)" />
              <circle cx="268" cy="231" r="19" fill="#ffffff" opacity="0.14" />
              <circle cx="268" cy="231" r="14.5" fill="#0b4f8a" opacity="0.65" />
              <g fill="#ffffff">
                <rect x="256" y="220" width="4.5" height="4.5" rx="0.8" className="px-in-1" />
                <rect x="264" y="217" width="3.5" height="3.5" rx="0.6" className="px-in-2" />
                <rect x="272" y="222" width="4.2" height="4.2" rx="0.8" className="px-in-3" />
                <rect x="260" y="229" width="3.8" height="3.8" rx="0.6" className="px-in-4" />
                <rect x="268" y="231" width="5" height="5" rx="0.8" className="px-in-5" />
                <rect x="258" y="238" width="3.5" height="3.5" rx="0.6" className="px-in-6" />
                <rect x="267" y="240" width="3.8" height="3.8" rx="0.6" className="px-in-1" />
                <rect x="275" y="233" width="3.5" height="3.5" rx="0.6" className="px-in-3" />
              </g>
              <g>
                <rect x="282" y="205" width="5.5" height="5.5" rx="1" fill="#0ea5e9" className="px-emit-1" />
                <rect x="290" y="199" width="4.5" height="4.5" rx="0.8" fill="#38bdf8" className="px-emit-2" />
                <rect x="286" y="213" width="4" height="4" rx="0.8" fill="#0284c7" className="px-emit-3" />
                <rect x="295" y="207" width="3.8" height="3.8" rx="0.8" fill="#22d3ee" className="px-emit-4" />
                <rect x="278" y="198" width="4.2" height="4.2" rx="0.8" fill="#38bdf8" className="px-emit-5" />
                <rect x="292" y="216" width="3.5" height="3.5" rx="0.6" fill="#0ea5e9" className="px-emit-6" />
                <rect x="284" y="194" width="3.2" height="3.2" rx="0.6" fill="#7dd3fc" className="px-emit-7" />
              </g>
              <path d="M 320 205 L 368 205 L 328 268 L 366 336 L 317 336 L 296 294 L 266 336 L 218 336 L 273 266 L 320 205 Z" fill="url(#greenXGrad)" />
              <g clipPath="url(#greenXClip)">
                <g className="x-diag-streak" style={{ mixBlendMode: "screen" }}>
                  <line x1="295" y1="278" x2="352" y2="200" stroke="#dcfce7" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
                  <line x1="306" y1="278" x2="363" y2="200" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.95" />
                </g>
                <ellipse cx="295" cy="285" rx="34" ry="14" fill="url(#xSurfaceGrad)" transform="rotate(-26 295 285)" className="x-surface-glint" style={{ mixBlendMode: "screen" }} />
              </g>
              <g className="x-sparkle-1">
                <path d="M 334 224 L 336 230 L 342 232 L 336 234 L 334 240 L 332 234 L 326 232 L 332 230 Z" fill="#ffffff" />
              </g>
              <g className="x-sparkle-2">
                <path d="M 256 314 L 257.5 318.5 L 262 320 L 257.5 321.5 L 256 326 L 254.5 321.5 L 250 320 L 254.5 318.5 Z" fill="#ffffff" />
              </g>
              <g className="iso-cube-1">
                <polygon points="356,274 363,278 356,282 349,278" fill="#bae6fd" opacity="0.9" />
                <polygon points="349,278 356,282 356,290 349,286" fill="#38bdf8" opacity="0.75" />
                <polygon points="363,278 356,282 356,290 363,286" fill="#0ea5e9" opacity="0.6" />
              </g>
              <g className="iso-cube-2">
                <polygon points="373,286 381,290.5 373,295 365,290.5" fill="#cffafe" opacity="0.9" />
                <polygon points="365,290.5 373,295 373,304 365,299.5" fill="#22d3ee" opacity="0.75" />
                <polygon points="381,290.5 373,295 373,304 381,299.5" fill="#06b6d4" opacity="0.6" />
              </g>
            </g>
          </g>

          <g id="layer-8-hero-orbit-front" mask="url(#heroFrontMask)" style={{ mixBlendMode: "screen" }}>
            <g transform="rotate(-26 300 285)">
              <ellipse cx="300" cy="285" rx="112" ry="34" fill="none" stroke="#67e8f9" strokeWidth="2.2" opacity="0.45" />
              <ellipse cx="300" cy="289" rx="118" ry="37" fill="none" stroke="#22d3ee" strokeWidth="1.6" strokeLinecap="round" className="hero-secondary-trail" />
              <ellipse cx="300" cy="285" rx="112" ry="34" fill="none" stroke="url(#heroStreakGrad)" strokeWidth="6.5" strokeLinecap="round" className="hero-ellipse-streak" filter="url(#cyanBloom)" />
              <ellipse cx="300" cy="285" rx="112" ry="34" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" className="hero-ellipse-core" />
              <circle r="2.2" fill="#ffffff" filter="url(#softOrbGlow)">
                <animateMotion dur="2.4s" repeatCount="indefinite" begin="0s">
                  <mpath href="#heroOrbitPath" />
                </animateMotion>
              </circle>
              <circle r="1.8" fill="#67e8f9" filter="url(#softOrbGlow)">
                <animateMotion dur="2.4s" repeatCount="indefinite" begin="-0.8s">
                  <mpath href="#heroOrbitPath" />
                </animateMotion>
              </circle>
              <circle r="1.6" fill="#a5f3fc" filter="url(#softOrbGlow)">
                <animateMotion dur="2.4s" repeatCount="indefinite" begin="-1.6s">
                  <mpath href="#heroOrbitPath" />
                </animateMotion>
              </circle>
            </g>
          </g>

          <g id="layer-9-active-orbit">
            <g id="layer-9-orbit-assembly" className="main-ring-orbit">
              <g mask="url(#orbitArcMask)">
                <path d="M 300 104 A 168 168 0 0 1 468 272" fill="none" stroke="url(#progQ1)" strokeWidth="18" />
                <path d="M 468 272 A 168 168 0 0 1 300 440" fill="none" stroke="url(#progQ2)" strokeWidth="18" />
                <path d="M 300 440 A 168 168 0 0 1 132 272" fill="none" stroke="url(#progQ3)" strokeWidth="18" />
                <path d="M 132 272 A 168 168 0 0 1 300 104" fill="none" stroke="url(#progQ4)" strokeWidth="18" />
                <circle cx="300" cy="272" r="168" fill="none" stroke="url(#whiteOverlayGrad)" strokeWidth="6.5" strokeLinecap="round" strokeDasharray="718.38 1055.58" strokeDashoffset="0" transform="rotate(-90 300 272)" className="white-overlay-shimmer" filter="url(#softOrbGlow)" style={{ mixBlendMode: "screen" }} />
                <circle cx="300" cy="272" r="168" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="310 1055.58" strokeDashoffset="-408" transform="rotate(-90 300 272)" className="white-overlay-shimmer" opacity="0.9" />
              </g>
              <g transform="translate(147.74, 343.00)">
                <circle cx="0" cy="0" r="15" fill="url(#tipGlowGrad)" className="tip-glow-pulse" style={{ mixBlendMode: "screen" }} />
                <circle cx="0" cy="0" r="4.8" fill="#ffffff" className="tip-glow-pulse" />
              </g>
            </g>
          </g>

          <g id="layer-10-badge-ripples">
            <circle cx="300" cy="440" r="26" className="badge-ripple ripple-1" />
            <circle cx="300" cy="440" r="26" className="badge-ripple ripple-2" />
            <circle cx="300" cy="440" r="26" className="badge-ripple ripple-3" />
          </g>

          <g id="layer-11-foreground-ui">
            <g id="badge-pill-group" className="badge-idle">
              <circle cx="300" cy="440" r="26" fill="url(#badgeFillGrad)" stroke="#ffffff" strokeWidth="2" filter="url(#badgeShadow)" />
              <circle cx="300" cy="440" r="26" fill="none" stroke="#bae6fd" strokeWidth="1" />
              <text id="badge-label-text" x="300" y="445.5" textAnchor="middle" className="svg-badge-text">CRM</text>
            </g>
            <text x="300" y="506" textAnchor="middle" className="svg-title">
              Loading CRM Workspace<tspan className="dot-step-1">.</tspan><tspan className="dot-step-2">.</tspan><tspan className="dot-step-3">.</tspan>
            </text>
            <text x="300" y="530" textAnchor="middle" className="svg-subtitle">
              Syncing your task dashboard<tspan className="dot-step-1">.</tspan><tspan className="dot-step-2">.</tspan><tspan className="dot-step-3">.</tspan>
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
