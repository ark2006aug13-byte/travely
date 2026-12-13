import { Resend } from "resend"
import twilio from "twilio"

export interface NotificationResult {
  sent: boolean
  channel: "resend" | "twilio" | "dormant"
  error?: string
}

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) return null
  return new Resend(apiKey)
}

function getTwilioConfig(): {
  client: ReturnType<typeof twilio>
  fromPhone: string
} | null {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim()
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim()
  const fromPhone = process.env.TWILIO_PHONE_NUMBER?.trim()
  if (!accountSid || !authToken || !fromPhone) return null
  return {
    client: twilio(accountSid, authToken),
    fromPhone,
  }
}

function maskPhone(phone: string): string {
  const clean = phone.replace(/\s+/g, "")
  if (clean.length <= 4) return "****"
  return `${"*".repeat(clean.length - 4)}${clean.slice(-4)}`
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export async function sendEmailNotification(params: {
  to: string
  subject: string
  html: string
  text?: string
}): Promise<NotificationResult> {
  const resend = getResendClient()
  if (!resend) {
    console.info("[NOTIFY:DORMANT] Email skipped (RESEND_API_KEY absent)", {
      to: params.to,
      subject: params.subject,
    })
    return { sent: false, channel: "dormant" }
  }

  try {
    const from = process.env.RESEND_FROM_EMAIL?.trim() || "Travelytrip <noreply@travely.com>"
    await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    })
    return { sent: true, channel: "resend" }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Email dispatch failed"
    console.error("[NOTIFY:ERROR] Resend email error:", message)
    return { sent: false, channel: "resend", error: message }
  }
}

export async function sendSmsNotification(params: {
  to: string
  body: string
}): Promise<NotificationResult> {
  const config = getTwilioConfig()
  if (!config) {
    console.info("[NOTIFY:DORMANT] SMS skipped (Twilio env vars absent)", {
      to: maskPhone(params.to),
    })
    return { sent: false, channel: "dormant" }
  }

  try {
    await config.client.messages.create({
      from: config.fromPhone,
      to: params.to,
      body: params.body,
    })
    return { sent: true, channel: "twilio" }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "SMS dispatch failed"
    console.error("[NOTIFY:ERROR] Twilio SMS error:", message)
    return { sent: false, channel: "twilio", error: message }
  }
}

export async function sendBookingNotification(params: {
  toEmail?: string | null
  toPhone?: string | null
  travelerName?: string | null
  bookingId: string
  packageTitle: string
  amountPaid: number
  planType?: string
  balanceDue?: number
}): Promise<{ email: NotificationResult | null; sms: NotificationResult | null }> {
  const name = params.travelerName?.trim() || "Traveler"
  const formattedPaid = `₹${Math.round(params.amountPaid).toLocaleString("en-IN")}`
  const balanceText =
    params.planType === "lock999" && (params.balanceDue || 0) > 0
      ? ` Remaining balance of ₹${Math.round(params.balanceDue || 0).toLocaleString("en-IN")} is due 15 days before departure.`
      : ""

  const emailResult = params.toEmail
    ? await sendEmailNotification({
        to: params.toEmail,
        subject: `Booking Confirmed: ${params.packageTitle} (#${params.bookingId.slice(-6).toUpperCase()})`,
        html: `
          <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0d1b2f">
            <h2 style="margin:0 0 12px">Your Travelytrip Trip is Reserved!</h2>
            <p>Hi ${escapeHtml(name)},</p>
            <p>We've received <strong>${escapeHtml(formattedPaid)}</strong> for <strong>${escapeHtml(params.packageTitle)}</strong> (Booking ID: <span>${escapeHtml(params.bookingId)}</span>).</p>
            ${balanceText ? `<p>${escapeHtml(balanceText)}</p>` : ""}
            <p style="margin-top:20px;color:#51647d;font-size:13px">Thank you for traveling with Travelytrip.</p>
          </div>
        `,
        text: `Hi ${name}, we received ${formattedPaid} for ${params.packageTitle} (Booking ID: ${params.bookingId}).${balanceText}`,
      })
    : null

  const smsResult = params.toPhone
    ? await sendSmsNotification({
        to: params.toPhone,
        body: `Travelytrip: Booking ${params.bookingId.slice(-6).toUpperCase()} confirmed for ${params.packageTitle}. Paid ${formattedPaid}.${balanceText}`,
      })
    : null

  return { email: emailResult, sms: smsResult }
}

export async function sendInquiryNotification(params: {
  referenceCode: string
  type: string
  name: string
  email?: string | null
  phone?: string | null
  packageTitle?: string | null
  preferredMonth?: string | null
  message?: string | null
}): Promise<{ email: NotificationResult | null; sms: NotificationResult | null }> {
  const pkgLabel = params.packageTitle || "your custom trip"
  const safeType = escapeHtml(params.type.toLowerCase().replace(/_/g, " "))
  const safeName = escapeHtml(params.name)
  const safePkgLabel = escapeHtml(pkgLabel)
  const safeMonth = params.preferredMonth ? escapeHtml(params.preferredMonth) : ""
  const safeEmail = params.email ? escapeHtml(params.email) : ""
  const safePhone = params.phone ? escapeHtml(params.phone) : ""
  const safeMessage = params.message ? escapeHtml(params.message) : ""
  const safeRef = escapeHtml(params.referenceCode)

  const emailResult = params.email
    ? await sendEmailNotification({
        to: params.email,
        subject: `Travelytrip Request Received (${params.referenceCode})`,
        html: `
          <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0d1b2f">
            <h2 style="margin:0 0 12px">We received your ${safeType} request</h2>
            <p>Hi ${safeName},</p>
            <p>Our destination specialist is reviewing your request for <strong>${safePkgLabel}</strong>${safeMonth ? ` (${safeMonth})` : ""}.</p>
            ${safeEmail || safePhone ? `<p style="color:#51647d;font-size:13px">Contact: ${[safeEmail, safePhone].filter(Boolean).join(" • ")}</p>` : ""}
            ${safeMessage ? `<p style="color:#51647d;font-size:13px">Notes: ${safeMessage}</p>` : ""}
            <p>Reference Code: <strong>${safeRef}</strong></p>
          </div>
        `,
        text: `Hi ${params.name}, your Travelytrip request (${params.referenceCode}) for ${pkgLabel} has been received.`,
      })
    : null

  const smsResult = params.phone
    ? await sendSmsNotification({
        to: params.phone,
        body: `Travelytrip: Request ${params.referenceCode} received for ${pkgLabel}. A destination specialist will contact you shortly.`,
      })
    : null

  return { email: emailResult, sms: smsResult }
}

export async function sendOtpSms(params: {
  phone: string
  otp: string
}): Promise<NotificationResult> {
  return sendSmsNotification({
    to: params.phone,
    body: `Your Travelytrip verification code is ${params.otp}. It expires in 10 minutes. Do not share this code with anyone.`,
  })
}
