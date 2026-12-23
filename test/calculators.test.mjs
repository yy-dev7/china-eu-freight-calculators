import assert from "node:assert/strict"
import test from "node:test"
import { calculateCbmTotals, calculateEuImportDuty, euCountries } from "../src/index.ts"

test("EU Duty: commercial shipment >= 150 EUR uses TARIC + inland transport in VAT base", () => {
  const res = calculateEuImportDuty({
    clearance: "standard",
    goodsValueEur: 5000,
    freightInsuranceEur: 600,
    inlandTransportEur: 120,
    dutyRatePercent: 3.7,
    tariffLines: 1,
    vatRatePercent: euCountries.DE.standardVat,
  })
  assert.equal(res.rule, "taric-percent")
  assert.equal(res.customsValueEur, 5600)
  assert.equal(res.dutyEur, 207.2)
  assert.equal(res.vatBaseEur, 5927.2)
  assert.equal(res.vatEur, 1126.17)
  assert.equal(res.totalImportTaxesEur, 1333.37)
  assert.equal(res.eustDeferralOutlayEur, 207.2)
})

test("EU Duty: qualifying postal consignment <= 150 EUR incurs flat 3 EUR per tariff line", () => {
  const res = calculateEuImportDuty({
    clearance: "postal",
    goodsValueEur: 120,
    freightInsuranceEur: 25,
    inlandTransportEur: 0,
    dutyRatePercent: 12,
    tariffLines: 2,
    vatRatePercent: 19,
  })
  assert.equal(res.rule, "flat-3-eur")
  assert.equal(res.dutyEur, 6)
  assert.equal(res.vatBaseEur, 151)
  assert.equal(res.vatEur, 28.69)
})

test("EU Duty: valid IOSS up to 150 EUR pays 3 EUR/line duty and is exempt from import VAT", () => {
  const res = calculateEuImportDuty({
    clearance: "ioss",
    goodsValueEur: 150,
    freightInsuranceEur: 15,
    inlandTransportEur: 0,
    dutyRatePercent: 12,
    tariffLines: 3,
    vatRatePercent: 19,
  })
  assert.equal(res.rule, "flat-3-eur")
  assert.equal(res.dutyEur, 9)
  assert.equal(res.vatBaseEur, null)
  assert.equal(res.vatEur, 0)
  assert.equal(res.eustDeferralOutlayEur, null)
})

test("CBM: computes volume, volumetric weights, chargeable weight and girth", () => {
  const res = calculateCbmTotals([
    { length: 60, width: 40, height: 40, quantity: 10, weight: 12 },
  ])
  assert.equal(res.cartons, 10)
  assert.equal(res.cbm, 0.96)
  assert.equal(res.weight, 120)
  assert.equal(res.volumetric6000, 160)
  assert.equal(res.volumetric5000, 192)
  assert.equal(res.chargeableAirKg, 160)
  assert.equal(res.chargeableCourierKg, 192)
  assert.equal(res.maxGirthCm, 220)
})
