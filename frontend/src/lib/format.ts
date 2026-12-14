export function formatStatusLabel(status: string): string {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function statusTone(
  status: string,
): 'neutral' | 'good' | 'warning' | 'danger' {
  if (
    [
      'confirmed',
      'ready_for_pickup',
      'ready',
      'completed',
      'resolved',
      'sent',
    ].includes(status)
  ) {
    return 'good'
  }
  if (['cancelled', 'closed', 'failed'].includes(status)) {
    return 'danger'
  }
  if (
    [
      'pending_confirmation',
      'submitted',
      'new',
      'reviewing',
      'quoted',
      'pending',
    ].includes(status)
  ) {
    return 'warning'
  }
  return 'neutral'
}

export function formatRupees(paise: number | null | undefined): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format((paise ?? 0) / 100)
}

/**
 * Convert a rupee form value to the integer paise used by the API.
 * String parsing avoids binary floating-point rounding and rejects values
 * with more precision than the backend can represent.
 */
export function paiseFromRupees(value: string): number | null {
  const normalised = value.trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalised)) {
    return null
  }

  const [rupees, fraction = ''] = normalised.split('.')
  const paise =
    Number(rupees) * 100 + Number(fraction.padEnd(2, '0'))

  return Number.isSafeInteger(paise) ? paise : null
}
