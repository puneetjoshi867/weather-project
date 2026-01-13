import * as THREE from "https://esm.sh/three";
import { OrbitControls } from "https://esm.sh/three/examples/jsm/controls/OrbitControls.js";

// Weather is fetched via backend proxy at `/api/weather` to avoid exposing API keys in the client.

// DOM Elements for weather widget
const dateTimeEl = document.getElementById('dateTime');
const locationEl = document.getElementById('location');
const temperatureEl = document.getElementById('temperature');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const precipitationChanceEl = document.getElementById('precipitationChance');
const sunriseTimeEl = document.getElementById('sunriseTime');
const sunsetTimeEl = document.getElementById('sunsetTime');
const dayLengthEl = document.getElementById('dayLength');
const weatherIconEl = document.getElementById('weather-current-icon') || document.querySelector('.weather-current-icon');

console.log('Weather Icon Element:', weatherIconEl); // Debug log

// Search bar elements (navbar)
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchBtn');
const unitC = document.getElementById('unitC');
const unitF = document.getElementById('unitF');

// Forecast & containers
const hourlyContainer = document.getElementById('hourly-container');
const sevenDayContainer = document.getElementById('seven-day-container');
const favouritesList = document.getElementById('favourites-list');
const alertsList = document.getElementById('alerts-list');

// Weather type checker
function getWeatherType(data) {
  if (!data.weather || !data.weather[0]) return null;
  return data.weather[0].main;
}

function updateDateTime() {
  const now = new Date();
  const optionsDate = { weekday: 'long' };
  const optionsTime = { hour: '2-digit', minute: '2-digit', hour12: false };
  if (dateTimeEl) {
    dateTimeEl.textContent = `${now.toLocaleDateString(undefined, optionsDate)}, ${now.toLocaleTimeString([], optionsTime)}`;
  }
}
updateDateTime();
setInterval(updateDateTime, 60000);

