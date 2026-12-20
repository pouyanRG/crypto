"use client";

import { Children, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

const SIZE = 48;
const WIDTH = 208;
const ROW = 48;
const PADDING = 16;

// Keep the expanded surface inside the safe area, even when its trigger is closer to an edge.
function placement(anchor, probe, count, settings = {}) {
  const rect = anchor.getBoundingClientRect();
  const safe = getComputedStyle(probe);
  const safeInset = (side) => parseFloat(safe.getPropertyValue(`padding-${side}`)) || 0;
  const inset = (side) => 16 + safeInset(side);
  const left = inset("left"), right = inset("right"), top = inset("top"), bottom = inset("bottom");
  const isSheet = settings.mode === "dialog" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 639px)").matches;
  const requestedWidth = settings.width ?? WIDTH;
  const requestedHeight = settings.height ?? PADDING + count * ROW;
  const width = isSheet
    ? Math.max(SIZE, window.innerWidth - 24)
    : Math.min(requestedWidth, Math.max(SIZE, window.innerWidth - left - right));
  const sheetBottom = 88 + safeInset("bottom");
  const height = isSheet
    ? Math.min(window.innerHeight * 0.75, 544, Math.max(SIZE, window.innerHeight - top - sheetBottom))
    : Math.min(requestedHeight, Math.max(SIZE, window.innerHeight - top - bottom));
  const rtl = getComputedStyle(anchor).direction === "rtl";
  const growRight = rect.left + SIZE / 2 < window.innerWidth / 2 || (rect.left + SIZE / 2 === window.innerWidth / 2 && rtl);
  const growDown = rect.top + height <= window.innerHeight - bottom || rect.top < window.innerHeight - rect.bottom;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, Math.max(min, max)));
  return {
    closedLeft: rect.left,
    closedTop: rect.top,
    openLeft: isSheet ? 12 : clamp(growRight ? rect.left : rect.right - width, left, window.innerWidth - right - width),
    openTop: isSheet
      ? clamp(window.innerHeight - sheetBottom - height, top, window.innerHeight - sheetBottom - height)
      : clamp(growDown ? rect.top : rect.bottom - height, top, window.innerHeight - bottom - height),
    width, height, growRight, growDown: isSheet ? false : growDown, rtl, isSheet,
  };
}

