# Weather Backend

This project is a weather application that provides weather data based on city names and geographical coordinates. It utilizes caching for efficient data retrieval and is built using Node.js and Express.

## Table of Contents

- [Installation](#installation)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)

## Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd weather-backend
   ```

2. Install the dependencies:
   ```
   npm install
   ```

3. Create a `.env` file based on the `.env.example` file and add your API keys.

## Usage

To start the application, run:
```
npm start
```

The server will be running on `http://localhost:3000`.

## API Endpoints

- **Get Weather by City**
  - `GET /?city={city}`
  - Returns weather data for the specified city. Caches the response for 10 minutes.

- **Get Weather by Coordinates**
  - `GET /coords?lat={latitude}&lon={longitude}`
  - Returns weather data for the specified latitude and longitude.

## Environment Variables

The following environment variables are required:

- `OPENWEATHER_API_KEY` or `WEATHER_API_KEY`: Your API key for accessing weather data.

## Deployment

### Netlify

To deploy the frontend of the application on Netlify, ensure you have a `netlify.toml` file configured with the necessary build settings.

### Render

To deploy the backend on Render, use the `render.yaml` file to specify the service configuration and environment variables.

## License

This project is licensed under the MIT License.