"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm, useFieldArray, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2, Plus, Trash2, ArrowLeft } from "lucide-react"
import Link from "next/link"

const schema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(50, "Description must be at least 50 characters"),
  country: z.string().min(2, "Enter country"),
  destination: z.string().min(2, "Enter destination"),
  category: z.string().min(1, "Select a category"),
  durationDays: z.coerce.number().min(1).max(60),
  pricePerPerson: z.coerce.number().min(100, "Price must be at least ₹100"),
  maxTravelers: z.coerce.number().min(1).max(100),
  inclusions: z.array(z.object({ value: z.string().min(1) })).min(1),
  exclusions: z.array(z.object({ value: z.string().min(1) })).min(1),
  images: z.array(z.object({ value: z.string().url("Enter a valid image URL") })).min(1),
  itinerary: z.array(z.object({
    day: z.coerce.number().min(1),
    title: z.string().min(2, "Enter day title"),
    description: z.string().min(10, "Describe this day's details"),
    meals: z.string().optional(),
    activities: z.string().optional(),
  })).min(1, "Add at least 1 day itinerary"),
})

type PackageForm = z.infer<typeof schema>

const CATEGORIES = [
  "ADVENTURE", "BEACH", "HONEYMOON", "CULTURAL",
  "WILDLIFE", "PILGRIMAGE", "FAMILY", "LUXURY", "BUDGET", "GROUP"
]

interface EditPackageInitialData {
  id: string
  title: string
  description: string
  country: string
  destination: string
  category: string
  durationDays: number
  pricePerPerson: number
  maxTravelers: number
  inclusions: Array<{ value: string }>
  exclusions: Array<{ value: string }>
  images: Array<{ value: string }>
  itinerary: Array<{
    day: number
    title: string
    description: string
    meals?: string
    activities?: string
  }>
}

