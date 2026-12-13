"use client"

import { useEffect } from "react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Global error boundary caught:", error)
  }, [error])

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 px-4 font-sans">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm space-y-4">
          <h1 className="text-lg font-bold text-slate-900">
            Temporary Server Issue
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Something interrupted loading Travelytrip. Click reload below to retry cleanly.
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => reset()}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              Home
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