/** Shared morphing menu. Children are the existing menuitem links/buttons. */
export default function GlassMenu({ children, menuLabel, className = "", anchorClassName = "", caption, active = false, triggerLabel = "More options", triggerContent = null, mode = "menu", panelWidth, panelHeight }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);
  const [position, setPosition] = useState(null);
  const anchorRef = useRef(null);
  const probeRef = useRef(null);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const id = useId();
  const panelId = `${id}-panel`;
  const count = Children.count(children);

  const updatePosition = useCallback(() => {
    if (anchorRef.current && probeRef.current) {
      setPosition(placement(anchorRef.current, probeRef.current, count, { mode, width: panelWidth, height: panelHeight }));
    }
  }, [count, mode, panelWidth, panelHeight]);

  useLayoutEffect(() => {
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [updatePosition]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const openMenu = () => {
    window.clearTimeout(closeTimer.current);
    setClosing(false);
    updatePosition();
    setOpen(true);
  };
  const close = useCallback(() => {
    setOpen(false);
    setClosing(true);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setClosing(false), 360);
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const items = () => [...(menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled):not([aria-disabled="true"])') ?? [])];
  const focusItem = (item) => {
    item?.focus({ preventScroll: true });
    const menu = menuRef.current;
    if (!menu || !item || menu.dataset.scroll !== "true") return;
    // Keep keyboard focus visible in a height-constrained menu without scrolling the page.
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
    }
  };
  useEffect(() => {
    if (!open) return undefined;
    if (mode === "dialog") panelRef.current?.querySelector("[data-dialog-focus]")?.focus({ preventScroll: true });
    else items()[0]?.focus({ preventScroll: true });
    const onPointerDown = (event) => {
      if (!panelRef.current?.contains(event.target)) close();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close, mode]);

  useEffect(() => {
    if (!open || mode !== "dialog" || !position?.isSheet) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, mode, position?.isSheet]);

  const onMenuKeyDown = (event) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const enabled = items();
    if (!enabled.length) return;
    event.preventDefault();
    const current = enabled.indexOf(document.activeElement);
    const index = event.key === "Home" ? 0 : event.key === "End" ? enabled.length - 1
      : event.key === "ArrowDown" ? (current + 1) % enabled.length
      : (current - 1 + enabled.length) % enabled.length;
    focusItem(enabled[index]);
  };

  return (
    <div className={`glass-menu-slot ${anchorClassName}`} data-state={open ? "open" : "closed"} data-closing={closing || undefined}>
      <span ref={probeRef} className="glass-menu-safe-area" aria-hidden="true" />
      <div ref={anchorRef} className="glass-menu-anchor">
        <div
          ref={panelRef}
          id={mode === "dialog" ? panelId : undefined}
          className={`panel glass-menu-panel ${mode === "dialog" ? "glass-menu-dialog-panel" : ""} ${className}`}
          data-mode={mode}
          data-positioned={position ? "true" : "false"}
          data-state={open ? "open" : "closed"}
          data-closing={closing || undefined}
          data-direction={position?.growDown === false ? "up" : "down"}
          data-side={position?.growRight === false ? "right" : "left"}
          role={mode === "dialog" && open ? "dialog" : undefined}
          aria-label={mode === "dialog" && open ? menuLabel : undefined}
          style={{
            left: mode === "dialog"
              ? (open && position ? position.openLeft : closing && position ? position.closedLeft : 0)
              : (open && position ? position.openLeft - position.closedLeft : 0),
            top: mode === "dialog"
              ? (open && position ? position.openTop : closing && position ? position.closedTop : 0)
              : (open && position ? position.openTop - position.closedTop : 0),
            width: open && position ? position.width : SIZE,
            height: open && position ? position.height : SIZE,
          }}
        >
          <button
            ref={triggerRef}
            type="button"
            className="trigger"
            aria-label={triggerLabel}
            aria-haspopup={mode === "dialog" ? "dialog" : "menu"}
            aria-expanded={open}
            aria-controls={mode === "dialog" ? panelId : id}
            tabIndex={open ? -1 : 0}
            onClick={openMenu}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                openMenu();
              }
            }}
          >
            {triggerContent ?? (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="12" cy="6" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="12" cy="18" r="2.2" />
              </svg>
            )}
          </button>
          <div
            ref={menuRef}
            id={id}
            role={mode === "dialog" ? undefined : "menu"}
            aria-label={mode === "menu" ? menuLabel : undefined}
            aria-hidden={!open || undefined}
            inert={!open || undefined}
            className={`glass-menu-items ${mode === "dialog" ? "glass-menu-dialog-content" : ""}`}
            data-mode={mode}
            data-scroll={position && position.height < PADDING + count * ROW ? "true" : undefined}
            style={mode === "dialog" ? { width: "100%", height: "100%" } : {
              width: (position?.width ?? WIDTH) - 2,
              height: (position?.height ?? PADDING + count * ROW) - 2,
            }}
            onKeyDown={onMenuKeyDown}
            onClick={(event) => {
              if (mode !== "menu") return;
              const item = event.target.closest('[role="menuitem"]');
              if (item && !item.matches(':disabled, [aria-disabled="true"]')) close();
            }}
          >
            {children}
          </div>
        </div>
      </div>
      {mode === "dialog" && open && position?.isSheet && (
        <button type="button" className="glass-menu-dialog-backdrop" aria-label={`Close ${menuLabel}`} onClick={close} />
      )}
      {caption && <span className={`glass-menu-caption ${active || open ? "mobile-tab-link-active" : ""}`}>{caption}</span>}
    </div>
  );
}
