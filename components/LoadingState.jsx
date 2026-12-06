import { Brand } from "./ui";

function Line({ className = "" }) {
  return <span className={`skeleton-line ${className}`} />;
}

function Rows({ count = 4 }) {
  return Array.from({ length: count }, (_, index) => (
    <div className="skeleton-row" key={index}>
      <Line className="skeleton-avatar" />
      <div className="skeleton-copy"><Line /><Line className="short" /></div>
      <Line className="skeleton-meta" />
    </div>
  ));
}

function Fields({ count = 3 }) {
  return Array.from({ length: count }, (_, index) => (
    <div className="skeleton-field" key={index}><Line className="short" /><Line className="input" /></div>
  ));
}

function Metrics({ count }) {
  return (
    <div className="metrics">
      {Array.from({ length: count }, (_, index) => (
        <div key={index}><Line /><Line className="number" /></div>
      ))}
    </div>
  );
}

function Courts({ count }) {
  return (
    <div className="courtgrid">
      {Array.from({ length: Math.min(count, 4) }, (_, index) => (
        <div className="court-card" key={index}>
          <div className="court-head"><Line className="short" /></div>
          <div className="courtmap"><div className="skeleton-court" /></div>
          <div className="skeleton-inset"><Line /><Line className="short" /></div>
        </div>
      ))}
    </div>
  );
}

function Rack() {
  return (
    <div className="rack skeleton-inset">
      <Line className="short" />
      <div className="skeleton-paddles">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index}><span /><Line /></div>
        ))}
      </div>
    </div>
  );
}

function ScreenShape({ view, courts }) {
  switch (view) {
    case "live":
    case "board":
      return (
        <>
          {view === "live" && <Metrics count={4} />}
          <div className={view === "live" ? "workspace" : "board-layout"}>
            <Courts count={courts} />
            {view === "live" ? <Rack /> : <div className="panel"><Rows /></div>}
          </div>
        </>
      );
    case "queue":
      return <Rack />;
    case "players":
      return <><Line className="input search" /><div className="tablewrap"><Rows count={6} /></div></>;
    case "create":
      return <div className="setup"><div className="panel formgrid"><Fields count={5} /></div><div className="panel"><Rows count={3} /></div></div>;
    default:
      return <><Metrics count={3} /><div className="panel skeleton-inset"><Line /><Line className="short" /></div><div className="tablewrap"><Rows /></div></>;
  }
}

const loadingLabels = {
  home: "club dashboard", live: "live session", board: "public board",
  queue: "paddle queue", players: "player directory", create: "session setup",
};

export function ScreenSkeleton({ view, courts = 2 }) {
  return (
    <div role="status">
      <span className="sr-only">Loading {loadingLabels[view] || "club"}…</span>
      <div aria-hidden="true" className="skeleton">
        <div className="skeleton-heading"><Line className="title" /><Line /></div>
        <ScreenShape view={view} courts={courts} />
      </div>
    </div>
  );
}

export function InitialSkeleton({ view }) {
  if (view === "access")
    return (
      <main id="main" className="access"><section className="panel">
        <Brand /><DialogSkeleton label="staff access" />
      </section></main>
    );
  if (view !== "board")
    return (
      <>
        <aside className="rail" aria-hidden="true">
          <div className="brandlink"><Brand /></div>
          <div className="skeleton-nav"><Line /><Line /><Line /><Line /></div>
        </aside>
        <div className="shell">
          <div className="top" aria-hidden="true">
            <div className="mobilebrand"><Brand /></div>
            <div className="crumb"><Line className="skeleton-crumb" /></div>
            <Line className="skeleton-avatar" />
          </div>
          <main id="main" className="content"><ScreenSkeleton view={view} /></main>
        </div>
      </>
    );
  return (
    <main id="main" className="board">
      <div className="boardhead"><Brand /></div>
      <ScreenSkeleton view={view} />
    </main>
  );
}

export function DialogSkeleton({ label = "dialog" }) {
  return (
    <div role="status">
      <span className="sr-only" id={label === "dialog" ? "dialogtitle" : undefined}>Loading {label}…</span>
      <div className="skeleton skeleton-inset" aria-hidden="true"><Line className="title" /><Fields count={2} /></div>
    </div>
  );
}

export function HistorySkeleton({ more }) {
  return (
    <div role="status">
      <span className="sr-only">{more ? "Loading more matches…" : "Loading match history…"}</span>
      <div className="skeleton" aria-hidden="true">
        {(more ? [0] : [0, 1]).map((index) => (
          <div className="matchrecord skeleton-inset" key={index}><Line /><Line className="short" /><Line /></div>
        ))}
      </div>
    </div>
  );
}
