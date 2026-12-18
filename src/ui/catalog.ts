import type { LandmarkFeature } from '@/data/types';

export interface SearchPlace extends LandmarkFeature {
  aliases: string[];
}

export interface AmenityPlace {
  id: string;
  nameEn: string;
  nameKn: string;
  lat: number;
  lon: number;
  category: 'metro' | 'hospital' | 'park' | 'education';
}

export interface Neighbourhood {
  id: string;
  name: string;
  lat: number;
  lon: number;
  alt: number;
  bbox: [number, number, number, number];
}

/** Curated EN + KN places for search when tile landmarks lack Kannada. */
export const CURATED_PLACES: SearchPlace[] = [
  p('vidhana-soudha', 'Vidhana Soudha', 'ವಿಧಾನ ಸೌಧ', 12.9796, 77.5907, 'civic', ['vidhan soudha', 'legislature']),
  p('cubbon', 'Cubbon Park', 'ಕಬ್ಬನ್ ಪಾರ್ಕ್', 12.97499, 77.59328, 'park', ['cubbon']),
  p('lalbagh', 'Lalbagh Botanical Garden', 'ಲಾಲ್‌ಬಾಗ್', 12.9507, 77.5848, 'park', ['lal bagh']),
  p('palace', 'Bangalore Palace', 'ಬೆಂಗಳೂರು ಅರಮನೆ', 12.9987, 77.592, 'heritage', ['bengaluru palace']),
  p('ulsoor', 'Ulsoor Lake', 'ಹಲಸೂರು ಕೆರೆ', 12.9822, 77.619, 'lake', ['halasuru', 'ulsoor']),
  p('sankey', 'Sankey Tank', 'ಸ್ಯಾಂಕಿ ಕೆರೆ', 13.0098, 77.5736, 'lake', ['sankey']),
  p('bellandur', 'Bellandur Lake', 'ಬೆಳ್ಳಂದೂರು ಕೆರೆ', 12.9355, 77.6673, 'lake', ['bellandur']),
  p('mg-road', 'MG Road', 'ಎಂ.ಜಿ. ರಸ್ತೆ', 12.9752, 77.6063, 'street', ['mahatma gandhi road']),
  p('ub-city', 'UB City', 'ಯುಬಿ ಸಿಟಿ', 12.9717, 77.5963, 'landmark', ['ubcity']),
  p('freedom-park', 'Freedom Park', 'ಫ್ರೀಡಂ ಪಾರ್ಕ್', 12.97729, 77.58194, 'park', []),
  p('majestic', 'Majestic / Kempegowda', 'ಮೆಜೆಸ್ಟಿಕ್', 12.9767, 77.5713, 'transit', ['kempegowda', 'ksr']),
  p('tipu', "Tipu Sultan's Summer Palace", 'ಟಿಪ್ಪು ಬೇಸಿಗೆ ಅರಮನೆ', 12.9594, 77.5736, 'heritage', ['tipu']),
  p('fort', 'Bangalore Fort', 'ಬೆಂಗಳೂರು ಕೋಟೆ', 12.9629, 77.576, 'heritage', ['bengaluru fort']),
  p('iskcon', 'ISKCON Temple', 'ಇಸ್ಕಾನ್ ದೇವಾಲಯ', 13.0098, 77.5511, 'worship', ['iskcon']),
  p('bull-temple', 'Bull Temple', 'ಡೋಡ್ಡ ಬಸವನ ಗುಡಿ', 12.9416, 77.568, 'worship', ['basavanagudi']),
  p('kr-market', 'KR Market', 'ಕೆ.ಆರ್. ಮಾರುಕಟ್ಟೆ', 12.9654, 77.5762, 'market', ['city market']),
  p('town-hall', 'Sir Puttanna Chetty Town Hall', 'ಟೌನ್ ಹಾಲ್', 12.96378, 77.58573, 'civic', ['town hall']),
  p('high-court', 'Karnataka High Court', 'ಉಚ್ಚ ನ್ಯಾಯಾಲಯ', 12.977, 77.5925, 'civic', ['high court']),
  p('iisc', 'Indian Institute of Science', 'ಭಾರತೀಯ ವಿಜ್ಞಾನ ಸಂಸ್ಥೆ', 13.021, 77.567, 'education', ['iisc']),
  p('manyata', 'Manyata Tech Park', 'ಮನ್ಯತ ಟೆಕ್ ಪಾರ್ಕ್', 13.048, 77.62, 'tech', ['manyata']),
  p('whitefield', 'Whitefield', 'ವೈಟ್‌ಫೀಲ್ಡ್', 12.9698, 77.7499, 'neighbourhood', ['whitefield']),
  p('electronic-city', 'Electronic City', 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ', 12.845, 77.663, 'neighbourhood', ['ecity']),
  p('indiranagar', 'Indiranagar', 'ಇಂದಿರಾನಗರ', 12.9784, 77.6408, 'neighbourhood', []),
  p('koramangala', 'Koramangala', 'ಕೋರಮಂಗಲ', 12.9352, 77.6245, 'neighbourhood', []),
  p('jayanagar', 'Jayanagar', 'ಜಯನಗರ', 12.925, 77.5938, 'neighbourhood', []),
  p('hebbal', 'Hebbal', 'ಹೆಬ್ಬಾಳ', 13.0358, 77.597, 'neighbourhood', []),
  p('airport', 'Kempegowda International Airport', 'ಕೆಂಪೇಗೌಡ ಅಂತಾರಾಷ್ಟ್ರೀಯ ವಿಮಾನ ನಿಲ್ದಾಣ', 13.1986, 77.7066, 'transit', ['kia', 'airport']),
  p('cubbon-metro', 'Cubbon Park Metro', 'ಕಬ್ಬನ್ ಪಾರ್ಕ್ ಮೆಟ್ರೋ', 12.981, 77.597, 'metro', []),
  p('church-street', 'Church Street', 'ಚರ್ಚ್ ರಸ್ತೆ', 12.975, 77.605, 'street', []),
  p('brigade', 'Brigade Road', 'ಬ್ರಿಗೇಡ್ ರಸ್ತೆ', 12.972, 77.607, 'street', []),
];

export const METRO_STATIONS: AmenityPlace[] = [
  a('metro-majestic', 'Nadaprabhu Kempegowda (Majestic)', 'ಮೆಜೆಸ್ಟಿಕ್ ಮೆಟ್ರೋ', 12.9756, 77.5728, 'metro'),
  a('metro-cubbon', 'Cubbon Park', 'ಕಬ್ಬನ್ ಪಾರ್ಕ್', 12.981, 77.597, 'metro'),
  a('metro-vidhana', 'Vidhana Soudha', 'ವಿಧಾನ ಸೌಧ', 12.9797, 77.5928, 'metro'),
  a('metro-mg', 'MG Road', 'ಎಂ.ಜಿ. ರಸ್ತೆ', 12.9755, 77.6068, 'metro'),
  a('metro-trinity', 'Trinity', 'ಟ್ರಿನಿಟಿ', 12.973, 77.617, 'metro'),
  a('metro-halasuru', 'Halasuru', 'ಹಲಸೂರು', 12.976, 77.6265, 'metro'),
  a('metro-indiranagar', 'Indiranagar', 'ಇಂದಿರಾನಗರ', 12.9783, 77.6387, 'metro'),
  a('metro-baiyappanahalli', 'Baiyappanahalli', 'ಬೈಯಪ್ಪನಹಳ್ಳಿ', 12.9906, 77.6525, 'metro'),
  a('metro-city-rly', 'Krantivira Sangolli Rayanna', 'ಕ್ರಾಂತಿವೀರ ಸಂಗೊಳ್ಳಿ ರಾಯಣ್ಣ', 12.9758, 77.566, 'metro'),
  a('metro-chickpete', 'Chickpete', 'ಚಿಕ್ಕಪೇಟೆ', 12.9674, 77.5745, 'metro'),
  a('metro-kr', 'KR Market', 'ಕೆ.ಆರ್. ಮಾರುಕಟ್ಟೆ', 12.961, 77.574, 'metro'),
  a('metro-lalbagh', 'Lalbagh', 'ಲಾಲ್‌ಬಾಗ್', 12.946, 77.58, 'metro'),
  a('metro-jayanagar', 'Jayanagar', 'ಜಯನಗರ', 12.9295, 77.5802, 'metro'),
  a('metro-rv', 'RV Road', 'ಆರ್.ವಿ. ರಸ್ತೆ', 12.9216, 77.5802, 'metro'),
  a('metro-yeshwanthpur', 'Yeshwanthpur', 'ಯಶವಂತಪುರ', 13.023, 77.55, 'metro'),
  a('metro-peenya', 'Peenya', 'ಪೀಣ್ಯ', 13.036, 77.525, 'metro'),
  a('metro-silk', 'Central Silk Board', 'ಸಿಲ್ಕ್ ಬೋರ್ಡ್', 12.917, 77.6228, 'metro'),
  a('metro-ecity', 'Electronic City', 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ', 12.8458, 77.671, 'metro'),
];

export const HOSPITALS: AmenityPlace[] = [
  a('hosp-nimhans', 'NIMHANS', 'ನಿಮ್ಹಾನ್ಸ್', 12.943, 77.596, 'hospital'),
  a('hosp-victoria', 'Victoria Hospital', 'ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ', 12.963, 77.573, 'hospital'),
  a('hosp-bowring', 'Bowring and Lady Curzon Hospital', 'ಬೌರಿಂಗ್ ಆಸ್ಪತ್ರೆ', 12.982, 77.604, 'hospital'),
  a('hosp-stjohns', "St. John's Medical College Hospital", 'ಸೇಂಟ್ ಜಾನ್ಸ್ ಆಸ್ಪತ್ರೆ', 12.934, 77.62, 'hospital'),
  a('hosp-manipal', 'Manipal Hospital Old Airport Road', 'ಮಣಿಪಾಲ್ ಆಸ್ಪತ್ರೆ', 12.959, 77.649, 'hospital'),
  a('hosp-fortis', 'Fortis Hospital Bannerghatta', 'ಫೋರ್ಟಿಸ್', 12.895, 77.598, 'hospital'),
  a('hosp-apollo', 'Apollo Hospitals Bannerghatta', 'ಅಪೊಲೊ', 12.8955, 77.5988, 'hospital'),
  a('hosp-aster', 'Aster CMI', 'ಆಸ್ಟರ್ ಸಿಎಂಐ', 13.052, 77.592, 'hospital'),
];

export const PARKS: AmenityPlace[] = [
  a('park-cubbon', 'Cubbon Park', 'ಕಬ್ಬನ್ ಪಾರ್ಕ್', 12.97499, 77.59328, 'park'),
  a('park-lalbagh', 'Lalbagh', 'ಲಾಲ್‌ಬಾಗ್', 12.9507, 77.5848, 'park'),
  a('park-freedom', 'Freedom Park', 'ಫ್ರೀಡಂ ಪಾರ್ಕ್', 12.97729, 77.58194, 'park'),
  a('park-ulsoor', 'Ulsoor Lake Park', 'ಹಲಸೂರು ಕೆರೆ ಉದ್ಯಾನ', 12.9822, 77.619, 'park'),
  a('park-sankey', 'Sankey Tank', 'ಸ್ಯಾಂಕಿ ಕೆರೆ', 13.0098, 77.5736, 'park'),
];

export const EDUCATION: AmenityPlace[] = [
  a('edu-iisc', 'Indian Institute of Science', 'ಭಾರತೀಯ ವಿಜ್ಞಾನ ಸಂಸ್ಥೆ', 13.021, 77.567, 'education'),
  a('edu-uvce', 'UVCE', 'ಯುವಿಸಿಇ', 12.972, 77.586, 'education'),
  a('edu-bms', 'BMS College of Engineering', 'ಬಿಎಂಎಸ್', 12.941, 77.566, 'education'),
  a('edu-rvce', 'RV College of Engineering', 'ಆರ್‌ವಿಸಿಇ', 12.9237, 77.4987, 'education'),
  a('edu-christ', 'Christ University', 'ಕ್ರೈಸ್ಟ್ ವಿಶ್ವವಿದ್ಯಾಲಯ', 12.9345, 77.606, 'education'),
  a('edu-iiitb', 'IIIT Bangalore', 'ಐಐಐಟಿ ಬೆಂಗಳೂರು', 12.844, 77.663, 'education'),
  a('edu-iimb', 'IIM Bangalore', 'ಐಐಎಂ ಬೆಂಗಳೂರು', 12.895, 77.601, 'education'),
  a('edu-bu', 'Bangalore University Jnana Bharathi', 'ಬೆಂಗಳೂರು ವಿಶ್ವವಿದ್ಯಾಲಯ', 12.942, 77.505, 'education'),
];

export const NEIGHBOURHOODS: Neighbourhood[] = [
  { id: 'full-metro', name: 'Full Metro', lat: 12.99, lon: 77.60, alt: 32000, bbox: [12.78, 77.42, 13.24, 77.82] },
  { id: 'central', name: 'Central', lat: 12.975, lon: 77.594, alt: 900, bbox: [12.96, 77.575, 12.99, 77.615] },
  { id: 'indiranagar', name: 'Indiranagar', lat: 12.9784, lon: 77.6408, alt: 850, bbox: [12.968, 77.63, 12.99, 77.655] },
  { id: 'koramangala', name: 'Koramangala', lat: 12.9352, lon: 77.6245, alt: 900, bbox: [12.92, 77.61, 12.95, 77.64] },
  { id: 'jayanagar', name: 'Jayanagar', lat: 12.925, lon: 77.5938, alt: 900, bbox: [12.91, 77.575, 12.94, 77.61] },
  { id: 'whitefield', name: 'Whitefield', lat: 12.985, lon: 77.736, alt: 1200, bbox: [12.95, 77.72, 13.01, 77.78] },
  { id: 'electronic-city', name: 'Electronic City', lat: 12.845, lon: 77.663, alt: 1200, bbox: [12.825, 77.64, 12.865, 77.69] },
  { id: 'hebbal', name: 'Hebbal / Manyata', lat: 13.046, lon: 77.621, alt: 1200, bbox: [13.02, 77.58, 13.07, 77.65] },
  { id: 'airport', name: 'KIA Airport', lat: 13.1986, lon: 77.7066, alt: 2400, bbox: [13.17, 77.67, 13.23, 77.74] },
];

export function allAmenities(): AmenityPlace[] {
  return [...METRO_STATIONS, ...HOSPITALS, ...PARKS, ...EDUCATION];
}

function p(
  id: string,
  nameEn: string,
  nameKn: string,
  lat: number,
  lon: number,
  category: string,
  aliases: string[],
): SearchPlace {
  return { id, nameEn, nameKn, lat, lon, category, aliases, enhanced: true };
}

function a(
  id: string,
  nameEn: string,
  nameKn: string,
  lat: number,
  lon: number,
  category: AmenityPlace['category'],
): AmenityPlace {
  return { id, nameEn, nameKn, lat, lon, category };
}