function formatTimeFromUnix(unixTs, offsetSec) {
  const date = new Date((unixTs + offsetSec) * 1000);
  let h = date.getUTCHours(),
      m = date.getUTCMinutes();
  const suffix = h < 12 ? "am" : "pm";
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, '0')} ${suffix}`;
}

// Generate past 7 days forecast with simulated data
function generatePast7DaysForecast(currentWeatherData) {
  if (!forecastContainer) return;
  
  const weatherIcons = {
    'Clear': '☀️',
    'Clouds': '☁️',
    'Rain': '🌧️',
    'Drizzle': '🌦️',
    'Thunderstorm': '⛈️',
    'Mist': '🌫️',
    'Snow': '❄️',
  };

  // Define weather patterns based on current weather
  const getWeatherPattern = (currentWeather) => {
    const patterns = {
      'Clear': ['Clear', 'Clear', 'Clouds', 'Clear', 'Clear', 'Clouds', 'Clear'],
      'Clouds': ['Clouds', 'Clouds', 'Rain', 'Clouds', 'Clouds', 'Drizzle', 'Clouds'],
      'Rain': ['Rain', 'Drizzle', 'Rain', 'Clouds', 'Drizzle', 'Rain', 'Drizzle'],
      'Drizzle': ['Drizzle', 'Clouds', 'Drizzle', 'Clouds', 'Drizzle', 'Clouds', 'Drizzle'],
      'Thunderstorm': ['Thunderstorm', 'Rain', 'Thunderstorm', 'Rain', 'Thunderstorm', 'Drizzle', 'Rain'],
      'Mist': ['Mist', 'Clouds', 'Mist', 'Clouds', 'Mist', 'Drizzle', 'Mist'],
      'Snow': ['Snow', 'Snow', 'Clouds', 'Snow', 'Snow', 'Clouds', 'Snow'],
    };
    
    const current = currentWeather || 'Clouds';
    return patterns[current] || patterns['Clouds'];
  };
  
  const currentWeather = currentWeatherData.weather?.[0]?.main || 'Clouds';
  const weatherPattern = getWeatherPattern(currentWeather);
  
  // Generate 7 past days
  const pastDaysData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    // Get day name
    const dayName = date.toLocaleDateString(undefined, { weekday: 'short' });
    const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    
    // Simulate varied temperatures
    const baseTemp = currentWeatherData.main?.temp || 25;
    const temp = Math.round(baseTemp + (Math.random() * 8 - 4));
    
    // Get weather type from pattern
    const weatherType = weatherPattern[6 - i];
    const icon = weatherIcons[weatherType] || '☀️';
    
    pastDaysData.push({ dayName, dateStr, temp, weatherType, icon });
  }
  
  // Render forecast items
  forecastContainer.innerHTML = pastDaysData.map(day => `
    <div class="forecast-day">
      <div class="forecast-icon">${day.icon}</div>
      <div class="day-name">${day.dayName}</div>
      <div class="date-label">${day.dateStr}</div>
      <div class="temp-range">${day.temp}°C</div>
    </div>
  `).join('');
  
  console.log('7-day forecast generated with weather pattern:', currentWeather);
}

// Declare cloud1 and cloud2 globally
let cloud1, cloud2;
let currentWeatherType = null;

function setWeatherAnimation(weatherType) {
  console.log('Weather animation set to:', weatherType);
  
  const cloudContainer = document.getElementById('cloud-container');
  if (cloudContainer) {
    cloudContainer.style.display = weatherType ? 'block' : 'none';
  }
  
  currentWeatherType = weatherType;
  // Decide whether clouds should be visible (hide clouds for Clear)
  const showClouds = weatherType !== 'Clear';
  // Show sun based on weather type
  if (window.sunGroup) {
    if (weatherType === 'Clear') {
      // Clear: bright sun, no clouds
      window.sunGroup.visible = true;
      const sunMesh = window.sunGroup.children[0];
      if (sunMesh && sunMesh.material) {
        sunMesh.material.opacity = 1.0;
      }
    } else if (weatherType === 'Drizzle') {
      // Drizzle: faint sun hidden behind clouds
      window.sunGroup.visible = true;
      const sunMesh = window.sunGroup.children[0];
      if (sunMesh && sunMesh.material) {
        sunMesh.material.opacity = 0.25; // very faint behind clouds
      }
    } else {
      // Other weather: hide sun
      window.sunGroup.visible = false;
    }
  }

  [cloud1, cloud2].forEach(cloud => {
    if (!cloud) return;

    // show/hide whole cloud mesh for Clear vs others
    cloud.visible = showClouds;

    // Reset all particle groups
    if (cloud.userData.rainGroup) cloud.userData.rainGroup.visible = false;
    if (cloud.userData.snowGroup) cloud.userData.snowGroup.visible = false;
    if (cloud.userData.drizzleGroup) cloud.userData.drizzleGroup.visible = false;
    if (cloud.userData.thunderGroup) cloud.userData.thunderGroup.visible = false;

    // Show relevant particle group based on weather
    switch(weatherType) {
      case 'Rain':
        if (cloud.userData.rainGroup) cloud.userData.rainGroup.visible = true;
        cloud.userData.particleSpeed = 0.08 + Math.random() * 0.05;
        break;
      case 'Drizzle':
          if (cloud.userData.drizzleGroup) {
            const dg = cloud.userData.drizzleGroup;
            dg.visible = true;
            // log count for debugging visibility
            try { console.log('Drizzle enabled on cloud, drops:', dg.children.length); } catch(e){}
            // enhance visibility: increase scale slightly, make sprites draw on top and a bit more opaque
            if (!dg.userData.enhanced) {
              try {
                if (dg.children.length > 0) {
                  const mat = dg.children[0].material;
                  dg.userData.origOpacity = mat.opacity;
                  dg.userData.origDepthTest = mat.depthTest;
                  dg.userData.origScales = dg.children.map(c => ({ x: c.scale.x, y: c.scale.y }));
                  dg.children.forEach((c) => {
                    // slightly larger but keep depthTest true so clouds occlude drizzle
                    c.scale.set(c.scale.x * 1.15, c.scale.y * 1.2, 1);
                    c.material.depthTest = true;
                    c.material.opacity = Math.max(0.7, (c.material.opacity || 0.75));
                    c.renderOrder = 0;
                  });
                }
              } catch (e) { console.warn('Error enhancing drizzle visuals', e); }
              dg.userData.enhanced = true;

              // show the small peek sun for this cloud (half-hidden behind the cloud)
              try {
                if (cloud.userData.peekSun) {
                  cloud.userData.peekSun.visible = true;
                  cloud.userData.peekSun.material.opacity = 0.9;
                  // nudge z to ensure it sits just behind front cloud geometry
                  cloud.userData.peekSun.position.z = -0.42;
                }
              } catch (ee) { /* ignore */ }
            }
          }
          cloud.userData.particleSpeed = 0.02 + Math.random() * 0.01;
        break;
      case 'Thunderstorm':
        if (cloud.userData.thunderGroup) cloud.userData.thunderGroup.visible = true;
        cloud.userData.particleSpeed = 0.15 + Math.random() * 0.1;
        break;
      case 'Snow':
        if (cloud.userData.snowGroup) cloud.userData.snowGroup.visible = true;
        cloud.userData.particleSpeed = 0.01 + Math.random() * 0.005;
        break;
    }
    // If drizzle was previously enhanced but now not active, revert visuals
    if (cloud.userData.drizzleGroup && cloud.userData.drizzleGroup.userData && cloud.userData.drizzleGroup.userData.enhanced) {
      const dg = cloud.userData.drizzleGroup;
      if (!(weatherType === 'Drizzle')) {
        try {
          const orig = dg.userData.origScales || [];
          dg.children.forEach((c, i) => {
            const o = orig[i];
            if (o) c.scale.set(o.x, o.y, 1);
            c.material.depthTest = dg.userData.origDepthTest !== undefined ? dg.userData.origDepthTest : true;
            c.material.opacity = dg.userData.origOpacity !== undefined ? dg.userData.origOpacity : 0.9;
            c.renderOrder = 0;
          });
        } catch (e) { console.warn('Error reverting drizzle visuals', e); }
        dg.userData.enhanced = false;
        // hide peek sun if present (no longer Drizzle)
        try { if (cloud.userData.peekSun) cloud.userData.peekSun.visible = false; } catch(e) {}
      }
    }
  });
}

function updateWidget(data) {
  if (!data) return;
  if (locationEl) locationEl.textContent = `${data.name}, ${data.sys.country}`;
  if (temperatureEl) temperatureEl.textContent = `${Math.round(data.main.temp)}°C`;
  if (humidityEl) humidityEl.textContent = `${data.main.humidity}%`;
  if (windSpeedEl) windSpeedEl.textContent = `${Math.round(data.wind.speed)} km/h`;

  let precipitationText = "No Precipitation";
  if (data.weather && data.weather[0]) {
    const weatherMain = data.weather[0].main;
    if (["Rain", "Drizzle", "Thunderstorm"].includes(weatherMain)) {
      const rainVol = data.rain && data.rain["1h"] ? data.rain["1h"] : 0;
      precipitationText = `${weatherMain} ${Math.round(rainVol * 100)}%`;
    } else {
      precipitationText = weatherMain;
    }

    const iconMap = {
      Snow: "❄️",
      Clouds: "☁️",
      Clear: "☀️",
      Rain: "🌧️",
      Drizzle: "🌦️",
      Mist: "🌫️",
      Thunderstorm: "⛈️",
    };
    if (weatherIconEl) {
      weatherIconEl.textContent = iconMap[weatherMain] || "⛅";
      console.log('Weather icon updated to:', iconMap[weatherMain] || "⛅", 'for weather:', weatherMain);
    } else {
      console.warn('Weather icon element not found!');
    }
  }
  if (precipitationChanceEl) precipitationChanceEl.textContent = precipitationText;

  if (sunriseTimeEl) sunriseTimeEl.textContent = formatTimeFromUnix(data.sys.sunrise, data.timezone);
  if (sunsetTimeEl) sunsetTimeEl.textContent = formatTimeFromUnix(data.sys.sunset, data.timezone);

  const daySeconds = data.sys.sunset - data.sys.sunrise;
  if (dayLengthEl) dayLengthEl.textContent = `${Math.floor(daySeconds / 3600)} h ${Math.floor((daySeconds % 3600) / 60)} m`;
}

function updateWidgetAndWeather(data) {
  updateWidget(data);
  generate7DayForecast(data);
  renderHourlyForecast(data);
  const weatherType = getWeatherType(data);
  setWeatherAnimation(weatherType);
  // Update the map marker with received coordinates (if present)
  updateSvgMapWithCoords(data);
  // Update leaflet marker (if map is initialized)
  updateLeafletMarker(data);
  // update add-fav button state
  try { updateAddFavButton(); } catch(e){/* ignore */}
}

// Leaflet map variables
let leafMap = null;
let leafMarker = null;

function initLeafletMap(defaultLat = 40.7128, defaultLon = -74.0060) {
  const wrapper = document.getElementById('map-placeholder');
  const leafDiv = document.getElementById('leaflet-map');
  const fallback = document.getElementById('map-fallback');
  if (!leafDiv) return;
  try {
    if (window.L) {
      fallback && (fallback.style.display = 'none');
      leafDiv.style.display = 'block';
      // initialize map
      // NOTE: hiding attribution UI below is only for development/prototyping.
      // OpenStreetMap and many tile providers require visible attribution by
      // license. Removing permanent attribution may violate the terms of use.
      // If you need a cleaner UI in production, show a small, visible credit
      // elsewhere in your app instead of removing it.
      leafMap = L.map(leafDiv, { attributionControl: false, zoomControl: true }).setView([defaultLat, defaultLon], 5);
      // Satellite tiles (Esri World Imagery)
      const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        // removing attribution text below will hide the layer attribution
        // from the UI, but the imagery still requires credit in accordance
        // with Esri's terms. Prefer showing credit somewhere else.
        attribution: '',
        maxZoom: 19,
      });
      // Street tiles (OpenStreetMap) as an alternative/view toggle
      const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        // OpenStreetMap requires attribution — this is cleared for dev.
        // Keep the attribution or add a visible credit to remain compliant.
        attribution: '',
        maxZoom: 19,
      });
      // By default, add street layer for reliability (fewer CORS/API issues)
      streetLayer.addTo(leafMap);
      const layersControl = L.control.layers({ 'Street': streetLayer, 'Satellite': satLayer }, {}).addTo(leafMap);
      // After adding layers and initializing the map, force a resize pass
      setTimeout(() => { try { leafMap.invalidateSize(); } catch (e) { console.warn('invalidateSize delayed call failed', e); } }, 200);
      // When tile load errors occur, log and try switching to the other layer for robustness
      const handleTileError = (err) => {
        console.error('Tile load error:', err);
        try {
          if (leafMap && leafMap.hasLayer(satLayer) && !leafMap.hasLayer(streetLayer)) {
            leafMap.removeLayer(satLayer);
            leafMap.addLayer(streetLayer);
          } else if (leafMap && leafMap.hasLayer(streetLayer) && !leafMap.hasLayer(satLayer)) {
            leafMap.removeLayer(streetLayer);
            leafMap.addLayer(satLayer);
          }
        } catch (e) {
          console.error('Error switching layers on tile error:', e);
        }
      };
      satLayer.on('tileerror', handleTileError);
      streetLayer.on('tileerror', handleTileError);
      // Ensure map redraw when initialized in hidden/changed container
      leafMap.whenReady(() => {
        try { leafMap.invalidateSize(); } catch (e) { console.warn('invalidateSize failed', e); }
      });
      // default marker
      leafMarker = L.circleMarker([defaultLat, defaultLon], { radius: 8, color: '#ef4444', fillColor: '#ef4444', weight: 1 }).addTo(leafMap);
      leafMarker.bindPopup('New York').openPopup();
      // click handler
      leafMap.on('click', async (e) => {
        const lat = e.latlng.lat;
        const lon = e.latlng.lng;
        const data = await fetchWeatherByCoords(lat, lon);
        if (data) {
          if (searchInput) searchInput.value = data.name || '';
          updateWidgetAndWeather(data);
          if (leafMarker) {
            leafMarker.setLatLng([lat, lon]);
            leafMarker.setRadius(14);
            setTimeout(() => leafMarker?.setRadius(8), 160);
            leafMarker.bindPopup(`${data.name}`).openPopup();
          }
        }
      });
    } else {
      // Leaflet not available
      leafDiv.style.display = 'none';
      fallback && (fallback.style.display = 'block');
    }
  } catch (err) {
    console.error('Error initializing Leaflet map:', err);
    leafDiv.style.display = 'none';
    fallback && (fallback.style.display = 'block');
  }
}

function updateLeafletMarker(data) {
  if (!leafMap || !data || !data.coord) return;
  const lat = data.coord.lat;
  const lon = data.coord.lon;
  if (!leafMarker) {
    leafMarker = L.circleMarker([lat, lon], { radius: 8, color: '#ef4444', fillColor: '#ef4444', weight: 1 }).addTo(leafMap);
  } else {
    leafMarker.setLatLng([lat, lon]);
  }
  leafMap.setView([lat, lon], 8);
  // Do a reverse geocode for a readable address if available
  leafMarker.bindPopup(`${data.name || ''}`).openPopup();
  (async () => {
    try {
      const lat = data.coord.lat;
      const lon = data.coord.lon;
      const rc = await reverseGeocode(lat, lon);
      if (rc && rc.display_name) {
        leafMarker.bindPopup(`${rc.display_name}`).openPopup();
        if (locationEl) {
          // Keep weather location text concise
          locationEl.textContent = `${rc.address.city || rc.address.town || rc.address.village || data.name || ''}, ${rc.address.country || ''}`.trim();
        }
      }
    } catch (err) {
      console.error('Reverse geocode failed:', err);
    }
  })();
}

// Simple reverse geocode using Nominatim (OpenStreetMap) for a human-readable address
async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=en`;
    const r = await fetch(url);
    if (!r.ok) throw new Error('Reverse geocode failed');
    const j = await r.json();
    return j;
  } catch (err) {
    console.error('Nominatim reverse geocode error:', err);
    return null;
  }
}

