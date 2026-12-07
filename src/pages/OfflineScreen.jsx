/**
 * Offline Screen
 *
 * Displayed automatically when the browser loses network connectivity
 * (navigator.onLine === false / window "offline" event).
 */
export function OfflineScreen() {
  return (
    <div className="offline-state">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 240 160"
        width="240"
        height="160"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="router offline illustration"
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#DBEAFE" />
            <stop offset="1" stopColor="#EFF6FF" />
          </linearGradient>
        </defs>
        <circle cx="120" cy="79" r="53" fill="#F8FAFC" />
        <path d="M52 126H188" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
        <rect x="68" y="68" width="104" height="43" rx="10" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="2" />
        <path d="M86 68V44m68 24V44" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
        <circle cx="92" cy="91" r="4" fill="#EF4444" className="blink" />
        <circle cx="108" cy="91" r="4" fill="#CBD5E1" />
        <circle cx="124" cy="91" r="4" fill="#CBD5E1" />
        <circle cx="140" cy="91" r="4" fill="#CBD5E1" />
      </svg>
      <p className="eyebrow">Connection interrupted</p>
      <h1>Looks like you’re offline.</h1>
      <p>Your little gateway is taking an unexpected pause. Check your connection and give it another try.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Try Again
      </button>
    </div>
  );
}
