/**
 * Prints the bundled content pack manifest (content version, counts, hashes).
 *
 * Usage:
 *   node scripts/content_manifest.js
 *   npm run content:info
 */
import {
  contentVersionSummary,
  getContentManifest,
} from '../src/resources/content_manifest.js';

const manifest = getContentManifest();
console.log(contentVersionSummary(manifest));
console.log(JSON.stringify(manifest, null, 2));
