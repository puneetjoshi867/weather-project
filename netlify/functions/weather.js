exports.handler = async (event) => {
  try {
    const qs = event.queryStringParameters || {};
    const city = qs.city;
    const lat = qs.lat;
    const lon = qs.lon;

    let API_KEY = process.env.WEATHER_API_KEY || process.env.OPENWEATHER_API_KEY || '';
    API_KEY = API_KEY.replace(/^"(.*)"$/, '$1');

    if (!API_KEY) {
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'weather API key not configured' })
      };
    }

    let url;
    if (city) {
      url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
    } else if (lat && lon) {
      url = `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&units=metric&appid=${API_KEY}`;
    } else {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'city query param required or lat and lon required' })
      };
    }

    const response = await fetch(url);
    const data = await response.json();

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Weather fetch failed', detail: err.message })
    };
  }
};
