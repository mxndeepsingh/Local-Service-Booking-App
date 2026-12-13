import * as Location from 'expo-location';

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Location request timed out. Please try again.')), ms)
    ),
  ]);

/**
 * Requests foreground location permission, reads GPS coordinates,
 * and reverse-geocodes them into a structured address object.
 */
export async function detectCurrentLocation() {
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new Error('Location services are turned off. Please enable GPS in device settings.');
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission was denied. Allow location access to auto-detect your address.');
  }

  let position = null;
  try {
    position = await withTimeout(
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      8000
    );
  } catch {
    position = await Location.getLastKnownPositionAsync();
  }

  if (!position?.coords) {
    throw new Error('Could not determine your GPS coordinates. Try again outdoors or enter manually.');
  }

  const { latitude, longitude } = position.coords;

  let street = '';
  let city = '';
  let state = '';
  let postalCode = '';
  let landmark = '';

  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    const place = places?.[0];
    if (place) {
      const streetParts = [
        place.streetNumber,
        place.street || place.name,
        place.district && place.district !== place.city ? place.district : null,
      ].filter(Boolean);

      // Deduplicate consecutive identical parts
      const uniqueParts = streetParts.filter(
        (part, idx) => idx === 0 || part.toLowerCase() !== streetParts[idx - 1].toLowerCase()
      );

      street = uniqueParts.join(', ');
      city = place.city || place.subregion || place.district || '';
      state = place.region || '';
      postalCode = place.postalCode || '';
      landmark = place.name && place.name !== place.street ? place.name : '';
    }
  } catch {
    // Fallback if reverse geocoder is unavailable offline
  }

  if (!street) {
    street = `GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
  }
  if (!city) {
    city = 'Current Area';
  }

  const formatted = [street, city, state, postalCode].filter(Boolean).join(', ');

  return {
    label: 'Current Location',
    street,
    city,
    state,
    postalCode,
    landmark,
    latitude,
    longitude,
    formatted,
  };
}
