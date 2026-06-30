using ShowsOnSale.World;
using ShowsOnSale.World.Models;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

var api = app.MapGroup("/api");

// ---- Summary stats for the dashboard header ----
api.MapGet("/stats", () => Results.Ok(new
{
    countries = WorldData.All.Count,
    states = WorldData.All.Sum(c => c.States?.Count ?? 0),
    cities = WorldData.All.Sum(c => c.States?.Sum(s => s.Cities?.Count ?? 0) ?? 0),
    timezones = WorldData.Timezones.Count(),
    metros = WorldData.MetroAreas.Count,
    csas = WorldData.CombinedStatisticalAreas.Count,
}));

// ---- Countries (lightweight list; states/cities loaded on demand) ----
api.MapGet("/countries", () => Results.Ok(
    WorldData.All
        .OrderBy(c => c.Name)
        .Select(c => new
        {
            c.Id, c.Name, c.Iso2, c.Iso3, c.Emoji, c.Region, c.Subregion,
            c.Capital, c.Currency, c.CurrencyName, c.CurrencySymbol, c.PhoneCode,
            stateCount = c.States?.Count ?? 0,
            cityCount = c.States?.Sum(s => s.Cities?.Count ?? 0) ?? 0,
        })));

// ---- Full detail for one country (every property + nested states) ----
api.MapGet("/countries/{iso2}", (string iso2) =>
{
    var c = WorldData.GetCountryByCode(iso2);
    if (c is null) return Results.NotFound(new { message = $"No country with ISO2 '{iso2}'." });
    return Results.Ok(new
    {
        c.Id, c.Name, c.Native, c.Nationality, c.Iso2, c.Iso3, c.NumericCode, c.PhoneCode,
        c.Capital, c.Currency, c.CurrencyName, c.CurrencySymbol, c.Tld,
        c.Region, c.RegionId, c.Subregion, c.SubregionId,
        c.Latitude, c.Longitude, c.Emoji, c.EmojiU,
        c.Translations,
        timezones = c.Timezones,
        states = c.States?
            .OrderBy(s => s.Name)
            .Select(s => new { s.Id, s.Name, s.StateCode, s.Type, s.Latitude, s.Longitude, cityCount = s.Cities?.Count ?? 0 }),
    });
});

// ---- Cities for one state (lazy-loaded; this is the big data) ----
api.MapGet("/countries/{iso2}/states/{stateId:int}/cities", (string iso2, int stateId) =>
{
    var c = WorldData.GetCountryByCode(iso2);
    var state = c?.States?.FirstOrDefault(s => s.Id == stateId);
    if (state is null) return Results.NotFound(new { message = "State not found." });
    return Results.Ok(state.Cities?
        .OrderBy(ci => ci.Name)
        // 2.0.1: LatitudeValue/LongitudeValue are parsed double? accessors.
        .Select(ci => new { ci.Id, ci.Name, lat = ci.LatitudeValue, lon = ci.LongitudeValue }));
});

// ---- Metro areas (US metropolitan / micropolitan statistical areas) ----
api.MapGet("/metros", () => Results.Ok(
    WorldData.MetroAreas
        .OrderByDescending(m => m.Population ?? 0)
        .Select(m => new
        {
            m.Id, m.Name, m.ShortName, m.Code, m.CountryIso2, m.Countries,
            type = m.Type.ToString(), m.Population, m.CsaId,
            m.Latitude, m.Longitude, m.TimeZoneId,
            memberCount = m.Members?.Count ?? 0,
        })));

api.MapGet("/metros/{id}", (string id) =>
{
    var m = WorldData.GetMetroAreaById(id);
    if (m is null) return Results.NotFound(new { message = $"No metro '{id}'." });
    return Results.Ok(new
    {
        m.Id, m.Name, m.ShortName, m.Code, m.CountryIso2, m.Countries,
        type = m.Type.ToString(), m.Population, m.CsaId, m.Latitude, m.Longitude,
        m.TimeZoneId,
        // 2.0.1: single resolved IANA zone for the metro's centroid (the correct one).
        timezone = WorldData.GetMetroTimezone(m)?.ZoneName,
        members = m.Members?.Select(mm => new
        {
            type = mm.Type.ToString(), mm.Name, mm.CountryIso2,
            mm.StateId, mm.StateName, mm.CityId,
        }),
        // Plural: now correctly scoped to the metro's zone(s), not the whole country.
        timezones = WorldData.GetMetroTimezones(m).Select(t => t.ZoneName),
    });
});

// ---- Combined statistical areas (groups of metros) ----
api.MapGet("/csas", () => Results.Ok(
    WorldData.CombinedStatisticalAreas
        .OrderByDescending(c => c.Population ?? 0)
        .Select(c => new
        {
            c.Id, c.Name, c.Code, c.CountryIso2, c.Population,
            metroCount = c.MetroIds?.Count ?? 0,
            metros = c.MetroIds?
                .Select(mid => WorldData.GetMetroAreaById(mid))
                .Where(m => m is not null)
                .Select(m => new { m!.Id, m.Name, m.Population }),
        })));

// ---- All distinct timezones in the dataset ----
api.MapGet("/timezones", () => Results.Ok(
    WorldData.Timezones
        .OrderBy(t => t.GmtOffset)
        .ThenBy(t => t.ZoneName)
        .Select(t => new { t.ZoneName, t.GmtOffset, t.GmtOffsetName, t.Abbreviation, t.TzName })));

app.Run();
