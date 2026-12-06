"use client";
import { AppearanceControl } from "./Appearance";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState } from "react";
import { DialogSkeleton, InitialSkeleton, ScreenSkeleton } from "./LoadingState";
import { Brand, Button, Icon } from "./ui";

const Access = lazy(() => import("./Access"));
const Board = lazy(() => import("./Board"));
const ClubDialog = lazy(() => import("./ClubDialogs"));
const PlayDialog = lazy(() => import("./PlayDialogs"));
const screens = {
  home: lazy(() => import("./Home")),
  live: lazy(() => import("./Live")),
  queue: lazy(() => import("./Queue")),
  players: lazy(() => import("./Directory")),
  create: lazy(() => import("./Create")),
};
const OrganizerContext = createContext(null);
const labels = {
  home: "Home",
  live: "Live session",
  queue: "Paddle queue",
  players: "Players",
  create: "Create session",
};
const navigation = [
  ["home", "layout-dashboard"],
  ["live", "radio"],
  ["queue", "layers-3"],
  ["players", "users"],
];
const playDialogs = new Set([
  "add",
  "share",
  "settings",
  "end",
  "remove",
  "finish",
  "saved",
  "lineup",
  "assign",
]);
const isScreen = (key) => Object.hasOwn(screens, key);

function Shell({ db, view, open, children }) {
  const initials = db.user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <>
      <aside className="rail">
        <Link className="brandlink" href="/home" aria-label="PADULAY home">
          <Brand />
        </Link>
        <nav aria-label="Main navigation">
          {navigation.map(([key, icon]) => (
            <Link
              key={key}
              href={"/" + key}
              aria-current={key === view ? "page" : undefined}
            >
              <Icon name={icon} size={20} />
              <span>{labels[key]}</span>
            </Link>
          ))}
        </nav>
        <div className="railfoot">
          <span className="clubmark">PP</span>
          <div>
            Padulay<small>Pickleball Club</small>
          </div>
        </div>
      </aside>
      <div className="shell">
        <header className="top">
          <Link href="/home" className="mobilebrand" aria-label="PADULAY home">
            <Brand />
          </Link>
          <div className="crumb">
            <span>Club workspace</span>
            <Icon name="chevron-right" size={14} />
            <b>{labels[view]}</b>
          </div>
          <div className="headeractions">
            <AppearanceControl />
            {db.session && ["live", "queue"].includes(view) && (
              <Button
                icon="user-plus"
                className="primary"
                data-act="add"
                onClick={() => open("add")}
              >
                Add player
              </Button>
            )}
            <button
              type="button"
              className="profile accountbutton"
              data-act="account"
              aria-label={"Account settings for " + db.user.name}
              onClick={() => open("account")}
            >
              <span className="avatar">{initials}</span>
              <span>
                {db.user.name}
                <small>
                  {db.user.role === "organizer" ? "Organizer" : "Queue master"}
                </small>
              </span>
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="content">
          {children}
        </main>
      </div>
    </>
  );
}

function Dialog({ onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);
  return (
    <dialog
      id="modal"
      ref={ref}
      aria-labelledby="dialogtitle"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        type="button"
        className="iconbtn dialog-close"
        data-act="close"
        onClick={onClose}
        aria-label="Close dialog"
      >
        <Icon name="x" />
      </button>
      {children}
    </dialog>
  );
}

export function OrganizerScreen({ view }) {
  const context = useContext(OrganizerContext);
  const page = view || (context.db.session ? "live" : "home");
  const Screen = screens[page];
  return (
    <Suspense key={page} fallback={<ScreenSkeleton view={page} courts={context.db.session?.courts.length} />}>
      <div className="page-enter">
        <Screen {...context} />
      </div>
    </Suspense>
  );
}

