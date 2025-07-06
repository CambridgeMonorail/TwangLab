import { FC } from 'react';
import { MUSIC_GENRES, getKeyOptions, BPM_CONSTRAINTS, STRING_CONSTRAINTS } from '../constants/metadata';

export const HelpView: FC = () => {
  const keyOptions = getKeyOptions();
  const sampleKeys = keyOptions.slice(0, 6).map(k => k.value); // Show first 6 keys as examples
  const sampleGenres = MUSIC_GENRES.slice(0, 5); // Show first 5 genres as examples

  return (
    <div className="bg-card text-card-foreground rounded-2xl shadow-lg border border-border p-8 space-y-8">
      <div className="bg-gradient-to-r from-accent/10 to-accent/30 border border-accent rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-accent-foreground mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-accent-foreground mb-3">
              JSON Chord Data Format Guide
            </h3>
            <p className="text-accent-foreground mb-4">
              Upload chord timing data in JSON format with optional song metadata:
            </p>

            {/* Simple JSON Format Section */}
            <div className="mb-6">
              <h4 className="text-base font-semibold text-accent-foreground mb-2">
                Simple Format
              </h4>
              <div className="bg-card rounded-lg p-4 mb-3 border border-accent">
                <code className="text-sm font-mono text-accent-foreground">
                  {'[{"name": "C", "time": 0.5}, {"name": "Am", "time": 4.2}]'}
                </code>
              </div>
              <p className="text-sm text-accent-foreground mb-4">
                Array of objects with "name" (chord) and "time" (seconds) properties.
              </p>
            </div>

            {/* Enhanced Format Section */}
            <div className="mb-4">
              <h4 className="text-base font-semibold text-accent-foreground mb-2">
                Enhanced Format with Metadata
              </h4>
              <div className="bg-card rounded-lg p-4 mb-3 border border-accent">
                <code className="text-sm font-mono text-accent-foreground whitespace-pre-wrap">
{`{
  "metadata": {
    "songName": "My Song",
    "bandName": "The Artist",
    "key": "C",
    "bpm": 120,
    "genre": "Rock"
  },
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2}
  ]
}`}
                </code>
              </div>
              <p className="text-sm text-accent-foreground mb-4">
                Enhanced format with nested metadata object and chord array.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-accent-foreground mb-2">Metadata Fields (all optional):</p>
                <ul className="text-sm text-accent-foreground space-y-1">
                  <li>• <strong>songName</strong>: Song title (max {STRING_CONSTRAINTS.songName.max} chars)</li>
                  <li>• <strong>bandName</strong>: Artist/band (max {STRING_CONSTRAINTS.bandName.max} chars)</li>
                  <li>• <strong>key</strong>: Musical key (e.g., {sampleKeys.join(', ')})</li>
                  <li>• <strong>bpm</strong>: Beats per minute ({BPM_CONSTRAINTS.min}-{BPM_CONSTRAINTS.max})</li>
                  <li>• <strong>genre</strong>: Musical genre (e.g., {sampleGenres.join(', ')})</li>
                </ul>
              </div>
              <div>
                <p className="text-sm font-medium text-accent-foreground mb-2">Supported Keys:</p>
                <p className="text-sm text-accent-foreground mb-3">
                  All major keys (C, D, E, F, G, A, B) and minor keys (Am, Dm, Em, etc.) with sharps and flats.
                </p>
                <p className="text-sm font-medium text-accent-foreground mb-2">Supported Genres:</p>
                <p className="text-sm text-accent-foreground">
                  {MUSIC_GENRES.length} genres supported: {MUSIC_GENRES.slice(0, 8).join(', ')}, and more.
                </p>
              </div>
            </div>

            {/* JSON Schema Section */}
            <div className="mt-6 pt-4 border-t border-accent">
              <h4 className="text-base font-semibold text-accent-foreground mb-2">
                JSON Schema Validation
              </h4>
              <p className="text-sm text-accent-foreground mb-2">
                For developers and advanced users, a complete JSON Schema is available for automatic validation and IDE support.
              </p>
              <div className="bg-card rounded-lg p-3 border border-accent">
                <code className="text-xs font-mono text-accent-foreground">
                  docs/chord-data-schema.json
                </code>
              </div>
              <p className="text-xs text-accent-foreground mt-2">
                Use this schema with JSON validators or IDEs that support JSON Schema for autocomplete and validation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
