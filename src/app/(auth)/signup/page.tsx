"use client"

import { useState, useEffect, Suspense } from "react"
import { Phone, Users, Compass } from "lucide-react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { signIn } from "next-auth/react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff, Loader2 } from "lucide-react"

const signupSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
    referralCode: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

type SignupForm = z.infer<typeof signupSchema>

function SignupFormContent() {
  const searchParams = useSearchParams()
  const refParam = searchParams.get("ref") || ""

  const [role, setRole] = useState<"USER" | "PROVIDER">("USER")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError] = useState("")

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      referralCode: refParam,
    },
  })

  useEffect(() => {
    if (refParam) {
      setValue("referralCode", refParam)
    }
  }, [refParam, setValue])

  const onSubmit = async (data: SignupForm) => {
    setError("")
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          role,
          referralCode: data.referralCode,
        }),
      })

      const json = await res.json()

      if (!res.ok) {
        setError(json.error || "Something went wrong")
        return
      }

      // Auto login after signup
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      })

      if (result?.error) {
        window.location.assign("/login")
      } else {
        if (role === "PROVIDER") {
          window.location.assign("/become-provider")
        } else {
          window.location.assign("/account")
        }
      }
    } catch {
      setError("Something went wrong. Please try again.")
    }
  }

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true)
    await signIn("google", { callbackUrl: "/account" })
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[var(--bg-secondary)] border-r border-slate-100 dark:border-slate-800/80">
        <div className="absolute inset-0">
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

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 group mb-8">
              <Image
                src="/logo-icon.png"
                alt="travelytrip."
                width={36}
                height={36}
                className="h-9 w-auto object-contain group-hover:scale-105 transition-transform"
              />
              <span className="text-2xl font-black font-heading tracking-tight text-[var(--text)]">
                travelytrip<span className="text-[var(--accent)]">.</span>
              </span>
            </Link>
            <div className="space-y-4">
              <p className="text-[var(--accent)] text-xs font-bold tracking-[0.2em] uppercase">
                Begin your journey
              </p>
              <h2 className="text-4xl xl:text-5xl font-bold text-[var(--text)] leading-tight font-heading">
                Explore without <br />
                boundaries with <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] to-[var(--accent-bright)]">
                  Travelytrip.
                </span>
              </h2>
            </div>
          </div>

          <div className="space-y-4">
            {[
              "Personalized handpicked travel itineraries",
              "Direct 24/7 host & specialist support via WhatsApp",
              "Community travel stories and verified local guides",
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
                </div>
                <p className="text-[var(--text-secondary)] text-sm font-medium">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-8 bg-[var(--surface)] shadow-[-20px_0_40px_rgba(0,0,0,0.02)] z-10 overflow-y-auto">
        <div className="w-full max-w-md space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          {/* Mobile Travelytrip Logo */}
          <Link href="/" className="inline-flex items-center gap-2 lg:hidden mb-2">
            <Image src="/logo-icon.png" alt="travelytrip." width={28} height={28} className="h-7 w-auto object-contain" />
            <span className="text-xl font-black font-heading tracking-tight text-[var(--text)]">
              travelytrip<span className="text-[var(--accent)]">.</span>
            </span>
          </Link>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] font-heading">
              Create account
            </h1>
            <p className="text-[var(--text-secondary)] text-xs sm:text-sm">
              Join Travelytrip and start planning extraordinary journeys
            </p>
          </div>

          {/* Clean Tab Toggle: [Sign In] / [Create Account] */}
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
            <Link
              href="/login"
              className="flex-1 py-2 text-center text-xs font-medium rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              Sign In
            </Link>
            <button
              type="button"
              className="flex-1 py-2 text-center text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs cursor-default"
            >
              Create Account
            </button>
          </div>

          {/* Role Selector Radio */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              I want to register as:
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole("USER")}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                  role === "USER"
                    ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                }`}
              >
                <Compass className="w-4 h-4 shrink-0 text-blue-600" />
                <div>
                  <p className="text-xs font-bold leading-tight">Traveler</p>
                  <p className="text-[10px] opacity-75">Explore & Book</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("PROVIDER")}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                  role === "PROVIDER"
                    ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                }`}
              >
                <Users className="w-4 h-4 shrink-0 text-blue-600" />
                <div>
                  <p className="text-xs font-bold leading-tight">Tour Provider</p>
                  <p className="text-[10px] opacity-75">List Tours & Host</p>
                </div>
              </button>
            </div>
          </div>

          {/* Google & Phone */}
          <div className="space-y-2 pt-1">
            <button
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] hover:border-[var(--border-strong)] transition-all font-medium text-sm"
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>
            <Link
              href="/phone-login"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all font-medium text-sm"
            >
              <Phone className="w-4 h-4" />
              <span>Continue with Phone</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[var(--border-strong)]" />
            <span className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-wider">
              or sign up with email
            </span>
            <div className="flex-1 h-px bg-[var(--border-strong)]" />
          </div>

          {error && (
            <div className="px-3.5 py-2 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger)] text-xs font-medium flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--danger)] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-xs font-semibold ml-0.5">
                Full name
              </label>
              <input
                {...register("name")}
                type="text"
                placeholder="Aryan Raj"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] text-sm"
              />
              {errors.name && (
                <p className="text-[var(--danger)] text-[11px] font-medium ml-0.5">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-xs font-semibold ml-0.5">
                Email
              </label>
              <input
                {...register("email")}
                type="email"
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] text-sm"
              />
              {errors.email && (
                <p className="text-[var(--danger)] text-[11px] font-medium ml-0.5">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-xs font-semibold ml-0.5">
                Referral Code (Optional)
              </label>
              <input
                {...register("referralCode")}
                type="text"
                placeholder="E.g. ARYAN-9921"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)] text-xs font-semibold ml-0.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    {...register("password")}
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] text-sm pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[var(--danger)] text-[11px] font-medium ml-0.5">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)] text-xs font-semibold ml-0.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    {...register("confirmPassword")}
                    type={showConfirm ? "text" : "password"}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] text-sm pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-[var(--danger)] text-[11px] font-medium ml-0.5">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow text-sm mt-3"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                `Create ${role === "PROVIDER" ? "Provider" : "Traveler"} Account`
              )}
            </button>
          </form>

          <p className="text-center text-[var(--text-secondary)] text-xs pt-1">
            Already have an account?{" "}
            <Link href="/login" className="text-blue-600 dark:text-blue-400 font-bold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  )
}
