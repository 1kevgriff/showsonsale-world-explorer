# ShowsOnSale.World Explorer

A **Blazor Web App** (.NET 10, Server interactivity) that browses **all** the data in the
[`ShowsOnSale.World`](https://www.nuget.org/packages/ShowsOnSale.World) NuGet package —
countries, states/administrative divisions, cities, metro areas (US CBSA/MSA),
combined statistical areas (CSA), and timezones.

Built as a preview/validation harness for the package. References the stable **2.0.1** release.

![Metro Areas view](docs/screenshot.png)

## What it shows

| Tab | Data |
|-----|------|
| **Countries** | 250 countries → states → lazy-loaded cities (153k+) with typed coordinates, plus translations, currencies, ISO codes, timezones |
| **Metro Areas** | 401 US metros with the resolved IANA `TimeZoneId`, `GetMetroTimezone` (single zone) and `GetMetroTimezones`, and member cities/counties/states |
| **CSAs** | 159 Combined Statistical Areas and their member metros |
| **Timezones** | All 423 distinct zones with GMT offsets |

## Architecture

Blazor Web App with the **InteractiveServer** render mode — the package and its ~150k-row dataset
stay on the server; UI updates stream to the browser over SignalR, so nothing heavy is downloaded
to the client.

- `Program.cs` — `AddRazorComponents().AddInteractiveServerComponents()` + `AddInteractiveServerRenderMode()`.
- `Components/Pages/Home.razor` — the explorer shell (stats bar + tabs), `@rendermode InteractiveServer`.
- `Components/Explorer/*.razor` — one component per tab:
  - `CountriesPanel` — country list/filter → detail → states → cities (expanded on demand; coords via `City.LatitudeValue`/`LongitudeValue`).
  - `MetrosPanel` — metros with `MetroArea.TimeZoneId`, `WorldData.GetMetroTimezone` (single zone), `GetMetroTimezones`, and members.
  - `CsasPanel` / `TimezonesPanel`.
- Data comes straight from the static `WorldData` API — no database, no HTTP API layer.

## Run it

```bash
cd WorldExplorer
dotnet run
```

Then open the URL it prints (e.g. `https://localhost:7xxx` / `http://localhost:5xxx`).

## Notes

`DOCUMENTATION-GAPS.md` is the audit record that drove the package's 2.0.1 release — it maps each
finding (undocumented metro/CSA API, missing XML docs, net10-only TFM, a metro-timezone bug, etc.)
to how it shipped fixed.

## License

MIT