// SVG map helpers: query the inline SVG and update marker/label
function getMapSvg() {
  const wrapper = document.getElementById('map-placeholder');
  if (!wrapper) return null;
  const svg = wrapper.querySelector('svg');
  if (!svg) return null;
  const circles = svg.querySelectorAll('circle');
  const marker = circles[0] || null;
  const ring = circles[1] || null;
  const label = svg.querySelector('text') || null;
  const vb = svg.getAttribute('viewBox') || '0 0 200 200';
  const parts = vb.split(' ').map(Number);
  const width = parts[2] || 200;
  const height = parts[3] || 200;
  return { svg, marker, ring, label, width, height };
}

// Rough equirectangular projection mapping from lat/lon to SVG coords
function latLonToSvgCoords(lat, lon, width = 200, height = 200) {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height; // invert latitude
  return { x, y };
}

function updateSvgMapWithCoords(data) {
  if (!data || !data.coord) return;
  const map = getMapSvg();
  if (!map) return;
  const { x, y } = latLonToSvgCoords(data.coord.lat, data.coord.lon, map.width, map.height);
  if (map.marker) {
    map.marker.setAttribute('cx', x);
    map.marker.setAttribute('cy', y);
  }
  if (map.ring) {
    map.ring.setAttribute('cx', x);
    map.ring.setAttribute('cy', y);
  }
  if (map.label) {
    map.label.textContent = `${data.name}`;
  }
}

// Fetch weather data function (via backend proxy)
async function fetchWeatherByCity(city) {
  try {
    const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    if (!response.ok) {
      const body = await response.json().catch(()=>({}));
      throw new Error(body.error || 'City not found');
    }
    const data = await response.json();
    return data;
  } catch (err) {
    alert(err.message || "City not found. Please try a different city.");
    console.error(err);
    return null;
  }
}

searchButton.addEventListener('click', async () => {
  const city = searchInput.value.trim();
  if (!city) return;
  const data = await fetchWeatherByCity(city);
  if (!data) {
    console.warn('Search failed or location not found for', city);
    return;
  }
  updateWidgetAndWeather(data);
});

searchInput.addEventListener('keypress', async (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    searchButton.click();
  }
});

window.addEventListener('DOMContentLoaded', async () => {
  // initialize interactive map (Leaflet) before fetching default city
  initLeafletMap();
  const defaultCity = 'New York';
  const data = await fetchWeatherByCity(defaultCity);
  if (data) {
    updateWidgetAndWeather(data);
  } else {
    console.warn('Failed to fetch default city weather for', defaultCity);
  }
  // Attach click-to-select functionality for the inline SVG map
  try {
    const map = getMapSvg();
    if (map && map.svg) {
      map.svg.style.cursor = 'pointer';
      map.svg.addEventListener('click', async (e) => {
        try {
          const pt = map.svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          let x, y;
          const ctm = map.svg.getScreenCTM();
          if (ctm) {
            const loc = pt.matrixTransform(ctm.inverse());
            x = loc.x; y = loc.y;
          } else {
            // fallback to bounding rect mapping
            const rect = map.svg.getBoundingClientRect();
            x = ((e.clientX - rect.left) / rect.width) * map.width;
            y = ((e.clientY - rect.top) / rect.height) * map.height;
          }
          const lon = (x / map.width) * 360 - 180;
          const lat = 90 - (y / map.height) * 180;
          const clickData = await fetchWeatherByCoords(lat, lon);
          if (clickData) {
            if (searchInput) searchInput.value = clickData.name || '';
            updateWidgetAndWeather(clickData);
            // animate marker
            const m = getMapSvg();
            if (m && m.marker) {
              m.marker.setAttribute('r', 14);
              setTimeout(() => m.marker.setAttribute('r', 8), 160);
            }
          }
        } catch (err) {
          console.error('Map click error:', err);
        }
      });
      // Support touch devices
      map.svg.addEventListener('touchstart', async (e) => {
        try {
          e.preventDefault();
          let x, y;
          const pt = map.svg.createSVGPoint();
          pt.x = e.touches[0].clientX;
          pt.y = e.touches[0].clientY;
          const ctm = map.svg.getScreenCTM();
          if (ctm) {
            const loc = pt.matrixTransform(ctm.inverse());
            x = loc.x; y = loc.y;
          } else {
            const rect = map.svg.getBoundingClientRect();
            x = ((e.touches[0].clientX - rect.left) / rect.width) * map.width;
            y = ((e.touches[0].clientY - rect.top) / rect.height) * map.height;
          }
          const lon = (x / map.width) * 360 - 180;
          const lat = 90 - (y / map.height) * 180;
          const clickData = await fetchWeatherByCoords(lat, lon);
          if (clickData) {
            if (searchInput) searchInput.value = clickData.name || '';
            updateWidgetAndWeather(clickData);
            // animate marker
            const m = getMapSvg();
            if (m && m.marker) {
              m.marker.setAttribute('r', 14);
              setTimeout(() => m.marker.setAttribute('r', 8), 160);
            }
          }
        } catch (err) {
          console.error('Map touch error:', err);
        }
      });
    }
  } catch (err) {
    console.error('Error initializing map click handler:', err);
  }
});

// Three.js cloud animation setup
const container = document.getElementById('cloud-container');

