# Bay Noise data & calendar API

Bay Noise is a static site plus one read-only Cloudflare Pages Function. There are no accounts, API keys, or write endpoints.

Base URL: `https://shows.wtf`

Machine-readable site summary for agents: [`https://shows.wtf/llms.txt`](https://shows.wtf/llms.txt)

## Data freshness

- The pipeline runs monthly on the first day of the month at 15:00 UTC.
- `shows.json` has an `updated` field (`YYYY-MM-DD`) describing the data snapshot.
- The file can include nearby past dates; filter to `date >= today` in `America/Los_Angeles` for upcoming shows.
- Generated venue/artist/city pages and the calendar feed filter to upcoming shows server/build side.

## Static data files

All files are public, unauthenticated JSON under the site root. Responses include `Access-Control-Allow-Origin: *`, `Cache-Control: public, max-age=3600`, and an `ETag` when available.

### `GET /shows.json`

The main snapshot used by the app and calendar function.

```ts
interface ShowsData {
  updated: string; // YYYY-MM-DD
  shows: ShowDay[];
}

interface ShowDay {
  date: string; // YYYY-MM-DD, America/Los_Angeles
  day: string;  // display label, e.g. "Sat Jul 25"
  venues: VenueEvent[];
}

interface VenueEvent {
  name: string;        // venue display name
  city: string | null;
  address: string | null;
  artists: Artist[];
  extra: string;       // display string, e.g. "9pm · $15"
  time: string | null;
  price: string | null;
  age: string | null;
}

interface Artist {
  name: string;
  genres: string[];
  spotifyUrl?: string;
}
```

Example:

```json
{
  "updated": "2026-12-02",
  "shows": [
    {
      "date": "2026-12-05",
      "day": "Sat Dec 5",
      "venues": [
        {
          "name": "Bottom of the Hill",
          "city": "San Francisco",
          "address": "1233 17th Street",
          "artists": [
            { "name": "Opener", "genres": ["indie rock"] }
          ],
          "extra": "9pm · $15",
          "time": "9pm",
          "price": "$15",
          "age": "21+"
        }
      ]
    }
  ]
}
```

### `GET /known-venues.json`

Curated venue records with aliases for matching scraped names.

```ts
interface KnownVenue {
  name: string;
  city: string | null;
  address: string | null;
  aliases: string[];
}
```

### `GET /available-genres.json`

Sorted array of genre strings collected from artist metadata. Use for search/filter suggestions.

```json
["acid house", "acid jazz", "acid rock", "..."]
```

### `GET /artist-cache.json`

Map keyed by normalized artist name. Normalization: lowercase, remove characters that are not `a-z`, `0-9`, or whitespace, then trim.

```ts
Record<string, {
  name: string;
  genres?: string[];
  spotifyUrl?: string;
}>
```

### `GET /unmatched-venues.json`

Public review queue for scraped venue names that have not been promoted into `known-venues.json`.

```ts
interface UnmatchedVenue {
  scrapedName: string;
  venueName: string;
  city: string | null;
  address: string | null;
  extra: string;
  seen: string;   // YYYY-MM-DD
  count: number;
}
```

## Calendar feed

`GET /calendar.ics` returns an iCalendar (`text/calendar`) feed with upcoming shows. No parameter means all upcoming shows.

Query parameters:

| Param | Repeatable | Match | Limits |
|---|---|---|---|
| `preferred` | No (comma-separated) | Genre exact match, case-insensitive | Up to 20 genres |
| `venues` | Yes | Venue name substring, case-insensitive | Up to 20 values |
| `cities` | Yes | City exact match, case-insensitive | Up to 20 values |
| `artists` | Yes | Artist name exact match, case-insensitive | Up to 20 values |

- Different parameter types combine with AND.
- Repeated values of the same parameter combine with OR.
- Genre matching uses exact Spotify genre strings from `available-genres.json`; `punk` does not match `pop punk`.
- Total filter text is capped at 2000 characters.
- Errors: `400` for too many/too long filter values, `405` for non-GET, `502` if show data is unavailable, `500` for unexpected failures.
- Response cache: `Cache-Control: public, max-age=3600, stale-while-revalidate=86400`.

Examples:

```text
https://shows.wtf/calendar.ics
https://shows.wtf/calendar.ics?venues=bottom+of+the+hill
https://shows.wtf/calendar.ics?venues=bottom+of+the+hill&venues=924+gilman
https://shows.wtf/calendar.ics?cities=oakland
https://shows.wtf/calendar.ics?artists=nerf+herder
https://shows.wtf/calendar.ics?preferred=punk,indie
https://shows.wtf/calendar.ics?cities=oakland&preferred=punk
```

Calendar apps can subscribe with a `webcal://shows.wtf/calendar.ics...` URL.

## Browsable pages

- Venue pages: `https://shows.wtf/venue/<slug>/`
- Artist pages: `https://shows.wtf/artist/<slug>/`
- City pages: `https://shows.wtf/city/<slug>/`
- Venue/artist/city hubs: `/venue/`, `/artist/`, `/city/`
- Sitemap: `https://shows.wtf/sitemap.xml`

Pages exist only while the entity has upcoming shows; expired pages return `404`.

## Notes

- JSON data files are disallowed in `robots.txt` for search crawlers; they are intended for apps and agents fetching data directly.
- Responses include `X-Robots-Tag: noai, noimageai`.
- No versioned `/api/v1` endpoint exists yet. The static files above are the stable contract.
- Data comes from the [foopee list](http://www.foopee.com/punk/the-list/) with metadata enrichment from Spotify. Please credit Bay Noise, foopee, and Spotify when reusing the data.
