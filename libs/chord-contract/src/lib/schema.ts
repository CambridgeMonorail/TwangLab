import { BPM_CONSTRAINTS, MUSIC_GENRES, MUSICAL_KEYS } from './constants';

export const chordDataJsonSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'TwangerWang Chord Data',
  description: 'JSON schema for TwangerWang chord overlay data files.',
  type: 'object',
  properties: {
    metadata: {
      type: 'object',
      properties: {
        songName: { type: 'string', maxLength: 100 },
        bandName: { type: 'string', maxLength: 100 },
        key: {
          type: 'string',
          enum: [...Object.keys(MUSICAL_KEYS), ...Object.values(MUSICAL_KEYS)],
        },
        bpm: {
          type: 'number',
          minimum: BPM_CONSTRAINTS.min,
          maximum: BPM_CONSTRAINTS.max,
        },
        genre: {
          type: 'string',
          enum: MUSIC_GENRES,
        },
      },
      additionalProperties: false,
    },
    chords: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          time: { type: 'number', minimum: 0 },
        },
        required: ['name', 'time'],
        additionalProperties: false,
      },
    },
  },
  required: ['chords'],
  additionalProperties: false,
} as const;

