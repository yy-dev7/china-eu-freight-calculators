/**
 * Zero-dependency CBM, volumetric weight (÷6000 / ÷5000), chargeable weight,
 * cargo density, and Sai (才) calculator for international freight.
 *
 * Live interactive tool (DE): https://shenmaship.com/de/tools/cbm-calculator
 * Live interactive tool (EN): https://shenmaship.com/en/tools/cbm-calculator
 */

const CM3_PER_CBM = 1_000_000

/** 1 才 is one cubic shaku, (10/33 m)³ ≈ 0.0278 m³, so 1 m³ = 35.937 才. */
export const SAI_PER_CBM = 35.937

/** Standard air / rail freight volumetric divisor: L×W×H (cm) ÷ 6000 (1 CBM ≈ 167 kg). */
export const AIR_DIVISOR = 6000

/** Express / courier volumetric divisor: L×W×H (cm) ÷ 5000 (1 CBM = 200 kg). */
export const COURIER_DIVISOR = 5000

export type Carton = {
  /** Outside dimensions in centimeters. */
  length: number
  width: number
  height: number
  /** Number of cartons of this size. */
  quantity: number
  /** Gross weight per carton in kg (0 if unknown). */
  weight: number
}

export type ShipmentTotals = {
  cartons: number
  cbm: number
  /** Total gross weight in kg. */
  weight: number
  /** Volume in Japanese 才 (Sai). */
  sai: number
  /** Volumetric weight at ÷6000 in kg. */
  volumetric6000: number
  /** Volumetric weight at ÷5000 in kg. */
  volumetric5000: number
  /** Air chargeable weight (larger of gross weight and ÷6000 volumetric weight). */
  chargeableAirKg: number
  /** Express chargeable weight (larger of gross weight and ÷5000 volumetric weight). */
  chargeableCourierKg: number
  /** Cargo density in kg/CBM, or null when gross weight is missing. */
  densityKgPerCbm: number | null
  /** Courier girth of the largest carton: longest + 2 × (second + shortest) in cm. */
  maxGirthCm: number
  /** True if any carton row had weight <= 0. */
  missingWeight: boolean
}

export function cartonGirthCm(carton: Pick<Carton, "length" | "width" | "height">): number {
  const longest = Math.max(carton.length, carton.width, carton.height)
  return 2 * (carton.length + carton.width + carton.height) - longest
}

export function calculateCbmTotals(cartons: Carton[]): ShipmentTotals {
  let count = 0
  let totalCm3 = 0
  let totalWeight = 0
  let maxGirthCm = 0
  let missingWeight = false

  for (const carton of cartons) {
    if (
      carton.length <= 0 ||
      carton.width <= 0 ||
      carton.height <= 0 ||
      carton.quantity <= 0
    ) {
      throw new RangeError("Carton dimensions and quantity must be positive")
    }
    if (carton.weight < 0) {
      throw new RangeError("Carton weight cannot be negative")
    }
    count += carton.quantity
    totalCm3 += carton.length * carton.width * carton.height * carton.quantity
    totalWeight += carton.weight * carton.quantity
    maxGirthCm = Math.max(maxGirthCm, cartonGirthCm(carton))
    if (carton.weight === 0) missingWeight = true
  }

  const cbm = totalCm3 / CM3_PER_CBM
  const volumetric6000 = totalCm3 / AIR_DIVISOR
  const volumetric5000 = totalCm3 / COURIER_DIVISOR

  return {
    cartons: count,
    cbm,
    weight: totalWeight,
    sai: cbm * SAI_PER_CBM,
    volumetric6000,
    volumetric5000,
    chargeableAirKg: Math.max(totalWeight, volumetric6000),
    chargeableCourierKg: Math.max(totalWeight, volumetric5000),
    densityKgPerCbm: cbm > 0 && totalWeight > 0 ? totalWeight / cbm : null,
    maxGirthCm,
    missingWeight,
  }
}