if (container) {
  const containerRect = container.getBoundingClientRect();
  const scene = new THREE.Scene();
  const cameraAspect = containerRect.width > 0 && containerRect.height > 0 ? containerRect.width / containerRect.height : 1;
  const camera = new THREE.PerspectiveCamera(60, cameraAspect, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

  renderer.setSize(containerRect.width, containerRect.height);
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  camera.position.set(0, 0.5, 4.5);

  const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
  scene.add(ambientLight);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 2.0);
  directionalLight.position.set(2, 3, 2);
  scene.add(directionalLight);
  const pointLight = new THREE.PointLight(0xaabbee, 0.8, 15);
  pointLight.position.set(-1, 1, 3);
  scene.add(pointLight);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.8;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI / 3;
  controls.maxPolarAngle = Math.PI / 1.8;
  controls.target.set(0, 0, 0);

  const cloudGroup = new THREE.Group();
  scene.add(cloudGroup);

  const cloudMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf0f8ff,
    transparent: true,
    opacity: 0.85,
    roughness: 0.6,
    metalness: 0.0,
    transmission: 0.1,
    ior: 1.3,
    specularIntensity: 0.2,
    sheen: 0.2,
    sheenColor: 0xffffff,
    sheenRoughness: 0.5,
    clearcoat: 0.05,
    clearcoatRoughness: 0.3,
  });

  function createCloudPart(radius, position) {
    const geometry = new THREE.SphereGeometry(radius, 20, 20);
    const mesh = new THREE.Mesh(geometry, cloudMaterial);
    mesh.position.copy(position);
    return mesh;
  }

  function createDetailedCloud(x, y, z, scale) {
    const singleCloudGroup = new THREE.Group();
    singleCloudGroup.position.set(x, y, z);
    singleCloudGroup.scale.set(scale, scale, scale);
    const parts = [
      { radius: 0.8, position: new THREE.Vector3(0, 0, 0) },
      { radius: 0.6, position: new THREE.Vector3(0.7, 0.2, 0.1) },
      { radius: 0.55, position: new THREE.Vector3(-0.6, 0.1, -0.2) },
      { radius: 0.7, position: new THREE.Vector3(0.1, 0.4, -0.3) },
      { radius: 0.5, position: new THREE.Vector3(0.3, -0.3, 0.2) },
      { radius: 0.6, position: new THREE.Vector3(-0.4, -0.2, 0.3) },
      { radius: 0.45, position: new THREE.Vector3(0.8, -0.1, -0.2) },
      { radius: 0.5, position: new THREE.Vector3(-0.7, 0.3, 0.3) },
    ];
    parts.forEach(part => singleCloudGroup.add(createCloudPart(part.radius, part.position)));
    singleCloudGroup.userData = {
      particleSpeed: 0.08,
      rainColor: 0x87CEFA,
      originalPosition: singleCloudGroup.position.clone(),
      bobOffset: Math.random() * Math.PI * 2,
      bobSpeed: 0.0005 + Math.random() * 0.0003,
      bobAmount: 0.15 + Math.random() * 0.1,
    };
    return singleCloudGroup;
  }

  // Create a simple sun group used for Clear weather
  function createSun() {
    const sunGroup = new THREE.Group();

    // small physical core (subtle, mostly for 3D depth)
    // scaled up 150% from original for stronger visual presence
    const coreGeom = new THREE.SphereGeometry(0.825, 32, 32);
    const coreMat = new THREE.MeshPhysicalMaterial({ color: 0xffdd66, emissive: 0xffe08a, emissiveIntensity: 2.025, roughness: 0.2, metalness: 0.0, clearcoat: 0.1, transparent: true, opacity: 0.98 });
    const core = new THREE.Mesh(coreGeom, coreMat);
    // position the sun behind the cloud layer so clouds occlude it
    core.position.set(0.0, 0.6, -1.8);
    sunGroup.add(core);

    // add a subtle point light to brighten scene when sun is visible
    // increase light intensity and range proportionally to size (150%)
    const sunLight = new THREE.PointLight(0xfff1c2, 1.65, 21);
    // keep point light near the sun but behind clouds
    sunLight.position.set(0.0, 0.6, -1.5);
    sunGroup.add(sunLight);

    // Emoji-like sun sprite: draw to canvas and use as a sprite with glow and rays
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    // center radial gradient (bright center -> warm edge -> transparent)
    const cx = size/2, cy = size/2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size/2);
    g.addColorStop(0.0, 'rgba(255, 255, 230, 1)');
    g.addColorStop(0.3, 'rgba(255, 220, 110, 1)');
    g.addColorStop(0.6, 'rgba(255, 200, 60, 0.95)');
    g.addColorStop(1.0, 'rgba(255, 200, 60, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,size,size);

    // draw subtle sun rays
    ctx.translate(cx, cy);
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i / 16) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(size * 0.18, 0);
      ctx.lineTo(size * 0.46, 0);
      ctx.lineTo(size * 0.42, 3);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 210, 80, 0.12)';
      ctx.fill();
      ctx.restore();
    }
    ctx.setTransform(1,0,0,1,0,0); // reset transform

    // small inner highlight circle
    ctx.beginPath();
    ctx.arc(cx, cy, size*0.11, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const sprite = new THREE.Sprite(spriteMat);
    // scaled sprite to 150% so it matches the enlarged core
    sprite.scale.set(5.4, 5.4, 1);
    // place sprite slightly behind the core so it's visually behind clouds
    sprite.position.set(0.0, 0.6, -1.9);
    // ensure sprite participates in depth test so clouds can occlude it
    sprite.material.depthTest = true;
    sunGroup.add(sprite);

    // soft halo that can glow through clouds (additive, depthTest=false)
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = size; haloCanvas.height = size;
    const hctx = haloCanvas.getContext('2d');
    const hg = hctx.createRadialGradient(cx, cy, 0, cx, cy, size/2);
    hg.addColorStop(0.0, 'rgba(255, 240, 180, 0.95)');
    hg.addColorStop(0.4, 'rgba(255, 210, 120, 0.6)');
    hg.addColorStop(1.0, 'rgba(255, 210, 120, 0)');
    hctx.fillStyle = hg;
    hctx.fillRect(0,0,size,size);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    haloTex.needsUpdate = true;
    const haloMat = new THREE.SpriteMaterial({ map: haloTex, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
    haloMat.depthTest = false; // allow glow to show through thin clouds
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(9.0, 9.0, 1);
    halo.position.set(0.0, 0.6, -2.0);
    sunGroup.add(halo);
    // attach halo reference for animation control
    sunGroup.userData = sunGroup.userData || {};
    sunGroup.userData.halo = halo;

    sunGroup.visible = false;
    // initial animation targets (position z and opacities)
    sunGroup.userData = sunGroup.userData || {};
    sunGroup.userData.targetZ = sunGroup.position.z;
    sunGroup.userData.targetOpacity = coreMat.opacity || 1.0;
    sunGroup.userData.targetHaloOpacity = (sunGroup.userData.halo && sunGroup.userData.halo.material) ? sunGroup.userData.halo.material.opacity : 0.6;
    return sunGroup;
  }

  cloud1 = createDetailedCloud(-0.7, 0.2, 0, 1.0);
  cloud2 = createDetailedCloud(0.7, -0.1, 0.3, 0.9);
  cloudGroup.add(cloud1, cloud2);
  // create sun object and add to scene (hidden by default)
  const sunGroup = createSun();
  scene.add(sunGroup);
  window.sunGroup = sunGroup;
    window.__testDrizzle = function(){
      try {
        [cloud1, cloud2].forEach((c, idx) => {
          if (!c) return;
          if (c.userData.drizzleGroup) c.userData.drizzleGroup.visible = true;
          console.log('Test drizzle enabled on cloud', idx, 'drops:', c.userData.drizzleGroup?.children?.length || 0);
        });
      } catch (e) { console.warn('testDrizzle failed', e); }
    };
  // raise cloud group slightly so the 3D animation sits higher in the card
  cloudGroup.position.y = -0.4;
  // position sun relative to the cloud group
  sunGroup.position.copy(cloudGroup.position);
  sunGroup.position.y -= 0.4;
  let autoRotateSpeed = 0.002;

  // ... existing code...
  function createRaindropsForCloud(cloud) {
    const rainGroup = new THREE.Group();
    rainGroup.visible = false;
    cloud.add(rainGroup);
    cloud.userData.rainGroup = rainGroup;
    const raindropMaterial = new THREE.MeshBasicMaterial({ color: 0x87CEFA, transparent: true, opacity: 0.7 });
    const localRaindrops = [];
    for (let i = 0; i < 30; i++) {
      const raindropGeom = new THREE.CylinderGeometry(0.015, 0.015, 0.25, 6);
      const raindrop = new THREE.Mesh(raindropGeom, raindropMaterial);
      raindrop.position.set((Math.random() - 0.5) * 1.8, -0.8 - Math.random() * 1.5, (Math.random() - 0.5) * 1.8);
      raindrop.userData = { speed: 0.08 + Math.random() * 0.05 };
      localRaindrops.push(raindrop);
      rainGroup.add(raindrop);
    }
    return localRaindrops;
  }

  function createSnowflakesForCloud(cloud) {
    const snowGroup = new THREE.Group();
    snowGroup.visible = false;
    cloud.add(snowGroup);
    cloud.userData.snowGroup = snowGroup;
    const snowflakeMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8 });
    const localSnowflakes = [];
    for (let i = 0; i < 40; i++) {
      const snowflakeGeom = new THREE.SphereGeometry(0.05, 8, 8);
      const snowflake = new THREE.Mesh(snowflakeGeom, snowflakeMaterial);
      snowflake.position.set((Math.random() - 0.5) * 2, -0.8 - Math.random() * 1.5, (Math.random() - 0.5) * 2);
      snowflake.userData = { speed: 0.01 + Math.random() * 0.005, rotation: Math.random() };
      localSnowflakes.push(snowflake);
      snowGroup.add(snowflake);
    }
    return localSnowflakes;
  }

  function createDrizzleForCloud(cloud) {
    // Use camera-facing sprites for a soft, lightweight drizzle effect
    const drizzleGroup = new THREE.Group();
    drizzleGroup.visible = false;
    cloud.add(drizzleGroup);
    cloud.userData.drizzleGroup = drizzleGroup;

    // prepare a small canvas texture for an elongated, soft droplet
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    // vertical gradient: transparent -> soft bluish -> white center -> soft bluish -> transparent
    const g = ctx.createLinearGradient(16, 0, 16, 96);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.12, 'rgba(210,235,255,0.3)');
    g.addColorStop(0.5, 'rgba(220,245,255,0.9)');
    g.addColorStop(0.88, 'rgba(210,235,255,0.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    // draw narrow rounded drop
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.quadraticCurveTo(16, 2, 22, 8);
    ctx.lineTo(22, 88);
    ctx.quadraticCurveTo(16, 96, 10, 88);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false });
    const localDrizzle = [];
    const count = 80; // slightly denser for drizzle
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(spriteMat);
      // small size relative to cloud; will be affected by cloud scale
      s.scale.set(0.08, 0.28, 1);
      // keep drops mostly beneath and behind the cloud so clouds occlude them
      const zx = (Math.random() - 0.5) * 1.2; // horizontal spread
      const zy = -0.8 - Math.random() * 0.6; // vertical start under cloud
      const zz = -0.6 - Math.random() * 0.6; // place behind cloud (more negative z)
      s.position.set(zx, zy, zz);
      s.material.rotation = (Math.random() - 0.5) * 0.4; // slight tilt for variety
      // ensure depth testing so clouds occlude drizzle
      s.material.depthTest = true;
      s.material.opacity = 0.75;
      // per-drop motion params: speed (vertical), sway amplitude, sway speed and phase
      s.userData = {
        speed: 0.015 + Math.random() * 0.03,
        swayAmp: 0.02 + Math.random() * 0.05,
        swaySpeed: 0.001 + Math.random() * 0.003,
        phase: Math.random() * Math.PI * 2
      };
      localDrizzle.push(s);
      drizzleGroup.add(s);
    }

    // create a small "peek sun" sprite that will appear half-hidden behind this cloud during drizzle
    try {
      const sSize = 128;
      const sCanvas = document.createElement('canvas');
      sCanvas.width = sSize; sCanvas.height = sSize;
      const sctx = sCanvas.getContext('2d');
      const scx = sSize / 2, scy = sSize / 2;
      const sg = sctx.createRadialGradient(scx, scy, 0, scx, scy, sSize / 2);
      sg.addColorStop(0, 'rgba(255,255,220,1)');
      sg.addColorStop(0.35, 'rgba(255,220,110,0.95)');
      sg.addColorStop(1, 'rgba(255,200,60,0)');
      sctx.fillStyle = sg;
      sctx.fillRect(0,0,sSize,sSize);
      // small inner highlight
      sctx.beginPath();
      sctx.arc(scx, scy, sSize * 0.12, 0, Math.PI * 2);
      sctx.fillStyle = 'rgba(255,255,255,0.9)';
      sctx.fill();

      const sTex = new THREE.CanvasTexture(sCanvas);
      sTex.needsUpdate = true;
      const sMat = new THREE.SpriteMaterial({ map: sTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      sMat.depthTest = true; // allow cloud geometry to occlude it
      const peek = new THREE.Sprite(sMat);
      // smaller than main sun, sized to peek from behind the cloud
      peek.scale.set(0.9, 0.9, 1);
      // position the peek relative to the cloud: choose side based on cloud x position so it looks natural
      const side = cloud.position && cloud.position.x >= 0 ? 0.6 : -0.6;
      peek.position.set(side, 0.5, -0.42);
      peek.visible = false;
      cloud.add(peek);
      cloud.userData.peekSun = peek;
    } catch (e) {
      console.warn('Failed to create peek sun for drizzle:', e);
    }

    return localDrizzle;
  }

  function createThunderForCloud(cloud) {
    const thunderGroup = new THREE.Group();
    thunderGroup.visible = false;
    cloud.add(thunderGroup);
    cloud.userData.thunderGroup = thunderGroup;
    const thunderMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFF00, transparent: true, opacity: 0.6 });
    const localThunder = [];
    for (let i = 0; i < 35; i++) {
      const thunderGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6);
      const thunderDrop = new THREE.Mesh(thunderGeom, thunderMaterial);
      thunderDrop.position.set((Math.random() - 0.5) * 2, -0.8 - Math.random() * 1.8, (Math.random() - 0.5) * 2);
      thunderDrop.userData = { speed: 0.15 + Math.random() * 0.1 };
      localThunder.push(thunderDrop);
      thunderGroup.add(thunderDrop);
    }
    return localThunder;
  }

  const raindrops1 = createRaindropsForCloud(cloud1);
  const raindrops2 = createRaindropsForCloud(cloud2);
  const snowflakes1 = createSnowflakesForCloud(cloud1);
  const snowflakes2 = createSnowflakesForCloud(cloud2);
  const drizzle1 = createDrizzleForCloud(cloud1);
  const drizzle2 = createDrizzleForCloud(cloud2);
  const thunder1 = createThunderForCloud(cloud1);
  const thunder2 = createThunderForCloud(cloud2);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  renderer.domElement.addEventListener('click', (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(cloudGroup.children, true);

    if (intersects.length > 0) {
      let clickedObj = intersects[0].object;
      while (clickedObj.parent && clickedObj.parent !== cloudGroup) {
        clickedObj = clickedObj.parent;
      }
      if (clickedObj.parent === cloudGroup) {
        const physicallyClickedCloud = clickedObj;

        if (physicallyClickedCloud) {
          const originalScale = physicallyClickedCloud.scale.clone();
          physicallyClickedCloud.scale.multiplyScalar(1.15);
          setTimeout(() => {
            physicallyClickedCloud.scale.copy(originalScale);
          }, 150);
        }
      }
    }
  });

  const tooltip = document.getElementById('cloud-tooltip');
  setTimeout(() => {
    if (tooltip) tooltip.classList.add('opacity-100');
    setTimeout(() => { if (tooltip) tooltip.classList.remove('opacity-100'); }, 3500);
  }, 1500);

  function animate() {
    requestAnimationFrame(animate);
    const time = Date.now();
    cloudGroup.rotation.y += autoRotateSpeed;

    [cloud1, cloud2].forEach((cloud, index) => {
      if (cloud) {
        cloud.position.y = cloud.userData.originalPosition.y + Math.sin(time * cloud.userData.bobSpeed + cloud.userData.bobOffset) * cloud.userData.bobAmount;

        // Animate raindrops
        if (cloud.userData.rainGroup && cloud.userData.rainGroup.visible) {
          const currentRaindrops = index === 0 ? raindrops1 : raindrops2;
          currentRaindrops.forEach(raindrop => {
            raindrop.position.y -= raindrop.userData.speed;
            if (raindrop.position.y < -5) {
              raindrop.position.y = -0.8;
              raindrop.position.x = (Math.random() - 0.5) * 1.8 * cloud.scale.x;
              raindrop.position.z = (Math.random() - 0.5) * 1.8 * cloud.scale.z;
            }
          });
        }

        // Animate snowflakes
        if (cloud.userData.snowGroup && cloud.userData.snowGroup.visible) {
          const currentSnowflakes = index === 0 ? snowflakes1 : snowflakes2;
          currentSnowflakes.forEach(snowflake => {
            snowflake.position.y -= snowflake.userData.speed;
            snowflake.rotation.x += 0.02;
            snowflake.rotation.z += 0.01;
            if (snowflake.position.y < -5) {
              snowflake.position.y = -0.8;
              snowflake.position.x = (Math.random() - 0.5) * 2 * cloud.scale.x;
              snowflake.position.z = (Math.random() - 0.5) * 2 * cloud.scale.z;
            }
          });
        }

        // Animate drizzle
        if (cloud.userData.drizzleGroup && cloud.userData.drizzleGroup.visible) {
          const currentDrizzle = index === 0 ? drizzle1 : drizzle2;
          currentDrizzle.forEach(drop => {
            // gentle sway and vertical fall
            const t = time * 0.001; // convert ms -> s domain
            drop.position.x += Math.sin(t * drop.userData.swaySpeed + drop.userData.phase) * drop.userData.swayAmp * 0.5;
            drop.position.y -= drop.userData.speed;
            // recycle fallen drops
            if (drop.position.y < -5) {
              drop.position.y = -0.8 - Math.random() * 0.6;
              drop.position.x = (Math.random() - 0.5) * 1.2 * cloud.scale.x;
              // recycled drops stay behind the cloud (negative z)
              drop.position.z = -(0.4 + Math.random() * 0.6) * cloud.scale.z;
            }
          });
        }

        // Animate thunder/lightning rain
        if (cloud.userData.thunderGroup && cloud.userData.thunderGroup.visible) {
          const currentThunder = index === 0 ? thunder1 : thunder2;
          currentThunder.forEach(drop => {
            drop.position.y -= drop.userData.speed;
            if (drop.position.y < -5) {
              drop.position.y = -0.8;
              drop.position.x = (Math.random() - 0.5) * 2 * cloud.scale.x;
              drop.position.z = (Math.random() - 0.5) * 2 * cloud.scale.z;
            }
          });
        }
      }
    });

    controls.update();
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    const newRect = container.getBoundingClientRect();
    if (newRect.width > 0 && newRect.height > 0) {
      camera.aspect = newRect.width / newRect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(newRect.width, newRect.height);
    }
  });

  // Keep renderer in sync with container size/transform changes. Some CSS-only
  // layout changes (e.g. left/transform/width) do not trigger window resize.
  // Use ResizeObserver where available and fall back to transitionend + window resize.
  function syncRendererSize() {
    const rect = container.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.floor(rect.width), Math.floor(rect.height));
    }
  }
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(syncRendererSize);
    ro.observe(container);
  } else {
    // Fallback: monitor CSS transform/size changes via transitionend event
    container.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'width' || e.propertyName === 'height' || e.propertyName === 'transform' || e.propertyName === 'left') syncRendererSize();
    });
  }

  // ResizeObserver: update renderer if the container's size changes
  function updateRendererSize() {
    try {
      const r = container.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const w = Math.floor(r.width);
        const h = Math.floor(r.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        // Use setPixelRatio for crisp render on HiDPI devices
        renderer.setPixelRatio(window.devicePixelRatio || 1);
        renderer.setSize(w, h);
      }
    } catch (err) {
      console.warn('updateRendererSize failed', err);
    }
  }

  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => updateRendererSize());
    ro.observe(container);
  } else {
    // Fallback: watch for style/class attribute changes and transitions
    const mo = new MutationObserver(() => updateRendererSize());
    mo.observe(container, { attributes: true, attributeFilter: ['style', 'class'] });
    container.addEventListener('transitionend', () => updateRendererSize());
  }

  // Ensure initial size is correct after CSS/layout changes
  setTimeout(updateRendererSize, 50);

  animate();

} else {
  console.error("Cloud container (id: 'cloud-container') not found! 3D cloud animation will not be initialized.");
}

