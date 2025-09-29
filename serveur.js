const express = require("express");
const cors = require("cors");
const path = require("path");
const axios = require("axios");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// CLÉ API OpenWeatherMap (chargée depuis .env)
const API_KEY = process.env.API_KEY;

// Villes du Tchad et leurs coordonnées
const coordonneesVilles = {
  "N'Djamena": { lat: 12.1, lon: 15.0 },
  "Moundou": { lat: 8.5667, lon: 16.0833 },
  "Sarh": { lat: 9.15, lon: 18.3833 },
  "Abéché": { lat: 13.85, lon: 20.85 },
  "Mongo": { lat: 12.1833, lon: 18.7 }
};

// Route principale
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Liste des villes
app.get("/villes", (req, res) => {
  res.json(Object.keys(coordonneesVilles));
});

// Prévisions météo
app.get("/meteo/:ville", async (req, res) => {
  try {
    const ville = decodeURIComponent(req.params.ville);
    console.log(`Ville demandée : ${ville}`);

    if (!coordonneesVilles[ville]) {
      console.error(`❌ Ville non trouvée : ${ville}`);
      return res.status(404).json({ error: "Ville non trouvée" });
    }

    const { lat, lon } = coordonneesVilles[ville];
    console.log(`🔍 Coordonnées utilisées : lat=${lat}, lon=${lon}`);
    const part = "minutely,hourly,alerts";

    // Construction de l'URL API (OpenWeatherMap One Call API v3)

    const url = `https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,alerts&appid=${API_KEY}&units=metric&lang=fr`;
    // const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}`;
    
    console.log(`🔍 URL API : ${url}`);

    const { data } = await axios.get(url);

    const previsions = traiterDonnees(data, ville);

    console.log(`✅ Données réelles récupérées pour: ${ville}`);
    res.json(previsions);
  } catch (error) {
    console.error("❌ Erreur API:", error.response?.data || error.message);
    res.status(500).json({ error: "Erreur lors de la récupération des données météo." });
  }
});

// Fonction de traitement des données
function traiterDonnees(data, ville) {
  const previsions = data.daily.map((item, index) => {
    const date = new Date(item.dt * 1000);
    return {
      date: date.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long"
      }),
      dateISO: date.toISOString().split("T")[0],
      temperature: Math.round(item.temp.day),
      min: Math.round(item.temp.min),
      max: Math.round(item.temp.max),
      condition: item.weather[0].description,
      icone: item.weather[0].icon,
      humidite: item.humidity,
      vent: Math.round(item.wind_speed * 3.6), // m/s → km/h
      pression: item.pressure,
      isToday: index === 0
    };
  });

  return {
    ville: ville,
    previsions: previsions
  };
}

// Route de test
app.get("/api/test", (req, res) => {
  res.json({
    message: "API fonctionne!",
    timestamp: new Date(),
    villes: Object.keys(coordonneesVilles)
  });
});

// Gestion des erreurs 404
app.use("*", (req, res) => {
  res.status(404).json({ error: "Route non trouvée" });
});

// Gestion des erreurs globales
app.use((error, req, res, next) => {
  console.error("Erreur globale:", error);
  res.status(500).json({ error: "Erreur interne du serveur" });
});

app.listen(PORT, () => {
  console.log("🚀 Serveur démarré avec succès!");
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log(`🌍 Villes disponibles: ${Object.keys(coordonneesVilles).join(", ")}`);
});
