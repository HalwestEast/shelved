import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileView } from "@/components/profile-view";
import { ProfileSkeleton } from "@/components/skeletons";
import { getUser } from "@/lib/auth";
import { getProfile } from "@/lib/profiles";
import { getShareMetadata } from "@/lib/share-metadata";

type Props = PageProps<"/u/[username]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfile((await params).username);
  if (!profile) {
    return { title: "Profile not found · Shelved", robots: { index: false } };
  }
  return getShareMetadata({
    title: profile.name,
    description: profile.bio || `Lists of books by ${profile.name}`,
    path: `/u/${profile.username}`,
    card: `/u/${profile.username}/card`,
  });
}

export default function ProfilePage(props: Props) {
  return (
    <main className="page-width pt-10 pb-16">
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile {...props} />
      </Suspense>
    </main>
  );
}

async function Profile({ params }: Props) {
  const { username } = await params;
  const [profile, user] = await Promise.all([getProfile(username), getUser()]);
  if (!profile) {
    return (
      <>
        <h1 className="border-b border-line pb-4 text-3xl font-light tracking-tight">
          Profile not found
        </h1>
        <p className="mt-4 text-muted">
          Nobody has this username. They may have changed it.
        </p>
      </>
    );
  }
  return <ProfileView profile={profile} isOwn={user?.id === profile.userId} />;
}