// Initialize a small Three.js mini cloud in the card body
function initMiniCloud() {
  const miniEl = document.getElementById('mini-cloud');
  if (!miniEl || !window.THREE) return;
  const rect = miniEl.getBoundingClientRect();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, rect.width / rect.height, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(Math.max(1, Math.floor(rect.width)), Math.max(1, Math.floor(rect.height)));
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  miniEl.innerHTML = '';
  miniEl.appendChild(renderer.domElement);

  // camera
  camera.position.set(0, 0, 3.2);

  // simple lights
  const ambient = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambient);
  const directional = new THREE.DirectionalLight(0xffffff, 0.6);
  directional.position.set(2, 2, 2);
  scene.add(directional);

  // sun
  // scaled mini sun by 150% to match main sun sizing
  const sunGeom = new THREE.SphereGeometry(0.675, 16, 16);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffdd66 });
  const sun = new THREE.Mesh(sunGeom, sunMat);
  // place mini-sun behind its mini-cloud so it appears occluded
  sun.position.set(0.95, 0.55, -1.2);
  scene.add(sun);

  // small cloud group (3 spheres)
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.9, metalness: 0.0 });
  const parts = [
    { r: 0.65, p: [-0.1, -0.08, 0] },
    { r: 0.5, p: [0.5, -0.12, 0] },
    { r: 0.4, p: [-0.5, 0.02, 0] },
  ];
  const cloud = new THREE.Group();
  parts.forEach((pt) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(pt.r, 12, 12), cloudMat);
    m.position.set(pt.p[0], pt.p[1], pt.p[2]);
    cloud.add(m);
  });
  cloud.position.set(-0.25, 0, 0);
  scene.add(cloud);

  // subtle bob/rotation in animation
  let t0 = performance.now();
  function animateMini() {
    const t = performance.now();
    const dt = (t - t0);
    t0 = t;
    cloud.rotation.y += 0.002 * (dt / 16);
    cloud.position.y = Math.sin(t * 0.002) * 0.02;
    sun.rotation.y += 0.001 * (dt / 16);
    renderer.render(scene, camera);
    requestAnimationFrame(animateMini);
  }
  requestAnimationFrame(animateMini);

  // Resize handling
  function onResizeMini() {
    const r = miniEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.floor(r.width), Math.floor(r.height));
    }
  }
  window.addEventListener('resize', onResizeMini);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(onResizeMini);
    ro.observe(miniEl);
  }
}
// initialize mini cloud when DOM is ready + when weather icon or card loads
document.addEventListener('DOMContentLoaded', initMiniCloud);
window.requestAnimationFrame(() => initMiniCloud());

