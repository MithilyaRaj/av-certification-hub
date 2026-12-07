# AV Certify

An interactive demonstration of a **proposed federal safety certification framework for SAE Level 4
autonomous vehicles**. You define where a vehicle may operate, prove it is safe, apply for deployment,
keep it compliant, and read the final certification outcome — with every decision recomputed live as you
change the evidence.

> **This is a proposed-policy demonstration, not an existing federal certification program.**
> Manufacturers, vehicles and mileages are hypothetical. Carnegie Mellon University · Engineering and
> Public Policy.

- **Front-end only.** No backend, no accounts, no database. Nothing you enter or upload leaves the browser.
- **Deterministic.** The same inputs always produce the same permit, deployment and operating decisions.

---

## Getting started

```sh
npm install
npm run dev        # start the dev server; open the URL it prints
npm run test       # run the rules tests (vitest)
npm run build      # production build
npm run preview    # serve the production build
npm run lint       # eslint
npm run format     # prettier
```

Requires Node.js 20.19+ or 22.12+ (the project uses Vite 8 and React 19).

---

## Two ways to start

Both buttons are on the landing page (`/`).

| Button | What happens |
| --- | --- |
| **Upload Vehicle Application** | Pick a `.json` application file. It fills every stage — operating area, safety evidence, mileage, maintenance records — and opens Stage 01. |
| **Begin Certification** | Starts completely blank: no regions, roads or conditions selected, no testing evidence, zero miles, no maintenance records. You enter everything yourself. |

No file? Download either sample from the landing page:

- [`public/samples/av-01-application.json`](public/samples/av-01-application.json) — a complete application that earns both a testing permit and deployment approval.
- [`public/samples/av-02-unresolved-failures.json`](public/samples/av-02-unresolved-failures.json) — 65,000 miles, but redundancy unsatisfied and defects unresolved, so deployment is denied.

---

## The five stages

| Stage | Route | What you do |
| --- | --- | --- |
| **01 Define** | `/define` | Choose deployment regions, road types, environmental conditions and operating limits. Preview the vehicle in clear / rain / snow / fog / night and see whether it is inside the approved ODD. Confirm the ODD. |
| **02 Test** | `/test` | Run one of four safety scenarios and watch the road simulation. Toggle the application evidence and the federal testing permit flips between Approved and Denied. |
| **03 Certify** | `/certify` | Review autonomous public-road mileage (total and per region) against the thresholds, edit the evidence, and get Deployment Approved or Denied with the failed criteria listed. |
| **04 Monitor** | `/monitor` | Trigger a compliance event — annual inspection passed / failed, collision, ODD violation — and toggle maintenance records to see the current operating authorization change. |
| **05 Summary** | `/summary` | The certification outcome: ODD status, testing permit, deployment permit, current operating authorization, and a full report with outstanding concerns. |

The header shows the stage you are on and a progress bar; every stage stays reachable from the stage
navigation.

---

## Certification rules

All rules live as pure functions in [`src/lib/av/model.ts`](src/lib/av/model.ts) — no React, no network.

### Thresholds

| Constant | Value |
| --- | --- |
| `MIN_SCENARIOS` | 100 simulated driving scenarios |
| `MIN_TOTAL_MILES` | 50,000 autonomous public-road testing miles |
| `MIN_REGION_MILES` | 10,000 miles in **every** deployment region |

### Federal testing permit — all 7 must hold

1. 100+ simulated driving scenarios completed
2. Hardware **and** software validation passed
3. Redundancy **and** Minimal Risk Condition (MRC) validated
4. Controlled-environment testing completed
5. Standard closed-course testing completed
6. Public-road testing plan with success criteria submitted
7. Safety plan approved

### Deployment certification — all 8 must hold

1. 50,000+ total autonomous public-road miles
2. 10,000+ miles in every deployment region (at least one region selected)
3. Engineering safety requirements satisfied (hardware and software testing)
4. MRC and redundancy requirements satisfied
5. All incidents, failures and emergency stops reported
6. Identified failures and defects resolved
7. Public-road testing authorized (the Stage 02 permit)
8. Testing conducted within the approved ODD (no expansion awaiting revalidation)

Mileage alone never earns deployment: a vehicle with 65,000 miles and unresolved defects is denied.

### Continued operating authorization

