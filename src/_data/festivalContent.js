import settings from './settings.js';
import { loadFestivalContent } from '../../config/festival/content.js';
export default function () { return loadFestivalContent(settings()); }
