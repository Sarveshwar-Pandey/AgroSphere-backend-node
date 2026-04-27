require('dotenv').config()

const axios = require('axios')

const weather = async (req, res) => {
  try {
    // Get latitude and longitude from query parameters (GET request)
    
    const lat = req.query.lat || req.body.lat || req.query.latitude;
    const lon = req.query.lon || req.body.lon || req.query.longitude;

    if (!lat || !lon) {
      return res.status(400).json({
        error: "lat and lon are required",
      });
    }
    
    const weather_api_key = process.env.WEATHER_API_KEY;

    if (!weather_api_key) {
      return res.status(500).json({ error: 'Weather API key not configured' });
    }

    // Validate and convert to numbers
    let latitude = parseFloat(lat);
    let longitude = parseFloat(lon);
    
    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({ error: 'Invalid lat/lon parameters - must be valid numbers' });
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return res.status(400).json({ error: 'Latitude must be between -90 and 90, longitude between -180 and 180' });
    }

    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${weather_api_key}&units=metric`;

    const response = await axios.get(url, {
      timeout: 10000
    });
    
    // Set proper headers
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching weather data:', error.message);
    if (error.response) {
      res.status(error.response.status).json({ error: 'Failed to fetch weather data', details: error.response.data });
    } else {
      res.status(500).json({ error: 'Failed to fetch weather data', details: error.message });
    }
  }
}

module.exports = weather;