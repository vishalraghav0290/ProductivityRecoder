import { lazy, Suspense, useMemo, useState } from "react";
import { ArrowRight, Plus, Shuffle } from "lucide-react";
import { key } from "./calendar";
import { load, savedTheme } from "./storage";

export type Profile = { id: string; name: string; seed: string; user: string };
export type Session = { profile: Profile; initial: ReturnType<typeof load> };
const directory = "habitweft.profiles.v1";
const cookie = "habitweft_profile";
function readProfiles(): Profile[] {
  return JSON.parse(localStorage.getItem(directory) ?? "[]");
}

export function remembered() {
  const profiles = readProfiles();
  let id = localStorage.getItem(cookie);
  try {
    id =
      document.cookie
        .split("; ")
        .find((c) => c.startsWith(cookie + "="))
        ?.slice(cookie.length + 1) ?? id;
  } catch {
    /* Cookies can be disabled independently of local storage. */
  }
  if (profiles.length) return profiles.find((p) => p.id === id) ?? profiles[0];
  const first = newProfile();
  return first.name.trim() ? first : undefined;
}

function newProfile(): Profile {
  const id = crypto.randomUUID();
  // The first profile inherits the existing tracker without moving or rewriting records.
  const first = readProfiles().length === 0;
  const existing = first
    ? JSON.parse(localStorage.getItem("focuslab_current_user") ?? "null")
    : null;
  return {
    id,
    name: existing?.name ?? "",
    seed: crypto.randomUUID(),
    user: first ? (existing?.id ?? "anon") : id,
  };
}

function remember(profile: Profile) {
  const profiles = readProfiles().filter((p) => p.id !== profile.id);
  localStorage.setItem(directory, JSON.stringify([profile, ...profiles]));
  localStorage.setItem(cookie, profile.id);
  try {
    document.cookie =
      cookie +
      "=" +
      profile.id +
      "; Max-Age=31536000; Path=/; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  } catch {
    /* The local selection still works without cookies. */
  }
}

const Portrait = lazy(() => import("./Portrait"));
export function Avatar({ seed }: { seed: string }) {
  return (
    <Suspense fallback={<span className="avatar placeholder" />}>
      <Portrait seed={seed} />
    </Suspense>
  );
}
export function Welcome({
  current,
  enter,
}: {
  current?: Profile;
  enter: (s: Session) => void;
}) {
  const [draft, setDraft] = useState(() => current ?? newProfile());
  const [mode, setMode] = useState<"return" | "edit" | "list">(
    current ? "return" : "edit",
  );
  const [opening, transition] = useState(false);
  const [error, fail] = useState("");
  const profiles = readProfiles();
  const theme = useMemo(() => savedTheme(draft.user), [draft.user]);
  function proceed() {
    if (opening || !draft.name.trim()) return;
    try {
      const profile = { ...draft, name: draft.name.trim() };
      const initial = load(key(new Date()), profile.user);
      remember(profile);
      transition(true);
      setTimeout(
        () => enter({ profile, initial }),
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400,
      );
    } catch {
      fail(
        "Could not open this profile. Check browser storage and available space.",
      );
    }
  }
  return (
    <div className={"welcome " + theme + (opening ? " entering" : "")}>
      <header className="welcomeBrand">
        <div className="wordmark">Habitweft</div>
        {!profiles.length && <p>Free daily habit tracker</p>}
      </header>
      {mode === "list" ? (
        <section className="chooser glass">
          <h1>Choose a profile</h1>
          {profiles.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setDraft(p);
                setMode("return");
              }}
            >
              <Avatar seed={p.seed} />
              {p.name}
              <ArrowRight />
            </button>
          ))}
          <button
            onClick={() => {
              setDraft(newProfile());
              setMode("edit");
            }}
          >
            <Plus />
            New profile
          </button>
          <p>Anyone using this browser can open these profiles.</p>
        </section>
      ) : (
        <form
          className="entry"
          onSubmit={(e) => {
            e.preventDefault();
            proceed();
          }}
        >
          <div className="portrait">
            <Avatar seed={draft.seed} />
            {mode === "edit" && (
              <button
                type="button"
                disabled={opening}
                onClick={() =>
                  setDraft({ ...draft, seed: crypto.randomUUID() })
                }
                aria-label="Shuffle avatar"
                title="Shuffle avatar"
              >
                <Shuffle />
              </button>
            )}
          </div>
          {mode === "edit" ? (
            <>
              <h1>
                {profiles.some((p) => p.id === draft.id)
                  ? "Edit profile"
                  : "What’s your name?"}
              </h1>
              <input
                aria-label="Display name"
                required
                maxLength={40}
                autoComplete="given-name"
                placeholder="First name or nickname"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </>
          ) : (
            <div>
              <p>Welcome back</p>
              <h1>{draft.name}</h1>
            </div>
          )}
          <button
            className="primary continue"
            disabled={opening || !draft.name.trim()}
          >
            {opening ? "Opening…" : "Continue"} <ArrowRight />
          </button>
          {error && <p role="alert">{error}</p>}
          <div className="links">
            {mode === "return" && (
              <button type="button" onClick={() => setMode("edit")}>
                Edit profile
              </button>
            )}
            {!!profiles.length && (
              <button type="button" onClick={() => setMode("list")}>
                Switch profile
              </button>
            )}
          </div>
        </form>
      )}
      <div className="privacy">
        <p>Saved in this browser only. No password required.</p>
        <a href="./guide.html">How Habitweft works</a>
      </div>
    </div>
  );
}
