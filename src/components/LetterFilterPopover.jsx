import React, { useEffect, useMemo, useRef, useState } from "react";

export const ALPHABET_BUCKETS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];

export function getLetterBucket(label) {
  const first = String(label || "").trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
}

export function filterByLetterSelection(items, selectedLetters, mode, getLabel) {
  if (mode === "filter" && selectedLetters.length > 0) {
    const set = new Set(selectedLetters);
    return items.filter(item => set.has(getLetterBucket(getLabel(item))));
  }
  return items;
}

export function scrollAndHighlightLabel(label) {
  const clean = String(label || "").trim();
  if (!clean) return;
  const candidates = document.querySelectorAll(
    "main tbody tr, main .kcard, main .grid-3 > .card, #content tbody tr, #content .kcard, #content .grid-3 > .card"
  );
  for (const el of candidates) {
    if ((el.textContent || "").includes(clean)) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("opt3-jump-highlight");
      void el.offsetWidth;
      el.classList.add("opt3-jump-highlight");
      setTimeout(() => el.classList.remove("opt3-jump-highlight"), 1600);
      break;
    }
  }
}

export function LetterFilterPopover({
  items = [],
  availableLetters = null,
  getLabel = item => item?.name || item?.title || "",
  selectedLetters = [],
  onChangeSelectedLetters,
  mode = "filter",
  onChangeMode,
  onJumpToItem
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = e => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = e => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    const handleModeSwitch = nextMode => {
    onChangeMode(nextMode);
    if (nextMode === "jump" && selectedLetters.length > 0) {
      const firstLetter = selectedLetters[0];
      const target = items.find(item => getLetterBucket(getLabel(item)) === firstLetter);
      if (target) {
        setTimeout(() => {
          if (onJumpToItem) {
            onJumpToItem(target);
          } else {
            scrollAndHighlightLabel(getLabel(target));
          }
        }, 60);
      }
    }
  };

  return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const activeBuckets = useMemo(() => {
    if (Array.isArray(availableLetters)) {
      return new Set(availableLetters);
    }
    const set = new Set();
    items.forEach(item => set.add(getLetterBucket(getLabel(item))));
    return set;
  }, [items, availableLetters, getLabel]);

  const toggleLetter = letter => {
    const exists = selectedLetters.includes(letter);
    const next = exists
      ? selectedLetters.filter(l => l !== letter)
      : [...selectedLetters, letter];
    onChangeSelectedLetters(next);

    if (!exists && mode === "jump") {
      const target = items.find(item => getLetterBucket(getLabel(item)) === letter);
      if (target) {
        if (onJumpToItem) {
          onJumpToItem(target);
        } else {
          scrollAndHighlightLabel(getLabel(target));
        }
      }
    }
  };

  const handleModeSwitch = nextMode => {
    onChangeMode(nextMode);
    if (nextMode === "jump" && selectedLetters.length > 0) {
      const firstLetter = selectedLetters[0];
      const target = items.find(item => getLetterBucket(getLabel(item)) === firstLetter);
      if (target) {
        setTimeout(() => {
          if (onJumpToItem) {
            onJumpToItem(target);
          } else {
            scrollAndHighlightLabel(getLabel(target));
          }
        }, 60);
      }
    }
  };

  return (
    <div className="opt3-wrap" ref={wrapRef}>
      <button
        type="button"
        aria-expanded={open}
        className="opt3-trigger"
        onClick={() => setOpen(o => !o)}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20 10.5 4h3L20 20" />
          <path d="M6.5 14h11" />
        </svg>
        <span>Letters</span>
        {selectedLetters.length > 0 ? (
          <span className="opt3-badge">{selectedLetters.length}</span>
        ) : null}
        <svg className="opt3-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div className={`opt3-popover${open ? " is-open" : ""}`} role="region" aria-label="A–Z Letter Jump Strip">
        <div className="opt3-toolbar">
          <div className="opt3-mode-group">
            <button
              type="button"
              title="Show only items starting with any of the selected letters"
              className={`opt3-mode-btn${mode === "filter" ? " is-active" : ""}`}
              onClick={() => handleModeSwitch("filter")}
            >
              Filter
            </button>
            <button
              type="button"
              title="Scroll to and highlight the first item starting with the selected letter"
              className={`opt3-mode-btn${mode === "jump" ? " is-active" : ""}`}
              onClick={() => handleModeSwitch("jump")}
            >
              Jump
            </button>
          </div>
          <div className="opt3-actions">
            <button
              type="button"
              className="opt3-action-btn"
              onClick={() => onChangeSelectedLetters(ALPHABET_BUCKETS.filter(b => activeBuckets.has(b)))}
            >
              Select Active
            </button>
            <button
              type="button"
              className="opt3-action-btn"
              onClick={() => onChangeSelectedLetters([])}
            >
              Clear
            </button>
          </div>
        </div>
        <div className="opt3-grid">
          {ALPHABET_BUCKETS.map(letter => {
            const hasItems = activeBuckets.has(letter);
            const isSel = selectedLetters.includes(letter);
            const handleModeSwitch = nextMode => {
    onChangeMode(nextMode);
    if (nextMode === "jump" && selectedLetters.length > 0) {
      const firstLetter = selectedLetters[0];
      const target = items.find(item => getLetterBucket(getLabel(item)) === firstLetter);
      if (target) {
        setTimeout(() => {
          if (onJumpToItem) {
            onJumpToItem(target);
          } else {
            scrollAndHighlightLabel(getLabel(target));
          }
        }, 60);
      }
    }
  };

  return (
              <button
                key={letter}
                type="button"
                disabled={!hasItems}
                className={`opt3-letter-btn${isSel ? " is-selected" : ""}${!hasItems ? " is-empty" : ""}`}
                onClick={() => toggleLetter(letter)}
              >
                {letter}
              </button>
            );
          })}
        </div>
        <div className="opt3-footer">
          <span className="opt3-footer-text">
            {mode === "filter"
              ? (selectedLetters.length > 0
                  ? `Filtering: ${selectedLetters.join(" or ")}`
                  : "Filter: select letters above")
              : "Jump: click a letter to scroll & highlight"}
          </span>
          <span className="opt3-footer-count">
            {mode === "filter" && selectedLetters.length > 0
              ? items.filter(it => selectedLetters.includes(getLetterBucket(getLabel(it)))).length
              : items.length}{" "}
            / {items.length}
          </span>
        </div>
      </div>
    </div>
  );
}