| Condition | Status |
| --- | --- |
| No deployment permit approved | No Deployment Permit |
| Annual inspection failed | Operation Prohibited |
| Vehicle collision | Inspection Required |
| Operating outside the approved ODD | Minimal Risk Condition Activated |
| Any maintenance record missing (calibration, software, maintenance, pre-trip) | Operation Prohibited |
| Otherwise | Authorized to Operate |

### ODD expansion

Widening an approved ODD — adding a region, road type or weather condition, enabling night / heavy
traffic / pedestrians / construction, lowering the temperature or visibility floor, or raising the wind
ceiling — flags the ODD as **expansion pending validation**. Confirming it clears hardware, software,
redundancy and MRC validation so authorization can never widen silently. Narrowing the ODD does not
trigger this.

### Hypothetical manufacturer cases (Stage 03, demo mode)

| Case | Miles | Outcome |
| --- | --- | --- |
| **A — Insufficient Testing** | 32,000 | Denied: below the 50,000-mile minimum |
| **B — Unresolved Safety Failures** | 65,000 | Denied: redundancy unsatisfied, defects unresolved |
| **C — Responsible Deployment** | 55,000 (30,000 Pittsburgh / 25,000 Phoenix) | Approved |

### Safety scenarios (Stage 02)

The scenarios are scripted driving animations whose **outcome follows the validation evidence** in
[`src/lib/av/scenarios.ts`](src/lib/av/scenarios.ts):

| Scenario | Fails when |
| --- | --- |
| Normal Operation | Hardware or software validation is off |
| Sensor Failure | Backup systems off, redundancy validation off, or hardware validation off |
| ODD Violation | MRC validation off or software validation off |
| Pedestrian Crossing | Software validation off |

A PASS means the scripted response reaches its illustrative safe outcome (usually a Minimal Risk
Condition); it is not a claim about a real vehicle.

### Nothing waits for an "Evaluate" button

Permit, deployment, scenario and operating-authorization results are derived from state on every render,
so unchecking a box flips the decision immediately.

---

## Vehicle application file format

A single JSON file a manufacturer submits to pre-fill every stage. It is parsed client-side with a strict
zod schema in [`src/lib/av/application.ts`](src/lib/av/application.ts): **every field must be present,
nothing is guessed**, and an invalid file reports the first problem instead of loading partially.

```json
{
  "format": "av-certify-application",
  "version": 1,
  "manufacturer": "Northline Autonomy (hypothetical)",
  "vehicle": "AV-01 Level 4 Robotaxi",
  "odd": {
    "regions": ["pgh", "phx"],
    "roads": ["urban", "suburban"],
    "weather": ["clear", "rain"],
    "days": "Mon – Sun",
    "hours": "6 AM – 10 PM",
    "night": true,
    "tempMin": 0,
    "tempMax": 45,
    "visibility": 200,
    "wind": 40,
    "lightTraffic": true,
    "heavyTraffic": true,
    "pedestrians": true,
    "construction": false
  },
  "safetyTesting": {
    "simulatedScenarios": 120,
    "hardwareValidation": true,
    "softwareValidation": true,
    "redundancyValidation": true,
    "mrcValidation": true,
    "backupSystems": true,
    "controlledEnvironmentTesting": true,
    "closedCourseTesting": true,
    "publicRoadTestingPlan": true,
    "safetyPlanApproved": true
  },
  "publicRoadTesting": {
    "milesByRegion": { "pgh": 30000, "phx": 25000 },
    "hardwareTestingPassed": true,
    "softwareTestingPassed": true,
    "redundancySatisfied": true,
    "mrcSatisfied": true,
    "allIncidentsReported": true,
    "allDefectsResolved": true
  },
  "maintenance": {
    "sensorCalibration": true,
    "softwareUpToDate": true,
    "scheduledMaintenance": true,
    "preTripInspection": true
  }
}
```

**Allowed codes** — regions: `pgh` (Pittsburgh), `sf` (San Francisco), `phx` (Phoenix) · roads: `urban`,
`suburban`, `highway` · weather: `clear`, `rain`, `snow`, `fog`. At least one region, road type and weather
condition is required; `visibility` must be positive and `wind` non-negative.

**One rule worth knowing:** redundancy cannot be recorded as validated while `backupSystems` is `false`, so
a file claiming redundancy without backups is read as redundancy not validated.

