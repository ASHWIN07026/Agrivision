import { languages } from './farmTranslations.js';
import { plantNames } from './plantNames.js';

// Preserve FAO values in requests. Translate familiar display names only.
const cropKeys = {
  Rice: 'rice', Wheat: 'wheat', Potatoes: 'potato', Tomatoes: 'tomato',
  'Maize (corn)': 'maize', Bananas: 'banana', 'Coconuts, in shell': 'coconut',
  'Eggplants (aubergines)': 'brinjal',
};
const india = ['India','இந்தியா','India','भारत','భారతదేశం','ಭಾರತ','ഇന്ത്യ','ভারত'];
export function yieldCropLabel(value, language) {
  if (language === 'en') return value;
  return plantNames[cropKeys[value]]?.[languages.indexOf(language)] || value;
}
export function yieldCountryLabel(value, language) {
  return value === 'India' ? india[languages.indexOf(language)] || value : value;
}
