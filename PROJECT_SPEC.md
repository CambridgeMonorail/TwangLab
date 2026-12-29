Below is a project specification designed to be handed directly to Codex. I've deliberately structured it as an evolution of your existing application rather than a greenfield rewrite.

The two major milestones are independently valuable. The first delivers a modern AI-powered chord and lyrics application. The second builds on that foundation to create something more distinctive: an interactive guitar practice and improvisation tool.

# TwangLab: AI Music Analysis and Interactive Guitar Practice

## 1. Project overview

### Existing repository

[https://github.com/CambridgeMonorail/TwangLab](https://github.com/CambridgeMonorail/TwangLab)

TwangLab is an existing application designed to display synchronised guitar chords over YouTube music videos, allowing musicians to play along with their favourite recordings.

Previous attempts to implement automatic chord recognition using traditional digital signal processing techniques, including FFT-based frequency analysis, did not produce sufficiently reliable results.

Recent developments in local AI, music information retrieval (MIR), neural chord recognition, audio transcription and source separation provide an opportunity to revisit the original application and significantly expand its capabilities.

The project should evolve through two major milestones:

1. **Play Along:** Modernise the existing application with accurate AI-powered chord recognition, synchronised lyrics and reusable musical analysis.
2. **Learn to Improvise:** Evolve the application into an interactive guitar practice tool that teaches fretboard navigation, CAGED, triads, voice leading and melodic improvisation in the context of real songs.

The existing repository should be the starting point. Do not assume that a complete rewrite is necessary.

---

## 2. Product vision

**Turn any song into an interactive guitar lesson.**

Enable guitarists to play along with music they love whilst developing a practical understanding of harmony, chord tones, scales and fretboard navigation.

The application should bridge the gap between knowing guitar scales and being able to use them musically.

Many guitarists can play pentatonic scale patterns but struggle to:

- Follow chord changes when improvising.
- Identify chord tones within familiar scale positions.
- Find triads across the fretboard.
- Understand the relationship between CAGED shapes and scales.
- Connect chord tones melodically.
- Move between fretboard positions.
- Create solos that reflect the underlying harmony.

The application should address these problems through progressively more sophisticated, synchronised visual exercises generated from real musical recordings.

### Core educational philosophy

The pentatonic scale provides the vocabulary, but the chords tell you which notes to aim for.

The objective is not simply to teach guitarists to reproduce an existing solo. It is to help them understand why particular notes work over particular chords and develop the confidence to create their own musical phrases.

---

## 3. Product principles

- Local-first AI processing wherever practical.
- Preserve the useful functionality of the existing application.
- Prioritise musical accuracy and usability over novelty.
- Reuse proven open-source models and libraries.
- Do not implement complex audio recognition algorithms from scratch where suitable alternatives exist.
- Keep AI analysis separate from playback and visualisation.
- Use deterministic music theory algorithms where AI is unnecessary.
- Treat AI-generated analysis as editable suggestions rather than unquestionable facts.
- Support incremental development and independently useful releases.
- Minimise the cognitive load placed on the guitarist.
- Make the application enjoyable to use as a daily practice tool.
- Avoid unnecessary dependence on paid cloud APIs.

---

## 4. Initial repository discovery

Before making substantial changes, inspect the existing repository.

Determine:

- Current application architecture and technology stack.
- Existing YouTube integration.
- Current playback synchronisation implementation.
- Existing chord overlay and visualisation components.
- Current chord data structures and persistence mechanisms.
- Previous audio analysis and FFT implementation.
- Existing tests and development workflows.
- Dependencies that require updating or replacing.
- Functionality that should be retained.
- Technical debt that would impede future development.

Document findings in `docs/current-state.md`.

Create a proposed architecture and incremental migration plan before undertaking substantial refactoring.

Do not discard existing working functionality without a clear technical justification.

---

# Milestone 1: Play Along

## 5. Objective

Modernise the original application so that users can select a song, automatically obtain chords and lyrics, and play along with synchronised musical information.

### Primary user journey

1. Open the application.
2. Enter a YouTube URL or select a supported local audio file.
3. Request musical analysis.
4. View analysis progress.
5. Receive detected chords, lyrics, beats and musical key.
6. Play the recording with synchronised overlays.
7. Correct any inaccurate musical information.
8. Save the song for future practice.
9. Reopen previously analysed songs without unnecessary processing.

The experience should remain straightforward even though the underlying analysis may involve several specialist models.

---

## 6. Audio acquisition and playback

Support two distinct concerns:

### Playback source

- YouTube embedded video playback.
- Local audio playback.
- Potential future support for local video files.

### Analysis source

- User-provided audio files.
- Legally and technically supported audio acquisition mechanisms.
- Previously cached analysis results.

Do not assume that audio samples can be extracted directly from an embedded YouTube player.

Investigate YouTube platform restrictions, copyright considerations and available supported integration approaches.

Local audio uploads should be the initial development and testing mechanism, allowing audio analysis to be implemented independently of YouTube acquisition.

Support associating an analysed local recording with a YouTube video, including manual timing offsets where necessary.

---

## 7. Automatic chord recognition

Replace or supplement the existing FFT-based recognition implementation with modern neural chord recognition.

### Initial candidates

Investigate and benchmark:

- chordotomy with its model engine.
- ChordMini.
- BTC chord recognition.
- SheetSage2.
- Other suitable open-source MIR models identified during research.

Do not assume that the newest or largest model is necessarily the most appropriate.

Evaluate each candidate against:

- Chord root accuracy.
- Major and minor chord accuracy.
- Extended chord recognition.
- Inversion and slash chord recognition.
- Chord transition timing.
- Beat alignment.
- Inference speed.
- Memory consumption.
- CPU and GPU support.
- Installation complexity.
- Model and software licensing.
- Suitability for local deployment.

### Required chord information

Where supported, capture:

- Chord root.
- Chord quality.
- Extensions.
- Bass note.
- Inversion.
- Start and end timestamps.
- Alternative chord predictions.
- Confidence, where genuinely supplied by the model.
- Whether a chord has been manually corrected.

Support a no-chord state for silence, percussion-only passages and sections where a reliable chord cannot be determined.

Do not manufacture confidence percentages from ranked predictions.

### Chord editing

Users must be able to:

- Replace an incorrect chord.
- Adjust chord boundaries.
- Insert missing chords.
- Remove incorrect chord events.
- Split and merge chord events.
- Select alternative predictions.
- Undo and redo changes.
- Restore the original AI analysis.

Manual corrections must persist independently of subsequent analysis runs.

---

## 8. Lyrics extraction and synchronisation

Investigate a local lyrics transcription pipeline.

Potential approach:

1. Obtain the source audio.
2. Separate vocals from accompaniment where beneficial.
3. Transcribe the vocal stem.
4. Align the transcription with the original recording.
5. Generate timestamped lyric lines and, where reliable, individual words.

Investigate:

- Whisper.
- faster-whisper.
- WhisperX.
- Demucs.
- Mel-Band RoFormer.
- Specialist singing voice transcription and lyrics alignment models.

Singing differs significantly from spoken language. Evaluate actual musical recordings rather than assuming that speech recognition benchmarks translate directly to lyrics.

### Required functionality

- Synchronised line-by-line lyrics.
- Optional word-level highlighting.
- Automatic language detection where supported.
- Manual lyric editing.
- Adjustable lyric timing.
- Instrumental section handling.
- Explicit indication of uncertain or missing lyrics.
- Import of user-provided lyrics and LRC files where appropriate.

Lyrics analysis must be independently optional. Failure to transcribe lyrics must not prevent chord analysis or playback.

Avoid displaying invented lyrics during instrumental sections.

---

## 9. Beat, tempo and musical structure analysis

Generate a reusable musical timeline containing:

- Beat timestamps.
- Downbeats.
- Estimated tempo.
- Local tempo changes.
- Time signature, where reliably available.
- Musical key.
- Key changes.
- Chord progression.
- Optional structural sections.

Investigate Beat This!, librosa and the beat tracking capabilities of the selected chord recognition engine.

Where appropriate, identify sections such as intro, verse, chorus, bridge, instrumental and outro.

Do not assume that every song has a constant tempo or remains in a single key.

The beat timeline will become particularly important for synchronising the guitar practice exercises in Milestone 2.

---

## 10. Play Along user interface

Retain the simplicity of the original application whilst modernising the experience.

### Main playback view

Display:

- YouTube video or local media player.
- Current chord.
- Upcoming chords.
- Synchronised lyrics.
- Playback position.
- Song key.
- Tempo.
- Optional guitar chord diagrams.

### Chord timeline

Provide a navigable timeline showing the progression throughout the song.

Users should be able to:

- Select a chord to seek to its position.
- Identify upcoming chord changes.
- Inspect and edit detected chords.
- Navigate between song sections.
- Select a passage for repeated practice.

### Playback controls

Include:

- Play and pause.
- Seeking.
- Playback speed adjustment where supported.
- Section looping.
- A/B loop points.
- Count-in where practical.
- Chord display simplification.
- Capo and transposition options.

Clearly distinguish between transposing displayed chord shapes and actually changing the pitch of the audio. Capo suggestions must remain consistent with the sounding key.

---

## 11. Song library and persistence

Provide a local library of previously analysed songs.

Each song should retain:

- Title and artist metadata.
- Source URL or local media reference.
- Analysis source identity.
- Chord analysis.
- Lyrics.
- Beat timeline.
- Key and tempo information.
- User corrections.
- Synchronisation offsets.
- Analysis model and version.
- Practice configurations.
- Date analysed.

Avoid unnecessary reanalysis.

Allow individual analysis stages to be rerun without losing unrelated results or user corrections.

Provide import and export of analysis data in a documented, versioned format.

---

# Milestone 2: Learn to Improvise

## 12. Objective

Transform the application into a guitar practice environment that generates musically meaningful exercises from the analysis of real songs.

The application should provide a combination of:

- Interactive fretboard visualisation.
- Animated scrolling guitar tablature.
- CAGED position guidance.
- Triad-based exercises.
- Pentatonic scale visualisation.
- Voice-leading exercises.
- Guided melodic improvisation.

Exercises must remain synchronised with the actual song.

---

## 13. Guitar music theory engine

Implement a reusable, independently testable TypeScript music theory engine.

Investigate existing libraries such as Tonal before implementing fundamental music theory operations.

The engine should understand:

- Pitch classes.
- Notes and enharmonic equivalents.
- Intervals.
- Major and minor scales.
- Major and minor pentatonic scales.
- Chord construction.
- Major and minor triads.
- Diminished and augmented triads.
- Chord inversions.
- Seventh chords.
- Chord extensions.
- Roman numeral relationships.
- Transposition.
- Guitar tuning.
- String and fret mapping.
- CAGED chord shapes.
- Fretboard positions.
- String groups.
- Voice leading.

Initially support standard guitar tuning:

E2, A2, D3, G3, B3, E4.

The architecture should allow additional tunings and instruments in future without requiring a complete redesign.

### Important distinction

CAGED is a system for understanding interconnected chord shapes across the fretboard.

Triads are groups of chord tones that can be located within and across those shapes.

Do not treat the five CAGED shapes and the five pentatonic positions as interchangeable concepts.

Support mapping between them in a musically meaningful way.

---

## 14. Interactive fretboard visualisation

Create a responsive guitar fretboard component that can display:

- All six strings.
- Configurable fret range.
- Fret markers.
- Note names.
- Scale degrees.
- Chord intervals.
- CAGED positions.
- Triad shapes.
- Current and upcoming chord tones.
- Suggested target notes.

### Visual hierarchy

Use consistent visual distinctions for:

- Root notes.
- Thirds.
- Fifths.
- Other chord tones.
- Pentatonic connecting notes.
- Notes outside the selected pentatonic scale.
- Current suggested note.
- Upcoming target note.

Do not rely exclusively on colour. Use labels, shapes or other visual indicators to ensure accessibility.

### Dynamic behaviour

As the underlying chord changes:

- Update the highlighted chord tones.
- Retain the relevant underlying scale where appropriate.
- Show how the new chord relates to the current fretboard position.
- Anticipate the next chord change.
- Optionally highlight the nearest available target note.

Avoid unnecessary visual movement and abrupt changes that make the fretboard difficult to follow whilst playing.

---

## 15. Triads within CAGED positions

Allow the guitarist to select a region of the fretboard and practise finding chord tones without constantly moving their fretting hand.

Support:

- Root-position triads.
- First inversions.
- Second inversions.
- Adjacent three-string groups.
- Automatic position selection.
- User-selected fret ranges.
- CAGED shape selection.
- Connecting triads across adjacent positions.

The application should be able to show how several different chords can be played within the same general region of the neck.

### Example

For the progression:

Am | F | C | G

In C major, the chord tones are:

| Chord | Root | Third | Fifth |
| ----- | ---- | ----- | ----- |
| Am    | A    | C     | E     |
| F     | F    | A     | C     |
| C     | C    | E     | G     |
| G     | G    | B     | D     |

The underlying C major pentatonic scale is:

C, D, E, G, A.

The application should recognise that F and B are not part of this pentatonic scale but remain important chord tones.

It should explicitly teach the guitarist when to introduce these notes to follow the harmony.

Do not restrict all generated notes to the pentatonic scale at the expense of accurate chord targeting.

---

## 16. Animated scrolling tablature

Create a guitar tablature visualisation that scrolls in synchronisation with the recording.

The experience should be inspired by rhythm games and scrolling music visualisers, but focused on genuine musical learning rather than scoring button presses.

### Visual requirements

- Six horizontal guitar string lines.
- Fret numbers representing suggested notes.
- Fixed playback playhead.
- Horizontally scrolling upcoming notes.
- Beat and bar markers.
- Chord names above the relevant sections.
- Visual distinction between chord targets and connecting notes.
- Clear indication of note duration.
- Support for rests.
- Upcoming chord change indicators.
- Optional note names and intervals.

### Synchronisation

The playback position must be the authoritative source of timing.

The visualisation must respond correctly to:

- Play and pause.
- Seeking.
- Playback speed changes.
- Looping.
- Buffering.
- Variable tempo.
- Manual timing offsets.

Do not implement scrolling using an independent timer that gradually drifts away from the actual recording.

Use efficient rendering and animation techniques. Consider SVG or Canvas depending on performance and accessibility requirements.

Avoid rerendering the entire React application on every animation frame.

### Educational distinction

Generated tablature represents a suggested practice exercise.

It is not necessarily a transcription of the guitar part played on the original recording.

Clearly distinguish these concepts throughout the application.

---

## 17. Practice modes

Implement a progressive series of exercises.

### Mode 1: Follow the roots

Play the root of each chord as the progression changes.

Learning objectives:

- Recognise chord changes.
- Understand root note locations.
- Develop rhythmic anticipation.
- Become familiar with the progression.

### Mode 2: Follow the triads

Play roots, thirds and fifths within a selected fretboard region.

Support ascending, descending and alternating triad patterns.

Learning objectives:

- Identify chord tones.
- Understand major and minor thirds.
- Recognise triad inversions.
- Connect triads with CAGED shapes.

### Mode 3: Nearest note

Move between chords using the nearest musically appropriate chord tone.

Learning objectives:

- Economical fretboard movement.
- Common tones.
- Voice leading.
- Connecting chord shapes without unnecessary position changes.

### Mode 4: Connect the chords

Use pentatonic scale notes to connect target chord tones.

The generator should favour resolving onto meaningful chord tones when the harmony changes.

Learning objectives:

- Melodic phrasing.
- Chord-tone resolution.
- Connecting familiar scale patterns with harmony.
- Moving beyond mechanically ascending and descending scales.

### Mode 5: Guided improvisation

Show target notes, available scale notes and optional rhythmic suggestions without prescribing every note.

Learning objectives:

- Musical decision-making.
- Independent phrasing.
- Anticipating chord changes.
- Developing personal melodic ideas.

### Mode 6: Free improvisation

Show only the chord progression and optional minimal guidance.

Allow visual assistance to be gradually reduced.

Learning objectives:

- Independent improvisation.
- Listening and responding to harmony.
- Internalising fretboard knowledge.

---

## 18. Exercise generation engine

Initially implement exercise generation using deterministic algorithms rather than generative AI.

Given a song analysis and a practice configuration, generate a sequence of musically appropriate, playable guitar notes.

### Inputs

- Chord timeline.
- Beat timeline.
- Musical key and key regions.
- Selected scale.
- Guitar tuning.
- Fret range.
- CAGED position.
- String group.
- Difficulty.
- Rhythmic subdivision.
- Exercise mode.
- Random seed.
- Optional selected song section.

### Candidate generation

For each relevant chord and rhythmic position:

1. Identify valid chord tones.
2. Identify available scale notes.
3. Map notes to playable string and fret positions.
4. Apply fret range and string group constraints.
5. Identify potential target notes.
6. Generate candidate melodic transitions.
7. Score candidate paths.
8. Select an appropriate exercise.

### Path scoring

Consider:

- Distance between fret positions.
- String changes.
- Pitch interval size.
- Physical playability.
- Common tones between chords.
- Voice-leading quality.
- Resolution onto chord tones.
- Placement of target notes on strong beats.
- Melodic contour.
- Repeated notes and motifs.
- Appropriate rhythmic density.
- Use of rests.
- Difficulty.
- Position changes.

Investigate graph-based search, dynamic programming or beam search for generating playable melodic paths.

Avoid treating every beat as requiring a note. Musical phrasing and silence are important.

### Handling complex harmony

Do not assume a single pentatonic scale will work over every chord in every song.

Support:

- Key changes.
- Borrowed chords.
- Secondary dominants.
- Non-diatonic chords.
- Chord tones outside the selected scale.
- Manual scale selection.

Initially use the song's major or minor pentatonic scale as the default connecting vocabulary, supplemented by the actual chord tones.

More advanced chord-scale relationships can be introduced later.

### Reproducibility

Exercises generated with the same input and random seed should produce the same result.

Users should be able to regenerate an exercise to explore alternative melodic routes through the same progression.

---

## 19. Practice configuration

Provide a straightforward configuration interface.

| Setting        | Options                                                                    |
| -------------- | -------------------------------------------------------------------------- |
| Exercise       | Roots, triads, voice leading, pentatonic connections, guided improvisation |
| Position       | Automatic, CAGED shape, custom fret range                                  |
| String group   | Adjacent three-string groups or all six strings                            |
| Rhythm         | Whole, half, quarter, eighth, sixteenth or mixed notes                     |
| Scale          | Automatic, major pentatonic, minor pentatonic, manual                      |
| Playback speed | Supported player speeds                                                    |
| Difficulty     | Beginner, intermediate, advanced                                           |
| Section        | Whole song or selected passage                                             |
| Guidance       | Full, reduced or minimal                                                   |
| Variation      | Regenerate exercise                                                        |

Use sensible defaults.

A guitarist should be able to start a useful exercise without needing to understand every configuration option.

---

# Technical architecture

## 20. Proposed architecture

Separate the application into four principal areas.

### A. React frontend

Responsible for:

- Song library.
- Media playback.
- Chord and lyric overlays.
- Timeline editing.
- Practice configuration.
- Fretboard visualisation.
- Scrolling tablature.
- User interaction.

### B. Local audio analysis service

Suggested implementation:

- Python.
- FastAPI.
- PyTorch and other required model runtimes.
- FFmpeg where appropriate.
- Background analysis jobs.
- Model-specific adapters.
- Local model and analysis caching.

Responsible for computationally expensive music analysis.

### C. Music theory and exercise engine

Suggested implementation:

- TypeScript.
- Pure functions where practical.
- Independently testable modules.
- No dependency on React components.
- No dependency on AI model runtimes.

Responsible for fretboard mapping, CAGED, scales, chord tones, voice leading and exercise generation.

### D. Shared data contracts

Versioned schemas for:

- Song analysis.
- Chord events.
- Lyric events.
- Beat events.
- Key regions.
- Practice configurations.
- Generated exercises.

The frontend must not depend directly on the output format of any particular AI model.

Model-specific output should be normalised through adapters.

---

## 21. Suggested repository organisation

Adapt this structure to the existing repository rather than imposing it without investigation.

```
TwangLab/
  apps/
    web/
  services/
    audio-analysis/
      providers/
        chords/
        lyrics/
        beats/
        stems/
      jobs/
      tests/
  packages/
    music-theory/
    guitar-fretboard/
    practice-engine/
    playback/
    shared-types/
    ui/
  docs/
    current-state.md
    architecture.md
    model-evaluation.md
    music-theory.md
    roadmap.md
    licensing.md
  fixtures/
    song-analysis/
    practice-exercises/
  AGENTS.md
  README.md
```

Avoid introducing monorepo tooling solely for architectural appearance. Select an organisation appropriate to the actual size and complexity of the project.

---

## 22. Shared data contracts

The following interfaces are illustrative starting points.

Refine them during implementation and document all schema decisions.

```
interface ChordEvent {
  id: string;
  start: number;
  end: number;
  symbol: string;
  root?: string;
  quality?: string;
  bass?: string;
  alternatives?: string[];
  confidence?: number;
  source: "ai" | "manual" | "imported";
}

interface BeatEvent {
  time: number;
  index: number;
  beatInBar?: number;
  isDownbeat?: boolean;
}

interface LyricWord {
  text: string;
  start: number;
  end: number;
}

interface LyricEvent {
  id: string;
  start: number;
  end: number;
  text: string;
  words?: LyricWord[];
}

interface KeyRegion {
  start: number;
  end: number;
  tonic: string;
  mode: "major" | "minor" | "unknown";
}

interface SongAnalysis {
  schemaVersion: number;
  id: string;
  duration: number;
  estimatedBpm?: number;
  chords: ChordEvent[];
  beats: BeatEvent[];
  lyrics: LyricEvent[];
  keyRegions: KeyRegion[];
}

interface GuitarNote {
  string: number;
  fret: number;
  midiNote: number;
  noteName: string;
}

interface PracticeNote extends GuitarNote {
  start: number;
  duration: number;
  chordEventId: string;
  role: "root" | "chord-tone" | "passing-note";
}

interface PracticeExercise {
  schemaVersion: number;
  songAnalysisId: string;
  seed: number;
  notes: PracticeNote[];
}
```

Use seconds as the canonical media timestamp unit.

Use a consistent string numbering convention, with string 1 representing the highest-pitched guitar string.

Represent musical rests explicitly or through documented gaps in note events.

Keep model provenance, source identity, timing offsets and user corrections in the final production schema.

---

## 23. Analysis service API

Suggested initial endpoints:

```
GET    /health
GET    /v1/capabilities
GET    /v1/models

POST   /v1/analysis
GET    /v1/analysis/{jobId}
DELETE /v1/analysis/{jobId}

GET    /v1/songs
GET    /v1/songs/{songId}
PATCH  /v1/songs/{songId}
```

The analysis API should support:

- Audio uploads.
- Selecting analysis stages.
- Asynchronous processing.
- Job progress.
- Cancellation.
- Partial results.
- Clear error reporting.
- Cached results.
- Model selection during development.

For example, a user should be able to request chord analysis without also running lyrics transcription or stem separation.

Use polling initially if appropriate. Introduce server-sent events or WebSockets only where justified.

Bind the service to localhost by default. If remote LAN access is enabled, provide appropriate authentication, origin restrictions and network configuration.

---

## 24. Target deployment environment

The intended development environment includes an ASUS Ascent GX10 local AI workstation.

Investigate:

- Linux ARM64 compatibility.
- NVIDIA GPU acceleration.
- CUDA compatibility.
- PyTorch availability.
- Model runtime dependencies.
- Container availability for ARM64.
- CPU inference alternatives.
- Memory requirements.

Do not assume that projects providing Windows binaries or x86 Docker images will run directly on the GX10.

The architecture should allow the frontend to run on a separate computer, tablet or other device whilst the local AI workstation performs analysis.

Provide reproducible setup instructions.

Prefer an architecture that also supports ordinary CPU-based development and testing where practical.

---

# Research and reference implementations

## 25. Existing projects to investigate

### TwangLab

[https://github.com/CambridgeMonorail/TwangLab](https://github.com/CambridgeMonorail/TwangLab)

The existing application and starting point for development.

Inspect and preserve working functionality.

### YuE2-Studio

[https://github.com/timoncool/YuE2-Studio](https://github.com/timoncool/YuE2-Studio)

Investigate:

- Audio-to-score transcription.
- SheetSage2 integration.
- Stem separation.
- Lyrics handling.
- Chord and score representations.
- Asynchronous processing architecture.
- Model management.
- Local inference.
- Editable musical representations.

Particularly relevant frontend implementation:

[https://github.com/timoncool/YuE2-Studio/blob/main/app/services/transcription.ts](https://github.com/timoncool/YuE2-Studio/blob/main/app/services/transcription.ts)

This demonstrates submitting transcription jobs, polling for completion, cancellation and returning symbolic musical information.

Do not adopt the complete YuE2 music-generation stack unless there is a demonstrated requirement.

### chordotomy

[https://github.com/zeikar/chordotomy](https://github.com/zeikar/chordotomy)

[https://pypi.org/project/chordotomy/](https://pypi.org/project/chordotomy/)

Investigate as a leading candidate for the initial chord analysis service.

Relevant capabilities include:

- Local chord recognition.
- Beat tracking.
- Key detection and key changes.
- Chord inversions.
- Alternative chord predictions.
- Roman numeral analysis.
- Editable JSON chord timelines.
- Model and DSP engines.
- Evaluation tooling.

Review its model-based installation rather than accidentally evaluating only the DSP implementation.

Evaluation documentation:

[https://github.com/zeikar/chordotomy/blob/main/docs/evaluation.md](https://github.com/zeikar/chordotomy/blob/main/docs/evaluation.md)

### ChordMini

[https://github.com/ptnghia-j/ChordMini](https://github.com/ptnghia-j/ChordMini)

Investigate its neural chord recognition models, pretrained checkpoints and inference pipeline.

Associated research:

[https://arxiv.org/abs/2602.19778](https://arxiv.org/abs/2602.19778)

### ChordMiniApp

[https://github.com/ptnghia-j/ChordMiniApp](https://github.com/ptnghia-j/ChordMiniApp)

[https://www.chordmini.me/](https://www.chordmini.me/)

Particularly relevant as a reference application.

Investigate:

- YouTube and local audio workflows.
- Chord recognition integration.
- Beat tracking.
- Lyrics synchronisation.
- Guitar chord diagrams.
- Chord editing.
- Transposition.
- Capo suggestions.
- Piano-roll visualisation.
- Playback synchronisation.
- Caching.
- Experimental melody transcription.

Consider whether selected components or implementation patterns can be reused rather than recreating equivalent functionality.

### BTC chord recognition

[https://github.com/jayg996/BTC-ISMIR19](https://github.com/jayg996/BTC-ISMIR19)

Investigate the original bidirectional transformer chord recognition implementation as an additional benchmark.

### Beat This!

[https://github.com/CPJKU/beat_this](https://github.com/CPJKU/beat_this)

Investigate for beat and downbeat tracking.

### SheetSage

[https://github.com/chrisdonahue/sheetsage](https://github.com/chrisdonahue/sheetsage)

Investigate audio-to-symbolic music transcription.

Distinguish the original SheetSage project from SheetSage2 and its associated model weights.

### SheetSage2-Refined

[https://github.com/anime-song/SheetSage2-Refined](https://github.com/anime-song/SheetSage2-Refined)

Investigate as an experimental candidate for combined beat, melody, chord and key analysis.

Validate maturity, compatibility and licensing before adoption.

### Demucs

[https://github.com/facebookresearch/demucs](https://github.com/facebookresearch/demucs)

Investigate for vocal, guitar, bass, drum and accompaniment separation.

Evaluate whether stem separation improves chord recognition or lyric transcription sufficiently to justify its additional processing cost.

### Whisper

[https://github.com/openai/whisper](https://github.com/openai/whisper)

Investigate for local lyrics transcription.

### faster-whisper

[https://github.com/SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper)

Investigate efficient local Whisper inference.

### WhisperX

[https://github.com/m-bain/whisperX](https://github.com/m-bain/whisperX)

Investigate timestamp alignment and word-level synchronisation.

### Basic Pitch

[https://github.com/spotify/basic-pitch](https://github.com/spotify/basic-pitch)

Investigate for future melodic transcription, audio-to-MIDI and potential guitar performance analysis.

### Tonal

[https://github.com/tonaljs/tonal](https://github.com/tonaljs/tonal)

Investigate as a foundation for deterministic music theory operations in TypeScript.

### alphaTab

[https://github.com/CoderLine/alphaTab](https://github.com/CoderLine/alphaTab)

Investigate for guitar tablature rendering, notation and playback-related functionality.

Determine whether its existing capabilities are appropriate for dynamic generated exercises or whether a lightweight custom scrolling visualisation is preferable.

### YouTube IFrame Player API

[https://developers.google.com/youtube/iframe_api_reference](https://developers.google.com/youtube/iframe_api_reference)

Use the official documentation to validate playback, timing, seeking and supported playback speeds.

---

## 26. Reuse and licensing

Open-source software should be reused where it provides a clear advantage.

Before copying or integrating code, review:

- Software licence.
- Model weight licence.
- Training data considerations.
- Third-party dependency licences.
- Attribution requirements.
- Redistribution restrictions.
- Commercial use restrictions.

Maintain a dependency and model licensing register in `docs/licensing.md`.

YuE2-Studio's application code is MIT-licensed, but its associated models have separate licensing conditions. SheetSage2 weights are identified by YuE2-Studio as CC BY-NC 4.0.

Do not assume that an open-source application licence automatically grants unrestricted rights to its model weights.

Pin adopted dependencies and model versions.

---

# Development standards

## 27. Frontend implementation guidelines

Where compatible with the existing repository, favour:

- React functional components.
- Strict TypeScript.
- Tailwind CSS.
- shadcn/ui components.
- Named exports.
- Reusable hooks.
- Separation of concerns.
- Responsive layouts.
- Accessible interaction patterns.
- Vitest.
- Playwright.

Keep business logic and music theory calculations outside presentation components.

Prefer small, composable components and independently testable modules.

Avoid unnecessary abstractions and speculative complexity.

The interface should feel like a modern musician's practice tool rather than an AI model demonstration.

---

## 28. Testing strategy

### Audio analysis testing

Create a representative evaluation corpus containing appropriately licensed or user-provided recordings.

Include:

- Acoustic guitar.
- Indie rock.
- Distorted guitar.
- Pop.
- Blues.
- Jazz.
- Songs with extended chords.
- Songs with key changes.
- Songs with variable tempo.
- Instrumental recordings.
- Recordings with prominent vocals.

Use manually verified reference annotations where possible.

Measure:

- Duration-weighted chord recognition accuracy.
- Chord boundary timing error.
- Beat tracking accuracy.
- Key recognition accuracy.
- Lyrics transcription error.
- Lyrics alignment accuracy.
- Processing time.
- Memory consumption.

Investigate public evaluation datasets including GuitarSet and Tiny AAM.

### Music theory unit testing

Test:

- Note-to-fret mapping.
- String tuning.
- Chord construction.
- Triad inversions.
- Enharmonic equivalence.
- CAGED shape mapping.
- Pentatonic scale generation.
- Transposition.
- Chord tones outside the selected scale.
- Key changes.
- Voice-leading calculations.

### Exercise generation testing

Verify that:

- Every generated note maps to a valid string and fret.
- Exercises respect the selected fret range.
- Exercises respect string group constraints.
- Target notes belong to the intended chord.
- Connecting notes satisfy the selected harmonic rules.
- Notes remain within the selected rhythmic framework.
- Exercises do not exceed the selected song section.
- Identical seeds produce identical results.
- Unsupported or uncertain chords are handled safely.
- Generated exercises remain physically playable.

### Playback testing

Verify synchronisation during:

- Normal playback.
- Pausing and resuming.
- Seeking forwards and backwards.
- Playback speed changes.
- Looping.
- Buffering.
- Variable tempo.
- Switching songs.

Use deterministic mock playback clocks for automated testing.

---

# Implementation roadmap

These phases describe the original product plan. See the [roadmap](docs/roadmap.md) for product direction and [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) for delivery order.

## 29. Phase 0: Discovery and technical evaluation

Deliverables:

- Existing repository audit.
- Architecture proposal.
- Dependency and licensing assessment.
- Model compatibility investigation.
- Chord recognition benchmark.
- Lyrics transcription benchmark.
- Initial deployment feasibility assessment for the GX10.

Compare chordotomy and ChordMini first.

Investigate SheetSage2 as an additional candidate rather than making it a prerequisite.

Select an initial recognition engine based on measured results.

## 30. Phase 1: Local audio analysis proof of concept

Deliverables:

- Local audio upload.
- Working chord recognition.
- Normalised chord timeline.
- Beat and key information.
- Basic lyrics transcription.
- Analysis job progress.
- Cached analysis results.
- JSON export.

Acceptance criteria:

- A user can analyse a local recording.
- The application produces usable timestamped chords.
- Lyrics and chord analysis can run independently.
- Results can be inspected and corrected.
- Analysis can be repeated without modifying the frontend.

## 31. Phase 2: Modernised Play Along experience

Deliverables:

- Integration with existing playback functionality.
- Synchronised chord overlays.
- Synchronised lyrics.
- Editable chord timeline.
- Song library.
- Guitar chord diagrams.
- Playback speed and section looping.
- Analysis import and export.

Acceptance criteria:

- Existing useful functionality remains available.
- Chords and lyrics remain synchronised during playback.
- Manual corrections persist.
- Previously analysed songs can be reopened.
- Analysis failures do not make the entire application unusable.

This completes Milestone 1.

## 32. Phase 3: Music theory and fretboard foundation

Deliverables:

- TypeScript music theory engine.
- Guitar fretboard mapping.
- CAGED position mapping.
- Triad generation.
- Pentatonic scale generation.
- Interactive fretboard.
- Dynamic chord-tone highlighting.

Acceptance criteria:

- Chord tones are correctly highlighted as the music changes.
- Users can select fretboard regions and string groups.
- Chord tones outside the pentatonic scale remain visible.
- Music theory functionality is covered by automated tests.

## 33. Phase 4: Scrolling tablature and basic exercises

Deliverables:

- Animated scrolling tablature.
- Playback-synchronised note events.
- Root note exercises.
- Triad exercises.
- Rhythm configuration.
- Position constraints.
- Exercise regeneration.
- Practice section looping.

Acceptance criteria:

- Generated exercises remain synchronised with playback.
- Exercises are playable within selected constraints.
- Users can practise the same passage repeatedly.
- The interface clearly distinguishes generated exercises from original transcriptions.

## 34. Phase 5: Melodic improvisation

Deliverables:

- Voice-leading algorithms.
- Nearest chord-tone exercises.
- Pentatonic connecting phrases.
- Variable rhythmic patterns.
- Difficulty settings.
- Guided improvisation.
- Reduced guidance modes.

Acceptance criteria:

- Generated phrases resolve meaningfully onto chord tones.
- Exercises adapt to chord and key changes.
- Users can generate alternative phrases.
- Exercises demonstrate musical relationships rather than merely displaying scale patterns.

This completes Milestone 2.

---

# Future opportunities

## 35. Potential extensions

The following are explicitly outside the initial scope:

- Removing or reducing the original guitar using stem separation.
- Custom backing track mixes.
- Original solo transcription.
- MIDI export.
- Guitar Pro import and export.
- Microphone-based guitar note detection.
- Audio interface integration.
- Real-time performance feedback.
- Adaptive difficulty.
- Practice history.
- Personalised exercises.
- Progress tracking.
- Alternative guitar tunings.
- Bass guitar practice.
- Additional instruments.
- AI-generated explanations of harmonic concepts.

These should only be prioritised once the core playback and practice experience is reliable.

Do not introduce real-time performance scoring prematurely.

---

# Instructions for Codex

## 36. Initial assignment

Begin with discovery and research rather than immediately rewriting the application.

1. Inspect the existing TwangLab repository.
2. Document the current architecture and working functionality.
3. Investigate the referenced open-source projects.
4. Identify reusable implementations.
5. Evaluate local inference compatibility.
6. Establish a representative audio test corpus.
7. Benchmark chord recognition candidates.
8. Propose the shared song analysis schema.
9. Produce an incremental implementation plan.
10. Identify technical risks, blockers and decisions requiring approval.

Create or update the following documents:

- `AGENTS.md`
- `docs/current-state.md`
- `docs/architecture.md`
- `docs/model-evaluation.md`
- `docs/licensing.md`
- `docs/roadmap.md`

Do not undertake a wholesale rewrite, commit to a particular AI model, or introduce major infrastructure before completing this discovery phase.

Subsequent implementation should proceed through small, independently testable increments.

Keep the application working throughout development.

## 37. Definition of success

The project succeeds when a guitarist can take a song they enjoy, obtain a useful harmonic analysis, play along with synchronised chords and lyrics, and then use the same recording to practise finding chord tones, connecting triads and improvising melodically across the fretboard.

The application should help guitarists move beyond memorising shapes and towards understanding and playing music.

**Follow the chords. Find your own notes.**

## **A few important decisions behind this specification**

**Chordotomy is particularly promising as the first technical experiment.** Its model engine already provides timestamped chords, beat information, inversions, alternative predictions and key regions in JSON. It also includes evaluation tooling and Codex-compatible skills. That could substantially reduce the amount of infrastructure you need to build yourself.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://pypi.org\&sz=32)

PyPI+1



**ChordMiniApp deserves a proper code review before rebuilding the existing application.** It already implements much of what we want for Milestone 1, including synchronised lyrics, chord editing, guitar diagrams and playback-synchronised visualisation. There may be considerably more worth reusing than just its recognition models.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub



I've made three deliberate architectural choices that Codex should validate rather than blindly implement:

- A Python analysis backend and TypeScript music theory engine.
- Deterministic exercise generation rather than LLM-generated guitar tablature.
- A shared song analysis format that serves both playback and guitar practice.

The outstanding limitation is that your original repository returned a 404 during our earlier investigation. I have therefore made the repository audit the first assignment rather than prescribing changes to code I haven't inspected.

I would save this specification as `PROJECT_SPEC.md` in the repository and have Codex derive a shorter `AGENTS.md` containing the permanent development rules.

The most important thing to preserve throughout development is the educational proposition: **we are not building another application that teaches guitarists to copy solos. We are building one that teaches them how to create their own.**