import { redirect } from "next/navigation";
import ProfileClient from "../../components/auth/ProfileClient";
import { getSupabaseUser } from "../../lib/supabase/server";

export const metadata = {
  title: "Profile",
  description: "Your Crypto account, watchlist and preferences.",
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSupabaseUser();
  if (!user) redirect("/login?next=%2Fprofile");

  return (
    <ProfileClient
      initialUser={{ id: user.id, email: user.email ?? null }}
    />
  );
}
