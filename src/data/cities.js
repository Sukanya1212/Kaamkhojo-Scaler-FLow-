/**
 * Supported UP Expansion Cities for KaamKhojo
 * Phase 1 Launch Hub: Kanpur
 * Expansion Hubs: Lucknow, Agra, Prayagraj, Varanasi
 */
export const SUPPORTED_CITIES = [
  {
    name: 'Kanpur',
    labelHi: 'कानपुर',
    state: 'UP',
    lat: 26.4499,
    lng: 80.3319,
    localities: ['Kalyanpur', 'Swaroop Nagar', 'Kakadeo', 'Barra', 'Civil Lines', 'Govind Nagar'],
    activeWorkers: 420
  },
  {
    name: 'Lucknow',
    labelHi: 'लखनऊ',
    state: 'UP',
    lat: 26.8467,
    lng: 80.9462,
    localities: ['Gomti Nagar', 'Alambagh', 'Hazratganj', 'Indira Nagar', 'Charbagh', 'Chowk'],
    activeWorkers: 580
  },
  {
    name: 'Agra',
    labelHi: 'आगरा',
    state: 'UP',
    lat: 27.1767,
    lng: 78.0081,
    localities: ['Tajganj', 'Sikandra', 'Dayalbagh', 'Kamla Nagar', 'Sanjay Place'],
    activeWorkers: 310
  },
  {
    name: 'Prayagraj',
    labelHi: 'प्रयागराज',
    state: 'UP',
    lat: 25.4358,
    lng: 81.8463,
    localities: ['Civil Lines', 'Naini', 'Jhunsi', 'Katra', 'George Town', 'Phaphamau'],
    activeWorkers: 290
  },
  {
    name: 'Varanasi',
    labelHi: 'वाराणसी',
    state: 'UP',
    lat: 25.3176,
    lng: 82.9739,
    localities: ['Lanka', 'Sigra', 'Bhelupur', 'Shivpur', 'Sarnath', 'Godowlia'],
    activeWorkers: 350
  }
];

export const getCityMeta = (cityName) => {
  if (!cityName) return SUPPORTED_CITIES[0];
  const clean = cityName.toLowerCase();
  return (
    SUPPORTED_CITIES.find(
      (c) =>
        c.name.toLowerCase() === clean ||
        c.labelHi === cityName ||
        clean.includes(c.name.toLowerCase())
    ) || SUPPORTED_CITIES[0]
  );
};

/**
 * Maps GPS coordinates to the nearest supported UP launch city.
 */
export const findNearestSupportedCity = (lat, lng) => {
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return SUPPORTED_CITIES[0].name;
  }

  let nearest = SUPPORTED_CITIES[0];
  let minDistSq = Infinity;

  for (const city of SUPPORTED_CITIES) {
    const dLat = city.lat - lat;
    const dLng = city.lng - lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDistSq) {
      minDistSq = distSq;
      nearest = city;
    }
  }

  return nearest.name;
};
