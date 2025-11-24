// Util: mapa de código → icono y descripción

function getWeatherIcon(code) {
  if (code === 0) return "☀️";
  if ([1, 2, 3].includes(code)) return "⛅";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "🌧️";
  if ([71, 73, 75, 85, 86].includes(code)) return "❄️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "☁️";
}

function describeWeather(code) {
  if (code === 0) return "Cielo despejado";
  if ([1, 2].includes(code)) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if ([45, 48].includes(code)) return "Niebla";
  if ([51, 53, 55].includes(code)) return "Llovizna";
  if ([61, 63, 65, 80, 81, 82].includes(code)) return "Lluvia";
  if ([71, 73, 75, 85, 86].includes(code)) return "Nieve";
  if ([95, 96, 99].includes(code)) return "Tormenta";
  return "Condición variable";
}

function getDayLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const today = new Date();
  if (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  ) {
    return "Hoy";
  }
  return days[d.getDay()];
}

// Animación visual por clima

function stateFromCode(code) {
  if (code === 0) return "weather-clear";
  if ([1, 2, 3].includes(code)) return "weather-cloudy";
  if ([45, 48].includes(code)) return "weather-fog";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "weather-rain";
  if ([95, 96, 99].includes(code)) return "weather-storm";
  return "weather-cloudy";
}

function applyVisualState(code) {
  const hero = document.getElementById("heroCard");
  const states = [
    "weather-clear",
    "weather-cloudy",
    "weather-rain",
    "weather-storm",
    "weather-fog",
  ];
  hero.classList.remove(...states);
  hero.classList.add(stateFromCode(code));
}

// Core load

async function loadWeather(lat = -25.2867, lon = -57.6470, cityName = "Asunción") {
  const errorPanel = document.getElementById("errorPanel");
  const errorText = document.getElementById("errorText");
  errorPanel.classList.add("hidden");

  const url =
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${lat}&longitude=${lon}` +
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m" +
    "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code" +
    "&timezone=auto";

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Respuesta no OK");
    const data = await res.json();

    const current = data.current;
    const daily = data.daily;

    // textos básicos
    document.getElementById("cityName").textContent = cityName;

    const todayCode = daily.weather_code[0];
    const conditionText = describeWeather(todayCode);
    document.getElementById("conditionLabel").textContent =
      conditionText.toUpperCase();

    const now = new Date(current.time);
    const timeLabel = now.toLocaleTimeString("es-PY", {
      hour: "2-digit",
      minute: "2-digit",
    });
    document.getElementById("heroMeta").textContent =
      "Actualizado a las " + timeLabel;
    document.getElementById("updatedAt").textContent =
      "Actualizado " + timeLabel;

    // valores numéricos
    document.getElementById("currentTemp").textContent = Math.round(
      current.temperature_2m
    );
    document.getElementById("feelsLike").textContent =
      Math.round(current.temperature_2m) + " °C";
    document.getElementById("wind").textContent =
      Math.round(current.wind_speed_10m) + " km/h";
    document.getElementById("humidity").textContent =
      current.relative_humidity_2m + " %";

    document.getElementById("todayMax").textContent =
      Math.round(daily.temperature_2m_max[0]) + " °C";
    document.getElementById("todayMin").textContent =
      Math.round(daily.temperature_2m_min[0]) + " °C";
    document.getElementById("todayRain").textContent =
      (daily.precipitation_probability_max[0] ?? 0) + " %";
    document.getElementById("timezone").textContent = data.timezone || "--";

    // pronóstico
    const strip = document.getElementById("forecastStrip");
    strip.innerHTML = "";
    for (let i = 0; i < daily.time.length; i++) {
      const code = daily.weather_code[i];
      const card = document.createElement("div");
      card.className = "forecast-card";
      card.innerHTML = `
        <div class="forecast-day">${getDayLabel(daily.time[i])}</div>
        <div class="forecast-icon">${getWeatherIcon(code)}</div>
        <div class="forecast-temp">
          ${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(
        daily.temperature_2m_min[i]
      )}°
        </div>
        <div class="forecast-extra">
          Lluvia ${(daily.precipitation_probability_max[i] ?? 0)}%
        </div>
      `;
      strip.appendChild(card);
    }

    // animación visual
    applyVisualState(todayCode);

    // actualizar mapa windy
    const windy = document.getElementById("windyMap");
    windy.src =
      "https://embed.windy.com/embed2.html?" +
      `lat=${lat}&lon=${lon}` +
      "&zoom=6&overlay=temp&metricTemp=C&metricWind=km/h";
  } catch (err) {
    console.error("Error cargando clima:", err);
    errorPanel.classList.remove("hidden");
    errorText.textContent =
      "No pudimos cargar el clima. Verificá tu conexión o probá de nuevo.";
  }
}

// Búsqueda de ciudad en Paraguay

async function searchCity() {
  const input = document.getElementById("cityInput");
  const q = input.value.trim();
  if (!q) return;

  try {
    const geoUrl =
      "https://geocoding-api.open-meteo.com/v1/search?" +
      `name=${encodeURIComponent(q)}&country=PY&count=5&language=es`;
    const res = await fetch(geoUrl, { cache: "no-store" });
    if (!res.ok) throw new Error("Geo API caída");
    const geo = await res.json();
    if (!geo.results || geo.results.length === 0) {
      alert("No encontré esa ciudad en Paraguay. Probá con otro nombre.");
      return;
    }
    const c =
      geo.results.find((r) => r.country_code === "PY") || geo.results[0];

    const label = c.admin1 ? `${c.name}, ${c.admin1}` : c.name;
    await loadWeather(c.latitude, c.longitude, label);
  } catch (err) {
    console.error("Error geo:", err);
    alert("Hubo un problema buscando la ciudad. Probá de nuevo.");
  }
}

// Init

document.addEventListener("DOMContentLoaded", () => {
  document
    .getElementById("cityBtn")
    .addEventListener("click", () => searchCity());
  document
    .getElementById("cityInput")
    .addEventListener("keydown", (e) => {
      if (e.key === "Enter") searchCity();
    });

  loadWeather();
});