export default function EditDetailsClient({ initialData }: { initialData: EditPackageInitialData }) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PackageForm>({
    resolver: zodResolver(schema) as Resolver<PackageForm>,
    defaultValues: {
      title: initialData.title,
      description: initialData.description,
      country: initialData.country,
      destination: initialData.destination,
      category: initialData.category,
      durationDays: initialData.durationDays,
      pricePerPerson: initialData.pricePerPerson,
      maxTravelers: initialData.maxTravelers,
      inclusions: initialData.inclusions.length > 0 ? initialData.inclusions : [{ value: "" }],
      exclusions: initialData.exclusions.length > 0 ? initialData.exclusions : [{ value: "" }],
      images: initialData.images.length > 0 ? initialData.images : [{ value: "" }],
      itinerary: initialData.itinerary.length > 0 ? initialData.itinerary : [{ day: 1, title: "", description: "", meals: "", activities: "" }],
    },
  })

  const inclusionsField = useFieldArray({ control, name: "inclusions" })
  const exclusionsField = useFieldArray({ control, name: "exclusions" })
  const imagesField = useFieldArray({ control, name: "images" })
  const itineraryField = useFieldArray({ control, name: "itinerary" })

  const onSubmit = async (data: PackageForm) => {
    setError("")
    setSuccess(false)
    try {
      const res = await fetch(`/api/provider/packages/${initialData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          inclusions: data.inclusions.map((i) => i.value),
          exclusions: data.exclusions.map((e) => e.value),
          images: data.images.map((i) => i.value),
          itinerary: data.itinerary.map((day) => ({
            day: day.day,
            title: day.title,
            description: day.description,
            meals: day.meals ? day.meals.split(",").map(m => m.trim()).filter(Boolean) : [],
            activities: day.activities ? day.activities.split(",").map(a => a.trim()).filter(Boolean) : [],
          }))
        }),
      })

      const json = await res.json()
      if (!res.ok) {
        setError(json.error || "Something went wrong")
        return
      }

      setSuccess(true)
      router.refresh()
      router.push(`/provider/packages/${initialData.id}/edit`)
    } catch {
      setError("Something went wrong. Please try again.")
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="h-5"></div>
      <div>
        <Link href={`/provider/packages/${initialData.id}/edit`}
          className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-secondary)] text-sm mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to manage package
        </Link>
        <h1 className="text-3xl font-bold text-[var(--text)] font-heading">Edit Package Details</h1>
        <p className="text-[var(--text-secondary)] text-sm mt-1">Update description, images, inclusions, and itineraries.</p>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-[var(--danger)] text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="px-4 py-3 rounded-xl bg-[var(--success-soft)] border border-[color:var(--success-border)] text-[var(--success)] text-sm">
          Package details saved successfully!
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* Basic Info */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h2 className="text-[var(--text)] font-semibold font-heading">Basic Information</h2>

          <div className="space-y-1">
            <label className="text-[var(--text-secondary)] text-sm">Package Title *</label>
            <input {...register("title")} placeholder="e.g. Kerala Backwaters Escape"
              className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
            {errors.title && <p className="text-[var(--danger)] text-xs">{errors.title.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-[var(--text-secondary)] text-sm">Description *</label>
            <textarea {...register("description")} rows={5} placeholder="Describe the package experience in detail..."
              className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm resize-none" />
            {errors.description && <p className="text-[var(--danger)] text-xs">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-sm">Destination *</label>
              <input {...register("destination")} placeholder="e.g. Kerala"
                className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {errors.destination && <p className="text-[var(--danger)] text-xs">{errors.destination.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-sm">Country *</label>
              <input {...register("country")} placeholder="e.g. India"
                className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {errors.country && <p className="text-[var(--danger)] text-xs">{errors.country.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[var(--text-secondary)] text-sm">Category *</label>
            <select {...register("category")}
              className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm">
              <option value="" className="bg-[var(--surface)]">Select category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[var(--surface)]">
                  {cat.charAt(0) + cat.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            {errors.category && <p className="text-[var(--danger)] text-xs">{errors.category.message}</p>}
          </div>
        </div>

        {/* Pricing & Details */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h2 className="text-[var(--text)] font-semibold font-heading">Pricing & Details</h2>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-sm">Price per Person (₹) *</label>
              <input {...register("pricePerPerson")} type="number" placeholder="15000"
                className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {errors.pricePerPerson && <p className="text-[var(--danger)] text-xs">{errors.pricePerPerson.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-sm">Duration (days) *</label>
              <input {...register("durationDays")} type="number" placeholder="7"
                className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {errors.durationDays && <p className="text-[var(--danger)] text-xs">{errors.durationDays.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-[var(--text-secondary)] text-sm">Max Travelers *</label>
              <input {...register("maxTravelers")} type="number" placeholder="10"
                className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {errors.maxTravelers && <p className="text-[var(--danger)] text-xs">{errors.maxTravelers.message}</p>}
            </div>
          </div>
        </div>

        {/* Images */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h2 className="text-[var(--text)] font-semibold font-heading">Images</h2>
          <p className="text-[var(--text-muted)] text-xs">Add image URLs (from Unsplash, Cloudinary, etc.)</p>
          {imagesField.fields.map((field, index) => (
            <div key={field.id} className="flex gap-2">
              <input {...register(`images.${index}.value`)} placeholder="https://images.unsplash.com/..."
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {imagesField.fields.length > 1 && (
                <button type="button" onClick={() => imagesField.remove(index)}
                  className="p-3 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] hover:bg-[var(--danger-soft-hover)] transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => imagesField.append({ value: "" })}
            className="flex items-center gap-2 text-[var(--accent)] text-sm hover:text-[var(--accent-hover)] transition-colors">
            <Plus className="w-4 h-4" /> Add image
          </button>
        </div>

        {/* Inclusions */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h2 className="text-[var(--text)] font-semibold font-heading">What&apos;s Included</h2>
          {inclusionsField.fields.map((field, index) => (
            <div key={field.id} className="flex gap-2">
              <input {...register(`inclusions.${index}.value`)} placeholder="e.g. Hotel accommodation"
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {inclusionsField.fields.length > 1 && (
                <button type="button" onClick={() => inclusionsField.remove(index)}
                  className="p-3 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] hover:bg-[var(--danger-soft-hover)] transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => inclusionsField.append({ value: "" })}
            className="flex items-center gap-2 text-[var(--accent)] text-sm hover:text-[var(--accent-hover)] transition-colors">
            <Plus className="w-4 h-4" /> Add inclusion
          </button>
        </div>

        {/* Exclusions */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h2 className="text-[var(--text)] font-semibold font-heading">What&apos;s Not Included</h2>
          {exclusionsField.fields.map((field, index) => (
            <div key={field.id} className="flex gap-2">
              <input {...register(`exclusions.${index}.value`)} placeholder="e.g. Flights"
                className="flex-1 px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm" />
              {exclusionsField.fields.length > 1 && (
                <button type="button" onClick={() => exclusionsField.remove(index)}
                  className="p-3 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] hover:bg-[var(--danger-soft-hover)] transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => exclusionsField.append({ value: "" })}
            className="flex items-center gap-2 text-[var(--accent)] text-sm hover:text-[var(--accent-hover)] transition-colors">
            <Plus className="w-4 h-4" /> Add exclusion
          </button>
        </div>

        {/* Itinerary Details */}
        <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h2 className="text-[var(--text)] font-semibold font-heading">Day-by-Day Itinerary</h2>
          <p className="text-[var(--text-muted)] text-xs">Define what travelers will experience each day of the tour.</p>
          
          {itineraryField.fields.map((field, index) => (
            <div key={field.id} className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] space-y-4 relative">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-[var(--accent)] font-heading">Day {index + 1}</span>
                {itineraryField.fields.length > 1 && (
                  <button type="button" onClick={() => itineraryField.remove(index)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Hidden input to bind day number */}
              <input type="hidden" {...register(`itinerary.${index}.day` as const)} value={index + 1} />

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)] text-xs font-medium">Day Title *</label>
                <input {...register(`itinerary.${index}.title` as const)} placeholder="e.g. Arrival in Delhi & Hotel Transfer"
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] text-xs focus:outline-none" />
                {errors.itinerary?.[index]?.title && <p className="text-red-500 text-[10px]">{errors.itinerary[index]?.title?.message}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)] text-xs font-medium">Day Description *</label>
                <textarea {...register(`itinerary.${index}.description` as const)} rows={3} placeholder="Describe sightseeing, transport details, and highlights..."
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] text-xs focus:outline-none resize-none" />
                {errors.itinerary?.[index]?.description && <p className="text-red-500 text-[10px]">{errors.itinerary[index]?.description?.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)] text-xs font-medium">Meals (comma-separated)</label>
                  <input {...register(`itinerary.${index}.meals` as const)} placeholder="e.g. Breakfast, Dinner"
                    className="w-full px-4 py-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)] text-xs font-medium">Activities (comma-separated)</label>
                  <input {...register(`itinerary.${index}.activities` as const)} placeholder="e.g. Guided tour, Shopping"
                    className="w-full px-4 py-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] text-xs focus:outline-none" />
                </div>
              </div>
            </div>
          ))}

          <button type="button" onClick={() => itineraryField.append({ day: itineraryField.fields.length + 1, title: "", description: "", meals: "", activities: "" })}
            className="flex items-center gap-2 text-[var(--accent)] text-sm hover:text-[var(--accent-hover)] transition-colors">
            <Plus className="w-4 h-4" /> Add Day Itinerary
          </button>
        </div>

        <button type="submit" disabled={isSubmitting}
          className="w-full py-4 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {isSubmitting ? (
            <><Loader2 className="w-4 h-4 animate-spin" />Saving package details...</>
          ) : "Save Details"}
        </button>
      </form>
    </div>
  )
}
