export interface CancellationRefundInput {
  departureDate: Date | string
  now?: Date
  status: string
  planType: string
  paidAmount: number
  walletApplied: number
  walletDebited: boolean
}

export interface CancellationRefundResult {
  cashRefund: number
  walletRefund: number
  totalRefund: number
  refundPercent: number
  daysBefore: number
  slabLabel: string
  retainedAmount: number
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Calculates traveler cancellation refunds according to Travelytrip's tiered slab policy.
 *
 * Rules:
 * - PENDING: 0 cash refund; debited wallet credits are refunded ONLY if `walletDebited === true`.
 * - CONFIRMED >= 7 days prior: 100% of cash paid + 100% of debited wallet credits.
 * - CONFIRMED 3 to < 7 days prior:
 *   - `lock999` with only lock deposit paid (`paidAmount <= 999`): ₹999 lock deposit retained (0 cash refund),
 *     plus 100% of debited wallet credits returned.
 *   - Standard / full payment: 50% of cash paid + 100% of debited wallet credits returned.
 * - CONFIRMED < 3 days (72 hours) prior: non-refundable (0 cash, 0 wallet refund).
 */
export function calculateCancellationRefund(
  input: CancellationRefundInput
): CancellationRefundResult {
  const nowDate = input.now ? new Date(input.now) : new Date()
  const depDate = new Date(input.departureDate)
  const daysBefore = (depDate.getTime() - nowDate.getTime()) / 86_400_000

  const paid = round2(Math.max(0, Number(input.paidAmount) || 0))
  const debitedWallet = input.walletDebited
    ? round2(Math.max(0, Number(input.walletApplied) || 0))
    : 0

  if (input.status === "PENDING") {
    return {
      cashRefund: 0,
      walletRefund: debitedWallet,
      totalRefund: debitedWallet,
      refundPercent: 0,
      daysBefore: round2(daysBefore),
      slabLabel: "Pending booking cancelled (unpaid)",
      retainedAmount: 0,
    }
  }

  if (input.status !== "CONFIRMED") {
    return {
      cashRefund: 0,
      walletRefund: 0,
      totalRefund: 0,
      refundPercent: 0,
      daysBefore: round2(daysBefore),
      slabLabel: "Not eligible for cancellation refund",
      retainedAmount: round2(paid + debitedWallet),
    }
  }

  let cashRefund = 0
  let walletRefund = 0
  let refundPercent = 0
  let slabLabel = ""

  if (daysBefore >= 7) {
    cashRefund = paid
    walletRefund = debitedWallet
    refundPercent = 100
    slabLabel = "Free cancellation (7+ days prior)"
  } else if (daysBefore >= 3) {
    if (input.planType === "lock999" && paid <= 999) {
      cashRefund = 0
      walletRefund = debitedWallet
      refundPercent = 0
      slabLabel = "50% refund (3–7 days prior) — ₹999 lock deposit retained"
    } else {
      cashRefund = round2(paid * 0.5)
      walletRefund = debitedWallet
      refundPercent = 50
      slabLabel = "50% refund (3–7 days prior)"
    }
  } else {
    cashRefund = 0
    walletRefund = 0
    refundPercent = 0
    slabLabel = "Non-refundable (< 72 hours prior)"
  }

  const totalRefund = round2(cashRefund + walletRefund)
  const retainedAmount = round2(Math.max(0, paid + debitedWallet - totalRefund))

  return {
    cashRefund,
    walletRefund,
    totalRefund,
    refundPercent,
    daysBefore: round2(daysBefore),
    slabLabel,
    retainedAmount,
  }
}
