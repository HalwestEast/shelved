"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { Icon } from "@/components/icon";

const LINKS = [
  {
    href: "/lists/new",
    title: "Create list",
    text: "Pick books and put them in order. You need to log in first.",
  },
  {
    href: "/lists",
    title: "Explore lists",
    text: "From the New York Times, Goodreads and more.",
  },
  {
    href: "/profile",
    title: "Your lists",
    text: "All on your profile, ready to share.",
  },
];

/**
 * A menu made with the browser's own `popover`. The browser opens it, closes it
 * with Esc or a click outside, and keeps it on top of everything else. Phones
 * from before 2023 don't know it: there the button opens the lists instead.
 */
export function ListsMenu() {
  const id = useId();
  const router = useRouter();

  return (
    <nav className="group">
      <button
        type="button"
        popoverTarget={id}
        onClick={() => {
          if (!("popover" in HTMLElement.prototype)) router.push("/lists");
        }}
        className="-me-2 flex h-10 cursor-pointer items-center gap-1.5 px-2 text-xs tracking-widest text-muted uppercase transition-colors group-has-popover-open:text-foreground hover:text-foreground"
      >
        Lists
        <Icon
          name="chevron"
          className="transition-transform group-has-popover-open:rotate-180 motion-reduce:transition-none"
        />
      </button>
      {/* A popover is placed on the page, not inside the header. So this is the
          height of the header, and the right edge of `page-width`. */}
      <ul
        id={id}
        popover="auto"
        className="absolute inset-auto top-18 right-[max(--spacing(6),50%-32rem+--spacing(6))] m-0 w-72 border border-line bg-background p-1.5 text-foreground shadow-lg shadow-black/10 not-supports-[selector(:popover-open)]:hidden"
      >
        {LINKS.map(({ href, title, text }) => (
          <li key={href}>
            <Link
              href={href}
              // The header stays when the page changes, so close it ourselves.
              onClick={(event) =>
                event.currentTarget
                  .closest<HTMLElement>("[popover]")
                  ?.hidePopover()
              }
              className="block rounded-xs px-3 py-2.5 transition-colors hover:bg-foreground/5"
            >
              <span className="block font-normal">{title}</span>
              <span className="mt-0.5 block text-sm text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
