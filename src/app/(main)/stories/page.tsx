import { connection } from "next/server"
import { auth } from "@/auth"
import { fetchCommunityStories } from "@/lib/communityStories"
import StoriesFeedClient from "@/components/stories/StoriesFeedClient"

export const metadata = {
  title: "Travel Stories & Community Feed | Travelytrip",
  description:
    "Explore authentic community travel logs, photos, and insider guides. Book handcrafted packages inspired by real travelers.",
}

export default async function StoriesPage() {
  await connection()
  const session = await auth().catch(() => null)
  const { stories } = await fetchCommunityStories({
    limit: 20,
    sort: "latest",
    currentUserId: session?.user?.id || null,
  })

  return <StoriesFeedClient initialStories={stories} />
}
