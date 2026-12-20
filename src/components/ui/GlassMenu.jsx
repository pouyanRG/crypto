"use client";

import { Children, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

const SIZE = 48;
const WIDTH = 208;
const ROW = 48;
const PADDING = 16;

// Keep the expanded surface inside the safe area, even when its trigger is closer to an edge.
function placement(anchor, probe, count, menuWidth = WIDTH) {
  const rect = anchor.getBoundingClientRect();
  const safe = getComputedStyle(probe);
  const inset = (side) => 16 + (parseFloat(safe.getPropertyValue(`padding-${side}`)) || 0);
  const left = inset("left"), right = inset("right"), top = inset("top"), bottom = inset("bottom");
  const width = Math.min(menuWidth, Math.max(SIZE, window.innerWidth - left - right));
  const height = Math.min(PADDING + count * ROW, Math.max(SIZE, window.innerHeight - top - bottom));
  const rtl = getComputedStyle(anchor).direction === "rtl";
  const growRight = rect.left + rect.width / 2 < window.innerWidth / 2 || (rect.left + rect.width / 2 === window.innerWidth / 2 && rtl);
  const growDown = rect.top + height <= window.innerHeight - bottom || rect.top < window.innerHeight - rect.bottom;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, Math.max(min, max)));
  return {
    closedLeft: rect.left,
    closedTop: rect.top,
    closedWidth: rect.width || SIZE,
    closedHeight: rect.height || SIZE,
    openLeft: clamp(growRight ? rect.left : rect.right - width, left, window.innerWidth - right - width),
    openTop: clamp(growDown ? rect.top : rect.bottom - height, top, window.innerHeight - bottom - height),
    width, height, growRight, growDown, rtl,
  };
}

/** Shared morphing menu. Children are the existing menuitem links/buttons. */
export default function GlassMenu({ children, menuLabel, className = "", anchorClassName = "", caption, active = false, triggerLabel = "More options", triggerContent, triggerClassName = "", menuWidth = WIDTH }) {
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
  const count = Children.count(children);

  const updatePosition = useCallback(() => {
    if (anchorRef.current && probeRef.current) setPosition(placement(anchorRef.current, probeRef.current, count, menuWidth));
  }, [count, menuWidth]);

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
    items()[0]?.focus({ preventScroll: true });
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
  }, [open, close]);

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
          className={`panel glass-menu-panel ${className}`}
          data-state={open ? "open" : "closed"}
          data-direction={position?.growDown === false ? "up" : "down"}
          data-side={position?.growRight === false ? "right" : "left"}
          style={{
            left: open && position ? position.openLeft - position.closedLeft : 0,
            top: open && position ? position.openTop - position.closedTop : 0,
            width: open && position ? position.width : position?.closedWidth ?? SIZE,
            height: open && position ? position.height : position?.closedHeight ?? SIZE,
          }}
        >
          <button
            ref={triggerRef}
            type="button"
            className={`trigger ${triggerClassName}`}
            aria-label={triggerLabel}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={id}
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
            role="menu"
            aria-label={menuLabel}
            aria-hidden={!open || undefined}
            inert={!open || undefined}
            className="glass-menu-items"
            data-scroll={position && position.height < PADDING + count * ROW ? "true" : undefined}
            style={{
              width: (position?.width ?? WIDTH) - 2,
              height: (position?.height ?? PADDING + count * ROW) - 2,
            }}
            onKeyDown={onMenuKeyDown}
            onClick={(event) => {
              const item = event.target.closest('[role="menuitem"]');
              if (item && !item.matches(':disabled, [aria-disabled="true"]')) close();
            }}
          >
            {children}
          </div>
        </div>
      </div>
      {caption && <span className={`glass-menu-caption ${active || open ? "mobile-tab-link-active" : ""}`}>{caption}</span>}
    </div>
  );
}
