import WatchlistClient from "../../../components/watchlist/WatchlistClient";
import { requireAuthUser } from "../../../lib/supabase/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Watchlist",
  description: "Coins you've starred, read from localStorage.",
};

export default async function WatchlistPage() {
  await requireAuthUser("/watchlist");
  return <WatchlistClient />;
}
