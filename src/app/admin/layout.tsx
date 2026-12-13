import { auth } from "@/auth"
import { redirect } from "next/navigation"
import AdminTopBar from "@/components/admin/AdminTopBar"
import AdminSidebar from "@/components/admin/AdminSidebar"
import { isAdminRole } from "@/lib/authRoles"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin/overview")

  if (!isAdminRole(session.user.role)) {
    redirect("/")
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col font-sans antialiased text-[var(--text)] selection:bg-[var(--accent)] selection:text-white">
      {/* ── DEDICATED ADMIN TOP BAR (60px Sticky Header) ── */}
      <AdminTopBar user={session.user} />

      <div className="flex flex-1 relative">
        {/* ── FIXED LEFT SIDEBAR (240px) & MOBILE RESPONSIVE STRIP ── */}
        <AdminSidebar />

        {/* ── MAIN CONTENT CONTAINER (High-craft Enterprise Surface) ── */}
        <main className="flex-1 md:ml-[240px] p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-60px)] bg-[var(--bg)]">
          {children}
        </main>
      </div>
    </div>
  )
}
