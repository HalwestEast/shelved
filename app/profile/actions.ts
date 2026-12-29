"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { auth } from "@/lib/auth/server";
import { clearProfile, updateProfile, USERNAME } from "@/lib/profiles";

export type ProfileState = {
  message: string;
  name: string;
  username: string;
  bio: string;
};

/** Runs on the server when someone saves their profile. */
export async function saveProfile(
  _previous: ProfileState | null,
  data: FormData,
): Promise<ProfileState> {
  const user = await requireUser();
  const read = (field: string) => String(data.get(field) ?? "").trim();
  const typed = {
    name: read("name"),
    username: read("username").toLowerCase(),
    bio: read("bio"),
  };

  if (!typed.name || typed.name.length > 100) {
    return { message: "Enter a name of at most 100 letters.", ...typed };
  }
  if (!USERNAME.test(typed.username)) {
    const message =
      "A username has 3 to 30 characters: English letters, numbers and _.";
    return { message, ...typed };
  }
  if (typed.bio.length > 300) {
    return { message: "Use at most 300 letters about yourself.", ...typed };
  }
  if (!(await updateProfile(user, typed))) {
    return { message: "Someone else has this username.", ...typed };
  }
  if (typed.name !== user.name) {
    const { error } = await auth.updateUser({ name: typed.name });
    if (error) return { message: "Your name could not be saved.", ...typed };
    clearProfile(user);
  }
  redirect("/profile");
}
