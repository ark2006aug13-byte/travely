"use client"

import { useState, Suspense } from "react"
import { Phone, Eye, EyeOff, Loader2 } from "lucide-react"
import { signIn } from "next-auth/react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { sanitizeCallbackUrl } from "@/lib/urlSecurity"

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

type LoginForm = z.infer<typeof loginSchema>

function getUrlAuthError(urlError: string | null): string {
  if (urlError === "Configuration") {
    return "Google authentication was temporarily interrupted. Please try again."
  }
  if (urlError === "OAuthCallback" || urlError === "OAuthSignin") {
    return "Unable to complete Google sign-in. Please try again."
  }
  if (urlError === "AccessDenied") {
    return "Access denied. Please check your account permissions."
  }
  if (urlError) {
    return "Authentication error. Please try again or sign in with email."
  }
  return ""
}

function LoginFormContent() {
  const searchParams = useSearchParams()
  const rawCallbackUrl = searchParams.get("callbackUrl")
  const callbackUrl = rawCallbackUrl ? sanitizeCallbackUrl(rawCallbackUrl, "") : ""
  const urlError = searchParams.get("error")

  const [showPassword, setShowPassword] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [prevUrlError, setPrevUrlError] = useState(urlError)
  const [error, setError] = useState(() => getUrlAuthError(urlError))

  if (urlError !== prevUrlError) {
    setPrevUrlError(urlError)
    setError(getUrlAuthError(urlError))
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const onSubmit = async (data: LoginForm) => {
    setError("")
    const result = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    })

    if (result?.error) {
      setError("Invalid email or password. Please check your credentials.")
    } else {
      // Clear any leftover stale items before loading new session
      try {
        sessionStorage.clear()
      } catch (e) {
        console.warn("Storage reset on login", e)
      }

      // Fetch session to determine role and target route
      let target = "/"
      try {
        const res = await fetch("/api/auth/session")
        const session = await res.json()
        const role = session?.user?.role

        if (callbackUrl && !callbackUrl.startsWith("/login") && !callbackUrl.startsWith("/signup")) {
          target = callbackUrl
        } else if (role === "ADMIN" || role === "SUPER_ADMIN") {
          target = "/admin/overview"
        } else if (role === "PROVIDER") {
          target = "/provider/dashboard"
        } else {
          target = "/account"
        }
      } catch {
        if (callbackUrl && !callbackUrl.startsWith("/login")) {
          target = callbackUrl
        }
      }

      // Hard redirect to clear any in-memory cached state and load new session cleanly
      window.location.assign(target)
    }
  }

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true)
    const target =
      callbackUrl && !callbackUrl.startsWith("/login") && !callbackUrl.startsWith("/signup")
        ? callbackUrl
        : "/"
    await signIn("google", { callbackUrl: target })
  }

  return (
    <div className="min-h-screen h-screen bg-[var(--bg)] flex overflow-hidden">

      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[var(--bg-secondary)] border-r border-slate-100 dark:border-slate-800/80">
        <div className="absolute inset-0">
          {/* Geometric pattern */}
          <div
            className="absolute top-0 left-0 w-full h-full opacity-10"
            style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, var(--accent-deep) 0%, transparent 50%),
                radial-gradient(circle at 75% 75%, var(--accent) 0%, transparent 50%)`,
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(45deg, var(--accent) 1px, transparent 1px),
                linear-gradient(-45deg, var(--accent) 1px, transparent 1px)`,
              backgroundSize: "60px 60px",
            }}
          />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-10 lg:p-12 w-full h-full">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 group mb-8">
              <Image src="/logo-icon.png" alt="travelytrip." width={36} height={36} className="h-9 w-auto object-contain group-hover:scale-105 transition-transform" />
              <span className="text-2xl font-black font-heading tracking-tight text-[var(--text)]">
                travelytrip<span className="text-[var(--accent)]">.</span>
              </span>
            </Link>
            <div className="space-y-4">
              <p className="text-[var(--accent)] text-xs font-bold tracking-[0.2em] uppercase">
                Your next adventure
              </p>
              <h2 className="text-4xl xl:text-5xl font-bold text-[var(--text)] leading-tight font-heading">
                The world is<br />
                waiting for<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] to-[var(--accent-bright)]">you.</span>
              </h2>
              <p className="text-[var(--text-secondary)] text-sm max-w-sm leading-relaxed font-medium">
                Discover curated travel packages from trusted providers across India and beyond.
              </p>
            </div>
          </div>

          <div className="flex gap-8 pb-4">
            <div>
              <p className="text-2xl font-bold text-[var(--text)] font-heading">500+</p>
              <p className="text-[var(--text-secondary)] text-xs font-medium mt-0.5">Destinations</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[var(--text)] font-heading">12k+</p>
              <p className="text-[var(--text-secondary)] text-xs font-medium mt-0.5">Happy travelers</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[var(--text)] font-heading">98%</p>
              <p className="text-[var(--text-secondary)] text-xs font-medium mt-0.5">Satisfaction</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form (Fits cleanly in 100vh viewport without scrolling) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-4 lg:px-12 bg-[var(--surface)] shadow-[-20px_0_40px_rgba(0,0,0,0.02)] z-10 overflow-y-auto">
        <div className="w-full max-w-md space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          
          {/* Header */}
          <div className="space-y-0.5">
            <Link href="/" className="inline-flex items-center gap-2 lg:hidden mb-2">
              <Image src="/logo-icon.png" alt="travelytrip." width={28} height={28} className="h-7 w-auto object-contain" />
              <span className="text-xl font-black font-heading tracking-tight text-[var(--text)]">
                travelytrip<span className="text-[var(--accent)]">.</span>
              </span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] font-heading tracking-tight">
              Welcome back
            </h1>
            <p className="text-[var(--text-secondary)] text-xs sm:text-sm">Sign in to continue your journey</p>
          </div>

          {/* Clean Tab Toggle: [Sign In] / [Create Account] */}
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              className="flex-1 py-2 text-center text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs cursor-default"
            >
              Sign In
            </button>
            <Link
              href="/signup"
              className="flex-1 py-2 text-center text-xs font-medium rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              Create Account
            </Link>
          </div>

          {/* Social Sign-In Options */}
          <div className="space-y-2 pt-1">
            {/* Google Login */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading || isSubmitting}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] hover:border-[var(--border-strong)] hover:shadow-xs transition-all duration-200 disabled:opacity-50 active:scale-[0.99] font-medium text-sm cursor-pointer"
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              )}
              <span>Continue with Google</span>
            </button>
            
            {/* Phone Login */}
            <Link 
              href="/phone-login"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] hover:border-[var(--border-strong)] transition-all duration-200 font-medium text-sm"
            >
              <Phone className="w-4 h-4" />
              <span>Continue with Phone</span>
            </Link>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 py-0.5">
            <div className="flex-1 h-px bg-[var(--border-strong)]" />
            <span className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-wider">or sign in with email</span>
            <div className="flex-1 h-px bg-[var(--border-strong)]" />
          </div>

          {/* Error Banner */}
          {error && (
            <div className="px-3.5 py-2 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger)] text-xs font-medium flex items-center gap-2 animate-in fade-in duration-200">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--danger)] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-xs font-semibold ml-0.5">Email</label>
              <input
                {...register("email")}
                type="email"
                placeholder="you@example.com"
                disabled={isSubmitting}
                autoComplete="email"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--surface)] hover:border-[var(--border-strong)] transition-all duration-200 shadow-xs focus:shadow-[var(--shadow)] text-sm disabled:opacity-50"
              />
              {errors.email && (
                <p className="text-[var(--danger)] text-[11px] font-medium ml-0.5 mt-0.5">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center ml-0.5">
                <label className="text-[var(--text-secondary)] text-xs font-semibold">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-[var(--accent)] text-xs font-semibold hover:text-[var(--accent-hover)] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  disabled={isSubmitting}
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] focus:bg-[var(--surface)] hover:border-[var(--border-strong)] transition-all duration-200 shadow-xs focus:shadow-[var(--shadow)] text-sm pr-10 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[var(--danger)] text-[11px] font-medium ml-0.5 mt-0.5">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl brand-gradient text-[var(--on-accent)] font-semibold transition-all duration-200 disabled:opacity-70 flex items-center justify-center gap-2 shadow-[var(--shadow)] hover:shadow-[var(--shadow-lg)] active:scale-[0.99] text-sm cursor-pointer mt-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {/* Footer Link */}
          <p className="text-center text-[var(--text-secondary)] text-xs pt-0.5 pb-0.5">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors font-bold">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[calc(100vh-65px)] flex items-center justify-center bg-[var(--bg)]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  )
}