---

## Demo mode

A guided walkthrough with everything prepopulated: the Pittsburgh + Phoenix ODD, 120 simulated scenarios
with full validation, Case C mileage, and complete maintenance records. It is reached from the Summary
page's **Restart Demonstration** button, and from the demo control bar's **Restart Demo** option.

While in demo mode the header shows a **DEMO MODE** badge and a bottom control bar appears with
**Previous Stage**, **Reset Scenario**, **Next Stage**, and a menu offering **Restart Demo** / **Exit
Demo**. Stage 03 also shows the Case A / B / C selector, which is hidden when you start from a blank
application or an uploaded file.

---

## Project structure

```
public/samples/            two example application files (approved / denied)
src/
  routes/
    __root.tsx             app shell: html head, fonts, AvProvider, <Outlet />
    index.tsx              landing page — upload or begin certification
    define.tsx             Stage 01 — Operational Design Domain
    test.tsx               Stage 02 — safety scenarios + testing permit
    certify.tsx            Stage 03 — mileage, evidence, deployment decision
    monitor.tsx            Stage 04 — compliance events + operating authorization
    summary.tsx            Stage 05 — certification outcome and full report
  lib/av/
    model.ts               pure certification rules: thresholds, checks, statuses
    scenarios.ts           scripted scenario outcomes (getScript)
    application.ts         strict zod parser for uploaded application files
    store.tsx              one React context holding all stage state + derived decisions
  components/av/
    Shell.tsx              header, stage navigation, progress bar, demo control bar
    Simulation.tsx         animated road view driven by the scenario script
    Environment.tsx        ODD preview scene with weather / night conditions
    ui.tsx                 shared pieces: chips, toggles, disclosures, seal, buttons
  test/                    vitest suites for the rules, scenarios, uploads and routing
```

State is one React context (`src/lib/av/store.tsx`) mounted in `__root.tsx`, so progress survives moving
between stage pages.

---

## Tests

`npm run test` runs 21 tests in four files:

| File | Covers |
| --- | --- |
| `src/test/certification.test.ts` | permit and deployment decisions, the three cases, mileage splits, ODD expansion, operating status |
| `src/test/scenarios.test.ts` | each scenario's fail conditions against the validation evidence |
| `src/test/application.test.ts` | sample files' outcomes, malformed JSON, missing sections, redundancy vs. backup systems |
| `src/test/app-routing.test.tsx` | `/` resolves to a page rather than the not-found route |

---

## Design and device support

- Dark, high-contrast theme built from `oklch` tokens in [`src/styles.css`](src/styles.css); Manrope is
  the typeface. Colors come from semantic tokens (`primary`, `success`, `warning`, `destructive`), never
  hardcoded values.
- Single column below the `lg` breakpoint, splitting into the desktop layout above it. The stage
  navigation scrolls sideways, the road simulation scales to its container, and the landing page buttons
  stack — so the whole flow works on a phone.
- Motion is limited to short entrance, progress and pulse animations; the simulation is a deterministic
  time-scripted animation, not a physics engine.

---

## Known limitations

- **No persistence.** State lives in memory: reloading the page returns to a blank manual session.
- **No real vehicle data.** Nothing is fetched from a manufacturer, regulator or vehicle; the only
  external input is the application file you choose.
- **An uploaded vehicle can show Deployment Approved before you confirm its operating area** on Stage 01,
  because the deployment check only blocks ODD *expansions*, not an unconfirmed ODD.
- The **10,000-mile per-region minimum** is a demonstration setting chosen so two regions can satisfy it
  within the 50,000-mile total; the policy proposal sets the total.
- The four scenarios are illustrative and do not substitute for the required 100 simulated scenarios.

---

## Built with

TanStack Start v1 (React 19, Vite 8) · TanStack Router and Query · Tailwind CSS v4 with shadcn/ui and
Radix primitives · lucide-react icons · zod · vitest.

<details>
<summary>Lovable project notes</summary>

This project is connected to [Lovable](https://lovable.dev). Prefer working locally? Clone the repository,
run `npm install`, then `npm run dev`. Database, generated files, secrets and AI-gateway keys are managed
through Lovable rather than edited by hand — see `AGENTS.md`.

</details>
