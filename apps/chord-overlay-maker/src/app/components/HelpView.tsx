import { FC } from 'react';

export const HelpView: FC = () => {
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
                Enhanced Format with Metadata (Option 1)
              </h4>
              <div className="bg-card rounded-lg p-4 mb-3 border border-accent">
                <code className="text-sm font-mono text-accent-foreground whitespace-pre-wrap">
{`{
  "metadata": {
    "songName": "My Song",
    "bandName": "The Artist",
    "key": "C major",
    "bpm": 120,
    "genre": "folk rock"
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

            {/* Alternative Enhanced Format Section */}
            <div className="mb-4">
              <h4 className="text-base font-semibold text-blue-900 mb-2">
                Enhanced Format with Metadata (Option 2)
              </h4>
              <div className="bg-white rounded-lg p-4 mb-3 border border-blue-200">
                <code className="text-sm font-mono text-blue-900 whitespace-pre-wrap">
{`{
  "songName": "My Song",
  "bandName": "The Artist",
  "key": "C major",
  "bpm": 120,
  "genre": "folk rock",
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2}
  ]
}`}
                </code>
              </div>
              <p className="text-sm text-blue-700 mb-4">
                Enhanced format with metadata fields at root level.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-accent-foreground mb-2">Metadata Fields (all optional):</p>
                <ul className="text-sm text-accent-foreground space-y-1">
                  <li>• <strong>songName</strong>: Song title (max 100 chars)</li>
                  <li>• <strong>bandName</strong>: Artist/band (max 100 chars)</li>
                  <li>• <strong>key</strong>: Musical key (e.g., "C", "Am", "G major")</li>
                  <li>• <strong>bpm</strong>: Beats per minute (60-200)</li>
                  <li>• <strong>genre</strong>: Musical genre (max 50 chars)</li>
                </ul>
              </div>
              <div>
                <p className="text-sm font-medium text-accent-foreground mb-2">Supported chords:</p>
                <p className="text-sm text-accent-foreground">
                  Major (C, D, E...), Minor (Am, Dm...),
                  Seventh (C7, Am7...), and any custom chord names
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
