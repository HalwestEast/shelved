import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileView } from "@/components/profile-view";
import { RememberUser } from "@/components/remember-user";
import { ProfileSkeleton } from "@/components/skeletons";
import { requireUser } from "@/lib/auth";
import { getOwnProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "Your profile · Shelved" };

export default function OwnProfilePage() {
  return (
    <main className="page-width pt-10 pb-16">
      <Suspense fallback={<ProfileSkeleton isOwn />}>
        <OwnProfile />
      </Suspense>
    </main>
  );
}

async function OwnProfile() {
  const user = await requireUser();
  const profile = await getOwnProfile(user);
  return (
    <>
      <RememberUser username={profile.username} isAdmin={user.isAdmin} />
      <ProfileView profile={profile} isOwn />
    </>
  );
}
