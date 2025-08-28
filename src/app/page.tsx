"use client";
import React, { useState, useEffect } from "react";

const API_KEY = "783e9fb1dd0671e8bb4004d5624d9d5e";

interface ForecastDay {
  date: string;
  temp: number;
  condition: string;
  icon: string;
}

interface CityWeather {
  id: number;
  city: string;
  country: string;
  temperature: number;
  condition: string;
  icon: string;
  forecast: ForecastDay[];
  isFavorite?: boolean;
  humidity: number;
}

export default function WeatherDashboard() {
  const [cityName, setCityName] = useState("");
  const [weatherCards, setWeatherCards] = useState<CityWeather[]>([]);
  const [error, setError] = useState("");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("favoriteCityNames");
    if (stored) {
      try {
        const cities: string[] = JSON.parse(stored);
        if (Array.isArray(cities)) {
          cities.forEach((city) => fetchWeatherByCity(city, true));
        }
      } catch {
        console.error("Failed to parse favorite city names");
      }
    }
  }, []);

  useEffect(() => {
    const favoriteCityNames = weatherCards
      .filter((card) => card.isFavorite)
      .map((card) => card.city);
    localStorage.setItem(
      "favoriteCityNames",
      JSON.stringify(favoriteCityNames)
    );
  }, [weatherCards]);

  useEffect(() => {
    const setDarkMode = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    setIsDarkMode(setDarkMode);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  const fetchWeatherByCity = async (name: string, markFavorite = false) => {
    try {
      const current = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
          name
        )}&appid=${API_KEY}&units=metric`
      );
      const curData = await current.json();
      if (curData.cod !== 200) throw new Error(curData.message);

      const {
        coord: { lat, lon },
        sys: { country },
        main,
        weather: w,
        id,
      } = curData;

      if (weatherCards.some((c) => c.id === id)) return;

      const fc = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
      );
      const fcData = await fc.json();

      const seen = new Set<string>();
      const forecast: ForecastDay[] = fcData.list
        .filter((entry: any) => {
          const date = entry.dt_txt.split(" ")[0];
          const hour = entry.dt_txt.split(" ")[1];
          return !seen.has(date) && hour === "12:00:00";
        })
        .map((entry: any) => {
          const date = entry.dt_txt.split(" ")[0];
          seen.add(date);
          return {
            date,
            temp: Math.round(entry.main.temp),
            condition: entry.weather[0].main,
            icon: entry.weather[0].icon,
          };
        });

      const newCard: CityWeather = {
        id,
        country,
        city: curData.name,
        temperature: Math.round(main.temp),
        condition: w[0].main,
        icon: w[0].icon,
        humidity: main.humidity,
        forecast: forecast.slice(0, 5),
        isFavorite: markFavorite,
      };

      setWeatherCards((prev) => [...prev, newCard]);
    } catch (err: any) {
      console.error(err);
      setError("City not found or API error.");
    }
  };

  const fetch5DayForecast = () => {
    if (!cityName.trim()) return;
    fetchWeatherByCity(cityName);
    setCityName("");
  };

  const removeCard = (id: number) => {
    setWeatherCards((prev) => prev.filter((card) => card.id !== id));
  };

  const toggleFavorite = (id: number) => {
    setWeatherCards((prev) =>
      prev.map((card) =>
        card.id === id ? { ...card, isFavorite: !card.isFavorite } : card
      )
    );
  };

  const displayedCards = showFavoritesOnly
    ? weatherCards.filter((c) => c.isFavorite)
    : weatherCards;

  return (
    <div
      style={{
        fontFamily: "monospace",
        background: isDarkMode ? "black" : "white",
        color: isDarkMode ? "white" : "black",
        minHeight: "100vh",
        padding: "20px",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "20px",
        }}
      >
        <h1 style={{ fontSize: "20px" }}>Weather Board</h1>
        <button
          onClick={() => setIsDarkMode((prev) => !prev)}
          style={{
            border: "1px solid gray",
            padding: "5px 10px",
            cursor: "pointer",
          }}
        >
          {isDarkMode ? "Light Mode" : "Dark Mode"}
        </button>
      </header>

      <div style={{ marginBottom: "15px" }}>
        <input
          type="text"
          value={cityName}
          onChange={(e) => setCityName(e.target.value)}
          placeholder="Enter city name"
          onKeyDown={(e) => e.key === "Enter" && fetch5DayForecast()}
          style={{
            padding: "6px",
            border: "1px solid gray",
            marginRight: "10px",
          }}
        />
        <button
          onClick={fetch5DayForecast}
          style={{
            background: "black",
            color: "white",
            cursor: "pointer",
          }}
        >
          Add
        </button>
      </div>

      <label>
        <input
          type="checkbox"
          checked={showFavoritesOnly}
          onChange={() => setShowFavoritesOnly((v) => !v)}
        />{" "}
        Show only favorites
      </label>

      {displayedCards.map((weather) => (
        <div
          key={weather.id}
          style={{
            border: "1px solid gray",
            padding: "10px",
            marginBottom: "15px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <strong>
              {weather.city}, {weather.country}
            </strong>
            <div>
              <button
                onClick={() => toggleFavorite(weather.id)}
                style={{
                  cursor: "pointer",
                  padding: "4px 8px",
                  color: "gray",
                  background: weather.isFavorite ? "yellow" : "black",
                }}
              >
                Favorite
              </button>
              <button
                onClick={() => removeCard(weather.id)}
                style={{
                  cursor: "pointer",
                  color: "white",
                  padding: "4px 8px",
                }}
              >
                Remove
              </button>
            </div>
          </div>
          <p>
            {weather.temperature}°C – {weather.condition} | Humidity:{" "}
            {weather.humidity}%
          </p>
          <p>5-Day Forecast:</p>
          <ul>
            {weather.forecast.map((d) => (
              <li key={d.date}>
                {new Date(d.date).toLocaleDateString(undefined, {
                  weekday: "short",
                })}
                : {d.temp}°C ({d.condition})
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
