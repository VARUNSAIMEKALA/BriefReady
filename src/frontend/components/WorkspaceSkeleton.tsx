export function WorkspaceSkeleton() {
  return (
    <div className="shell" aria-busy="true" aria-label="Loading workspace">
      <aside className="skelAside" aria-hidden="true">
        <div className="skelBrand" />
        <div className="skelNav">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="skelNavItem" />
          ))}
        </div>
      </aside>
      <div className="work">
        <div className="toolbar row" aria-hidden="true">
          <div className="skelBar" style={{ width: 110, height: 16 }} />
          <div
            className="skelBar"
            style={{ width: 160, height: 32, marginLeft: "auto" }}
          />
          <div className="skelBar" style={{ width: 116, height: 34 }} />
        </div>
        <main className="workspace stack">
          <div className="stack" style={{ gap: 10 }}>
            <div className="skelBar" style={{ width: 280, height: 36 }} />
            <div className="skelBar" style={{ width: 210, height: 14 }} />
          </div>
          <div className="metrics">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card stack" style={{ gap: 10 }}>
                <div className="skelBar" style={{ width: "55%", height: 12 }} />
                <div className="skelBar" style={{ width: "40%", height: 24 }} />
              </div>
            ))}
          </div>
          <div className="brief stack" style={{ gap: 12 }}>
            <div className="skelBar skelDark" style={{ width: 150, height: 12 }} />
            <div className="skelBar skelDark" style={{ width: "62%", height: 26 }} />
          </div>
          <div className="columns">
            <div className="card stack" style={{ gap: 12 }}>
              <div className="skelBar" style={{ width: "48%", height: 20 }} />
              <div className="skelBar" style={{ width: "100%", height: 42 }} />
              <div className="skelBar" style={{ width: "100%", height: 42 }} />
            </div>
            <div className="card stack" style={{ gap: 12 }}>
              <div className="skelBar" style={{ width: "44%", height: 20 }} />
              <div className="skelBar" style={{ width: "100%", height: 42 }} />
              <div className="skelBar" style={{ width: "100%", height: 42 }} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
