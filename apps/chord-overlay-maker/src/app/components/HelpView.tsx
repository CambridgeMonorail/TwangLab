import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { BPM_CONSTRAINTS, STRING_CONSTRAINTS } from '../constants/metadata';

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-t border-border">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-sm py-3 font-semibold hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-primary group-open:rotate-180" />
      </summary>
      <div className="max-w-prose space-y-3 pb-5 leading-relaxed text-muted-foreground [&_strong]:text-foreground">
        {children}
      </div>
    </details>
  );
}

export function HelpView() {
  return (
    <article className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-7" aria-labelledby="help-title">
      <h2 id="help-title" className="font-display text-2xl font-semibold">Help</h2>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Pick a song you love and try one change at a time. You can follow the whole phrase, borrow a couple of notes or play your own answer.
      </p>
      <div className="mt-6 grid items-start gap-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0 border-b border-border">
          <Topic title="Open a song and get the chords">
            <p>In <strong>Setup</strong>, choose a recording under <strong>Song File</strong>. You can play it straight away. To see chord changes and practise with Navigator, add a JSON chart under <strong>Chord Data</strong> or choose <strong>Analyse chords</strong> with a connected workstation.</p>
            <p>Open <strong>Playback</strong> to follow the current chord in gold and see what comes next. N.C. marks a stretch with no chord identified. Reopen analysed songs from <strong>Song library</strong> in the same browser.</p>
          </Topic>
          <Topic title="Slow down and loop a tricky change">
            <p>In <strong>Playback</strong>, try 75% speed. Seek just before the change and choose <strong>Set A</strong>. Move beyond it, choose <strong>Set B</strong> and turn on <strong>Loop</strong>.</p>
            <p><strong>Snap to beats</strong> moves the markers to detected beats when available. If a pickup gets cut off, set A a little earlier. Turn off Loop to keep the markers or choose <strong>Clear loop</strong> to remove them.</p>
          </Topic>
          <Topic title="Read the fretboard and choose a scale">
            <p>Choose <strong>Show practice fretboard</strong> in Playback. The thin high E string is at the top. Gold marks current chord tones, dashed outlines mark the next chord and square borders pick out the selected shape.</p>
            <p><strong>Pentatonic</strong> shows five notes you can use to build a phrase. Choose the starting note and major or minor scale to suit the song. <strong>Show scale degrees</strong> replaces note names with their place in the scale.</p>
            <p>An asterisk means a chord tone is outside your selected scale. Try landing on it as the chord changes and listen to the difference.</p>
          </Topic>
          <Topic title="Connect triads with pentatonic notes">
            <p>A triad gives you three places to land. The root names the chord, the third gives it its major or minor sound, and the fifth completes the shape.</p>
            <p>Choose <strong>Triads</strong>, pick three adjacent strings and turn on <strong>Show pentatonic notes</strong>. Play a boxed note, pass through a nearby scale note and finish on a tone of the next chord. Change <strong>Inversion</strong> to put a different chord tone at the bottom.</p>
            <p>Want a suggested route? Turn on Navigator and choose <strong>Connect chords</strong>. It uses your three strings. The inversion shows one way to play the chord. Navigator can choose other reachable notes on those strings.</p>
          </Topic>
          <Topic title="Find the same chord in different CAGED shapes">
            <p><strong>CAGED</strong> uses five familiar open chord shapes, C, A, G, E and D, to map a major chord along the neck. For a minor scale, the map uses its relative major, such as C major for A minor.</p>
            <p>Switch <strong>Shape</strong> and find the same root in two places. Turn on <strong>Show pentatonic notes</strong> to find a short run between the shapes.</p>
          </Topic>
          <Topic title="Choose a Navigator exercise and position">
            <p>In the fretboard settings, tick <strong>Show Navigator practice tab</strong>. Navigator generates an exercise from the chart. Each line is a string. Play the fret number as it crosses the playhead. Zero means an open string.</p>
            <p><strong>Follow roots</strong> helps you hear when chords change. <strong>Follow triads</strong> adds thirds and fifths. <strong>Connect chords</strong> uses pentatonic notes to lead into gold chord targets. Try any of them at any time.</p>
            <p><strong>Navigator position</strong> keeps the exercise in a five-fret area. Choose a fixed position for a familiar stretch, <strong>Follow fretboard</strong> to start from the displayed range or shape, or <strong>Whole neck</strong> to practise shifting. Watch for the next fret range before moving.</p>
          </Topic>
          <Topic title="Hear the guide and try offbeat pickups">
            <p>In <strong>Connect chords</strong>, clear <strong>Mute guide tone</strong> to hear the generated notes. Adjust <strong>Guide volume</strong> separately so you can still hear the recording.</p>
            <p>A pickup leads into the next chord. Count “one and two and” and try playing on “and”. <strong>Offbeat pickups</strong> aims for the gaps between beats. Without nearby beat markers, it divides the chord into four equal beats.</p>
          </Topic>
          <Topic title="Play or create a Navigator song study">
            <p>Load the matching recording and a chart containing <code>study</code> in <strong>Setup</strong>. Choose <strong>Playback → Play song study</strong>. Use <strong>Jump to</strong> to find a phrase and loop it at 75% before trying full speed.</p>
            <p>Play the fret number at the white line. Gold in the tab marks your targets. On the map, gold shows the current chord tones and blue shows pentatonic connections. A white ring marks the sounding note. A gold outline previews the next attack when it is a target in view.</p>
            <p>To write a lesson, start with the two-bar example in <code className="break-all">docs/navigator-song-study.md</code>. Edit the part in a text editor. Set the key, write the fingerings and give the player a short cue before a shift.</p>
            <p>Choose <strong>Present Navigator</strong> for live capture. For a full song MP4, set the guide level and choose <strong>Offline video export → Save render chart</strong>. Run the local export command shown there. Play the MP4 full-screen in landscape.</p>
          </Topic>
          <Topic title="Play and record the A minor turnaround">
            <p>With Am7 → E7 → Am or Am7 in your chart, choose <strong>Learn the A minor turnaround</strong> in Playback. Try 75% speed. Clear <strong>Mute guide tone</strong> to hear the phrase on each repeat.</p>
            <p>Start with Picked. Play A–C–D–E, rest and shift to fret 9. Play E–G♯–B over E7 and land on high E fret 5 as A minor returns. Try Offbeat for a later start. For 5/7, pick once and slide up. For 7b9, bend at fret 7 until you hear the pitch of fret 9. When there is time, walk down G–E–C–A after landing. The tab and guide repeat until you change Variation.</p>
            <p>Choose <strong>Present Navigator</strong> for any exercise. Capture the frame and system audio with your recorder. Space plays or pauses, arrows seek and Esc returns. Choose <strong>Return to my practice settings</strong> to leave the lesson.</p>
          </Topic>
          <Topic title="Take turns with Navigator or keep the full guide">
            <p>Leave <strong>Call and response</strong> off for the same guidance on every pass. To take turns, choose <strong>Connect chords</strong>, enable an A/B loop and unmute the guide tone.</p>
            <p>Choose <strong>Answer with full tab</strong> to hear the call, then copy it on <strong>Your turn</strong> while the guide tone rests. Change one note the next time round.</p>
            <p><strong>Answer with targets</strong> keeps the gold notes. <strong>Answer by ear</strong> hides the tab notes during your turn. The fretboard and chords stay visible. Switch back to <strong>Off</strong> whenever you like.</p>
          </Topic>
          <Topic title="Correct a chord and save your chart">
            <p>In <strong>Editor</strong>, use <strong>Seek</strong> to listen at a change. Adjust the label or start time, then choose <strong>Save Changes</strong>. Use <strong>Export JSON</strong> for a portable chart. Keep the matching recording separately.</p>
            <p>If you analyse a saved song again, compare <strong>Latest analysis</strong> with your saved edits.</p>
          </Topic>
          <Topic title="JSON Chord Data Format Guide">
            <h3 className="font-semibold text-foreground">Simple Format</h3>
            <p>Include at least one chord. Give each chord a non-blank name and a unique start time in seconds, starting at zero or later.</p>
            <pre className="whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-sm">{'[{"name":"C","time":0.5}, {"name":"Am","time":4.2}]'}</pre>
            <h3 className="font-semibold text-foreground">Enhanced Format with Metadata</h3>
            <pre className="whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-sm">{JSON.stringify({
              metadata: { songName: 'My Song', bandName: 'The Artist', key: 'C', bpm: 120, genre: 'Rock' },
              chords: [{ name: 'C', time: 0.5 }, { name: 'Am', time: 4.2 }],
            }, null, 2)}</pre>
            <p>Metadata is optional. Song titles allow {STRING_CONSTRAINTS.songName.max} characters and artist names allow {STRING_CONSTRAINTS.bandName.max}. Tempo ranges from {BPM_CONSTRAINTS.min} to {BPM_CONSTRAINTS.max} beats per minute.</p>
            <p><strong>Key</strong> accepts short names such as Bbm or full names such as F# minor. Capitalisation is optional.</p>
            <p><strong>Genre</strong> accepts free text up to 50 characters.</p>
            <h3 className="font-semibold text-foreground">Optional song study</h3>
            <p>Put <code>study</code> beside <code>chords</code>. Supply lists in increasing recording time. Notes and sections must be nonempty. For unmetered playing, use <code>beats: []</code>. Use <code>beats</code> for beat times in seconds, <code>sections</code> for timed cues and <code>notes</code> for the written line. Each note needs time, duration, string, fret and a true or false target flag.</p>
            <p><strong>Export JSON</strong> keeps the study. <strong>Save render chart</strong> also includes the guide level for offline export. Loading that file in Setup leaves the guide controls unchanged.</p>
            <h3 className="font-semibold text-foreground">JSON Schema Validation</h3>
            <p>Check either format with <code className="break-all">docs/chord-data-schema.json</code> in a Draft 7 validator. Setup also checks for different chords starting at the same time.</p>
          </Topic>
        </div>
        <aside className="space-y-3 text-muted-foreground" aria-labelledby="try-change">
          <h3 id="try-change" className="font-display text-xl font-semibold text-foreground">Try a C to G change</h3>
          <p>Play just two strings. Start on E, pass through D and C, then land on B as the G chord arrives.</p>
          <figure className="rounded-lg border border-border bg-background p-4">
            <pre className="text-center font-mono text-sm leading-6 text-foreground" aria-label="C chord, open high E, then B string frets 3 and 1. G chord, open B string.">
              {'    C           G   \ne |–0——————————————|\nB |—————3———1———0——|'}
            </pre>
            <figcaption className="mt-3 text-center text-sm">High E and B strings · 0 means open</figcaption>
          </figure>
          <p>E, D and C all belong to C major pentatonic. B sits outside that scale, but it’s the third of G. That’s why it sounds at home when the chord changes.</p>
          <p>Next time, hold C over the change for a beat before letting it fall to B. Can you hear the tension release?</p>
        </aside>
      </div>
    </article>
  );
}
