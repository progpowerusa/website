import { loadEditions, resolveCurrent } from '../../config/festival/editions.js';
import { labEnabled } from '../../config/core/environment.js';
const configuration = {
  currentEdition: 2027,
  editionYears: [2027, 2028], // 2028 is a local-only fictional rollover fixture; replace with real edition later.
  features: { viewTransitions: true, cloudinary: true, alumni: true },
  transitions: { duration: 200 }
};
export default function settings() {
  const actual = process.env;
  if (!Number.isInteger(configuration.transitions.duration) || configuration.transitions.duration < 0 || configuration.transitions.duration > 1000) throw new Error("Invalid transition duration");
  const editions = loadEditions(configuration.editionYears, actual);
  return { ...configuration, editions, currentEdition: resolveCurrent(configuration.currentEdition, editions, actual), labEnabled: labEnabled(actual) };
}
