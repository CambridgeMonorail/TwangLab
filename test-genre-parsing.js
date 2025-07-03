// Quick test to verify genre parsing
const testMetadata = {
  "songName": "Talking Our Loud",
  "bandName": "Something Like Grace", 
  "key": "Bb major",
  "bpm": 106,
  "genre": "folk rock"
};

// Simulate the validateMetadata function logic
function validateMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object') {
    throw new Error('Metadata must be an object');
  }
  
  const meta = metadata;
  const validated = {};
  
  if (meta.songName !== undefined) {
    if (typeof meta.songName !== 'string') {
      throw new Error('songName must be a string');
    }
    if (meta.songName.length > 100) {
      throw new Error('songName must be 100 characters or less');
    }
    validated.songName = meta.songName;
  }
  
  if (meta.bandName !== undefined) {
    if (typeof meta.bandName !== 'string') {
      throw new Error('bandName must be a string');
    }
    if (meta.bandName.length > 100) {
      throw new Error('bandName must be 100 characters or less');
    }
    validated.bandName = meta.bandName;
  }
  
  if (meta.key !== undefined) {
    if (typeof meta.key !== 'string') {
      throw new Error('key must be a string');
    }
    const keyPattern = /^[A-G][#b]?\s*(major|minor|m)?$/i;
    if (!keyPattern.test(meta.key.trim())) {
      throw new Error('key must be a valid musical key (e.g., "C", "Am", "G major")');
    }
    validated.key = meta.key;
  }
  
  if (meta.bpm !== undefined) {
    if (typeof meta.bpm !== 'number') {
      throw new Error('bpm must be a number');
    }
    if (meta.bpm < 60 || meta.bpm > 200) {
      throw new Error('bpm must be between 60 and 200');
    }
    validated.bpm = meta.bpm;
  }
  
  if (meta.genre !== undefined) {
    if (typeof meta.genre !== 'string') {
      throw new Error('genre must be a string');
    }
    if (meta.genre.length > 50) {
      throw new Error('genre must be 50 characters or less');
    }
    validated.genre = meta.genre;
  }
  
  return validated;
}

console.log('Original metadata:', testMetadata);
const result = validateMetadata(testMetadata);
console.log('Validated metadata:', result);
console.log('Genre in result:', result.genre);
