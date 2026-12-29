import Link from "next/link";
import { Icon } from "@/components/icon";
import { ListsOverview } from "@/components/lists-overview";
import { SignOutButton } from "@/components/sign-out-button";
import { getListsBy } from "@/lib/list-store";
import type { Profile } from "@/lib/profiles";

/** Someone's name, a few words about them, and their lists. */
export async function ProfileView({
  profile: { userId, username, name, bio },
  isOwn = false,
}: {
  profile: Profile;
  /** Whether to show it with everything that is only for its owner. */
  isOwn?: boolean;
}) {
  const lists = await getListsBy(userId, isOwn);

  return (
    <>
      <header className="border-b border-line pb-8">
        <div className="flex justify-between gap-x-6 gap-y-5 max-sm:flex-col sm:items-start">
          <div className="min-w-0">
            <h1
              dir="auto"
              className="text-3xl font-light tracking-tight wrap-break-word"
            >
              {name}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {isOwn ? (
                <Link
                  href="/profile/edit"
                  title="Edit profile"
                  className="decoration-1 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                  @{username}
                  <span className="sr-only">, edit profile</span>
                </Link>
              ) : (
                `@${username}`
              )}
            </p>
          </div>
          {isOwn && (
            <div className="flex shrink-0 gap-2">
              <Link
                href="/lists/new"
                className="flex h-10 items-center gap-2 rounded-xs border border-line px-4 text-sm font-normal transition-colors hover:border-foreground"
              >
                <Icon name="plus" />
                New list
              </Link>
              <SignOutButton />
            </div>
          )}
        </div>
        {bio && (
          <p
            dir="auto"
            className="mt-4 max-w-prose leading-relaxed wrap-break-word whitespace-pre-line"
          >
            {bio}
          </p>
        )}
      </header>

      <section aria-label="Lists" className="mt-8">
        <ListsOverview lists={lists} />
      </section>
    </>
  );
}
