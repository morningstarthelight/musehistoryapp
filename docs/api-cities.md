# Muse History API: Cities

Nov 29, 2026 · Morning Star

## Request

`GET /api/cities` returns every city with its museums and their artifacts in one call. It is public, so no token is needed.

```bash
curl -H "Accept: application/json" http://localhost:8000/api/cities
```

**Base URL:** to be confirmed. The address above is for local development.

There are no query parameters, filters or pages. There are also no endpoints for a single city, museum or artifact.

## Response

Cities sit inside `data`, museums inside each city, artifacts inside each museum. This `200` example is trimmed from local data.

```json
{
  "data": [
    {
      "city": "София",
      "country": "България",
      "museums": [
        {
          "id": 8,
          "name": "Национален исторически музей",
          "description": "Национален исторически музей",
          "address": "Витошко лале 16",
          "city": "София",
          "country": "България",
          "latitude": 42.6550407,
          "longitude": 23.2708231,
          "created_at": "2026-11-29T13:41:57.000000Z",
          "updated_at": "2026-11-29T13:41:57.000000Z",
          "website": "https://historymuseum.org/",
          "logo": "http://localhost:8000/storage/11/reEo....webp",
          "artifacts": [
            {
              "id": 17,
              "artifact_type": "object",
              "title": "Традиционна българска бъклица",
              "short_description": "На снимката е показан...",
              "audio_script": "На снимката е показан...",
              "hall": null,
              "facts": {
                "period": "Традиционен",
                "material": "Злато",
                "origin": "България",
                "purpose": "Съхранение на течности"
              },
              "video_url": "https://www.youtube-nocookie.com/embed/Xl-b4zr8BoY",
              "photos": [
                "http://localhost:8000/storage/7/conversions/Zq6i...-preview.jpg"
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### City

| Field | Type | Notes |
| --- | --- | --- |
| `city` | string or null | Sorted by country, then city |
| `country` | string or null | The same city name in two countries gives two entries |
| `museums` | array | Sorted by name |

### Museum

| Field | Type | Notes |
| --- | --- | --- |
| `id` | integer |  |
| `name` | string |  |
| `description` | string or null |  |
| `address` | string or null |  |
| `city` | string or null | Same value as on the city entry |
| `country` | string or null | Same value as on the city entry |
| `latitude`, `longitude` | number or null |  |
| `created_at` | string | ISO 8601 date and time in UTC |
| `updated_at` | string | Same format. Do not use it to detect new artifacts or a new logo |
| `website` | string or null | `http` or `https` URL |
| `logo` | string or null | Image URL (JPG, PNG or WebP) |
| `artifacts` | array | Sorted by title, may be empty |

### Artifact

| Field | Type | Notes |
| --- | --- | --- |
| `id` | integer |  |
| `artifact_type` | string | `object` or `picture` for items in a museum |
| `title` | string |  |
| `short_description` | string or null |  |
| `audio_script` | string or null | Audio guide text to be read aloud. It is not an audio file |
| `hall` | string or null |  |
| `facts` | object | `{}` when there are none |
| `video_url` | string or null | YouTube embed page |
| `photos` | array of URLs | JPG, up to 1200×1200. Main photo first, may be empty |

### Keys inside `facts`

Only filled keys are sent, and every value is a string. The API sends no labels, so the app needs its own. These are the website's labels.

| Type | Key | Label |
| --- | --- | --- |
| `object` | `period` | Период |
| `object` | `material` | Материал |
| `object` | `origin` | Произход |
| `object` | `purpose` | Предназначение |
| `picture` | `author` | Автор |
| `picture` | `year` | Година |
| `picture` | `technique` | Техника |
| `picture` | `style` | Стил |
| `picture` | `location` | Къде се съхранява |

## Reading it in the app

- **Cache the response on the device.** The server sends no `ETag` and answers `Cache-Control: no-cache, private`, so choose your own refresh moment, such as pull to refresh.
- **Expect it to grow.** Local data with 4 museums and 4 artifacts is already about 37 KB.
- **City entries have no `id`.** Identify one by `country` plus `city`. Museums and artifacts have integer ids.
- **Handle empty values.** `city` and `country` can be null, and `artifacts` and `photos` can be empty arrays.
- **Decode `facts` as a string map,** not a fixed object.
- **Cache images by URL.** Photo and logo URLs are full addresses.
- **Play `video_url` in a web view** or a YouTube player. A native video player will not open it.
- **Text is not translated.** It comes back as the editors typed it.

## Limits and errors

- **Rate limit:** 60 requests per minute per IP address.
- **`429`:** wait the seconds given in the `Retry-After` header.
- **No `401`:** the endpoint is public.

**Not included:** buildings and monuments, because they belong to no museum. Who added an artifact is also left out.
