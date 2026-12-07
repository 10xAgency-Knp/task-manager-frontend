const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Offline — 10X Agency CRM</title>
  <style>
    .offline-state{min-height:100vh;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font:14px/1.5 system-ui,sans-serif;color:#0F172A;background:#fff;box-sizing:border-box}
    .offline-state svg{width:240px;height:160px;max-width:100%;overflow:visible}
    .offline-state .eyebrow{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#64748B;font-weight:800;margin:12px 0 6px}
    .offline-state h1{font-size:24px;letter-spacing:-.6px;margin:0 0 8px}
    .offline-state p:not(.eyebrow){max-width:390px;color:#64748B;margin:0 0 18px}
    .offline-state button{border:0;border-radius:9px;background:#2563EB;color:#fff;padding:10px 16px;font-weight:700;cursor:pointer}
    .offline-state .blink{animation:offline-blink 1.4s infinite}
    @keyframes offline-blink{0%,45%,55%,100%{opacity:1}50%{opacity:.12}}
  </style>
</head>
<body class="offline-state">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160" preserveAspectRatio="xMidYMid meet" role="img" aria-label="router offline illustration">
    <circle cx="120" cy="79" r="53" fill="#F8FAFC"/>
    <path d="M52 126H188" stroke="#E2E8F0" stroke-width="2" stroke-linecap="round"/>
    <rect x="68" y="68" width="104" height="43" rx="10" fill="#DBEAFE" stroke="#93C5FD" stroke-width="2"/>
    <path d="M86 68V44m68 24V44" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
    <circle cx="92" cy="91" r="4" fill="#EF4444" class="blink"/>
    <circle cx="108" cy="91" r="4" fill="#CBD5E1"/>
    <circle cx="124" cy="91" r="4" fill="#CBD5E1"/>
    <circle cx="140" cy="91" r="4" fill="#CBD5E1"/>
  </svg>
  <p class="eyebrow">Connection interrupted</p>
  <h1>Looks like you’re offline.</h1>
  <p>Your little gateway is taking an unexpected pause. Check your connection and give it another try.</p>
  <button type="button" onclick="location.reload()">Try Again</button>
</body>
</html>`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(OFFLINE_HTML, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" }
        })
    )
  );
});
