import { useEffect, useState } from "react";

function computeProgress(maintenanceInfo) {
  const durationMinutes = Math.max(1, Number(maintenanceInfo?.duration_minutes) || 60);
  const startedMs = maintenanceInfo?.started_at ? Date.parse(maintenanceInfo.started_at) : Date.now();
  const totalMs = durationMinutes * 60 * 1000;
  const elapsedMs = Math.max(0, Date.now() - (Number.isFinite(startedMs) ? startedMs : Date.now()));
  return Math.min(99, Math.max(1, Math.round((elapsedMs / totalMs) * 100)));
}

export function MaintenanceScreen({ maintenanceInfo }) {
  const [progress, setProgress] = useState(() => computeProgress(maintenanceInfo));

  useEffect(() => {
    setProgress(computeProgress(maintenanceInfo));
    const timer = setInterval(() => {
      setProgress(computeProgress(maintenanceInfo));
    }, 1000);
    return () => clearInterval(timer);
  }, [maintenanceInfo]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #93c5fd 0%, #bfdbfe 100%)",
        display: "grid",
        placeItems: "center",
        padding: 24,
        color: "#0f172a"
      }}
    >
      <style>{`
        @keyframes maintSpinCW { to { transform: rotate(360deg); } }
        @keyframes maintSpinCCW { to { transform: rotate(-360deg); } }
        @keyframes maintFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
        @keyframes maintBounceDown { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(4px); } }
        @keyframes maintBounceUp { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
        .maint-update-card {
          width: 100%;
          max-width: 900px;
          background: #ffffff;
          border-radius: 16px;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
          overflow: hidden;
          display: grid;
          grid-template-columns: 360px 1fr;
          align-items: center;
          min-height: 440px;
        }
        @media (max-width: 780px) {
          .maint-update-card { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="maint-update-card">
        <div style={{ padding: "40px 36px" }}>
          <h1
            style={{
              margin: "0 0 14px",
              fontSize: 34,
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
              color: "#0f172a"
            }}
          >
            SYSTEM
            <br />
            <span style={{ color: "#2563eb" }}>UPDATE</span>
          </h1>
          <p style={{ margin: "0 0 26px", fontSize: 13.5, lineHeight: 1.6, color: "#64748b" }}>
            We&apos;re currently performing scheduled maintenance to improve your experience. Please refresh in a moment.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 999,
              padding: "11px 26px",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Refresh
          </button>
        </div>

        <div
          style={{
            background: "#e2e8f0",
            height: "100%",
            minHeight: 360,
            display: "grid",
            placeItems: "center",
            padding: 24,
            position: "relative",
            overflow: "hidden"
          }}
        >
          <svg viewBox="0 0 520 360" style={{ width: "100%", maxWidth: 480, height: "auto", display: "block" }}>
            {/* Soft background blob */}
            <path
              d="M70,40 C150,-10 380,10 470,70 C520,110 510,280 430,320 C320,370 110,340 50,270 C10,220 10,80 70,40 Z"
              fill="#cbd5e1"
              opacity="0.45"
            />

            {/* Clock */}
            <g transform="translate(155, 115)">
              <circle cx="0" cy="-36" r="10" fill="#2563eb" />
              <circle cx="-36" cy="0" r="10" fill="#2563eb" />
              <circle cx="0" cy="0" r="38" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
              <line x1="0" y1="0" x2="-16" y2="-16" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
              <line
                x1="0"
                y1="0"
                x2="18"
                y2="-14"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinecap="round"
                style={{ transformOrigin: "0px 0px", animation: "maintSpinCW 12s linear infinite" }}
              />
              <circle cx="0" cy="0" r="3.5" fill="#2563eb" />
            </g>

            {/* Cloud + animated up/down arrows */}
            <g transform="translate(310, 62)" style={{ animation: "maintFloat 3.5s ease-in-out infinite" }}>
              <path
                d="M-26,12 C-34,12 -40,6 -40,-2 C-40,-10 -34,-16 -26,-16 C-24,-26 -14,-32 -4,-32 C8,-32 18,-24 20,-13 C28,-13 34,-7 34,1 C34,8 28,12 20,12 Z"
                fill="#ffffff"
              />
              <g style={{ animation: "maintBounceDown 1.6s ease-in-out infinite" }}>
                <path d="M-8,-12 L-8,6 M-13,1 L-8,7 L-3,1" stroke="#2563eb" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g style={{ animation: "maintBounceUp 1.6s ease-in-out infinite" }}>
                <path d="M8,6 L8,-12 M3,-7 L8,-13 L13,-7" stroke="#0f172a" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>

            {/* Floating up arrow on right */}
            <g transform="translate(468, 225)" style={{ animation: "maintBounceUp 2.2s ease-in-out infinite" }}>
              <path d="M0,26 L0,-10 M-10,0 L0,-12 L10,0" stroke="#94a3b8" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
            </g>

            {/* Browser window */}
            <rect x="165" y="108" width="280" height="175" rx="6" fill="#2563eb" />
            <rect x="165" y="108" width="280" height="22" rx="6" fill="#ffffff" />
            <circle cx="420" cy="119" r="3" fill="#94a3b8" />
            <circle cx="430" cy="119" r="3" fill="#94a3b8" />
            <circle cx="440" cy="119" r="3" fill="#94a3b8" />

            {/* 3 Spinning Cogs inside browser window */}
            <g transform="translate(290, 174)">
              <g style={{ animation: "maintSpinCW 7s linear infinite" }}>
                <circle cx="0" cy="0" r="18" fill="none" stroke="#ffffff" strokeWidth="7" strokeDasharray="7 5" />
                <circle cx="0" cy="0" r="12" fill="none" stroke="#ffffff" strokeWidth="4" />
              </g>
            </g>
            <g transform="translate(332, 160)">
              <g style={{ animation: "maintSpinCCW 5s linear infinite" }}>
                <circle cx="0" cy="0" r="10" fill="none" stroke="#ffffff" strokeWidth="4.5" strokeDasharray="4 3" />
                <circle cx="0" cy="0" r="6" fill="none" stroke="#ffffff" strokeWidth="2.5" />
              </g>
            </g>
            <g transform="translate(328, 198)">
              <g style={{ animation: "maintSpinCCW 5.5s linear infinite" }}>
                <circle cx="0" cy="0" r="13" fill="none" stroke="#ffffff" strokeWidth="5.5" strokeDasharray="5 4" />
                <circle cx="0" cy="0" r="8" fill="none" stroke="#ffffff" strokeWidth="3" />
              </g>
            </g>

            {/* UPDATING... + Live Progress Bar */}
            <text x="305" y="232" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" letterSpacing="1">
              UPDATING...
            </text>
            <rect x="235" y="242" width="140" height="10" rx="5" fill="#1d4ed8" />
            <rect x="235" y="242" width={(140 * progress) / 100} height="10" rx="5" fill="#ffffff" />
            <text x="305" y="268" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">
              {progress}%
            </text>

            {/* Developer with wrench */}
            <g transform="translate(200, 210)">
              <circle cx="0" cy="0" r="9" fill="#f1c27d" />
              <path d="M-7,-3 C-7,-10 7,-10 7,-3 C4,-6 -4,-6 -7,-3 Z" fill="#0f172a" />
              <rect x="-8" y="10" width="16" height="34" rx="4" fill="#1e293b" />
              <rect x="-7" y="44" width="6" height="32" fill="#1d4ed8" />
              <rect x="1" y="44" width="6" height="32" fill="#1d4ed8" />
              {/* Wrench */}
              <path d="M6,28 L34,-2" stroke="#f8fafc" strokeWidth="7" strokeLinecap="round" />
              <circle cx="36" cy="-4" r="9" fill="#f8fafc" />
              <circle cx="38" cy="-6" r="4" fill="#cbd5e1" />
            </g>

            {/* Ground shadow */}
            <ellipse cx="305" cy="292" rx="165" ry="6" fill="#94a3b8" opacity="0.35" />
          </svg>
        </div>
      </div>
    </div>
  );
}
