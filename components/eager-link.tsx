"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link that loads its page as soon as the mouse, a finger or the keyboard is on
 * it, so the page is usually there before the click. Loading every page that is
 * in sight would be a waste.
 */
export function EagerLink(props: ComponentProps<typeof Link>) {
  const [isLikely, setIsLikely] = useState(false);
  const load = () => setIsLikely(true);

  return (
    <Link
      {...props}
      prefetch={isLikely ? true : null}
      onPointerEnter={load}
      onFocus={load}
    />
  );
}
