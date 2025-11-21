require('dotenv').config()

const axios = require('axios')

const weather = async (req, res) => {
  const latitude = req.body.latitude;
  const longitude = req.body.longitude;
  const weather_api_key = process.env.WEATHER_API_KEY

  try {
    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${weather_api_key}`
    );
    res.json(response.data);
  } catch (error) {
    console.error('Error fetching weather data:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
}
module.exports = weather;