export default function Workspace({ children, boardId }) {
  const pathname = usePathname();
  const routeView = pathname?.split("/")[1];
  const router = useRouter();
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState("");
  const generation = useRef(0);
  const writing = useRef(false);
  const [saving, setSaving] = useState(false);
  const timer = useRef(null);
  const mounted = useRef(true);
  const view = routeView || (db?.session ? "live" : "home");
  const visibleDialog = dialog?.pathname === pathname ? dialog : null;
  const close = useCallback(() => setDialog(null), []);
  const open = useCallback(
    (kind, values = {}) => {
      // Keep the revision and roster shown when the form opened.
      generation.current++;
      setDialog({ kind, values, pathname });
    },
    [pathname]
  );
  useEffect(() => {
    setDialog((current) =>
      current && current.pathname !== pathname ? null : current
    );
  }, [pathname]);
  const notify = useCallback((text) => {
    setToast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4800);
  }, []);
  const navigate = useCallback(
    (page) => {
      if (isScreen(page)) router.push("/" + page);
    },
    [router]
  );
  const request = useCallback(
    async (path, options = {}) => {
      const response = await fetch(path, { cache: "no-store", ...options });
      const value = await response.json();
      if (!response.ok) {
        if (response.status === 401 && !boardId && path !== "/api/login") {
          generation.current++;
          if (mounted.current) {
            setDb(null);
            setDialog(null);
            setAuth({ first: !!value.setupAvailable });
            setError("");
          }
        }
        throw Object.assign(new Error(value.error || "Request failed."), {
          status: response.status,
        });
      }
      return value;
    },
    [boardId]
  );

  const refresh = useCallback(async () => {
    const version = generation.current;
    try {
      const state = await request(
        boardId ? "/api/board/" + encodeURIComponent(boardId) : "/api/state"
      );
      if (!mounted.current || generation.current !== version) return;
      setDb((previous) =>
        previous &&
        previous.revision >= state.revision &&
        previous.user?.id === state.user?.id
          ? previous
          : state
      );
      setAuth(null);
      setError("");
    } catch (failure) {
      if (mounted.current && version === generation.current) {
        setError(failure.message);
        if (boardId && failure.status === 404) setDb(null);
      }
    }
  }, [boardId, request]);

  const mutate = useCallback(
    async (action, message) => {
      if (writing.current) throw Error("A change is already being saved.");
      writing.current = true;
      setSaving(true);
      generation.current++;
      try {
        const state = await request("/api/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...action, revision: db.revision }),
        });
        if (mounted.current) {
          setDb(state);
          setError("");
          if (message) notify(message);
        }
        return state;
      } catch (failure) {
        if (failure.status === 409) {
          close();
          await refresh();
          notify(failure.message);
        }
        throw failure;
      } finally {
        writing.current = false;
        if (mounted.current) setSaving(false);
      }
    },
    [db?.revision, request, notify, close, refresh]
  );

  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => {
      mounted.current = false;
      generation.current++;
      clearTimeout(timer.current);
    };
  }, [refresh]);
  useEffect(() => {
    if (auth || visibleDialog) return;
    const poll = () => {
      if (!document.hidden && !writing.current) refresh();
    };
    const id = setInterval(poll, 3000);
    window.addEventListener("online", poll);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", poll);
    };
  }, [auth, visibleDialog, refresh]);
  useEffect(() => {
    if (boardId || routeView) return;
    const sync = () => {
      const old = window.location.hash.slice(1);
      if (isScreen(old)) router.replace("/" + old);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [boardId, routeView, router]);
  useEffect(() => {
    document.title =
      (auth
        ? auth.first
          ? "Create organizer account"
          : "Staff sign-in"
        : boardId
        ? "Public board"
        : labels[view]) + " · PADULAY";
  }, [auth, boardId, view]);

  const context = { db, request, mutate, navigate, notify, open, close };
  const ContentDialog = playDialogs.has(visibleDialog?.kind) ? PlayDialog : ClubDialog;
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {auth ? (
        <Suspense
          fallback={
            <InitialSkeleton view="access" />
          }
        >
          <Access first={auth.first} request={request} onSuccess={refresh} />
        </Suspense>
      ) : !db && error ? (
        <main id="main" className="loading">
          <Brand />
          <p role="status">{error}</p>
          <AppearanceControl />
          <Button onClick={() => { setError(""); refresh(); }}>Retry</Button>
        </main>
      ) : !db ? (
        <InitialSkeleton view={boardId ? "board" : view} />
      ) : boardId ? (
        <Suspense
          fallback={
            <InitialSkeleton view="board" />
          }
        >
          <Board {...context} />
        </Suspense>
      ) : (
        <Shell db={db} view={view} open={open}>
          <OrganizerContext.Provider value={context}>{children}</OrganizerContext.Provider>
        </Shell>
      )}
      {db && error && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-20 z-20 mx-auto w-fit rounded bg-surface p-3 text-danger shadow"
        >
          {error}
        </div>
      )}
      {db && visibleDialog && (
        <Dialog onClose={close}>
          <Suspense fallback={<DialogSkeleton />}>
            <ContentDialog key={visibleDialog.kind} {...context} kind={visibleDialog.kind} values={visibleDialog.values} />
          </Suspense>
        </Dialog>
      )}
      <div id="toast" className={(saving && !visibleDialog) || toast ? "visible" : ""} role="status">
        {saving && !visibleDialog ? "Saving changes…" : toast}
      </div>
    </>
  );
}
