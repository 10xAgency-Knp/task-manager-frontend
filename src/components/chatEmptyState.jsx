import React from "react";

/**
 * Empty-state illustration for the chat screen.
 * Give the parent a height (for example, 400px or 60vh) so the SVG
 * has a visible area to fill.
 */
export default function ChatEmptyState({className, style}) {
    return (
        <svg className={className} style={style} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="100%"
             height="100%" role="img" aria-labelledby="chat-start-title chat-start-desc">
            <desc id="chat-start-desc">Clean chat starting screen with centered prompt to select a conversation or click
                plus to start chatting, no dashed circle, and persistent floating chat articles inside safe bounds.
            </desc>

            <defs>
                <linearGradient id="canvasGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F8FAFC"/>
                    <stop offset="52%" stopColor="#EFF5FE"/>
                    <stop offset="100%" stopColor="#E2EEFD"/>
                </linearGradient>

                <linearGradient id="primaryBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2563EB"/>
                    <stop offset="100%" stopColor="#1E3A8A"/>
                </linearGradient>

                <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10B981"/>
                    <stop offset="100%" stopColor="#059669"/>
                </linearGradient>

                <filter id="floatShadow" x="-10%" y="-10%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#1E3A8A" floodOpacity="0.1"/>
                </filter>

                <filter id="centerCardShadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#0F172A" floodOpacity="0.07"/>
                </filter>


                <g id="art-incoming-bubble">
                    <rect x="-52" y="-22" width="104" height="44" rx="13" fill="#FFFFFF" stroke="#DBEAFE"
                          strokeWidth="1.4"/>
                    <polygon points="-22,22 -15,30 -8,22" fill="#FFFFFF" stroke="#DBEAFE" strokeWidth="1.4"
                             strokeLinejoin="round"/>
                    <circle cx="-33" cy="-1" r="7.5" fill="#EFF6FF"/>
                    <circle cx="-33" cy="-2.5" r="2.6" fill="#2563EB"/>
                    <path d="M -38 3 Q -33 -0.5 -28 3" fill="none" stroke="#2563EB" strokeWidth="1.6"
                          strokeLinecap="round"/>
                    <rect x="-17" y="-9" width="52" height="5" rx="2.5" fill="#0F172A" opacity="0.72"/>
                    <rect x="-17" y="1" width="36" height="4.5" rx="2.25" fill="#94A3B8" opacity="0.6"/>
                </g>


                <g id="art-outgoing-bubble">
                    <rect x="-46" y="-19" width="92" height="38" rx="13" fill="url(#primaryBlueGrad)"/>
                    <polygon points="16,19 23,27 29,19" fill="#1E3A8A"/>
                    <rect x="-30" y="-7.5" width="48" height="5" rx="2.5" fill="#FFFFFF" opacity="0.88"/>
                    <rect x="-30" y="2" width="32" height="4.5" rx="2.25" fill="#BFDBFE" opacity="0.8"/>
                </g>


                <g id="art-group-thread">
                    <rect x="-56" y="-20" width="112" height="40" rx="20" fill="#FFFFFF" stroke="#E2E8F0"
                          strokeWidth="1.4"/>
                    <circle cx="-35" cy="0" r="9.5" fill="#DBEAFE"/>
                    <circle cx="-21" cy="0" r="9.5" fill="#DCFCE7"/>
                    <circle cx="-7" cy="0" r="9.5" fill="#EDE9FE"/>
                    <text x="-7" y="3.5" fontSize="9" textAnchor="middle" fontFamily="system-ui, sans-serif"
                          fontWeight="700" fill="#4F46E5">+4
                    </text>
                    <rect x="10" y="-5.5" width="35" height="4.8" rx="2.4" fill="#334155" opacity="0.75"/>
                    <rect x="10" y="2.8" width="23" height="4.2" rx="2.1" fill="#94A3B8" opacity="0.6"/>
                </g>


                <g id="art-task-attach">
                    <rect x="-50" y="-22" width="100" height="44" rx="12" fill="#FFFFFF" stroke="#D1FAE5"
                          strokeWidth="1.5"/>
                    <rect x="-38" y="-10" width="20" height="20" rx="6" fill="#ECFDF5"/>
                    <path d="M -31 0.5 L -28.5 3 L -24 -2.5" fill="none" stroke="#059669" strokeWidth="2.1"
                          strokeLinecap="round" strokeLinejoin="round"/>
                    <rect x="-11" y="-8.5" width="46" height="4.8" rx="2.4" fill="#0F172A" opacity="0.75"/>
                    <rect x="-11" y="1" width="30" height="4.2" rx="2.1" fill="#10B981" opacity="0.7"/>
                    <rect x="-11" y="8.5" width="38" height="3.8" rx="1.9" fill="#CBD5E1"/>
                </g>


                <g id="art-typing-pill">
                    <rect x="-34" y="-15" width="68" height="30" rx="15" fill="#FFFFFF" stroke="#DBEAFE"
                          strokeWidth="1.4"/>
                    <circle cx="-13" cy="0" r="3.4" fill="#2563EB" className="dot-1"/>
                    <circle cx="0" cy="0" r="3.4" fill="#3B82F6" className="dot-2"/>
                    <circle cx="13" cy="0" r="3.4" fill="#60A5FA" className="dot-3"/>
                </g>


                <g id="art-new-chat-badge">
                    <circle cx="0" cy="0" r="22" fill="url(#emeraldGrad)"/>
                    <line x1="0" y1="-7.5" x2="0" y2="7.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"/>
                    <line x1="-7.5" y1="0" x2="7.5" y2="0" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"/>
                </g>


                <g id="art-mention-pill">
                    <rect x="-42" y="-16" width="84" height="32" rx="16" fill="#FFFFFF" stroke="#E0E7FF"
                          strokeWidth="1.4"/>
                    <circle cx="-24" cy="0" r="7.5" fill="#EEF2FF"/>
                    <text x="-24" y="3.2" fontSize="10" textAnchor="middle" fontFamily="system-ui, sans-serif"
                          fontWeight="800" fill="#4F46E5">@
                    </text>
                    <rect x="-11" y="-4.8" width="40" height="4.2" rx="2.1" fill="#475569" opacity="0.7"/>
                    <rect x="-11" y="2" width="24" height="3.8" rx="1.9" fill="#94A3B8" opacity="0.55"/>
                </g>


                <g id="art-thread-chip">
                    <rect x="-44" y="-15" width="88" height="30" rx="15" fill="#FFFFFF" stroke="#E2E8F0"
                          strokeWidth="1.4"/>
                    <path d="M -28 0 L -23 4.8 L -14.5 -3.8" fill="none" stroke="#10B981" strokeWidth="2.1"
                          strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M -21 0 L -16 4.8 L -7.5 -3.8" fill="none" stroke="#10B981" strokeWidth="2.1"
                          strokeLinecap="round" strokeLinejoin="round" opacity="0.7"/>
                    <rect x="0" y="-2.8" width="30" height="5.6" rx="2.8" fill="#CBD5E1"/>
                </g>


                <g id="art-dm-card">
                    <rect x="-44" y="-18" width="88" height="36" rx="11" fill="#FFFFFF" stroke="#DBEAFE"
                          strokeWidth="1.3"/>
                    <circle cx="-26" cy="0" r="8.5" fill="#EFF6FF"/>
                    <text x="-26" y="3.2" fontSize="9" textAnchor="middle" fontFamily="system-ui, sans-serif"
                          fontWeight="700" fill="#1D4ED8">DM
                    </text>
                    <rect x="-11" y="-6.5" width="42" height="4.5" rx="2.25" fill="#1E293B" opacity="0.75"/>
                    <rect x="-11" y="1.5" width="28" height="4" rx="2" fill="#94A3B8" opacity="0.6"/>
                </g>


                <g id="art-pin-pill">
                    <rect x="-40" y="-15" width="80" height="30" rx="15" fill="#FFFFFF" stroke="#E2E8F0"
                          strokeWidth="1.3"/>
                    <rect x="-26" y="-5" width="7" height="10" rx="3.5" fill="none" stroke="#2563EB" strokeWidth="1.8"/>
                    <rect x="-13" y="-3" width="38" height="6" rx="3" fill="#CBD5E1"/>
                </g>


                <g id="art-unread-badge">
                    <rect x="-32" y="-15" width="64" height="30" rx="15" fill="#FFFFFF" stroke="#DBEAFE"
                          strokeWidth="1.3"/>
                    <rect x="-20" y="-3" width="24" height="6" rx="3" fill="#94A3B8" opacity="0.7"/>
                    <circle cx="14" cy="0" r="8.5" fill="#2563EB"/>
                    <text x="14" y="3.2" fontSize="9.5" textAnchor="middle" fontFamily="system-ui, sans-serif"
                          fontWeight="700" fill="#FFFFFF">2
                    </text>
                </g>


                <g id="art-reaction-pill">
                    <rect x="-36" y="-15" width="72" height="30" rx="15" fill="#FFFFFF" stroke="#D1FAE5"
                          strokeWidth="1.3"/>
                    <circle cx="-14" cy="0" r="6.5" fill="#ECFDF5"/>
                    <path d="M -17 0.5 L -15 2.5 L -11 -2" fill="none" stroke="#059669" strokeWidth="1.8"
                          strokeLinecap="round" strokeLinejoin="round"/>
                    <rect x="-2" y="-3" width="26" height="6" rx="3" fill="#CBD5E1"/>
                </g>
            </defs>

            <style>{`
  .prompt-main {
    font-family: system-ui, sans-serif;
    font-weight: 500;
    fill: #475569;
  }

  @keyframes floatArticleA {
    0%, 100% {
      transform: translate(0px, 0px) rotate(0deg);
    }
    50% {
      transform: translate(4px, -7px) rotate(2deg);
    }
  }

  .art-a {
    opacity: 1;
    animation: floatArticleA 5.8s ease-in-out infinite;
    transform-box: fill-box;
    transform-origin: center;
  }
`}</style>


            <rect width="960" height="640" fill="url(#canvasGrad)"/>

            <g id="floating-chat-articles">

                <g transform="translate(200, 150)">
                    <g className="art-a" filter="url(#floatShadow)">
                        <use href="#art-incoming-bubble"/>
                    </g>
                </g>

                <g transform="translate(304, 152)">
                    <g className="art-b" filter="url(#floatShadow)">
                        <use href="#art-dm-card"/>
                    </g>
                </g>

                <g transform="translate(480, 82)">
                    <g className="art-c" filter="url(#floatShadow)">
                        <use href="#art-group-thread"/>
                    </g>
                </g>

                <g transform="translate(656, 152)">
                    <g className="art-a" filter="url(#floatShadow)">
                        <use href="#art-unread-badge"/>
                    </g>
                </g>

                <g transform="translate(806, 118)">
                    <g className="art-b" filter="url(#floatShadow)">
                        <use href="#art-outgoing-bubble"/>
                    </g>
                </g>

                <g transform="translate(128, 320)">
                    <g className="art-b" filter="url(#floatShadow)">
                        <use href="#art-task-attach"/>
                    </g>
                </g>

                <g transform="translate(830, 320)">
                    <g className="art-a" filter="url(#floatShadow)">
                        <use href="#art-mention-pill"/>
                    </g>
                </g>

                <g transform="translate(154, 522)">
                    <g className="art-c" filter="url(#floatShadow)">
                        <use href="#art-typing-pill"/>
                    </g>
                </g>

                <g transform="translate(302, 488)">
                    <g className="art-a" filter="url(#floatShadow)">
                        <use href="#art-pin-pill"/>
                    </g>
                </g>

                <g transform="translate(480, 554)">
                    <g className="art-b" filter="url(#floatShadow)">
                        <use href="#art-thread-chip"/>
                    </g>
                </g>

                <g transform="translate(658, 488)">
                    <g className="art-c" filter="url(#floatShadow)">
                        <use href="#art-reaction-pill"/>
                    </g>
                </g>

                <g transform="translate(804, 520)">
                    <g className="art-a" filter="url(#floatShadow)">
                        <use href="#art-new-chat-badge"/>
                    </g>
                </g>

            </g>


            <g transform="translate(480, 320)">
                <g transform="translate(0, -34)" filter="url(#centerCardShadow)">
                    <rect x="-30" y="-24" width="60" height="44" rx="14" fill="#FFFFFF" stroke="#DBEAFE"
                          strokeWidth="1.6"/>
                    <polygon points="-9,20 0,30 9,20" fill="#FFFFFF" stroke="#DBEAFE" strokeWidth="1.6"
                             strokeLinejoin="round"/>
                    <line x1="-15" y1="-8" x2="12" y2="-8" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round"/>
                    <line x1="-15" y1="2" x2="5" y2="2" stroke="#93C5FD" strokeWidth="2.4" strokeLinecap="round"/>
                </g>

                <text x="0" y="24" fontSize="16" textAnchor="middle" className="prompt-main">Select a conversation or
                    click + to start chatting
                </text>
                <text x="0" y="48" fontSize="12.5" textAnchor="middle" className="prompt-sub">Start a direct message,
                    create a group chat, or share task updates
                </text>
            </g>
        </svg>
    );
}
