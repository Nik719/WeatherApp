import os
import requests
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

WEATHERAPI_FORECAST_URL = "http://api.weatherapi.com/v1/forecast.json"
WEATHERAPI_SEARCH_URL   = "http://api.weatherapi.com/v1/search.json"
API_KEY = os.getenv("WEATHERAPI_KEY", "")


def fetch_weather(city: str) -> dict:
    if not API_KEY:
        return {"error": "API key not configured. Add WEATHERAPI_KEY to your .env file."}

    params = {"q": city, "key": API_KEY, "aqi": "no", "days": 7}

    try:
        response = requests.get(WEATHERAPI_FORECAST_URL, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()

        cur   = data["current"]
        loc   = data["location"]
        today = data["forecast"]["forecastday"][0]

        return {
            # ── current conditions ──────────────────────────────
            "city":           loc["name"],
            "country":        loc["country"],
            "temperature":    round(cur["temp_c"], 1),
            "temp_f":         round(cur["temp_f"], 1),
            "feels_like":     round(cur["feelslike_c"], 1),
            "feelslike_f":    round(cur["feelslike_f"], 1),
            "humidity":       cur["humidity"],
            "description":    cur["condition"]["text"],
            "icon":           "https:" + cur["condition"]["icon"],
            "wind_speed":     cur["wind_kph"],
            "uv_index":       cur["uv"],
            "local_time":     loc["localtime"],
            "is_day":         cur["is_day"],
            "condition_code": cur["condition"]["code"],
            # ── today high / low ────────────────────────────────
            "high":   round(today["day"]["maxtemp_c"], 1),
            "high_f": round(today["day"]["maxtemp_f"], 1),
            "low":    round(today["day"]["mintemp_c"], 1),
            "low_f":  round(today["day"]["mintemp_f"], 1),
            # ── hourly data for today (24 entries) ──────────────
            "hourly": [
                {
                    "time":      h["time"].split(" ")[1],   # "14:00"
                    "temp_c":    round(h["temp_c"], 1),
                    "temp_f":    round(h["temp_f"], 1),
                    "precip_mm": round(h["precip_mm"], 1),
                    "wind_kph":  round(h["wind_kph"], 1),
                }
                for h in today["hour"]
            ],
            # ── 7-day forecast ───────────────────────────────────
            "forecast": [
                {
                    "date":  day["date"],
                    "max_c": round(day["day"]["maxtemp_c"], 1),
                    "max_f": round(day["day"]["maxtemp_f"], 1),
                    "min_c": round(day["day"]["mintemp_c"], 1),
                    "min_f": round(day["day"]["mintemp_f"], 1),
                    "icon":  "https:" + day["day"]["condition"]["icon"],
                    "text":  day["day"]["condition"]["text"],
                    "code":  day["day"]["condition"]["code"],
                }
                for day in data["forecast"]["forecastday"]
            ],
        }

    except requests.exceptions.HTTPError as e:
        if response.status_code == 400:
            return {"error": f"City '{city}' not found. Please check the spelling."}
        if response.status_code == 403:
            return {"error": "Invalid API key. Please check your WEATHERAPI_KEY."}
        return {"error": f"HTTP error: {e}"}
    except requests.exceptions.ConnectionError:
        return {"error": "No internet connection. Please check your network."}
    except requests.exceptions.Timeout:
        return {"error": "Request timed out. Please try again."}
    except requests.exceptions.RequestException as e:
        return {"error": f"Unexpected error: {e}"}


@app.route("/cities", methods=["GET"])
def cities():
    q = request.args.get("q", "").strip()
    if len(q) < 2:
        return jsonify([])
    try:
        resp = requests.get(WEATHERAPI_SEARCH_URL, params={"key": API_KEY, "q": q}, timeout=5)
        resp.raise_for_status()
        results = resp.json()
        return jsonify([
            {"name": r["name"], "region": r.get("region", ""), "country": r["country"]}
            for r in results[:6]
        ])
    except Exception:
        return jsonify([])


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/weather", methods=["GET"])
def weather():
    city = request.args.get("city", "").strip()
    if not city:
        return jsonify({"error": "Please enter a city name."}), 400
    result = fetch_weather(city)
    if "error" in result:
        return jsonify(result), 400
    return jsonify(result), 200


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=8080)
