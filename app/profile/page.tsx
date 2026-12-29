import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileView } from "@/components/profile-view";
import { ProfileSkeleton } from "@/components/skeletons";
import { requireUser } from "@/lib/auth";
import { getOwnProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "Your profile · Shelved" };

export default function OwnProfilePage() {
  return (
    <main className="page-width pt-10 pb-16">
      <Suspense fallback={<ProfileSkeleton />}>
        <OwnProfile />
      </Suspense>
    </main>
  );
}

async function OwnProfile() {
  const profile = await getOwnProfile(await requireUser());
  return <ProfileView profile={profile} isOwn />;
}
