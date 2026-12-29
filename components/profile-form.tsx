"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProfile } from "@/app/profile/actions";
import { Field } from "@/components/field";

type Fields = { name: string; username: string; bio: string };

export function ProfileForm({ profile }: { profile: Fields }) {
  const [state, action, isPending] = useActionState(saveProfile, null);
  const { name, username, bio } = state ?? profile;
  const [typed, setTyped] = useState(profile);
  const canSave =
    typed.name !== profile.name ||
    typed.username !== profile.username ||
    typed.bio !== profile.bio;

  return (
    <form
      action={action}
      onChange={(event) => setTyped(readFields(event.currentTarget))}
      className="mt-8 space-y-6"
    >
      <Field
        label="Name"
        name="name"
        dir="auto"
        maxLength={100}
        autoComplete="name"
        defaultValue={name}
      />
      <div>
        <Field
          label="Username"
          name="username"
          pattern="[A-Za-z0-9_]{3,30}"
          title="3 to 30 characters: English letters, numbers and _"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={username}
        />
        <p className="mt-2 text-sm text-muted">
          This is in the link to your profile. After a change, old links to your
          profile stop working.
        </p>
      </div>
      <label className="block">
        <span className="mb-2 block text-sm font-normal">About you</span>
        <textarea
          name="bio"
          dir="auto"
          rows={4}
          maxLength={300}
          defaultValue={bio}
          className="block w-full resize-y rounded-xs border-b border-line bg-foreground/5 px-3 py-2 outline-none transition-colors focus:border-foreground"
        />
      </label>
      <p role="status" className="text-sm empty:hidden">
        {state?.message}
      </p>
      <div className="flex gap-2 text-sm">
        <button
          disabled={isPending || !canSave}
          className="h-10 cursor-pointer rounded-xs bg-foreground px-4 font-normal text-background disabled:cursor-default disabled:opacity-40"
        >
          Save
        </button>
        <Link
          href="/profile"
          className="flex h-10 items-center rounded-xs border border-line px-4 font-normal text-muted transition-colors hover:text-foreground"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

/** What is in the form now, cleaned up the same way as when it is saved. */
function readFields(form: HTMLFormElement): Fields {
  const data = new FormData(form);
  const read = (field: string) => String(data.get(field)).trim();
  return {
    name: read("name"),
    username: read("username").toLowerCase(),
    bio: read("bio"),
  };
}
