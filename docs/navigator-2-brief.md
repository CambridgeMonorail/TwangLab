> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Navigator practice](navigator.md)

I'd give Codex the following as a focused development brief. The emphasis is on improving the existing Navigator rather than replacing it, and on making musicality a measurable part of the generation process rather than simply adding more notes or random variation.

# Navigator 2.0: From Chord-Tone Navigation to Musical Improvisation

## 1. Project context

Existing application:

[https://github.com/CambridgeMonorail/TwangLab](https://github.com/CambridgeMonorail/TwangLab)

The Navigator is an existing feature that generates synchronised scrolling guitar tablature using chord tones and pentatonic scale notes.

Its purpose is to teach guitarists how to navigate the fretboard, follow chord changes, connect triads and develop melodic improvisation skills whilst playing along with real music.

The underlying concept is sound, but the current generated exercises are insufficiently musical.

Observed problems include:

- Exercises are predominantly restricted to the first few frets.
- Excessive use of open strings and lower-register notes.
- Limited exploration of CAGED positions.
- Repetitive melodic patterns.
- Insufficient rhythmic variation.
- Limited sense of musical phrasing.
- Little development of melodic ideas across chord changes.
- Absence of expressive guitar techniques.
- Generated lines feel like mechanical exercises rather than something a guitarist would naturally play.

The objective is to evolve the Navigator from a note-selection and fretboard pathfinding algorithm into a musically intelligent guitar practice engine.

**The Navigator should think in phrases, not individual notes.**

---

## 2. Educational objectives

The Navigator should help guitarists develop the ability to:

- Follow chord changes whilst improvising.
- Identify chord tones within familiar pentatonic positions.
- Recognise and connect triads across the fretboard.
- Understand the relationship between CAGED shapes and pentatonic scales.
- Target thirds, fifths and roots intentionally.
- Use common tones and voice leading.
- Connect neighbouring fretboard positions.
- Develop rhythmic and melodic motifs.
- Create tension and resolution.
- Use expressive guitar techniques.
- Construct musical phrases and solos.
- Progress from guided exercises towards independent improvisation.

The underlying educational philosophy remains:

**The pentatonic scale provides the vocabulary, but the chords tell you which notes to aim for.**

However, selecting harmonically correct notes is only the starting point. Rhythm, phrasing, articulation, melodic development and silence are equally important.

---

## 3. Initial assignment: audit the existing implementation

Before implementing changes, inspect the current Navigator architecture.

Identify:

- How candidate notes are generated.
- How fretboard positions are selected.
- How the initial fret range is determined.
- Whether open strings receive preferential scoring.
- How movement between notes is scored.
- How chord tones and passing notes are selected.
- How rhythmic subdivisions are generated.
- Whether generation operates on individual notes, chords, bars or longer phrases.
- How the underlying key and pentatonic scale are determined.
- How generated tablature is represented.
- How tablature synchronisation is implemented.
- Existing configuration options.
- Existing music theory utilities.
- Existing tests.

Determine the actual cause of the observed low-fret bias.

Potential causes include:

- Hardcoded fret ranges.
- Initial position selection.
- Excessive penalties for fret movement.
- Candidate ordering.
- Tie-breaking behaviour.
- Excessive preference for open strings.
- Lack of phrase-level planning.
- Failure to consider alternative registers.

These are hypotheses, not confirmed defects.

Document findings before making significant architectural changes.

Preserve existing working functionality and reuse existing components where appropriate.

---

## 4. Proposed generation architecture

Separate generation into three logical stages.

### Stage 1: Musical phrase planner

Determine what the phrase should sound like.

Responsible for:

- Pitch selection.
- Harmonic targets.
- Melodic motifs.
- Rhythmic patterns.
- Phrase boundaries.
- Repetition and variation.
- Melodic contour.
- Tension and resolution.
- Musical intensity.
- Rests and sustained notes.

### Stage 2: Guitar fretboard navigator

Determine where the phrase should be played.

Responsible for:

- String and fret selection.
- CAGED positions.
- Triad inversions.
- String groups.
- Physical playability.
- Position changes.
- Register selection.
- Voice leading.
- Fretboard exploration.

### Stage 3: Performance and articulation engine

Determine how the phrase should be played.

Responsible for:

- Slides.
- Hammer-ons.
- Pull-offs.
- Bends.
- Vibrato.
- Double stops.
- Accents.
- Note articulation.
- Optional dynamics.

These stages should collaborate rather than operate as completely isolated processes. If a planned phrase cannot be mapped onto the guitar within the selected constraints, the planner should be able to generate an alternative.

Avoid introducing unnecessary abstractions, but maintain a clear separation between musical intent and physical fretboard placement.

---

## 5. Generate phrases rather than isolated notes

The generator should operate across meaningful musical windows.

Initially support:

- One-bar phrases.
- Two-bar phrases.
- Four-bar phrases.
- Eight-bar sections.
- Longer sixteen-bar developments.

A phrase may begin before a chord change and resolve after it.

Do not automatically restart melodic generation whenever the underlying chord changes.

The generator should consider:

- Previous musical ideas.
- Current harmony.
- Upcoming harmony.
- Available rhythmic space.
- Intended phrase destination.
- Current fretboard position.
- Desired future position.

Where possible, plan target notes and phrase destinations before selecting connecting notes.

### Example

Rather than generating:

- A valid note over chord one.
- Another valid note over chord one.
- A valid note over chord two.

Generate:

- An opening melodic idea.
- A connecting phrase.
- An intentional resolution onto a meaningful chord tone.
- A response or variation.

The distinction is fundamental.

---

## 6. Introduce a musical phrase grammar

Implement reusable, composable musical phrase strategies.

| Strategy               | Description                                                    |
| ---------------------- | -------------------------------------------------------------- |
| Triad arpeggio         | Explore chord tones in ascending, descending or mixed order    |
| Triad fragment         | Use two or three notes from a triad                            |
| Motif                  | Establish a short recognisable melodic idea                    |
| Motif repetition       | Repeat an established musical idea                             |
| Motif variation        | Retain the identity of a phrase whilst changing selected notes |
| Call and response      | Generate a questioning phrase followed by an answering phrase  |
| Ascending sequence     | Repeat a melodic pattern progressively higher                  |
| Descending sequence    | Repeat a melodic pattern progressively lower                   |
| Common-tone connection | Retain a note shared by successive chords                      |
| Semitone resolution    | Resolve into an upcoming chord tone by a semitone              |
| Anticipation           | Introduce a note from the upcoming harmony                     |
| Delayed resolution     | Resolve shortly after the chord change                         |
| Pedal note             | Repeat a stable pitch whilst the harmony changes               |
| Octave displacement    | Repeat a musical idea in another register                      |
| Pentatonic run         | Connect harmonic targets using a short scale-based phrase      |
| Sustained resolution   | End a phrase with a longer expressive note                     |
| Deliberate silence     | Leave space between musical ideas                              |

These should be parameterised strategies, not a collection of hardcoded guitar licks.

Strategies should be capable of combining with one another.

For example:

- Establish a motif.
- Repeat it over the next chord.
- Adapt its final note.
- Move into a neighbouring CAGED position.
- Resolve onto the third of the next chord.
- Leave a rest.

---

## 7. Motif development

Motif development should be a central feature.

A motif can be represented by:

- Relative pitch intervals.
- Rhythmic durations.
- Accent positions.
- Melodic contour.
- Harmonic function.
- Optional articulation.

Support transformations including:

- Exact repetition.
- Transposition.
- Rhythmic variation.
- Extension.
- Truncation.
- Altered ending.
- Octave displacement.
- Direction reversal where musically appropriate.
- Adaptation to the current chord.

When adapting a motif to a different chord, preserve its recognisable musical identity wherever possible.

Do not introduce random variation simply to avoid repetition.

Distinguish between intentional musical repetition and accidental algorithmic monotony.

---

## 8. Harmonic intelligence

Continue using actual chord tones as the principal harmonic targets.

For major and minor chords, prioritise:

- Root.
- Third.
- Fifth.

Support additional chord tones where appropriate for more advanced exercises.

The underlying major or minor pentatonic scale should provide the principal connecting vocabulary.

However, the generator must not exclude important chord tones simply because they fall outside the selected pentatonic scale.

### Example progression

A | C | G | Em

Using C major pentatonic:

C, D, E, G, A.

| Chord | Chord tones | Outside the pentatonic scale |
| ----- | ----------- | ---------------------------- |
| A     | A, C♯, E    | C♯                           |
| C     | C, E, G     | None                         |
| G     | G, B, D     | B                            |
| Em    | E, G, B     | B                            |

This progression provides several interesting opportunities:

- Emphasise C♯ over A major.
- Resolve C♯ down to C when C major arrives.
- Retain E across A and C.
- Target B over G major.
- Retain B or G across G and Em.

The generator should actively identify opportunities such as these.

### Harmonic target selection

Avoid always resolving onto the root.

Thirds are particularly useful because they communicate chord quality.

Introduce target selection strategies for:

- Root emphasis.
- Third emphasis.
- Fifth emphasis.
- Common tones.
- Nearest chord tones.
- Characteristic chord tones.
- Semitone resolutions.
- Selected chord extensions in advanced modes.

### Harmonic tension

Do not assume every pentatonic note is equally suitable over every chord.

Consider:

- Note duration.
- Metric strength.
- Current chord.
- Upcoming chord.
- Resolution direction.
- Whether the note functions as a target or passing note.

A passing note may be entirely appropriate on a weak beat but less appropriate as a sustained resolution.

Handle borrowed chords, secondary dominants and key changes without forcing the entire recording into one static scale.

---

## 9. Fretboard geography and navigation

The Navigator should teach guitarists to explore the neck rather than repeatedly finding the cheapest available route.

Introduce explicit navigation strategies.

### Fixed position

Remain within a selected fretboard region.

Useful for learning how several chords relate within one position.

### Connect neighbouring CAGED positions

Move between adjacent chord and scale regions.

Useful for learning how familiar shapes overlap.

### Climb the neck

Gradually move towards higher fretboard positions.

For example:

- Establish a phrase around frets 3–5.
- Develop it around frets 5–8.
- Continue around frets 7–10.
- Resolve around frets 10–14.

### Descend the neck

Explore the same concept in reverse.

### Explore and return

Establish a familiar position, move away from it and return.

### Horizontal navigation

Generate phrases along one or a small number of strings.

Useful for breaking out of vertically oriented scale boxes.

### Octave exploration

Repeat related musical ideas in different registers.

### Full fretboard exploration

Generate a longer musical journey across the available neck.

Position changes must remain physically playable and musically purposeful.

Do not require movement simply to satisfy a fretboard coverage metric.

---

## 10. Position selection and register

Introduce explicit control over the initial position and desired register.

Potential options:

- Open position.
- Low register.
- Middle register.
- Upper register.
- Selected CAGED shape.
- Custom fret range.
- Automatic musical selection.

When automatic selection is enabled, evaluate multiple plausible starting positions.

Do not default to fret zero unless there is a musical or educational reason.

Lead guitar exercises should often favour the higher-pitched strings, whilst other exercises may deliberately explore lower string groups.

Support:

- Strings 1–3.
- Strings 2–4.
- Strings 3–5.
- Strings 4–6.
- Selected individual strings.
- All strings.

Ensure the user-selected fret range and string constraints are respected.

---

## 11. Rhythmic phrase generation

Rhythm should be treated as a primary musical parameter rather than an incidental property of note generation.

Introduce a library of reusable rhythmic patterns.

Support:

- Whole notes.
- Half notes.
- Quarter notes.
- Eighth notes.
- Sixteenth notes.
- Triplets.
- Swing.
- Syncopation.
- Dotted rhythms.
- Offbeat starts.
- Sustained notes.
- Deliberate rests.
- Mixed rhythmic durations.

Examples of phrase characteristics:

- Short opening phrase followed by silence.
- Repeated rhythmic motif.
- Offbeat anticipation of the next chord.
- Fast connecting notes followed by a sustained target.
- Question-and-answer rhythmic patterns.
- Gradual increase in note density.

Do not require a note on every available subdivision.

### Timing requirements

Use the analysed beat timeline.

Do not assume:

- Constant tempo.
- Every chord lasts one bar.
- Every song uses 4/4.
- Every phrase begins on a downbeat.

Where reliable beat information is unavailable, provide a documented fallback.

Keep generated exercises synchronised with the recording.

---

## 12. Guitar-specific articulation

Extend the exercise representation and tablature rendering to support expressive guitar techniques.

| Technique        | Example notation          | Purpose                     |
| ---------------- | ------------------------- | --------------------------- |
| Ascending slide  | 5/7                       | Connect notes and positions |
| Descending slide | 7\5                       | Descend smoothly            |
| Hammer-on        | 5h7                       | Ascending legato            |
| Pull-off         | 7p5                       | Descending legato           |
| Bend             | 7b9                       | Bend into a target pitch    |
| Bend release     | 7b9r7                     | Expressive return           |
| Vibrato          | 8\~\~\~                   | Expressive sustained note   |
| Double stop      | Simultaneous fret numbers | Two-note harmonic phrasing  |

Techniques must be generated intentionally.

### Slides

- Must connect notes on the same string.
- Should have a meaningful destination.
- May facilitate a position change.

### Hammer-ons

- Must move to a higher fret on the same string.
- Must respect realistic finger stretches.
- Should suit the rhythmic context.

### Pull-offs

- Must move to a lower fret on the same string.
- Must respect physical playability.

### Bends

- Must specify the intended target pitch.
- Must respect string, fret and difficulty constraints.
- Should resolve towards an appropriate harmonic target.
- Must distinguish the fretted pitch from the sounding target pitch.

### Vibrato

- Should generally be applied to sustained notes.
- Should not be added indiscriminately.

### Double stops

- Must be physically playable.
- Must use different strings.
- Must have a meaningful harmonic relationship.

Do not simply apply random articulations to an already generated sequence.

Articulation should contribute to the musical intent of the phrase.

---

## 13. Musical style profiles

Introduce configurable playing style profiles.

These should initially be weighted rule sets, not additional AI models.

| Style              | Musical characteristics                                                                |
| ------------------ | -------------------------------------------------------------------------------------- |
| Melodic rock       | Lyrical phrases, sustained notes, expressive bends and strong resolutions              |
| Blues              | Call and response, repetition, minor pentatonic vocabulary and expressive articulation |
| Classic rock       | Triad fragments, pentatonic runs, slides and double stops                              |
| Indie              | Repeated motifs, economical melodies and occasional open-string ideas                  |
| Funk               | Syncopation, short notes, rhythmic repetition and space                                |
| Country            | Major pentatonic vocabulary, double stops and melodic approaches                       |
| Jazz-inspired      | Voice leading, thirds, sevenths and more sophisticated harmonic approaches             |
| Progressive rock   | Longer melodic development, sequences and register changes                             |
| Technical practice | Systematic triad exploration, inversions and fretboard navigation                      |

Each profile may influence:

- Phrase length.
- Note density.
- Rhythmic vocabulary.
- Melodic contour.
- Preferred register.
- Harmonic target selection.
- Motif repetition.
- Position movement.
- Articulation.
- Use of silence.
- Tension and resolution.

Style profiles should remain subordinate to the selected educational objective.

For example, a beginner blues exercise should not become technically difficult simply because the style profile favours expressive bends.

Initially prioritise melodic rock, blues and technical practice.

---

## 14. Musical development across longer sections

Introduce the concept of a musical development arc.

A generated exercise should be capable of having a beginning, middle and end.

An illustrative sixteen-bar structure:

| Section    | Musical intention                                 |
| ---------- | ------------------------------------------------- |
| Bars 1–4   | Establish a simple melodic motif                  |
| Bars 5–8   | Develop and vary the motif                        |
| Bars 9–12  | Increase intensity or move into a higher register |
| Bars 13–16 | Resolve and conclude                              |

Musical intensity may be influenced by:

- Note density.
- Register.
- Phrase length.
- Rhythmic complexity.
- Dynamics.
- Articulation.
- Harmonic tension.

Not every exercise needs this structure.

Short technical exercises may deliberately remain repetitive, but longer improvisation exercises should exhibit musical development.

---

## 15. Improve the scoring algorithm

Review the existing scoring implementation.

The shortest physical path through the fretboard is not necessarily the most musical path.

Separate hard constraints from musical preferences.

### Hard constraints

Generated exercises must:

- Use valid string and fret combinations.
- Respect configured fret ranges.
- Respect selected string groups.
- Remain physically playable.
- Respect timing constraints.
- Use valid articulation combinations.
- Respect the selected difficulty.
- Satisfy the harmonic rules of the exercise mode.

### Musical preferences

Evaluate candidate phrases according to:

- Harmonic resolution.
- Melodic coherence.
- Rhythmic interest.
- Motif development.
- Voice leading.
- Melodic contour.
- Stylistic suitability.
- Fretboard exploration.
- Educational value.
- Articulation.
- Appropriate physical movement.

An illustrative scoring distribution:

| Criterion                    | Initial weighting |
| ---------------------------- | ----------------- |
| Harmonic resolution          | 25%               |
| Melodic phrasing             | 20%               |
| Rhythmic interest            | 15%               |
| Motif development            | 15%               |
| Physical movement preference | 10%               |
| Fretboard exploration        | 10%               |
| Articulation                 | 5%                |

These are experimental starting values, not validated musical metrics.

Weights should vary according to the selected exercise mode and playing style.

### Undesirable behaviours

Penalise:

- Unintended concentration in the lowest fretboard positions.
- Excessive open-string usage.
- Repetitive note sequences without musical purpose.
- Constant ascending or descending scale runs.
- Identical rhythmic patterns in every bar.
- Unnecessary large jumps.
- Excessive string crossing.
- Continuous playing without rests.
- Resolving every phrase to the root.
- Starting a new phrase at every chord change.
- Position changes without musical or educational purpose.

Avoid solving monotony through uncontrolled randomness.

---

## 16. Candidate generation and search

Investigate appropriate generation techniques, including:

- Phrase grammars.
- Weighted rule systems.
- Seeded probabilistic selection.
- Dynamic programming.
- Beam search.
- Graph-based fretboard navigation.
- Constraint-based generation.

A possible generation process:

1. Select a musical development strategy.
2. Select a phrase length and rhythmic pattern.
3. Identify harmonic target opportunities.
4. Select or adapt a motif.
5. Generate candidate pitch sequences.
6. Map candidates onto the fretboard.
7. Reject physically invalid candidates.
8. Evaluate musical and educational suitability.
9. Apply appropriate articulations.
10. Select a high-quality candidate.
11. Continue developing the musical idea.

Avoid greedily selecting the cheapest next note without considering the wider phrase.

Keep generation reproducible through a configurable random seed.

---

## 17. Navigator configuration

Extend the existing Navigator settings without overwhelming the user.

### Primary settings

- Practice objective.
- Playing style.
- Difficulty.
- Fretboard navigation strategy.
- Starting position.
- Note density.

### Advanced settings

- Selected CAGED position.
- Fret range.
- String group.
- Rhythmic vocabulary.
- Harmonic emphasis.
- Phrase length.
- Position exploration.
- Allowed techniques.
- Random seed.

### Practice objectives

- Follow the roots.
- Explore triads.
- Connect triads.
- Practise voice leading.
- Connect CAGED positions.
- Explore the pentatonic scale.
- Generate melodic phrases.
- Guided improvisation.

Provide sensible presets.

A guitarist should be able to generate a useful exercise without configuring every parameter.

---

## 18. Suggested presets

### Beginner: Find the chord tones

- Fixed position.
- Quarter notes and half notes.
- Limited string group.
- High chord-tone emphasis.
- Minimal articulation.
- Frequent rests.

### Intermediate: Connect the triads

- Neighbouring CAGED positions.
- Mixed quarter and eighth notes.
- Common-tone connections.
- Semitone resolutions.
- Slides and basic legato.

### Melodic rock improvisation

- Medium or upper register.
- Motif development.
- Sustained target notes.
- Pentatonic connections.
- Expressive slides, bends and vibrato.
- Longer musical phrases.

### Blues phrasing

- Call and response.
- Repeated motifs.
- Swing and triplet vocabulary.
- Minor pentatonic connections.
- Expressive articulation.
- Deliberate silence.

### Escape the pentatonic box

- Horizontal navigation.
- Adjacent CAGED positions.
- Limited string groups.
- Intentional position changes.
- Repeated motifs across different registers.

### Fretboard journey

- Longer exercise.
- Multiple CAGED positions.
- Ascending and descending development.
- Register changes.
- Motif repetition and variation.

---

## 19. Extend the generated exercise data model

Inspect the existing representation before introducing changes.

The model should eventually distinguish:

- Musical pitch.
- Physical guitar position.
- Harmonic role.
- Rhythmic duration.
- Phrase membership.
- Motif membership.
- Articulation.
- Educational intent.

Illustrative TypeScript interfaces:

```
type NoteRole =
  | "root"
  | "third"
  | "fifth"
  | "extension"
  | "passing"
  | "anticipation"
  | "approach";

type Articulation =
  | "picked"
  | "slide"
  | "hammer-on"
  | "pull-off"
  | "bend"
  | "bend-release"
  | "vibrato";

interface NavigatorNote {
  id: string;
  start: number;
  duration: number;

  midiNote: number;
  noteName: string;

  string: number;
  fret: number;

  role: NoteRole;
  chordEventId: string;

  phraseId: string;
  motifId?: string;

  articulation?: Articulation;
  targetMidiNote?: number;
  targetFret?: number;

  explanation?: string;
}

interface NavigatorPhrase {
  id: string;
  start: number;
  end: number;

  strategy: string;
  motifId?: string;

  notes: NavigatorNote[];

  intendedRegister?: string;
  intendedResolution?: string;

  explanation?: string;
}
```

These interfaces are conceptual rather than mandatory.

The final model must support simultaneous notes, rests, bend targets, sustained notes and technique-specific timing.

Preserve compatibility with existing saved exercises where practical.

---

## 20. Improve the scrolling tablature experience

Extend the existing Navigator visualisation to communicate musical intent.

Support:

- Standard guitar articulation notation.
- Note durations.
- Rests.
- Simultaneous notes.
- Phrase boundaries.
- Motif repetitions.
- Position changes.
- Current and upcoming chord targets.
- Optional interval labels.
- Optional phrase explanations.

Maintain a fixed playhead and synchronisation with the existing media playback system.

Avoid overwhelming the guitarist with visual information.

Provide sufficient lookahead to prepare for position changes and upcoming techniques.

Where a significant position change is required, provide advance visual guidance.

Maintain accessibility and responsive layouts.

---

## 21. Improve integration with the fretboard visualisation

The existing fretboard visualisation should complement the Navigator.

Consider displaying:

- Current hand position.
- Upcoming hand position.
- Current target note.
- Upcoming target note.
- Relevant triad.
- Active CAGED region.
- Available pentatonic connecting notes.
- Suggested movement between positions.

The fretboard should not merely show every theoretically available note.

It should help explain the specific musical route suggested by the Navigator.

Allow the user to switch between:

- Full harmonic map.
- Current position.
- Current phrase.
- Target notes only.

---

## 22. Audible phrase preview

Introduce an optional audible preview of generated exercises.

This should be an early development priority because musical quality cannot be adequately evaluated from tablature alone.

Support:

- Playback of the generated melody.
- Synchronisation with the original recording where practical.
- Independent guide melody volume.
- Optional metronome.
- Previewing a selected phrase.
- Repeating a selected phrase.
- Muting the guide melody during independent practice.

Investigate:

- Web Audio API.
- Tone.js.
- Suitable guitar SoundFonts.
- Existing audio playback utilities.

An initial implementation may use a simple synthesised or sampled guitar sound.

Prioritise accurate timing and clear pitch reproduction over photorealistic guitar synthesis.

Later implementations may reproduce bends, slides, legato and dynamics more convincingly.

---

## 23. Listen, imitate, vary, improvise

Introduce a future educational workflow based on four stages.

### Listen

The application demonstrates a generated phrase.

### Imitate

The guitarist repeats the phrase with scrolling tablature.

### Vary

The Navigator generates a related phrase with a different ending, rhythm or position.

### Improvise

The application removes some guidance whilst retaining the harmonic targets.

This should help users internalise musical ideas rather than become dependent on reading scrolling tablature.

---

## 24. Educational explanations

Provide optional concise explanations of important musical decisions.

Examples:

- Target the major third of the upcoming chord.
- Retain this common tone across the chord change.
- Resolve down a semitone into the next triad.
- Connect these targets using the pentatonic scale.
- Repeat the motif with a different ending.
- Slide into the neighbouring CAGED position.
- Leave space before answering the phrase.
- Sustain this note across the chord change.
- Repeat the idea an octave higher.

Generate explanations from the actual musical decisions made by the engine.

Do not introduce an LLM dependency solely to explain deterministic music theory operations.

Keep explanations optional and avoid distracting the guitarist during playback.

---

## 25. Exercise regeneration and variation

Allow the user to:

- Generate a new exercise.
- Retain a preferred exercise.
- Regenerate a selected phrase.
- Create a variation of an existing phrase.
- Repeat an exercise in another position.
- Change the rhythmic treatment.
- Simplify an exercise.
- Increase its difficulty.

Preserve reproducibility through stored generation seeds and configuration.

A variation should retain a recognisable relationship to its source phrase.

Regeneration and variation should be distinct operations.

---

## 26. Optional future AI integration

Do not introduce additional AI model dependencies as part of the initial implementation.

The deterministic engine should remain the foundation.

A future symbolic melody provider could generate melodic ideas conditioned on:

- Chord progression.
- Key.
- Tempo.
- Playing style.
- Phrase length.
- Difficulty.
- Musical development strategy.

Potential output formats include:

- MIDI.
- ABC notation.
- Structured pitch and duration events.

Any AI-generated phrase must pass through the same harmonic validation, fretboard mapping and physical playability checks.

The application must continue to work without an AI melody provider.

---

## 27. Relevant libraries and reference implementations

Investigate existing implementations before developing equivalent functionality.

### Music theory

Tonal:

[https://github.com/tonaljs/tonal](https://github.com/tonaljs/tonal)

Use for note, interval, scale and chord operations where appropriate.

### Guitar tablature and notation

alphaTab:

[https://github.com/CoderLine/alphaTab](https://github.com/CoderLine/alphaTab)

Investigate representations and rendering of guitar-specific techniques, note durations, bends, slides and tablature.

MuseScore:

[https://github.com/musescore/MuseScore](https://github.com/musescore/MuseScore)

Useful as a reference for musical notation and articulation representations.

### Audio playback

Tone.js:

[https://github.com/Tonejs/Tone.js](https://github.com/Tonejs/Tone.js)

Investigate scheduling, synthesised playback, musical timing and transport functionality.

Web Audio API:

[https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

### Symbolic music

Magenta.js:

[https://github.com/magenta/magenta-js](https://github.com/magenta/magenta-js)

Investigate symbolic music generation and representation as a potential future reference.

YuE2-Studio:

[https://github.com/timoncool/YuE2-Studio](https://github.com/timoncool/YuE2-Studio)

Investigate symbolic score representations and music generation architecture where relevant.

Do not adopt these libraries without reviewing compatibility, maintenance status, licensing and the existing application architecture.

---

## 28. Testing requirements

### Harmonic correctness

Verify that:

- Target notes belong to the intended chord.
- Major and minor thirds are correctly distinguished.
- Notes outside the pentatonic scale are permitted when harmonically appropriate.
- Common tones are correctly identified.
- Semitone resolutions are correctly calculated.
- Key changes are respected.
- Sustained notes across chord changes are evaluated appropriately.

### Physical playability

Verify that:

- Every note has a valid string and fret.
- Selected fret ranges are respected.
- Selected string groups are respected.
- Slides occur on the same string.
- Hammer-ons and pull-offs have valid directions.
- Bends have valid target pitches.
- Simultaneous notes are physically playable.
- Position changes allow sufficient time for movement.

### Rhythm

Verify that:

- Notes align with the selected rhythmic vocabulary.
- Rests are represented correctly.
- Sustained notes have appropriate durations.
- Variable tempo is supported.
- Exercises remain within selected section boundaries.
- Looping and seeking remain synchronised.

### Musical development

Verify that:

- Motifs can be repeated.
- Variations retain identifiable characteristics.
- Phrases can span multiple chords.
- Different strategies generate meaningfully different exercises.
- Different style profiles produce different musical characteristics.
- Position exploration is not systematically biased towards low frets.

### Reproducibility

Verify that identical input data, configuration and seeds produce identical results.

### Regression testing

Preserve existing Navigator behaviour where explicitly selected.

Ensure existing chord overlays, playback, lyrics and fretboard functionality remain unaffected.

---

## 29. Musical evaluation

Automated tests can establish correctness and playability, but they cannot fully establish musical quality.

Create a small musical evaluation suite.

Include progressions such as:

- Am | F | C | G
- A | C | G | Em
- C | Am | F | G
- Em | C | G | D
- Dm | G | C | Am
- A twelve-bar blues
- Progressions containing borrowed chords
- Progressions containing key changes

Generate several exercises for each progression using different styles and navigation strategies.

Provide an audible preview for evaluation.

Assess:

- Does the phrase sound musical?
- Does it have a recognisable rhythmic identity?
- Does it develop an idea?
- Does it resolve convincingly?
- Is the fretboard route comfortable?
- Does it teach a useful musical relationship?
- Does it sound different from a mechanical scale exercise?
- Would a guitarist genuinely want to play it?

Where practical, export generated examples as JSON, tablature and audio for comparison.

Retain representative examples as regression fixtures.

Do not rely exclusively on numerical scoring to assess musicality.

---

## 30. Implementation priorities

### Phase 1: Remove geographical bias

- Audit existing generation and scoring.
- Identify the cause of low-fret concentration.
- Introduce explicit position selection.
- Support multiple starting registers.
- Introduce fixed-position and position-exploration strategies.
- Validate full fretboard mapping.

### Phase 2: Introduce musical rhythm

- Add rhythmic phrase templates.
- Add rests.
- Add sustained notes.
- Add mixed durations.
- Add offbeat phrase starts.
- Preserve beat synchronisation.

### Phase 3: Introduce phrase-level generation

- Generate across multiple chords.
- Introduce harmonic destinations.
- Introduce motifs.
- Introduce repetition and variation.
- Introduce common-tone connections.
- Introduce semitone resolutions.
- Introduce phrase-level scoring.

### Phase 4: Audible evaluation

- Implement guide melody playback.
- Support phrase previews.
- Add guide melody volume.
- Create musical evaluation fixtures.
- Compare generated exercises against the previous implementation.

### Phase 5: Guitar articulation

- Extend the exercise data model.
- Implement slides.
- Implement hammer-ons.
- Implement pull-offs.
- Introduce bends and vibrato.
- Update scrolling tablature.
- Validate physical playability.

### Phase 6: Playing styles and longer development

- Introduce melodic rock and blues profiles.
- Introduce technical practice profiles.
- Introduce longer musical development arcs.
- Add call and response.
- Add register development.
- Add further style profiles based on evaluation.

### Phase 7: Educational refinement

- Add optional phrase explanations.
- Add listen and imitate workflows.
- Add motif variation exercises.
- Add reduced-guidance modes.
- Improve position-change guidance.

Implement incrementally.

Each phase should produce a usable improvement to the existing application.

---

## 31. Definition of done

The improved Navigator should:

- Generate harmonically appropriate guitar phrases.
- Explore the full configured fretboard.
- Support intentional CAGED position changes.
- Produce rhythmically varied exercises.
- Include deliberate rests and sustained notes.
- Develop motifs across chord changes.
- Target meaningful chord tones.
- Connect targets using appropriate pentatonic vocabulary.
- Support physically playable guitar articulations.
- Generate distinct musical variations.
- Support audible phrase previews.
- Explain important musical decisions where requested.
- Remain synchronised with the original recording.
- Preserve existing application functionality.
- Remain independently testable and reproducible.

Most importantly, the generated exercises should sound like something a guitarist might genuinely choose to play.

---

## 32. Development instructions

Use the existing repository and architecture as the starting point.

Follow established project conventions.

Where appropriate, use:

- React functional components.
- Strict TypeScript.
- Pure music theory functions.
- Named exports.
- Tailwind CSS.
- shadcn/ui.
- Vitest.
- Playwright.

Keep generation logic independent of React presentation components.

Avoid introducing unnecessary infrastructure or additional AI dependencies.

Document significant architectural decisions.

Do not undertake a wholesale rewrite of the Navigator without first establishing why its current implementation cannot support the proposed improvements.

Start by addressing the low-fret bias, rhythmic monotony and lack of phrase-level planning.

## Final guiding principle

The Navigator is not a tool for generating the maximum number of theoretically correct notes.

It is a tool for teaching guitarists how to make musical decisions.

A three-note phrase with an interesting rhythm, meaningful resolution and expressive articulation is often more valuable than a sixteen-note scale run.

**Teach the guitarist to make music, not merely navigate a collection of valid notes.**

## **What I'd prioritise above everything else**

If Codex implements only five improvements in its next development cycle, I'd choose these:

| Priority | Improvement                                  | Expected benefit                                      |
| -------- | -------------------------------------------- | ----------------------------------------------------- |
| P0       | Remove unintended low-fret bias              | Opens up the fretboard                                |
| P0       | Rhythmic patterns, rests and sustained notes | Immediate improvement in musicality                   |
| P0       | Phrase generation across chord changes       | Creates meaningful melodic movement                   |
| P1       | Motif repetition and variation               | Makes exercises sound composed rather than calculated |
| P1       | Audible phrase preview                       | Allows genuine musical evaluation                     |

I'd resist the temptation to implement all the playing styles and guitar techniques immediately. A convincing melodic phrase using just picked notes, triads and pentatonic connections would demonstrate that the underlying generation architecture is working.

Once that sounds good, adding slides, bends and vibrato will enhance something already musical rather than disguise something mechanical.

The proposed architecture, scoring weights and diagnosis of the low-fret bias are recommendations rather than findings from a source-code audit. Codex should validate them against the current implementation before making substantial changes.