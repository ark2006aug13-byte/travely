import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import { headers, cookies } from "next/headers"
import BookingPageContent from "./BookingPageContent"

export default async function BookingPage() {
  // Awaiting headers and cookies dynamically flags the route as dynamic
  await headers()
  await cookies()

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
      </div>
    }>
      <BookingPageContent />
    </Suspense>
  )
}
