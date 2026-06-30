# ShowsOnSale.World Explorer

A small ASP.NET Core (.NET 10) site that browses **all** the data in the
[`ShowsOnSale.World`](https://www.nuget.org/packages/ShowsOnSale.World) NuGet package —
countries, states/administrative divisions, cities, metro areas (US CBSA/MSA),
combined statistical areas (CSA), and timezones.

Built as a preview/validation harness for the package. References the stable **2.0.1** release.

![Countries view](docs/screenshot.png)

## What it shows

| Tab | Data |
|-----|------|
| **Countries** | 250 countries → states → lazy-loaded cities (153k+) with typed coordinates, plus translations, currencies, ISO codes, timezones |
| **Metro Areas** | 401 US metros with the resolved IANA `TimeZoneId`, `GetMetroTimezone` (single zone) and `GetMetroTimezones`, and member cities/counties/states |
| **CSAs** | 159 Combined Statistical Areas and their member metros |
| **Timezones** | All 423 distinct zones with GMT offsets |

## Architecture

- **Backend:** ASP.NET Core minimal API (`Program.cs`) — references `ShowsOnSale.World` directly
  and exposes thin JSON endpoints under `/api`. Cities load on demand so the 153k-row dataset
  never ships in one payload.
- **Frontend:** static `wwwroot/` (vanilla HTML/CSS/JS, no build step) — a tabbed explorer with
  client-side filtering and drill-down.

## Run it

```bash
cd WorldExplorer
dotnet run
```

Then open the URL it prints (e.g. `http://localhost:5148`).

## API endpoints

| Route | Returns |
|-------|---------|
| `GET /api/stats` | Summary counts |
| `GET /api/countries` | All countries (lightweight) |
| `GET /api/countries/{iso2}` | Full country detail + states |
| `GET /api/countries/{iso2}/states/{stateId}/cities` | Cities for a state (typed coords) |
| `GET /api/metros` | All metro areas |
| `GET /api/metros/{id}` | Metro detail incl. `TimeZoneId` + resolved zone |
| `GET /api/csas` | Combined statistical areas |
| `GET /api/timezones` | All distinct timezones |

## Notes

`DOCUMENTATION-GAPS.md` is the audit record that drove the package's 2.0.1 release — it maps each
finding (undocumented metro/CSA API, missing XML docs, net10-only TFM, a metro-timezone bug, etc.)
to how it shipped fixed.

## License

MIT
