import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import { connection } from "next/server"
import BookingPageContent from "./BookingPageContent"

async function DynamicBookingGate() {
  await connection()
  return <BookingPageContent />
}

export default async function BookingPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await params

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
        </div>
      }
    >
      <DynamicBookingGate />
    </Suspense>
  )
}
