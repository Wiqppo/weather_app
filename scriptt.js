// Находим элементы на странице
const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const message = document.getElementById("message");
const result = document.getElementById("result");
const nameEl = document.getElementById("name");
const tempEl = document.getElementById("temp");
const descEl = document.getElementById("desc");
const iconEl = document.getElementById("icon");
const windEl = document.getElementById("wind");
const humidityEl = document.getElementById("humidity");
const forecastEl = document.getElementById("forecast");
const recommendationEl = document.getElementById("recommendation");

// Код погоды из API -> иконка и описание
function getWeather(code) {
  if (code === 0) return ["☀️", "Clear sky"];
  if (code <= 3) return ["⛅", "Cloudy"];
  if (code <= 48) return ["🌫️", "Fog"];
  if (code <= 67) return ["🌧️", "Rain"];
  if (code <= 77) return ["❄️", "Snow"];
  if (code <= 82) return ["🌦️", "Showers"];
  return ["⛈️", "Thunderstorm"];
}

// Smart suggestion: what to wear and umbrella needed?
function getRecommendation(temp, weatherCode, wind, humidity) {
  let clothing = "";
  let umbrella = "";
  let warnings = [];

  // Determine clothing by temperature
  if (temp <= 0) {
    clothing = "🧥 Heavy coat, hat, gloves, scarf & boots!";
    warnings.push("🥶 Very cold!");
  } else if (temp <= 10) {
    clothing = "🧥 Warm jacket, sweater & long pants";
    warnings.push("❄️ Cold - dress warm");
  } else if (temp <= 15) {
    clothing = "🧢 Light jacket, sweater & jeans";
  } else if (temp <= 20) {
    clothing = "👕 T-shirt or long sleeve shirt";
  } else if (temp <= 25) {
    clothing = "👕 Light clothes: t-shirt, shorts or light pants";
  } else {
    clothing = "🩳 Light outfit: t-shirt & shorts. Use sunscreen!";
    warnings.push("☀️ Very hot - drink lots of water!");
  }

  // Determine if umbrella is needed
  if (weatherCode <= 3) {
    umbrella = "☀️ No umbrella needed";
  } else if (weatherCode <= 48) {
    umbrella = "🌫️ Umbrella not essential";
  } else if (weatherCode <= 67) {
    umbrella = "🌧️ BRING UMBRELLA! Rain expected";
  } else if (weatherCode <= 77) {
    umbrella = "❄️ Rain & snow mix. Umbrella recommended";
  } else if (weatherCode <= 82) {
    umbrella = "⛈️ MUST BRING UMBRELLA! Heavy showers";
  } else {
    umbrella = "⛈️ URGENT - BRING UMBRELLA! Thunderstorm alert";
  }

  // Wind warning
  if (wind > 25) {
    warnings.push("💨 Strong wind! Hold onto hats & papers");
  } else if (wind > 15) {
    warnings.push("🌬️ Windy - loose items may blow away");
  }

  // Humidity warning
  if (humidity > 80) {
    warnings.push("💧 High humidity - muggy conditions");
  }

  let warningText = warnings.length > 0 ? "<br>" + warnings.join("<br>") : "";

  return `
    <strong>💡 Erjan's recommendation:</strong> ${clothing}<br>
    <strong>☔ Umbrella:</strong> ${umbrella}${warningText}
  `;
}

// Когда пользователь нажимает "Search"
form.addEventListener("submit", async function (event) {
  event.preventDefault(); // не перезагружать страницу
  const city = cityInput.value.trim();

  message.textContent = "Loading...";
  result.hidden = true;

  try {
    // Шаг 1: узнаём координаты города (API геокодинга)
    const geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1&language=en";
    const geoResponse = await fetch(geoUrl);
    const geoData = await geoResponse.json();

    if (!geoData.results) {
      message.textContent = "City not found";
      return;
    }

    const place = geoData.results[0];

    // Шаг 2: узнаём погоду по координатам (API погоды)
    const weatherUrl =
      "https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude +
      "&longitude=" + place.longitude +
      "&current=temperature_2m,wind_speed_10m,relative_humidity_2m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min";
    const weatherResponse = await fetch(weatherUrl);
    const weatherData = await weatherResponse.json();
    const current = weatherData.current;
    const daily = weatherData.daily;

    // Шаг 3: показываем результат
    const weather = getWeather(current.weather_code);
    iconEl.textContent = weather[0];
    descEl.textContent = weather[1];
    nameEl.textContent = place.name + ", " + place.country;
    tempEl.textContent = Math.round(current.temperature_2m) + "°C";
    windEl.textContent = current.wind_speed_10m + " km/h";
    humidityEl.textContent = current.relative_humidity_2m + "%";

    // Шаг 3.5: показываем умную подсказку
    const recommendation = getRecommendation(
      current.temperature_2m,
      current.weather_code,
      current.wind_speed_10m,
      current.relative_humidity_2m
    );
    recommendationEl.innerHTML = recommendation;

    // Шаг 4: показываем 5-дневный прогноз
    forecastEl.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const date = new Date(daily.time[i]);
      const dayName = date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      const weatherCode = daily.weather_code[i];
      const weatherInfo = getWeather(weatherCode);
      const maxTemp = Math.round(daily.temperature_2m_max[i]);
      const minTemp = Math.round(daily.temperature_2m_min[i]);

      const dayCard = document.createElement("div");
      dayCard.style.cssText = "padding: 15px; background: rgba(255,255,255,0.1); border-radius: 8px; text-align: center; border: 1px solid rgba(255,255,255,0.2);";
      dayCard.innerHTML = `
        <p style="font-weight: bold; margin: 0 0 10px 0;">${dayName}</p>
        <p style="font-size: 2em; margin: 10px 0;">${weatherInfo[0]}</p>
        <p style="margin: 5px 0; color: #aaa; font-size: 0.9em;">${weatherInfo[1]}</p>
        <p style="margin: 5px 0;"><strong>${maxTemp}°C</strong> / ${minTemp}°C</p>
      `;
      forecastEl.appendChild(dayCard);
    }

    message.textContent = "";
    result.hidden = false;
  } catch (error) {
    console.error(error); // подробности ошибки видны в консоли браузера (F12)
    message.textContent = "Error: " + error.message;
  }
});
