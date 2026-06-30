# ShowsOnSale.World — Audit & Resolution Record

**Status: ✅ RESOLVED in stable `2.0.1` (published 2026-06-30).**

Originally audited `2.0.1-beta.95`: built a data-explorer site (`/WorldExplorer`), reflected over
the shipped DLL, and compared the real API surface to the README. Every gap and the one confirmed
bug were fixed across `beta.101` → stable `2.0.1`. The site now runs against `2.0.1`.

Tracking: **SOS-2442** (docs/recommendations) and **SOS-2443** (timezone bug) — both closed Done.

---

## What was found (in beta.95) → how it shipped fixed (in 2.0.1)

| # | Finding (beta.95) | Resolution (stable 2.0.1) | Verified |
|---|---|---|---|
| 1 | `GetMetroTimezones` returned the metro's **country's** entire zone list (29 zones for any US metro) instead of the metro's actual zone | Added `MetroArea.TimeZoneId` (centroid-resolved IANA) + new `WorldData.GetMetroTimezone(metro)` returning one zone; the plural now scopes to the metro's actual zone(s) | `us-nyc` → `TimeZoneId = America/New_York`; singular = `America/New_York`; plural = **1 zone** |
| 2 | No XML doc comments shipped (no IntelliSense) | Full XML docs shipped | `ShowsOnSale.World.xml` (~35 KB) in every lib folder |
| 3 | `net10.0`-only — silently dropped .NET 8/9 | Multi-targeted | ships **net8.0 / net9.0 / net10.0** |
| 4 | README byte-identical to 1.2.2; `releaseNotes` = "Initial release"; Metro/CSA features undocumented | README rewritten (Metro Areas, CSAs, migration, per-model tables); real release notes | 271-line README; nuspec release notes describe the 2.0 feature set |
| 5 | `Latitude`/`Longitude` were `string` only | Added parsed `double?` accessors | `City.LatitudeValue`/`LongitudeValue` (e.g. Abbeville → 31.57184, -85.25049) |
| 6 | ~646 generated `Data.Countries.*` / `Data.Metros.*` classes were public | Made internal | total public types = **10**; `Data.*` public count = 0 |

### Still-accurate context (not defects)
- Data shape: 250 countries · 5,296 administrative divisions · 153,728 cities · 423 timezones ·
  **401** metro areas · 159 CSAs. (`States` = administrative divisions, incl. DC/territories/military;
  US reports 57.)
- Three currency fields remain (`Currency` = ISO 4217, `CurrencyName`, `CurrencySymbol`) — now
  documented in the rewritten README.

---

## The site (`/WorldExplorer`)

ASP.NET Core (.NET 10) minimal-API + static frontend, referencing **`ShowsOnSale.World` 2.0.1**.
Tabs: Countries (→ states → lazy-loaded cities, typed coords), Metro Areas (with resolved
`TimeZoneId` + `GetMetroTimezone`/`GetMetroTimezones`), CSAs, Timezones. Run with `dotnet run`.

---

## Operational note (NuGet propagation)

Both `beta.101` and stable `2.0.1` showed a ~2-minute lag between the push (`Created` / "package
was pushed") and the package being **indexed/queryable** (gallery 404s, restore `NU1102`) while it
passes validation. Once indexed, if `dotnet restore` still 404s it's the local **HTTP cache** —
clear with `dotnet nuget locals http-cache --clear`.
