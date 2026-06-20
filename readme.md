# Weather App

A real-time weather web app built with Python/Flask and vanilla JS. Search any city to see current conditions, an hourly chart, and a 7-day forecast — all with animated canvas backgrounds that match the weather.

## Features

### Current Conditions
- Temperature (°C / °F), feels like, humidity, wind speed, UV index
- Daily **High / Low** temperatures
- Weather condition label + icon
- Local time at the searched city

### Hourly Chart
- Smooth area chart across all 24 hours of today
- Three tabs: **Temperature**, **Precipitation**, **Wind**
- Value labels every 3 hours; dashed marker at the current local hour
- Unit-aware (switches between °C and °F instantly)

### 7-Day Forecast
- Day name, condition icon, daily high and low for each of the next 7 days
- Scrolls horizontally on mobile, fills the full width on desktop

### UI & Design
- **Animated canvas backgrounds** — 7 unique animations: sunny, cloudy, rain, thunderstorm, snow, fog, night
- **Sun orb** — glowing, pulsing radial gradient in the hero on sunny conditions
- **City autocomplete** — suggestions appear as you type, fully keyboard-navigable (↑ ↓ Enter Esc)
- **Recent searches** — quick-access chips stored in localStorage (up to 5, dismissable)
- **°C / °F toggle** — switches all values and the chart instantly, preference saved
- **Fully responsive** — 2-column frosted-glass card on desktop / tablet, full-screen single-column on mobile with scroll to reveal chart and forecast
- Film-grain noise overlay for texture

## Tech Stack

| Layer    | Tech                           |
|----------|--------------------------------|
| Backend  | Python 3, Flask 3              |
| Data     | WeatherAPI.com `forecast.json` |
| Frontend | Vanilla HTML / CSS / JS        |
| Chart    | Inline SVG (no libraries)      |
| Bg art   | Browser Canvas API             |

## Project Structure

```
WeatherApp/
├── app.py              # Flask routes + WeatherAPI fetch logic
├── requirements.txt    # Python dependencies (flask, requests, python-dotenv)
├── .env                # API key — not committed
├── templates/
│   └── index.html      # Single-page app shell
└── static/
    ├── style.css       # Design tokens, layout, animations, responsive breakpoints
    └── script.js       # Canvas art, SVG chart, fetch logic, UI state
```

## Setup

**1. Get a free API key** from [weatherapi.com](https://www.weatherapi.com/)
(Sign up → Dashboard → copy your API Key)

**2. Create `.env`** in the project root:
```
WEATHERAPI_KEY=your_key_here
```

**3. Create and activate a virtual environment:**
```bash
python3 -m venv venv
source venv/bin/activate        # macOS / Linux
venv\Scripts\activate           # Windows
```

**4. Install dependencies:**
```bash
pip install -r requirements.txt
```

**5. Start the server:**
```bash
python app.py
```

**6. Open** `http://localhost:8080`

> **macOS note:** Port 5000 is reserved by AirPlay Receiver on macOS 13+.  
> The app runs on **port 8080** to avoid the conflict.

## API Endpoints

| Method | Route             | Description                              |
|--------|-------------------|------------------------------------------|
| GET    | `/`               | Serves the app HTML                      |
| GET    | `/weather?city=…` | Returns full weather JSON (see below)    |
| GET    | `/cities?q=…`     | Returns city autocomplete suggestions    |

### `/weather` response shape

```jsonc
{
  // Current conditions
  "city": "London",
  "country": "United Kingdom",
  "temperature": 24.1,       // °C
  "temp_f": 75.4,            // °F
  "feels_like": 25.8,
  "feelslike_f": 78.5,
  "humidity": 61,            // %
  "wind_speed": 7.2,         // km/h
  "uv_index": 0.2,
  "description": "Patchy rain nearby",
  "icon": "https://cdn.weatherapi.com/...",
  "condition_code": 1063,
  "is_day": 1,
  "local_time": "2026-06-21 20:43",

  // Today high / low
  "high": 26.2,  "high_f": 79.1,
  "low": 17.0,   "low_f": 62.7,

  // 24-hour data for today
  "hourly": [
    { "time": "00:00", "temp_c": 18.1, "temp_f": 64.6,
      "precip_mm": 0.0, "wind_kph": 9.2 },
    // … 23 more entries
  ],

  // 7-day forecast
  "forecast": [
    { "date": "2026-06-21", "max_c": 26.2, "max_f": 79.1,
      "min_c": 17.0, "min_f": 62.7,
      "icon": "https://…", "text": "Patchy rain nearby", "code": 1063 },
    // … 6 more days
  ]
}
```

## Environment Variables

| Variable         | Required | Description                 |
|------------------|----------|-----------------------------|
| `WEATHERAPI_KEY` | Yes      | Your WeatherAPI.com API key |

## Canvas Background Themes

| Theme      | Condition codes            | Visual                                      |
|------------|----------------------------|---------------------------------------------|
| `sunny`    | 1000 (day)                 | Amber sky, drifting sun with rotating rays  |
| `night`    | 1000 (night), clouds night | Deep navy, twinkling stars, moon, shooting stars |
| `cloudy`   | 1003, 1006, 1009 (day)     | Steel-blue sky, drifting cloud blobs        |
| `rain`     | All other rain codes       | Dark sky, angled rain streaks, puddle ripples |
| `thunder`  | 1087, 1273–1282            | Heavy rain + auto lightning bolts on click  |
| `snow`     | All snow codes             | Dark sky, drifting snowflakes, ground mist  |
| `fog`      | 1030, 1135, 1147           | Slow-moving fog ellipses, parts near cursor |
