> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Navigator practice](navigator.md)

The way a good guitarist combines triads and pentatonic scales is fundamentally different from simply switching between sets of available notes as each chord changes.

They tend to think in terms of **destinations, connecting phrases and familiar areas of the fretboard**.

The triads provide the destinations. The pentatonic scale provides the roads between them. CAGED provides the map.

I think understanding this distinction is essential to making the Navigator genuinely useful.

## **1. See the triads inside the pentatonic scale**

Let's take a common chord progression in A minor:

**Am | F | C | G**

The guitarist might use A minor pentatonic as their underlying vocabulary:

**A, C, D, E, G**

But each chord introduces different melodic targets.

| Chord | Root | Third | Fifth |
| ----- | ---- | ----- | ----- |
| Am    | A    | C     | E     |
| F     | F    | A     | C     |
| C     | C    | E     | G     |
| G     | G    | B     | D     |

Notice that F and B fall outside the A minor pentatonic scale. These are particularly useful notes because they help articulate the changing harmony.

Am

F

C

G

Frets 3–7Frets 5–9Frets 8–12

Root

Third and fifth

Pentatonic notes

Select different chords and fretboard regions. The underlying pentatonic vocabulary remains familiar whilst the harmonic targets change.

An experienced guitarist doesn't necessarily think of these as separate scales. They see familiar pentatonic patterns with particular notes becoming more significant as the harmony changes.

## **2. Aim for the next chord, not just the current chord**

This is probably the most important principle for the Navigator.

A guitarist might be playing over Am but already thinking about landing on the third of the upcoming F major chord.

For example:

Start on the root of Am, use pentatonic notes to create movement, then land on the major third of F.

The destination determines the phrase.

Instead of asking, "What note can I play next?", the generator should ask, "Where do I want this phrase to end, and how can I get there musically?"

## **3. Use different types of harmonic connections**

There are several common ways guitarists navigate chord changes.

**Common tones**

Am

# **C**

F

# **C**

Keep the same pitch whilst its harmonic function changes from minor third to fifth.

**Semitone resolution**

C

# **C**

G

# **B**

Move down a semitone into the major third of G.

**Whole-tone resolution**

Am

# **G**

F

# **F**

Use a pentatonic passing note to approach the next root.

**Pentatonic bridge**

F

# **A**

C

# **G**

Connect the third of F to the fifth of C using a short pentatonic phrase.

These should be explicit strategies within the Navigator.

They are much more educational than randomly choosing a valid note from the current chord.

## **4. Think horizontally as well as vertically**

A common problem for intermediate guitarists is becoming trapped in pentatonic boxes.

A guitarist who understands the neck can connect those positions by moving along a string, using slides and finding the next available triad in another region.

For example, the high E string contains these useful notes for our progression.

A single-string route can connect familiar pentatonic positions whilst introducing B as a target for G major.

Instead of selecting a new position arbitrarily, the guitarist uses a musical phrase to get there.

A slide, a short ascending run or a repeated motif becomes the mechanism for moving across the neck.

## **5. A practical example of moving through the progression**

Here's an illustrative lead guitar phrase over Am, F, C and G.

It begins around the fifth fret, climbs into a higher register and eventually resolves onto the third of G.

Chord tone

Pentatonic connection

Notice the musical logic:

- **Am:** Establish a melodic idea using C, D and E.
- **F:** Introduce F to acknowledge the chord change, then climb through G to A.
- **C:** Repeat the interval pattern of the opening phrase an octave higher, using C, D and E.
- **G:** Descend through D and C before resolving onto B, the major third.

The phrase has repetition, development, fretboard movement and harmonic resolution.

It isn't simply four independent exercises joined together.

## **6. How a guitarist chooses where to go next**

I'd suggest the Navigator should model several distinct approaches to movement.

| Approach                           | Musical purpose                               |
| ---------------------------------- | --------------------------------------------- |
| Stay within a CAGED position       | Learn the relationships between nearby triads |
| Follow the nearest chord tone      | Develop voice leading                         |
| Follow the thirds                  | Hear the changing chord qualities             |
| Move towards a higher register     | Build musical intensity                       |
| Follow a single string             | Break out of vertical scale boxes             |
| Repeat a motif in another position | Learn equivalent shapes across the neck       |
| Connect adjacent triads            | Understand overlapping CAGED regions          |
| Return to a familiar position      | Create a sense of musical resolution          |

The application could deliberately select one of these as the educational objective of a phrase.

## **7. The importance of strong and weak beats**

A useful starting principle is to target chord tones on strong beats and use pentatonic notes between them.

Example over Am. Chord tones establish the harmony, connecting notes create movement, and sustained notes provide space.

This is a useful educational rule, not an absolute musical law. Experienced guitarists also deliberately anticipate chords, delay resolutions and place target notes on offbeats.

The Navigator could gradually introduce these ideas as the difficulty increases.

## **8. A better model for the Navigator algorithm**

I would change the generator to work backwards from musical destinations.

**1**

**Choose the destination**

For example, the third of the next chord in a higher CAGED position.

**2**

**Choose a melodic intention**

Ascending phrase, repeated motif, call and response or descending resolution.

**3**

**Choose a rhythmic pattern**

Determine attacks, sustained notes, rests and accents.

**4**

**Find the connecting notes**

Use pentatonic notes, current chord tones and appropriate approaches.

**5**

**Map the phrase onto the guitar**

Find a playable route through strings, frets and neighbouring positions.

**6**

**Add expression**

Introduce slides, legato, bends or vibrato where musically appropriate.

This is effectively **destination-driven melodic generation**, rather than greedy note-by-note pathfinding.

## **9. The practice modes I would build around this**

The educational progression could be particularly powerful.

| Level | Exercise                                                |
| ----- | ------------------------------------------------------- |
| 1     | Find the roots of each chord                            |
| 2     | Find the nearest triad tones                            |
| 3     | Follow the thirds through the progression               |
| 4     | Connect triad targets using one or two pentatonic notes |
| 5     | Connect targets using complete melodic phrases          |
| 6     | Repeat and vary motifs across chord changes             |
| 7     | Connect neighbouring CAGED positions                    |
| 8     | Navigate the neck using slides and horizontal phrases   |
| 9     | Construct a complete melodic solo                       |
| 10    | Improvise independently using suggested destinations    |

Each level builds on the previous one.

## **10. Perhaps the most interesting feature: target-note navigation**

I would consider adding a Navigator mode that doesn't prescribe every note.

Instead, it tells the guitarist:

- Where they are starting.
- Which chord tone they should aim for.
- When they should arrive.
- Which fretboard region they should move towards.
- Which pentatonic notes are available to connect the targets.

The guitarist then invents their own route.

The application could offer a suggested route if they need help, or generate several alternative routes to demonstrate that there is rarely only one correct musical answer.

That would distinguish the Navigator from conventional scrolling tablature applications.

**Scrolling tab teaches you what to play. Target-note navigation teaches you how to decide what to play.**

Ultimately, I think the Navigator should be built around five fundamental concepts:

| Concept               | Function                   |
| --------------------- | -------------------------- |
| **Triads**            | Harmonic destinations      |
| **Pentatonic scales** | Melodic connections        |
| **CAGED**             | Fretboard geography        |
| **Rhythm**            | Musical phrasing           |
| **Articulation**      | Guitar-specific expression |

Combine those five intelligently and you have the foundations of a genuinely interesting guitar improvisation tutor, rather than a sophisticated scale exercise generator.