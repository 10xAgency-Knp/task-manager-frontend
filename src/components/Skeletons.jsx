/**
 * Reusable Page-Level Skeleton Loader Variants
 */

export function Sk({ w = "100%", h = 14, circle = false, pill = false, style = {} }) {
  return (
    <div
      className={`sk${circle ? " sk-circle" : ""}${pill ? " sk-pill" : ""}`}
      style={{ width: w, height: h, ...style }}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="sk-grid-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            <Sk w="45%" h={12} />
            <Sk w="35%" h={28} />
            <Sk w="60%" h={18} pill />
          </div>
        ))}
      </div>
      <div className="sk-grid-2-1">
        <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Sk w={160} h={16} />
            <Sk w={80} h={24} pill />
          </div>
          {[220, 190, 250, 205].map((w, idx) => (
            <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Sk w={10} h={10} circle />
                <Sk w={w} h={14} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Sk w={70} h={20} pill />
                <Sk w={26} h={26} circle />
              </div>
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <Sk w={140} h={16} />
          {[80, 75, 85, 70].map((w, idx) => (
            <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Sk w={32} h={32} circle />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <Sk w={`${w}%`} h={12} />
                <Sk w="50%" h={10} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TaskTableSkeleton({ rows = 6 }) {
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Sk w={220} h={34} />
          <Sk w={95} h={32} pill />
          <Sk w={95} h={32} pill />
        </div>
        <Sk w={110} h={34} />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="sk-table-row">
          <Sk h={12} />
          <Sk w={`${60 + (i % 3) * 10}%`} h={14} />
          <Sk w={26} h={26} circle />
          <Sk h={22} pill />
          <Sk h={22} pill />
          <Sk h={12} />
          <Sk w={28} h={24} />
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: "1px solid var(--line, #e5e7eb)" }}>
        <Sk w={160} h={14} />
        <div style={{ display: "flex", gap: 8 }}>
          <Sk w={32} h={28} />
          <Sk w={32} h={28} />
          <Sk w={32} h={28} />
        </div>
      </div>
    </div>
  );
}

export function BoardSkeleton() {
  return (
    <div className="sk-grid-board">
      {[2, 2, 1, 1].map((cards, col) => (
        <div key={col} className="card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Sk w={95} h={16} />
            <Sk w={28} h={20} pill />
          </div>
          {Array.from({ length: cards }).map((_, c) => (
            <div key={c} className="card" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
              <Sk w="85%" h={14} />
              <div style={{ display: "flex", gap: 8 }}>
                <Sk w={55} h={18} pill />
                <Sk w={65} h={18} pill />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Sk w={24} h={24} circle />
                <Sk w={45} h={12} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Sk w={160} h={22} />
        <div style={{ display: "flex", gap: 8 }}>
          <Sk w={32} h={30} />
          <Sk w={70} h={30} />
          <Sk w={32} h={30} />
        </div>
      </div>
      <div className="sk-grid-cal">
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="sk-cal-cell">
            <Sk w={20} h={12} />
            {i % 3 === 0 && <Sk w="85%" h={16} pill />}
            {i % 5 === 0 && <Sk w="70%" h={16} pill />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TaskDetailSkeleton() {
  return (
    <div className="sk-grid-2-1">
      <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Sk w={65} h={22} pill />
          <Sk w="60%" h={22} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Sk w="100%" h={12} />
          <Sk w="92%" h={12} />
          <Sk w="74%" h={12} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 10, borderTop: "1px solid var(--line, #e5e7eb)" }}>
          <Sk w={120} h={15} />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Sk w={16} h={16} /><Sk w={210} h={13} /></div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Sk w={16} h={16} /><Sk w={180} h={13} /></div>
        </div>
      </div>
      <div className="card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
        <Sk w={120} h={16} />
        {[90, 80, 95, 110].map((w, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Sk w={70} h={12} />
            <Sk w={w} h={20} pill />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectGridSkeleton({ count = 6 }) {
  return (
    <div className="sk-grid-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Sk w={50} h={20} pill />
            <Sk w={75} h={20} pill />
          </div>
          <Sk w="75%" h={18} />
          <Sk w="95%" h={12} />
          <Sk w="100%" h={8} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Sk w={26} h={26} circle />
            <Sk w={80} h={12} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MembersTableSkeleton({ rows = 6 }) {
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="sk-table-row members" style={i === 0 ? { borderTop: "none" } : undefined}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Sk w={34} h={34} circle />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Sk w={120} h={13} />
              <Sk w={150} h={10} />
            </div>
          </div>
          <Sk h={22} pill />
          <Sk h={12} />
          <Sk h={12} />
          <Sk h={20} pill />
          <Sk w={28} h={24} />
        </div>
      ))}
    </div>
  );
}

export function MessagesListSkeleton({ rows = 5 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Sk w={36} h={36} circle />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            <Sk w="65%" h={13} />
            <Sk w="88%" h={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MessagesThreadSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: 16 }}>
      <Sk w="52%" h={38} />
      <Sk w="44%" h={38} style={{ alignSelf: "flex-end" }} />
      <Sk w="60%" h={46} />
      <Sk w="38%" h={34} style={{ alignSelf: "flex-end" }} />
    </div>
  );
}

export function AdminTableSkeleton({ rows = 6 }) {
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px" }}>
        <Sk w={220} h={34} />
        <Sk w={100} h={30} pill />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="sk-table-row admin">
          <Sk h={12} />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sk w={24} h={24} circle />
            <Sk w={90} h={12} />
          </div>
          <Sk h={22} pill />
          <Sk w="85%" h={13} />
          <Sk w={80} h={28} />
        </div>
      ))}
    </div>
  );
}
