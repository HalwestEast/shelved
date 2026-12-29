import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm } from "@/components/profile-form";
import { ProfileFormSkeleton } from "@/components/skeletons";
import { requireUser } from "@/lib/auth";
import { getOwnProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "Edit profile · Shelved" };

export default function EditProfilePage() {
  return (
    <main className="page-width pt-10 pb-16">
      <div className="mx-auto max-w-lg">
        <h1 className="text-3xl font-light tracking-tight">Edit profile</h1>
        <p className="mt-3 text-muted">Everyone can see this.</p>
        <Suspense fallback={<ProfileFormSkeleton />}>
          <EditProfile />
        </Suspense>
      </div>
    </main>
  );
}

async function EditProfile() {
  const { name, username, bio } = await getOwnProfile(await requireUser());
  return <ProfileForm profile={{ name, username, bio }} />;
}
