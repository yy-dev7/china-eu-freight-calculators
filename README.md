# China–EU Freight & Import Duty Calculators (`TypeScript`)

Zero-dependency TypeScript calculation library for **China → Germany / EU** international freight and customs estimation:

1. **EU Import Duty & Import VAT (EUSt) Calculator** — updated for **Regulation (EU) 2026/382, Art. 2** (abolition of the €150 customs duty exemption from **1 July 2026**) and **EU VAT Directive 2006/112/EC** (Arts. 86 & 143(1)(ca)).
2. **CBM, Volumetric Weight & Chargeable Weight Calculator** — computes cubic meters (CBM), `÷6000` (air/rail) and `÷5000` (express) volumetric weights, chargeable weight, cargo density, courier girth, and Japanese Sai (才).

### Live Browser Tools & Free Embeddable Widgets

- **Zoll- & EUSt-Rechner China–EU (Deutsch):** https://shenmaship.com/de/tools/eu-import-duty-calculator
- **EU Import Duty & VAT Calculator (English):** https://shenmaship.com/en/tools/eu-import-duty-calculator
- **CBM- & Volumengewichtsrechner (Deutsch):** https://shenmaship.com/de/tools/cbm-calculator
- **CBM & Chargeable Weight Calculator (English):** https://shenmaship.com/en/tools/cbm-calculator

---

## 1. EU Import Duty & EUSt Rules (Since 1 July 2026)

- **End of the €150 exemption:** Since **1 July 2026**, third-country consignments up to €150 are no longer duty-free ([Regulation (EU) 2026/382, Art. 2](https://eur-lex.europa.eu/eli/reg/2026/382/oj)).
- **Transitional flat €3 duty (1 July 2026 – 30 June 2028):** Valid **IOSS** consignments and qualifying **postal consignments** (under Art. 1(24) of Delegated Regulation (EU) 2015/2446) with intrinsic goods value `<= €150` incur **€3 duty per tariff line**. All other shipments (including standard commercial imports) use the TARIC duty rate on the CIF customs value.
- **Import VAT (EUSt) base:** `Customs value (CIF) + Duty + Separately billed EU onward transport` × destination member-state VAT rate. For valid **IOSS** shipments, VAT is collected at checkout and import VAT is exempt (`vatBaseEur: null`, `vatEur: 0`).
- **Exact integer arithmetic:** All monetary amounts are computed in integer cents and basis points with half-up rounding — no floating-point drift.

### Example: EU Import Duty & German 19% EUSt

```ts
import { calculateEuImportDuty, euCountries } from "./src/eu-duty.ts"

const result = calculateEuImportDuty({
  clearance: "standard",      // "standard" | "postal" | "ioss"
  goodsValueEur: 5000,
  freightInsuranceEur: 600,
  inlandTransportEur: 0,
  dutyRatePercent: 3.7,
  tariffLines: 1,
  vatRatePercent: euCountries.DE.standardVat, // 19%
})

console.log(result)
// {
//   rule: "taric-percent",
//   customsValueEur: 5600,
//   dutyEur: 207.2,
//   vatBaseEur: 5807.2,
//   vatEur: 1103.37,
//   totalImportTaxesEur: 1310.57,
//   totalLandedCostEur: 6910.57,
//   eustDeferralOutlayEur: 207.2,
//   effectiveRatePercent: 26.21
// }
```

### Supported EU Destination VAT Rates (`euCountries`)

| Country | Standard VAT | Reduced VAT |
|---|---:|---:|
| Germany (`DE`) | 19% | 7% |
| France (`FR`) | 20% | 5.5% |
| Italy (`IT`) | 22% | 10% |
| Spain (`ES`) | 21% | 10% |
| Netherlands (`NL`) | 21% | 9% |
| Austria (`AT`) | 20% | 10% |
| Belgium (`BE`) | 21% | 6% |
| Poland (`PL`) | 23% | 8% |

---

## 2. CBM & Chargeable Weight Calculator

```ts
import { calculateCbmTotals } from "./src/cbm.ts"

const totals = calculateCbmTotals([
  { length: 60, width: 40, height: 40, quantity: 10, weight: 12 },
])

console.log(totals)
// {
//   cartons: 10,
//   cbm: 0.96,
//   weight: 120,
//   volumetric6000: 160,
//   volumetric5000: 192,
//   chargeableAirKg: 160,
//   chargeableCourierKg: 192,
//   densityKgPerCbm: 125,
//   maxGirthCm: 220,
//   missingWeight: false
// }
```

---

## Run Tests

Requires Node.js 22.6+ (native TypeScript stripping):

```bash
node --test test/calculators.test.mjs
```

---

## Maintainer

Maintained by **[Shenma Fastship](https://shenmaship.com/en)** (Shenzhen Shenma Fastship Supply Chain Co., Ltd.) — China-to-Europe freight forwarder offering sea, rail, truck, and air freight to [Germany and the EU](https://shenmaship.com/de/routes/europe) (DDP or EUSt-Verlagerung).

## License

MIT
