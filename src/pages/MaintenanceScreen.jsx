import {useEffect, useRef, useState} from "react";

function computeProgress(maintenanceInfo) {
    const durationMinutes = Math.max(1, Number(maintenanceInfo?.duration_minutes) || 60);
    const startedMs = maintenanceInfo?.started_at ? Date.parse(maintenanceInfo.started_at) : Date.now();
    const totalMs = durationMinutes * 60 * 1000;
    const elapsedMs = Math.max(0, Date.now() - (Number.isFinite(startedMs) ? startedMs : Date.now()));
    return Math.min(99, Math.max(1, Math.round((elapsedMs / totalMs) * 100)));
}

function computeRemainingMinutes(maintenanceInfo) {
    const durationMinutes = Math.max(1, Number(maintenanceInfo?.duration_minutes) || 60);
    const startedMs = maintenanceInfo?.started_at ? Date.parse(maintenanceInfo.started_at) : Date.now();
    const endMs = (Number.isFinite(startedMs) ? startedMs : Date.now()) + durationMinutes * 60 * 1000;
    const remainingMs = Math.max(0, endMs - Date.now());
    return remainingMs <= 0 ? 0 : Math.ceil(remainingMs / 60000);
}

export function MaintenanceScreen({maintenanceInfo}) {
    const [progress, setProgress] = useState(() => computeProgress(maintenanceInfo));
    const [remainingMinutes, setRemainingMinutes] = useState(() => computeRemainingMinutes(maintenanceInfo));
    const canvasRef = useRef(null);
    const sweeperVideoRef = useRef(null);

    useEffect(() => {
        setProgress(computeProgress(maintenanceInfo));
        setRemainingMinutes(computeRemainingMinutes(maintenanceInfo));
        const timer = setInterval(() => {
            setProgress(computeProgress(maintenanceInfo));
            setRemainingMinutes(computeRemainingMinutes(maintenanceInfo));
        }, 1000);
        return () => clearInterval(timer);
    }, [maintenanceInfo]);

    // Snow-like falling & accumulating coding icons on canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const TOKENS = [
            {type: "text", label: "</>"},
            {type: "text", label: "{ }"},
            {type: "text", label: "=>"},
            {type: "text", label: "[ ]"},
            {type: "text", label: "fn()"},
            {type: "text", label: "API"},
            {type: "text", label: "git"},
            {type: "text", label: "php"},
            {type: "text", label: "sql"},
            {type: "text", label: "01"},
            {type: "gear"}
        ];
        const COLORS = ["#1d7cf2", "#0f172a", "#2563eb", "#1e40af"];

        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);
        const cols = Math.max(20, Math.floor(width / 28));
        let pile = new Array(cols).fill(0);
        let sweeping = false;
        let sweeperX = -260;

        const particles = Array.from({length: 34}, () => {
            const tok = TOKENS[Math.floor(Math.random() * TOKENS.length)];
            return {
                x: Math.random() * width,
                y: Math.random() * -height,
                vy: 1.2 + Math.random() * 1.4,
                vx: (Math.random() - 0.5) * 0.5,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 0.03,
                type: tok.type,
                label: tok.label || "",
                color: COLORS[Math.floor(Math.random() * COLORS.length)],
                size: 9 + Math.floor(Math.random() * 3)
            };
        });

        const drawParticle = (item, alpha) => {
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rot);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = item.color;
            ctx.strokeStyle = item.color;
            if (item.type === "db") {
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.ellipse(0, -4, 5, 2, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-5, -4);
                ctx.lineTo(-5, 4);
                ctx.ellipse(0, 4, 5, 2, 0, 0, Math.PI);
                ctx.lineTo(5, -4);
                ctx.stroke();
            } else if (item.type === "gear") {
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.stroke();
            } else {
                ctx.font = `800 ${item.size}px monospace`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(item.label, 0, 0);
            }
            ctx.restore();
        };

        const settled = [];
        let rafId = 0;

        const handleResize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };
        window.addEventListener("resize", handleResize);

        const tick = () => {
            ctx.clearRect(0, 0, width, height);
            const maxPileHeight = Math.min(180, height * 0.24);
            const colW = width / cols;

            // Draw settled (collected) icons
            for (let i = settled.length - 1; i >= 0; i--) {
                const s = settled[i];
                if (sweeping && s.x <= sweeperX + 165) {
                    s.y -= 2.2;
                    s.x += 2.5;
                    s.alpha -= 0.06;
                    if (s.alpha <= 0) {
                        settled.splice(i, 1);
                        continue;
                    }
                }
                drawParticle(s, s.alpha);
            }

            if (sweeping) {
                sweeperX += 2.2;
                const sweptCol = Math.min(cols - 1, Math.max(0, Math.floor((sweeperX + 165) / colW)));
                for (let c = 0; c <= sweptCol; c++) pile[c] = 0;

                if (sweeperVideoRef.current) {
                    sweeperVideoRef.current.style.opacity = "1";
                    sweeperVideoRef.current.style.transform = `translateX(${sweeperX}px)`;
                }

                if (sweeperX > width + 260) {
                    sweeping = false;
                    sweeperX = -260;
                    settled.length = 0;
                    pile.fill(0);
                    if (sweeperVideoRef.current) {
                        sweeperVideoRef.current.style.opacity = "0";
                    }
                }
            } else if (sweeperVideoRef.current) {
                sweeperVideoRef.current.style.opacity = "0";
            }

            // Update & draw falling icons
            for (const p of particles) {
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vrot;
                if (p.x < 0) p.x = width;
                if (p.x > width) p.x = 0;

                const col = Math.min(cols - 1, Math.max(0, Math.floor(p.x / colW)));
                const floorY = height - 8 - pile[col];

                if (!sweeping && p.y >= floorY) {
                    settled.push({
                        x: p.x,
                        y: floorY,
                        rot: p.rot,
                        type: p.type,
                        label: p.label,
                        color: p.color,
                        size: p.size,
                        alpha: 0.5
                    });
                    pile[col] += 8;
                    if (col > 0) pile[col - 1] += 2.5;
                    if (col < cols - 1) pile[col + 1] += 2.5;

                    if (pile[col] >= maxPileHeight) {
                        sweeping = true;
                        sweeperX = -260;
                    }

                    p.y = -20 - Math.random() * 80;
                    p.x = Math.random() * width;
                } else if (p.y > height + 20) {
                    p.y = -20;
                    p.x = Math.random() * width;
                }

                drawParticle(p, 0.5);
            }

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    const totalTicks = 24;
    const filledTicks = Math.max(1, Math.round((progress / 100) * totalTicks));

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "linear-gradient(135deg, #93c5fd 0%, #bfdbfe 100%)",
                display: "grid",
                placeItems: "center",
                padding: 24,
                color: "#0f172a",
                position: "relative",
                overflow: "hidden"
            }}
        >
            {/* Canvas snow-like falling & accumulating coding icons */}
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 10,
                    pointerEvents: "none"
                }}
            />
            <video
                ref={sweeperVideoRef}
                src="/assets/sweeper.mp4"
                autoPlay
                loop
                muted
                playsInline
                aria-hidden="true"
                style={{
                    position: "fixed",
                    bottom: "-50px",
                    left: 0,
                    height: 220,
                    width: "auto",
                    zIndex: 11,
                    pointerEvents: "none",
                    mixBlendMode: "multiply",
                    opacity: 0,
                    transform: "translateX(-260px)"
                }}
            />
            <style>{`
        @keyframes maintSpinCW { to { transform: rotate(360deg); } }
        @keyframes maintSpinCCW { to { transform: rotate(-360deg); } }
        @keyframes maintFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
        @keyframes maintBounceDown { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(4px); } }
        @keyframes maintBounceUp { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
        @keyframes maintClockPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.03); } }
        @keyframes maintWrenchTilt { 0%, 100% { transform: rotate(0deg) translateY(0px); } 50% { transform: rotate(-4deg) translateY(-2px); } }
        @keyframes maintPlantSway { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(3deg); } }
        @keyframes maintFallDown {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          10% { opacity: 0.45; }
          85% { opacity: 0.45; }
          100% { transform: translateY(92vh) rotate(360deg); opacity: 0.45; }
        }
        @keyframes maintMountainCycle {
          0%, 100% { transform: scaleY(0.22); opacity: 0.65; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        .maint-update-card {
          width: 100%;
          max-width: 920px;
          background: #ffffff;
          border-radius: 16px;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
          overflow: hidden;
          display: grid;
          grid-template-columns: 340px 1fr;
          align-items: stretch;
          min-height: 430px;
          position: relative;
        }
        .maint-refresh-btn {
          background: #0f172a;
          color: #ffffff;
          border: none;
          border-radius: 999px;
          padding: 11px 28px;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
        }
        .maint-refresh-btn:hover {
          background: #1e293b;
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.22);
        }
        @media (max-width: 780px) {
          .maint-update-card { grid-template-columns: 1fr; }
          .maint-visual-pane { order: -1; background: #e2e8f0 !important; }
          .maint-wave-bg { display: none !important; }
        }
      `}</style>

            <div className="maint-update-card">
                <div
                    style={{
                        padding: "44px 36px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        position: "relative",
                        zIndex: 2
                    }}
                >
                    <div style={{marginBottom: 8}}>
            <span
                style={{
                    display: "inline-block",
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.06em",
                    color: "#0f172a",
                    background: "#f1f5f9",
                    padding: "4px 10px",
                    borderRadius: 999
                }}
            >
              10X AGENCY
            </span>
                    </div>
                    <div style={{marginBottom: 14}}>
            <span
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#1d7cf2",
                    background: "#eff6ff",
                    border: "1px solid #dbeafe",
                    padding: "4px 10px",
                    borderRadius: 999
                }}
            >
              <span style={{width: 7, height: 7, borderRadius: 999, background: "#1d7cf2"}}/>
              503 &bull; SCHEDULED MAINTENANCE
            </span>
                    </div>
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
                        <br/>
                        <span style={{color: "#1d7cf2"}}>UPDATE</span>
                    </h1>
                    <p style={{margin: "0 0 26px", fontSize: 13.5, lineHeight: 1.6, color: "#64748b"}}>
                        We&apos;re currently performing scheduled maintenance to improve your experience. Please refresh
                        in a moment.
                    </p>
                    <div>
                        <button
                            type="button"
                            className="maint-refresh-btn"
                            onClick={() => window.location.reload()}
                        >
                            Refresh
                        </button>
                    </div>
                    <p style={{margin: "12px 0 0", fontSize: 12, color: "#64748b", fontWeight: 500}}>
                        {remainingMinutes > 0
                            ? `Estimated time remaining: ~${remainingMinutes} min`
                            : "Almost done — wrapping up..."}
                    </p>
                </div>

                <div
                    className="maint-visual-pane"
                    style={{
                        background: "#ffffff",
                        display: "grid",
                        placeItems: "center",
                        padding: 0,
                        position: "relative",
                        overflow: "hidden"
                    }}
                >
                    <svg
                        className="maint-wave-bg"
                        viewBox="0 0 560 430"
                        preserveAspectRatio="none"
                        style={{position: "absolute", inset: 0, width: "100%", height: "100%", display: "block"}}
                    >
                        {/* Organic light-blue/slate wave on right half */}
                        <path
                            d="M75,0 L560,0 L560,430 L105,430 C55,360 120,275 85,180 C55,100 35,45 75,0 Z"
                            fill="#e2e8f0"
                            stroke="none"
                        />
                        <path
                            d="M140,0 L560,0 L560,340 C470,360 410,305 340,320 C265,335 205,270 155,205 C105,140 95,55 140,0 Z"
                            fill="#cbd5e1"
                            stroke="none"
                            opacity="0.45"
                        />
                    </svg>
                    <svg
                        viewBox="0 0 560 430"
                        shapeRendering="geometricPrecision"
                        style={{position: "relative", zIndex: 1, width: "100%", height: "100%", display: "block"}}
                        preserveAspectRatio="xMidYMid meet"
                    >
                        {/* Floating Code Particles & Dots */}
                        <g transform="translate(120, 68)">
                            <g style={{animation: "maintFloat 3s ease-in-out infinite"}}>
                                <rect x="-16" y="-11" width="32" height="22" rx="6" fill="#ffffff" stroke="none"/>
                                <text x="0" y="4" textAnchor="middle" fill="#1d7cf2" stroke="none" fontSize="11"
                                      fontWeight="800">&lt;/&gt;</text>
                            </g>
                        </g>
                        <g transform="translate(465, 90)">
                            <g style={{animation: "maintFloat 3.6s ease-in-out infinite"}}>
                                <rect x="-14" y="-11" width="28" height="22" rx="6" fill="#ffffff" stroke="none"/>
                                <text x="0" y="4" textAnchor="middle" fill="#0f172a" stroke="none" fontSize="11"
                                      fontWeight="800">{"{ }"}</text>
                            </g>
                        </g>
                        <circle cx="245" cy="54" r="4" fill="#60a5fa" stroke="none"
                                style={{animation: "maintFloat 2.8s ease-in-out infinite"}}/>
                        <circle cx="420" cy="52" r="3.5" fill="#93c5fd" stroke="none"
                                style={{animation: "maintBounceUp 3.2s ease-in-out infinite"}}/>
                        <circle cx="105" cy="215" r="3.5" fill="#94a3b8" stroke="none"
                                style={{animation: "maintFloat 3.1s ease-in-out infinite"}}/>
                        <circle cx="520" cy="155" r="4" fill="#60a5fa" stroke="none"
                                style={{animation: "maintBounceDown 2.7s ease-in-out infinite"}}/>
                        {/* Decorative floating sparkles */}
                        <circle cx="95" cy="70" r="4" fill="#60a5fa" stroke="none"
                                style={{animation: "maintFloat 2.8s ease-in-out infinite"}}/>
                        <circle cx="430" cy="115" r="3.5" fill="#93c5fd" stroke="none"
                                style={{animation: "maintFloat 3.4s ease-in-out infinite"}}/>
                        <circle cx="110" cy="340" r="3" fill="#94a3b8" stroke="none"
                                style={{animation: "maintBounceUp 2.6s ease-in-out infinite"}}/>

                        {/* Alarm Clock */}
                        <g transform="translate(175, 140)">
                            <g style={{
                                transformOrigin: "0px 0px",
                                animation: "maintClockPulse 2.8s ease-in-out infinite"
                            }}>
                                <circle cx="0" cy="-38" r="10" fill="#1d7cf2" stroke="none"/>
                                <circle cx="-38" cy="0" r="10" fill="#1d7cf2" stroke="none"/>
                                <circle cx="0" cy="0" r="38" fill="#ffffff" stroke="#0f172a" strokeWidth="3.5"/>
                                {Array.from({length: 12}).map((_, i) => (
                                    <line
                                        key={i}
                                        x1="0"
                                        y1="-32"
                                        x2="0"
                                        y2="-28"
                                        stroke="#94a3b8"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        transform={`rotate(${i * 30})`}
                                    />
                                ))}
                                <line
                                    x1="0"
                                    y1="0"
                                    x2="-16"
                                    y2="-16"
                                    stroke="#1d7cf2"
                                    strokeWidth="3.2"
                                    strokeLinecap="round"
                                    style={{transformOrigin: "0px 0px", animation: "maintSpinCW 60s linear infinite"}}
                                />
                                <line
                                    x1="0"
                                    y1="0"
                                    x2="18"
                                    y2="-14"
                                    stroke="#0f172a"
                                    strokeWidth="2.8"
                                    strokeLinecap="round"
                                    style={{transformOrigin: "0px 0px", animation: "maintSpinCW 12s linear infinite"}}
                                />
                                <circle cx="0" cy="0" r="4" fill="#1d7cf2" stroke="none"/>
                            </g>
                        </g>

                        {/* Cloud + animated up/down arrows */}
                        <g transform="translate(335, 82)">
                            <g style={{animation: "maintFloat 3.5s ease-in-out infinite"}}>
                                <path
                                    d="M-28,14 C-36,14 -42,8 -42,0 C-42,-8 -36,-14 -28,-14 C-26,-25 -16,-32 -4,-32 C8,-32 18,-23 20,-12 C28,-12 34,-6 34,2 C34,9 28,14 20,14 Z"
                                    fill="#ffffff"
                                    stroke="none"
                                />
                                <g style={{animation: "maintBounceDown 1.6s ease-in-out infinite"}}>
                                    <path d="M-9,-10 L-9,8 M-14,3 L-9,9 L-4,3" stroke="#1d7cf2" strokeWidth="3.2"
                                          fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                                </g>
                                <g style={{animation: "maintBounceUp 1.6s ease-in-out infinite"}}>
                                    <path d="M9,8 L9,-10 M4,-5 L9,-11 L14,-5" stroke="#0f172a" strokeWidth="3.2"
                                          fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                                </g>
                            </g>
                        </g>

                        {/* Floating up arrow on right */}
                        <g transform="translate(510, 245)">
                            <g style={{animation: "maintBounceUp 2.2s ease-in-out infinite"}}>
                                <path d="M0,26 L0,-10 M-10,0 L0,-12 L10,0" stroke="#94a3b8" strokeWidth="6" fill="none"
                                      strokeLinecap="round" strokeLinejoin="round" opacity="0.7"/>
                            </g>
                        </g>

                        {/* Browser window */}
                        <rect x="190" y="138" width="295" height="190" rx="6" fill="#1d7cf2" stroke="none"/>
                        <rect x="190" y="138" width="295" height="24" rx="6" fill="#ffffff" stroke="none"/>
                        <rect x="190" y="154" width="295" height="8" fill="#ffffff" stroke="none"/>
                        <path d="M202,150 L208,150 M202,150 L205,147 M202,150 L205,153" stroke="#64748b"
                              strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M214,150 L220,150 M220,150 L217,147 M220,150 L217,153" stroke="#64748b"
                              strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                        <circle cx="229" cy="150" r="3.5" stroke="#64748b" strokeWidth="1.5" fill="none"/>
                        <circle cx="456" cy="150" r="2.8" fill="#94a3b8" stroke="none"/>
                        <circle cx="465" cy="150" r="2.8" fill="#94a3b8" stroke="none"/>
                        <circle cx="474" cy="150" r="2.8" fill="#94a3b8" stroke="none"/>

                        {/* 3 Spinning Cogs inside browser window */}
                        <g transform="translate(318, 204)">
                            <g style={{animation: "maintSpinCW 7s linear infinite"}}>
                                {Array.from({length: 8}).map((_, i) => (
                                    <rect key={i} x="-4" y="-26" width="8" height="8" rx="1.5" fill="#ffffff"
                                          stroke="none" transform={`rotate(${i * 45})`}/>
                                ))}
                                <circle cx="0" cy="0" r="20" fill="#ffffff" stroke="none"/>
                                <circle cx="0" cy="0" r="9" fill="#1d7cf2" stroke="none"/>
                            </g>
                        </g>
                        <g transform="translate(362, 188)">
                            <g style={{animation: "maintSpinCCW 5s linear infinite"}}>
                                {Array.from({length: 8}).map((_, i) => (
                                    <rect key={i} x="-2.2" y="-14" width="4.4" height="4.5" rx="1" fill="#ffffff"
                                          stroke="none" transform={`rotate(${i * 45})`}/>
                                ))}
                                <circle cx="0" cy="0" r="10.5" fill="#ffffff" stroke="none"/>
                                <circle cx="0" cy="0" r="4.5" fill="#1d7cf2" stroke="none"/>
                            </g>
                        </g>
                        <g transform="translate(358, 228)">
                            <g style={{animation: "maintSpinCCW 5.5s linear infinite"}}>
                                {Array.from({length: 8}).map((_, i) => (
                                    <rect key={i} x="-2.8" y="-18" width="5.6" height="5.5" rx="1" fill="#ffffff"
                                          stroke="none" transform={`rotate(${i * 45})`}/>
                                ))}
                                <circle cx="0" cy="0" r="13.5" fill="#ffffff" stroke="none"/>
                                <circle cx="0" cy="0" r="6" fill="#1d7cf2" stroke="none"/>
                            </g>
                        </g>

                        {/* UPDATING... + Segmented Progress Bar */}
                        <text
                            x="337"
                            y="268"
                            textAnchor="middle"
                            fill="#ffffff"
                            stroke="none"
                            fontSize="12"
                            fontWeight="700"
                            letterSpacing="1"
                        >
                            UPDATING...
                        </text>
                        <rect x="255" y="276" width="164" height="14" rx="3" fill="#155ec4" stroke="none"/>
                        {Array.from({length: totalTicks}).map((_, idx) => (
                            <rect
                                key={idx}
                                x={259 + idx * 6.5}
                                y="279"
                                width="3.8"
                                height="8"
                                rx="1"
                                fill={idx < filledTicks ? "#ffffff" : "#1d4ed8"}
                                stroke="none"
                            />
                        ))}
                        <text
                            x="337"
                            y="310"
                            textAnchor="middle"
                            fill="#ffffff"
                            stroke="none"
                            fontSize="13"
                            fontWeight="700"
                        >
                            {progress}%
                        </text>

                        {/* Left plant (gentle breeze sway) */}
                        <g transform="translate(152, 294)">
                            <g style={{
                                transformOrigin: "0px 20px",
                                animation: "maintPlantSway 3.6s ease-in-out infinite"
                            }}>
                                <path d="M0,22 C-8,6 -6,-12 0,-18 C6,-12 8,6 0,22 Z" fill="#3b82f6" stroke="none"/>
                                <path d="M-4,22 C-16,10 -18,-2 -12,-9 C-6,-2 -2,10 -4,22 Z" fill="#1d7cf2"
                                      stroke="none"/>
                                <path d="M4,22 C16,10 18,-2 12,-9 C6,-2 2,10 4,22 Z" fill="#60a5fa" stroke="none"/>
                            </g>
                            <rect x="-12" y="20" width="24" height="20" rx="3" fill="#0f172a" stroke="none"/>
                        </g>

                        {/* Right plant (gentle breeze sway) */}
                        <g transform="translate(492, 294)">
                            <g style={{
                                transformOrigin: "0px 20px",
                                animation: "maintPlantSway 4.2s ease-in-out infinite"
                            }}>
                                <path d="M0,22 C-8,6 -6,-12 0,-18 C6,-12 8,6 0,22 Z" fill="#ffffff" stroke="none"/>
                                <path d="M-4,22 C-16,10 -18,-2 -12,-9 C-6,-2 -2,10 -4,22 Z" fill="#cbd5e1"
                                      stroke="none"/>
                                <path d="M4,22 C16,10 18,-2 12,-9 C6,-2 2,10 4,22 Z" fill="#f8fafc" stroke="none"/>
                            </g>
                            <rect x="-12" y="20" width="24" height="20" rx="3" fill="#0f172a" stroke="none"/>
                        </g>

                        {/* Developer with gently bobbing wrench */}
                        <g transform="translate(214, 224)">
                            {/* Shoes */}
                            <path d="M-6,102 L4,102 C6,102 7,106 4,106 L-6,106 Z" fill="#0f172a" stroke="none"/>
                            <path d="M3,102 L14,102 C16,102 17,106 14,106 L3,106 Z" fill="#0f172a" stroke="none"/>
                            {/* Legs */}
                            <path d="M-5,54 L-5,102 L2,102 L3,54 Z" fill="#1e40af" stroke="none"/>
                            <path d="M3,54 L5,102 L12,102 L11,54 Z" fill="#1d4ed8" stroke="none"/>
                            {/* Torso / Jacket */}
                            <path d="M-8,16 C-8,12 -4,10 1,10 L7,10 C11,10 13,13 13,18 L12,56 L-6,56 Z" fill="#1e293b"
                                  stroke="none"/>
                            {/* Neck */}
                            <rect x="0" y="5" width="6" height="6" fill="#f1c27d" stroke="none"/>
                            {/* Head (side profile facing right) */}
                            <path d="M-2,-8 C4,-10 10,-6 10,0 C10,5 6,8 1,8 C-3,8 -6,5 -6,0 C-6,-4 -4,-7 -2,-8 Z"
                                  fill="#f1c27d" stroke="none"/>
                            {/* Hair with front quiff */}
                            <path d="M-7,1 C-8,-8 -1,-13 7,-11 C10,-10 12,-7 9,-5 C5,-6 1,-4 0,0 C-2,2 -5,2 -7,1 Z"
                                  fill="#0f172a" stroke="none"/>
                            {/* Arm + Giant Open-End Wrench */}
                            <g style={{
                                transformOrigin: "5px 30px",
                                animation: "maintWrenchTilt 2.4s ease-in-out infinite"
                            }}>
                                {/* Wrench shaft */}
                                <path d="M-12,68 L38,6" stroke="#f8fafc" strokeWidth="8" strokeLinecap="round"/>
                                {/* Wrench bottom ring */}
                                <circle cx="-14" cy="70" r="7" fill="none" stroke="#f8fafc" strokeWidth="4"/>
                                {/* Wrench open-end jaw */}
                                <path
                                    d="M34,0 C40,-7 49,-6 52,1 L44,8 L47,12 L55,5 C57,12 50,19 42,17 C35,15 30,6 34,0 Z"
                                    fill="#f8fafc" stroke="none"/>
                                {/* Sleeve & hand */}
                                <path d="M2,20 L15,35" stroke="#1e293b" strokeWidth="6.5" strokeLinecap="round"/>
                                <circle cx="16" cy="36" r="3.5" fill="#f1c27d" stroke="none"/>
                            </g>
                        </g>

                        {/* Ground shadow */}
                        <ellipse cx="330" cy="336" rx="195" ry="6" fill="#94a3b8" stroke="none" opacity="0.4"/>
                    </svg>
                </div>
            </div>
        </div>
    );
}
