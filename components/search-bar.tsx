"use client";

import Form from "next/form";
import { useRef, useState } from "react";

// Pressing Enter opens the search results, which are shown on the homepage.
export function SearchBar({ query }: { query: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(query);
  const [focused, setFocused] = useState(false);
  const showCross = focused || value !== "";

  function handleClick() {
    if (showCross) {
      setValue("");
      setFocused(false);
      inputRef.current?.blur();
    } else {
      inputRef.current?.focus();
    }
  }

  return (
    <Form
      action="/"
      role="search"
      onBlur={(event) => {
        // Still counts as focused while focus moves between the input and the button.
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className="flex w-full max-w-64 min-w-0 items-center border-b border-line transition-colors focus-within:border-foreground"
    >
      <input
        ref={inputRef}
        type="search"
        name="q"
        dir="auto"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search books"
        aria-label="Search books"
        autoComplete="off"
        onFocus={() => setFocused(true)}
        className="min-w-0 flex-1 bg-transparent py-1.5 text-ellipsis outline-none sm:text-sm placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="button"
        aria-label={showCross ? "Clear search" : "Open search"}
        // Keep focus in the input on mouse press, so the click sees the
        // current state instead of the one after a blur.
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleClick}
        className="cursor-pointer p-1.5"
      >
        <SearchIcon crossed={showCross} />
      </button>
    </Form>
  );
}

// Both icons are the same three shapes, moved around. The two lines are drawn as
// a full cross. For the magnifier they shrink and stack on top of each other as
// the handle; for the cross they unfold from it while the lens shrinks and fades.
function SearchIcon({ crossed }: { crossed: boolean }) {
  const shape = {
    vectorEffect: "non-scaling-stroke",
    className:
      "transition-[transform,opacity] duration-400 ease-in-out motion-reduce:transition-none",
  } as const;
  const handle = "translate(4.87px, 4.87px)";

  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      aria-hidden="true"
    >
      <circle
        cx="10.5"
        cy="10.5"
        r="6"
        {...shape}
        style={{
          transformOrigin: "10.5px 10.5px",
          transform: crossed ? "translate(2px, 2px) scale(0.2)" : "none",
          opacity: crossed ? 0 : 1,
        }}
      />
      <path
        d="M5 5 20 20"
        {...shape}
        style={{
          transformOrigin: "12.5px 12.5px",
          transform: crossed
            ? "translate(0px, 0px) scale(1)"
            : `${handle} scale(0.35)`,
        }}
      />
      <path
        d="M20 5 5 20"
        {...shape}
        style={{
          transformOrigin: "12.5px 12.5px",
          transform: crossed
            ? "translate(0px, 0px) rotate(0deg) scale(1)"
            : `${handle} rotate(90deg) scale(0.35)`,
          opacity: crossed ? 1 : 0,
        }}
      />
    </svg>
  );
}
