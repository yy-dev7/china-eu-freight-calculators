/**
 * Zero-dependency EU Import Duty & Import VAT (EUSt) calculator for shipments
 * from third countries (e.g. China) into the European Union.
 *
 * Implements Regulation (EU) 2026/382, Art. 2 (in force 1 July 2026 – 1 July 2028)
 * and EU VAT Directive 2006/112/EC, Arts. 86 and 143(1)(ca).
 *
 * Live interactive tool (DE): https://shenmaship.com/de/tools/eu-import-duty-calculator
 * Live interactive tool (EN): https://shenmaship.com/en/tools/eu-import-duty-calculator
 */

export const EU_DUTY_THRESHOLD_EUR = 150
export const EU_FLAT_DUTY_PER_LINE_EUR = 3
export const MAX_AMOUNT_EUR = 1_000_000_000
export const MAX_TARIFF_LINES = 500

export const euCountryIds = [
  "DE",
  "FR",
  "IT",
  "ES",
  "NL",
  "AT",
  "BE",
  "PL",
] as const

export type EuCountryId = (typeof euCountryIds)[number]

export type EuCountryTax = {
  id: EuCountryId
  standardVat: number
  reducedVat: number
}

export const euCountries: Record<EuCountryId, EuCountryTax> = {
  DE: { id: "DE", standardVat: 19, reducedVat: 7 },
  FR: { id: "FR", standardVat: 20, reducedVat: 5.5 },
  IT: { id: "IT", standardVat: 22, reducedVat: 10 },
  ES: { id: "ES", standardVat: 21, reducedVat: 10 },
  NL: { id: "NL", standardVat: 21, reducedVat: 9 },
  AT: { id: "AT", standardVat: 20, reducedVat: 10 },
  BE: { id: "BE", standardVat: 21, reducedVat: 6 },
  PL: { id: "PL", standardVat: 23, reducedVat: 8 },
}

export const clearanceTypes = ["standard", "postal", "ioss"] as const
export type ClearanceType = (typeof clearanceTypes)[number]

export type EuDutyInput = {
  /** "postal" means qualifying goods under Art. 1(24) of (EU) 2015/2446. */
  clearance: ClearanceType
  /** Intrinsic value of goods in EUR (invoice value without transport). */
  goodsValueEur: number
  /** Freight and insurance costs to the EU external border in EUR. */
  freightInsuranceEur: number
  /** Separately charged onward transport to the first or further known EU destination. */
  inlandTransportEur: number
  /** TARIC customs duty rate in percent (0–100). */
  dutyRatePercent: number
  /** Number of distinct tariff lines (Warenpositionen), >= 1. */
  tariffLines: number
  /** Destination EU member state import VAT (EUSt) rate in percent (0–30). */
  vatRatePercent: number
}

export type EuDutyRule = "flat-3-eur" | "taric-percent"

export type EuDutyResult = {
  rule: EuDutyRule
  intrinsicValueEur: number
  customsValueEur: number
  dutyEur: number
  /** Null when valid IOSS applies (VAT collected at checkout; import VAT exempt). */
  vatBaseEur: number | null
  vatEur: number
  totalImportTaxesEur: number
  totalLandedCostEur: number
  /** Upfront border cash outlay when using EUSt-Verlagerung (VAT deferred). */
  eustDeferralOutlayEur: number | null
  /** Total import taxes as a percentage of goods value (0 if goods value is 0). */
  effectiveRatePercent: number
}

export function dutyRule(clearance: ClearanceType, goods: number): EuDutyRule {
  return (clearance === "ioss" || clearance === "postal") &&
    goods <= EU_DUTY_THRESHOLD_EUR
    ? "flat-3-eur"
    : "taric-percent"
}

function hundredths(value: number, max: number) {
  const scaled = Math.round(value * 100)
  if (!(value >= 0 && value <= max) || scaled / 100 !== value) {
    throw new RangeError(
      "Expected a non-negative value within range and up to two decimal places"
    )
  }
  return scaled
}

function taxCents(cents: number, basisPoints: number) {
  return Math.floor((cents * basisPoints + 5000) / 10000)
}

export function calculateEuImportDuty(input: EuDutyInput): EuDutyResult {
  const { clearance, tariffLines, goodsValueEur } = input
  const goods = hundredths(goodsValueEur, MAX_AMOUNT_EUR)
  const freight = hundredths(input.freightInsuranceEur, MAX_AMOUNT_EUR)
  const inland = hundredths(input.inlandTransportEur, MAX_AMOUNT_EUR)
  const dutyRate = hundredths(input.dutyRatePercent, 100)
  const vatRate = hundredths(input.vatRatePercent, 30)
  if (
    !Number.isInteger(tariffLines) ||
    tariffLines < 1 ||
    tariffLines > MAX_TARIFF_LINES
  ) {
    throw new RangeError("Invalid tariff line count")
  }
  if (
    !clearanceTypes.includes(clearance) ||
    (clearance === "ioss" && goodsValueEur > EU_DUTY_THRESHOLD_EUR)
  ) {
    throw new RangeError("Invalid clearance for this intrinsic value")
  }

  const rule = dutyRule(clearance, goodsValueEur)
  const customs = goods + freight
  const duty =
    rule === "flat-3-eur" && customs > 0
      ? EU_FLAT_DUTY_PER_LINE_EUR * 100 * tariffLines
      : taxCents(customs, dutyRate)
  const vatBase = clearance === "ioss" ? null : customs + duty + inland
  const vat = vatBase === null ? 0 : taxCents(vatBase, vatRate)
  const taxes = duty + vat
  return {
    rule,
    intrinsicValueEur: goodsValueEur,
    customsValueEur: customs / 100,
    dutyEur: duty / 100,
    vatBaseEur: vatBase === null ? null : vatBase / 100,
    vatEur: vat / 100,
    totalImportTaxesEur: taxes / 100,
    totalLandedCostEur: (customs + inland + taxes) / 100,
    eustDeferralOutlayEur: vatBase === null ? null : duty / 100,
    effectiveRatePercent:
      goods > 0 ? Math.round((taxes * 10000) / goods) / 100 : 0,
  }
}
