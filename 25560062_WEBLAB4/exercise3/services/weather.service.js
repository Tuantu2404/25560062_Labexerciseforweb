const axios = require('axios');

// 1. In-memory cache với Map và TTL (5 phút = 5 * 60 * 1000 ms)
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; 

async function getCoordinatesForCity(city) {
  const response = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
    params: { name: city, count: 1 },
    timeout: 5000
  });
  const result = response.data.results && response.data.results[0];
  if (!result) {
    const err = new Error(`City "${city}" was not found`);
    err.status = 404;
    throw err;
  }
  return { latitude: result.latitude, longitude: result.longitude, resolvedName: result.name };
}

// Hàm hỗ trợ gọi API Open-Meteo có kèm theo: Đo thời gian (3) và Retry 1 lần nếu lỗi mạng/timeout (4)
async function fetchWeatherWithRetry(latitude, longitude) {
  const maxRetries = 1;
  let attempt = 0;

  while (attempt <= maxRetries) {
    const startTime = Date.now(); // Bắt đầu bấm giờ
    try {
      const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
        params: { latitude, longitude, current_weather: true },
        timeout: 5000 // (Mẹo test 504: Bạn có thể đổi thử thành 1 ms để ép timeout)
      });

      const duration = Date.now() - startTime;
      console.log(`[Performance] External API call took ${duration}ms`); // (3) Log thời gian thực thi

      return response.data.current_weather;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[Attempt ${attempt + 1}] Failed after ${duration}ms:`, error.message);

      // (2) Bắt lỗi Timeout rõ ràng (ECONNABORTED) -> Gắn status 504 để trả về Gateway Timeout
      if (error.code === 'ECONNABORTED') {
        const timeoutErr = new Error('Gateway Timeout: External weather service took too long to respond.');
        timeoutErr.status = 504;
        throw timeoutErr;
      }

      // Nếu đã hết số lần thử lại (retry) thì ném lỗi ra ngoài
      if (attempt >= maxRetries) {
        throw error;
      }

      attempt++;
      console.log(`Retrying external API call... (Attempt ${attempt + 1})`);
    }
  }
}

async function getCurrentWeather(city) {
  const cacheKey = city.toLowerCase().trim();
  const now = Date.now();

  // (1) Kiểm tra Cache xem còn hạn (TTL) không
  if (cache.has(cacheKey)) {
    const cachedData = cache.get(cacheKey);
    if (now < cachedData.expiry) {
      console.log(`[Cache HIT] Returning cached data for city: ${city}`);
      return cachedData.data;
    } else {
      cache.delete(cacheKey); // Hết hạn thì xóa cache cũ
    }
  }

  console.log(`[Cache MISS] Fetching fresh data for city: ${city}`);

  // Lấy tọa độ trước
  const { latitude, longitude, resolvedName } = await getCoordinatesForCity(city);

  // Gọi API lấy thời tiết (có retry và đo thời gian)
  const current = await fetchWeatherWithRetry(latitude, longitude);

  const weatherResult = {
    city: resolvedName,
    temperatureC: current.temperature,
    windSpeedKmh: current.windspeed,
    observedAt: current.time
  };

  // Lưu vào cache với thời gian sống (TTL) là 5 phút
  cache.set(cacheKey, {
    data: weatherResult,
    expiry: now + CACHE_TTL
  });

  return weatherResult;
}

module.exports = { getCurrentWeather };