/**
 * Picture-book seed constants and validation shared by the runtime loader
 * (`stories.js`) and the seed-pack builder (`scripts/build_content_seed.js`).
 *
 * Kept free of runtime seed loading so the builder can validate a new seed
 * package even before it is activated.
 */

export const STORY_LEVELS = ['A2', 'B1', 'B2', 'C1'];

/**
 * Validates a bundled picture-book seed array before it is used or packed.
 * Throws with a precise location so a corrupt seed fails loudly instead of
 * silently serving an empty library.
 */
export function validateStorySeed(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('stories.json must be a non-empty array');
  }
  const seenIds = new Set();
  raw.forEach((story, index) => {
    const where = `stories.json[${index}]`;
    if (!story || typeof story !== 'object' || Array.isArray(story)) {
      throw new Error(`${where} must be an object`);
    }
    const id = String(story.id || '').trim();
    if (!id) throw new Error(`${where} is missing id`);
    if (seenIds.has(id)) throw new Error(`Duplicate story id "${id}" at ${where}`);
    seenIds.add(id);
    if (typeof story.title !== 'string' || !story.title.trim()) {
      throw new Error(`Story ${id} is missing title`);
    }
    const level = String(story.level || '').toUpperCase();
    if (!STORY_LEVELS.includes(level)) {
      throw new Error(`Story ${id} has unsupported level "${story.level}"`);
    }
    if (!Array.isArray(story.sentences) || story.sentences.length === 0) {
      throw new Error(`Story ${id} has no sentences`);
    }
    story.sentences.forEach((sentence, sIdx) => {
      const sw = `Story ${id} sentence ${sIdx}`;
      if (!sentence || typeof sentence !== 'object' || Array.isArray(sentence)) {
        throw new Error(`${sw} must be an object`);
      }
      if (typeof sentence.text !== 'string' || !sentence.text.trim()) {
        throw new Error(`${sw} is missing text`);
      }
      if (typeof sentence.translation !== 'string') {
        throw new Error(`${sw} is missing translation`);
      }
      if (
        sentence.image !== undefined &&
        sentence.image !== null &&
        typeof sentence.image !== 'string'
      ) {
        throw new Error(`${sw} image must be a string`);
      }
    });
  });
  return raw;
}