// Fetch weather by latitude/longitude coordinates (via backend proxy)
async function fetchWeatherByCoords(lat, lon) {
  try {
    const response = await fetch(`/api/weather/coords?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
    if (!response.ok) {
      const body = await response.json().catch(()=>({}));
      throw new Error(body.error || 'Location not found');
    }
    const data = await response.json();
    return data;
  } catch (err) {
    alert(err.message || 'Location not found. Try clicking a different area on the map.');
    console.error(err);
    return null;
  }
}

/* ------------------ Additional UI rendering & controls ------------------ */

function cToF(c){ return Math.round((c * 9/5) + 32); }
function fToC(f){ return Math.round((f - 32) * 5/9); }

function renderHourlyForecast(data){
  if (!hourlyContainer || !data) return;
  const baseTemp = Math.round(data.main?.temp || 20);
  const iconMap = { Clear:'☀️', Clouds:'☁️', Rain:'🌧️', Drizzle:'🌦️', Snow:'❄️', Mist:'🌫️', Thunderstorm:'⛈️' };
  const now = Date.now();
  const items = [];
  // Show 2-hour interval entries (12 items) starting from today's 00:00
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  for (let i = 0; i < 24; i += 2) {
    const date = new Date(startOfDay.getTime() + i * 3600 * 1000);
    const hour = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const temp = baseTemp + Math.round(Math.sin(i / 3) * 3 + (Math.random() * 2 - 1));
    const w = i % 6 === 0 ? 'Rain' : (i % 5 === 0 ? 'Clouds' : 'Clear');
    items.push({ hour, temp, icon: iconMap[w] || '⛅' });
  }

  // If the carousel wrapper has data-summary attribute (e.g., show only 4 summary points), reduce items accordingly
  const carouselEl = document.getElementById('hourly-carousel');
  const summaryAttr = carouselEl?.dataset?.summary ? parseInt(carouselEl.dataset.summary) : null;
  const renderItems = (summaryAttr && Number.isFinite(summaryAttr) && summaryAttr > 0 && summaryAttr < items.length)
    ? (() => {
      const n = summaryAttr;
      const step = Math.floor(items.length / n) || 1;
      const out = [];
      for(let i=0;i<n;i++){ out.push(items[i*step]); }
      return out;
    })()
    : items;

  // Render the track (carousel). By default there are 24 entries (next 24 hours) unless summaryAttr restricts it.
  hourlyContainer.innerHTML = renderItems.map(it=>`
    <div class="hour-chip">
      <div class="time">${it.hour}</div>
      <div class="icon">${it.icon}</div>
      <div class="temp">${it.temp}°C</div>
    </div>
  `).join('');

  // Use grid layout for the hourly forecast (4x6). Clear any carousel transforms
  if (hourlyContainer) {
    hourlyContainer.style.transform = 'none';
    hourlyContainer.style.transition = 'none';
    // let CSS grid handle layout; ensure the container displays as grid
    hourlyContainer.style.display = '';
  }
}

// Carousel helpers
let hourlyCarouselState = { index: 0, visibleCount: 4, step: 1, itemsCount: 0, itemWidth: 0, gap: 8, intervalId: null };
function initHourlyCarousel(options = {}){
  const prevBtn = document.getElementById('hourly-prev');
  const nextBtn = document.getElementById('hourly-next');
  const wrapper = document.querySelector('.hourly-strip-wrapper');
  if (!hourlyContainer || !wrapper) return;
  hourlyCarouselState.visibleCount = options.visibleCount || 4;
  hourlyCarouselState.step = options.step || 1;
  hourlyCarouselState.itemsCount = hourlyContainer.children.length || 0;
  hourlyCarouselState.index = 0;
  const computedStyle = getComputedStyle(hourlyContainer);
  const gapPx = parseFloat(computedStyle.gap) || 8;
  hourlyCarouselState.gap = gapPx;

  function measure() {
    const first = hourlyContainer.children[0];
    if (!first) return 0;
    const w = first.getBoundingClientRect().width;
    hourlyCarouselState.itemWidth = w;
    // compute component visible count dynamically based on available wrapper width
    const wrapperWidth = wrapper.getBoundingClientRect().width;
    const approxVisible = Math.floor(wrapperWidth / (hourlyCarouselState.itemWidth + hourlyCarouselState.gap));
    // bound between 1 and options.visibleCount (default 4)
    hourlyCarouselState.visibleCount = Math.max(1, Math.min(options.visibleCount || 4, approxVisible));
    return w;
  }

  function updateButtons(){
    const maxIndex = Math.max(0, hourlyCarouselState.itemsCount - hourlyCarouselState.visibleCount);
    if (prevBtn) prevBtn.disabled = hourlyCarouselState.index <= 0;
    if (nextBtn) nextBtn.disabled = hourlyCarouselState.index >= maxIndex;
  }

  function slideToIndex(idx){
    const maxIndex = Math.max(0, hourlyCarouselState.itemsCount - hourlyCarouselState.visibleCount);
    hourlyCarouselState.index = Math.max(0, Math.min(maxIndex, idx));
    const px = hourlyCarouselState.index * (hourlyCarouselState.itemWidth + hourlyCarouselState.gap);
    hourlyContainer.style.transform = `translateX(-${px}px)`;
    updateButtons();
  }

  function onNext(){ slideToIndex(hourlyCarouselState.index + hourlyCarouselState.step); }
  function onPrev(){ slideToIndex(hourlyCarouselState.index - hourlyCarouselState.step); }

  if (prevBtn){ prevBtn.removeEventListener('click', onPrev); prevBtn.addEventListener('click', onPrev); }
  if (nextBtn){ nextBtn.removeEventListener('click', onNext); nextBtn.addEventListener('click', onNext); }

  // Re-measure on resize and set initial
  function onResize(){ measure(); slideToIndex(hourlyCarouselState.index); }
  window.removeEventListener('resize', onResize);
  window.addEventListener('resize', onResize);
  measure();
  slideToIndex(0);

  // clear existing interval
  if (hourlyCarouselState.intervalId) { clearInterval(hourlyCarouselState.intervalId); hourlyCarouselState.intervalId=null; }
  if (options.autoplayMs){
    hourlyCarouselState.intervalId = setInterval(()=>{
      const maxIndex = Math.max(0, hourlyCarouselState.itemsCount - hourlyCarouselState.visibleCount);
      if (hourlyCarouselState.index >= maxIndex) slideToIndex(0); else onNext();
    }, options.autoplayMs);
  }

  // update disabled state and ensure style
  hourlyContainer.style.transition = 'transform 300ms ease';
  hourlyContainer.style.willChange = 'transform';
  updateButtons();
}

function generate7DayForecast(data){
  if (!sevenDayContainer || !data) return;
  const iconMap = { Clear:'☀️', Clouds:'☁️', Rain:'🌧️', Drizzle:'🌦️', Snow:'❄️', Mist:'🌫️', Thunderstorm:'⛈️' };
  const base = Math.round(data.main?.temp || 23);
  const days = [];
  for(let i=1;i<=7;i++){
    const d = new Date(); d.setDate(d.getDate()+i);
    const name = d.toLocaleDateString(undefined,{weekday:'short'});
    const max = base + Math.round(Math.random()*5);
    const min = base - Math.round(Math.random()*4);
    const rain = Math.round(Math.random()*80);
    const weather = (i%3===0)?'Rain':(i%2===0?'Clouds':'Clear');
    days.push({name, max, min, rain, icon: iconMap[weather]||'⛅'});
  }
  sevenDayContainer.innerHTML = days.map(d=>`
    <div class="seven-card">
      <div class="day-name">${d.name}</div>
      <div class="forecast-icon">${d.icon}</div>
      <div class="high-temp">${d.max}°C</div>
      <div class="low-temp">${d.min}°C</div>
      <div class="rain-bar"><i style="width:${d.rain}%"></i></div>
    </div>
  `).join('');
}

function populateFavouritesAndAlerts(){
  const getToken = () => localStorage.getItem('token');

  async function fetchRemoteFavs(){
    try {
      const token = getToken();
      const headers = token ? { 'Authorization': 'Bearer ' + token } : {};
      const r = await fetch('/api/favourites', { headers });
      if (!r.ok) {
        // If unauthorized, return null so UI falls back to local favourites
        if (r.status === 401) return null;
        throw new Error('fetch failed');
      }
      const rows = await r.json();
      // rows: [{id, user_id, city, created_at}]
      return rows.map(r => ({ id: r.id, city: r.city }));
    } catch (e) { return null; }
  }

  // Local fallback storage for unauthenticated users
  function getFavsLocal(){ try{ return JSON.parse(localStorage.getItem('favs')||'[]') }catch(e){return[]} }
  function saveFavsLocal(arr){ localStorage.setItem('favs', JSON.stringify(arr)); }

  async function renderFavs(){
    let favs = await fetchRemoteFavs();
    let isRemote = true;
    if (!favs) { favs = getFavsLocal().map(c => ({ id: null, city: c })); isRemote = false; }
    if (!favouritesList) return;
    favouritesList.innerHTML = favs.map(f=>`<button class="fav" data-city="${f.city}" data-id="${f.id || ''}"><span class="label">${f.city}</span><span class="remove" title="Remove">×</span></button>`).join('');
    favouritesList.querySelectorAll('.fav').forEach(btn=>{
      const city = btn.dataset.city;
      const id = btn.dataset.id;
      btn.addEventListener('click', async (e)=>{
        if (e.target.classList.contains('remove')) { if (isRemote && id) await removeFavRemote(id); else removeFavLocal(city); if(window.__updateAddFavButton) window.__updateAddFavButton(); return; }
        const data = await fetchWeatherByCity(city);
        if (data) updateWidgetAndWeather(data);
      });
    });
    if(window.__updateAddFavButton) window.__updateAddFavButton();
  }

  async function addFavRemote(city){ try { const r = await fetch('/api/favourites', { method: 'POST', headers: { 'Content-Type':'application/json', 'Authorization': 'Bearer ' + getToken() }, body: JSON.stringify({ city }) }); if (!r.ok) throw new Error('failed'); await renderFavs(); } catch (e) { alert('Add favourite failed. Sign in first.'); } }
  function addFavLocal(city){ if(!city) return; const favs = getFavsLocal(); if (favs.includes(city)) return; favs.push(city); saveFavsLocal(favs); renderFavs(); }

  async function removeFavRemote(id){ try { const r = await fetch('/api/favourites/' + id, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + getToken() } }); if (!r.ok) throw new Error('failed'); await renderFavs(); } catch (e) { alert('Remove failed'); } }
  function removeFavLocal(city){ if(!city) return; let favs = getFavsLocal(); favs = favs.filter(f=>f!==city); saveFavsLocal(favs); renderFavs(); }

  // wrapper functions used elsewhere
  async function addFav(city){ if (!city) return; if (getToken()) await addFavRemote(city); else addFavLocal(city); }
  async function removeFav(city){ if (getToken()) { /* removal by id is used in render */ removeFavLocal(city); } else removeFavLocal(city); }
  async function getFavIds(){ // returns array of city strings for UI convenience
    const favs = await fetchRemoteFavs(); if (!favs) return getFavsLocal(); return favs.map(f=>f.city);
  }

  // expose handlers for other parts of the script
  window.__favs = { getFavsLocal, saveFavsLocal, renderFavs, addFav, removeFav, getFavIds };
  // initial render
  renderFavs();

  // Alerts: fetch & notify only for logged-in users; otherwise show message
  if (!alertsList) return;
  const shownAlertIds = new Set();
  let pollIntervalId = null;

  async function fetchAndRenderAlerts() {
    const token = getToken();
    if (!token) {
      alertsList.innerHTML = '<li>Please log in to view alerts</li>';
      if (pollIntervalId) { clearInterval(pollIntervalId); pollIntervalId = null; }
      return;
    }
    try {
      const res = await fetch('/api/alerts', { headers: { 'Authorization': 'Bearer ' + token } });
      if (!res.ok) {
        alertsList.innerHTML = '<li>No alerts available</li>';
        return;
      }
      const alerts = await res.json();
      if (!Array.isArray(alerts) || alerts.length === 0) {
        alertsList.innerHTML = '<li>No alerts available</li>';
        return;
      }
      // render alerts list
      alertsList.innerHTML = alerts.map(a => `<li data-id="${a.id || ''}">${a.title ? `<strong>${a.title}</strong> ` : ''}${a.message || ''}</li>`).join('');

      // request permission if not yet decided
      if ("Notification" in window && Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch(e) {}
      }

      // show notifications for alerts not yet shown
      if ("Notification" in window && Notification.permission === "granted") {
        alerts.forEach(a => {
          const id = a.id || (a.title + '|' + a.message);
          if (!shownAlertIds.has(id)) {
            try {
              new Notification(a.title || 'Alert', { body: a.message || '', tag: id });
            } catch (e) { /* ignore notification errors */ }
            shownAlertIds.add(id);
          }
        });
      }
    } catch (e) {
      console.error('Failed to load alerts:', e);
      alertsList.innerHTML = '<li>Failed to load alerts</li>';
    }
  }

  // initial load and polling for new alerts every 60s
  fetchAndRenderAlerts();
  if (!pollIntervalId) pollIntervalId = setInterval(fetchAndRenderAlerts, 60 * 1000);
}

// Unit toggle
function convertAllToF(){
  const tempEl = document.getElementById('temperature');
  const feelsEl = document.getElementById('feelsLike');
  if(tempEl){ const c = parseInt(tempEl.textContent)||0; tempEl.textContent = `${cToF(c)}°F`; }
  if(feelsEl){ const c = parseInt(feelsEl.textContent)||0; feelsEl.textContent = `${cToF(c)}°F`; }
  // hourly
  if (hourlyContainer) {

    hourlyContainer.querySelectorAll('.hour-chip .temp').forEach(el=>{
      const t = parseInt(el.textContent)||0; el.textContent = `${cToF(t)}°F`; });
  }
  // seven day
  if (sevenDayContainer) {
    sevenDayContainer.querySelectorAll('.high-temp').forEach(el=>{ const t=parseInt(el.textContent)||0; el.textContent=`${cToF(t)}°F`; });
    sevenDayContainer.querySelectorAll('.low-temp').forEach(el=>{ const t=parseInt(el.textContent)||0; el.textContent=`${cToF(t)}°F`; });
  }
}
function convertAllToC(){
  const tempEl = document.getElementById('temperature');
  const feelsEl = document.getElementById('feelsLike');
  if(tempEl){ const f = parseInt(tempEl.textContent)||0; tempEl.textContent = `${fToC(f)}°C`; }
  if(feelsEl){ const f = parseInt(feelsEl.textContent)||0; feelsEl.textContent = `${fToC(f)}°C`; }
  if (hourlyContainer) {
    hourlyContainer.querySelectorAll('.hour-chip .temp').forEach(el=>{ const t=parseInt(el.textContent)||0; el.textContent = `${fToC(t)}°C`; });
  }
  if (sevenDayContainer) {
    sevenDayContainer.querySelectorAll('.high-temp').forEach(el=>{ const t=parseInt(el.textContent)||0; el.textContent=`${fToC(t)}°C`; });
    sevenDayContainer.querySelectorAll('.low-temp').forEach(el=>{ const t=parseInt(el.textContent)||0; el.textContent=`${fToC(t)}°C`; });
  }
}

// Layer buttons
document.addEventListener('click', (e)=>{
  if (e.target.matches('.layer-btn')){
    document.querySelectorAll('.layer-btn').forEach(b=>b.classList.remove('active'));
    e.target.classList.add('active');
    // Simple visual change - real layer switching requires map tiles/tileserver
  }
});

// Unit toggle handlers
if(unitC && unitF){
  unitC.addEventListener('click', ()=>{ unitC.classList.add('active'); unitF.classList.remove('active'); convertAllToC(); });
  unitF.addEventListener('click', ()=>{ unitF.classList.add('active'); unitC.classList.remove('active'); convertAllToF(); });
}

// Wire search from navbar
if (searchButton && searchInput){
  searchButton.addEventListener('click', async ()=>{
    const city = searchInput.value.trim(); if(!city) return; const d = await fetchWeatherByCity(city); if(d) updateWidgetAndWeather(d);
  });
  searchInput.addEventListener('keypress', async (e)=>{ if(e.key==='Enter'){ e.preventDefault(); searchButton.click(); } });
}

window.addEventListener('DOMContentLoaded', ()=>{
  populateFavouritesAndAlerts();
  // Wire up Add to favourites button
  const addFavBtn = document.getElementById('add-fav');
  function getCurrentCityName(){
    if (!locationEl) return null;
    const text = locationEl.textContent || '';
    const parts = text.split(',');
    return parts[0]?.trim() || null;
  }
  async function updateAddFavButton(){
    const city = getCurrentCityName();
    if(!addFavBtn) return;
    try {
      const favs = (window.__favs && window.__favs.getFavIds) ? await window.__favs.getFavIds() : [];
      if(city && favs.includes(city)) { addFavBtn.classList.add('active'); addFavBtn.textContent = 'Added'; }
      else { addFavBtn.classList.remove('active'); addFavBtn.textContent = '+ Add'; }
    } catch (e) { addFavBtn.classList.remove('active'); addFavBtn.textContent = '+ Add'; }
  }
  if(addFavBtn){
    addFavBtn.addEventListener('click', ()=>{
      const city = getCurrentCityName(); if(!city) return; if(window.__favs && window.__favs.addFav) window.__favs.addFav(city);
      updateAddFavButton();
    });
  }
  // expose update function so other code (remove/add handlers) can refresh button
  window.__updateAddFavButton = updateAddFavButton;
  // update its state initially
  setTimeout(()=>{ try{ updateAddFavButton(); }catch(e){} }, 100);
});

// Ensure logout clears token and user
document.addEventListener('DOMContentLoaded', ()=>{
  const profileLogout = document.getElementById('profileLogout');
  const navLogoutBtn = document.getElementById('navLogoutBtn');

  // removed inline handler that showed an alert; use centralized logout() below

  // Show nav logout when token present
  const token = localStorage.getItem('token');
  const profileBtn = document.getElementById('profileBtn');

  // Clicking the profile button should open the login/profile panel when signed in, otherwise go to login page
  function updateProfileUI(user){
    const navLogoutBtn = document.getElementById('navLogoutBtn');
    const profileEmail = document.getElementById('profileEmail');
    const panel = document.getElementById('profilePanel');
    if (user && user.email) {
      if (navLogoutBtn) navLogoutBtn.style.display = 'inline-block';
      if (profileEmail) profileEmail.textContent = (user.email.split('@')[0]) + ' — ' + user.email;
    } else {
      if (navLogoutBtn) navLogoutBtn.style.display = 'none';
      if (profileEmail) profileEmail.textContent = '';
      if (panel) panel.style.display = 'none';
    }
  }

  async function logout(){
    try {
      const token = localStorage.getItem('token');
      if (token) {
        try { await fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token } }); } catch(e) {}
      }
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      updateProfileUI(null);
      // silently refresh the page so UI reflects logged-out state (no alert)
      window.location.reload();
    } catch (e) { console.warn('Logout failed', e); }
  }

  if (profileBtn) {
    profileBtn.addEventListener('click', (e) => {
      try {
        const t = localStorage.getItem('token');
        if (t) {
          const panel = document.getElementById('profilePanel');
          if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        } else {
          window.location.href = 'login.html';
        }
      } catch (err) {
        console.warn('Error handling profile button click', err);
        window.location.href = 'login.html';
      }
    });
  }

  if (navLogoutBtn) navLogoutBtn.addEventListener('click', logout);
  const profileLogoutBtn = document.getElementById('profileLogout');
  if (profileLogoutBtn) profileLogoutBtn.addEventListener('click', logout);

  try {
    const saved = JSON.parse(localStorage.getItem('user') || 'null');
    updateProfileUI(saved);
    if (saved && saved.email && profileBtn) profileBtn.textContent = saved.email.split('@')[0];
  } catch(e){}
});
