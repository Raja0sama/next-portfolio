import { useEffect, useRef, useState } from "react";
import { usePosts } from "../posts";
import type { ComputerProps } from "../types";
import { apps, getApp } from "./apps";
import styles from "./Computer.module.css";
import WebView from "./WebView";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

const formatTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function Computer({
  open,
  app,
  post,
  reducedMotion,
  onAppChange,
  onPostChange,
  onClose,
}: ComputerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [clock, setClock] = useState("");

  // Every opening starts the current page fresh (a new terminal).
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSession(session + 1);
  }

  useEffect(() => {
    if (!open) return;
    const tick = () => setClock(formatTime());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      const root = rootRef.current;
      if (event.key !== "Tab" || !root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const leaving =
        !root.contains(active) || active === (event.shiftKey ? first : last);
      if (!leaving) return;
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const posts = usePosts();
  const current = getApp(app);
  const state = { post, posts };
  const address = { url: current.url(state), href: current.href?.(state) };
  const className = [
    styles.overlay,
    open && styles.open,
    reducedMotion && styles.still,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={rootRef}
      className={className}
      role="dialog"
      aria-modal="true"
      aria-label="Raja's computer"
      data-ui
    >
      <div className={styles.screen}>
        <div className={styles.menubar}>
          <b>RajaOS</b>
          <span>File</span>
          <span>View</span>
          <span className={styles.spacer} />
          <span>{clock}</span>
          <button ref={closeRef} type="button" onClick={onClose}>
            Stand up ✕
          </button>
        </div>
        <div className={styles.desk}>
          <div className={styles.dock}>
            {apps.map(({ id, icon, label }) => (
              <button
                key={id}
                type="button"
                className={id === current.id ? styles.active : undefined}
                aria-pressed={id === current.id}
                onClick={() => onAppChange(id)}
              >
                <i>{icon}</i>
                {label}
              </button>
            ))}
          </div>
          {"src" in current ? (
            <WebView
              {...address}
              src={current.src(state)}
              trusted={current.trusted}
            />
          ) : (
            <WebView {...address}>
              <current.Page
                key={`${current.id}:${session}`}
                post={post}
                onPostChange={onPostChange}
                onClose={onClose}
              />
            </WebView>
          )}
        </div>
      </div>
    </div>
  );
}
