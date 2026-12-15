"""Check sustained candidate notes in half-second frames of mono PCM."""

import math
import struct

RATE = 4000
FRAME = RATE // 2
MIN_FRAMES = 3
WINDOW = [math.sin(math.pi * i / FRAME) ** 2 for i in range(FRAME)]


def tone_power(samples, frequency):
    """Goertzel power at one frequency, normalised to a unit sine."""
    coefficient = 2 * math.cos(math.tau * frequency / RATE)
    previous = older = 0.0
    for value in samples:
        current = value + coefficient * previous - older
        older, previous = previous, current
    return (previous ** 2 + older ** 2 - coefficient * previous * older) * (4 / FRAME) ** 2


def read_frame(pcm, offset):
    pcm.seek(2 * offset)
    data = pcm.read(2 * FRAME)
    if len(data) != 2 * FRAME:
        # The model rounds the recording duration to milliseconds. At 4 kHz
        # the last window can extend up to two whole samples beyond EOF.
        missing = 2 * FRAME - len(data)
        if missing % 2 or missing // 2 > RATE / 2000:
            raise EOFError("Incomplete note samples")
        data += bytes(missing)
    samples = struct.unpack(f"<{FRAME}h", data)
    energy = 2 * sum(x * x for x in samples) / FRAME
    return [s * w for s, w in zip(samples, WINDOW)], energy


def frames(pcm, start, end, hop=FRAME):
    """Sample across the interval without reading into a neighbouring chord."""
    first = round(start * RATE)
    span = round(end * RATE) - first - FRAME
    count = min(24, 1 + span // hop)
    if count < MIN_FRAMES:
        return
    for i in range(count):
        yield read_frame(pcm, first + round(span * i / (count - 1)))


def frequencies(pitch):
    # C3 through B5.
    return [440 * 2 ** ((pitch - 21) / 12 + octave) for octave in range(3)]


def sustained(pcm, start, end, pitch, repeated=False, *, competing=None):
    """Count frames with a distinct peak in any octave of the proposed note."""
    # Allow a quieter, intermittent voicing only when the model independently
    # recognised this seventh chord at least twice in the same recording.
    min_power, coverage = (0.0005, 1 / 3) if repeated else (0.05, 0.6)
    targets = frequencies(pitch)
    rivals = frequencies(competing) if competing is not None else []
    hits = []
    count = 0
    for windowed, energy in frames(pcm, start, end):
        count += 1
        if energy < 1:
            continue
        for frequency in targets:
            power = tone_power(windowed, frequency)
            if power < energy * min_power:
                continue
            neighbours = (tone_power(windowed, frequency * 2 ** (step / 12)) for step in (-1, 1))
            if power >= 9 * max(neighbours) and all(power >= 9 * tone_power(windowed, f) for f in rivals):
                hits.append(count - 1)
                break
    # A short burst confined to one half may just be a passing melody note.
    return (len(hits) >= max(MIN_FRAMES, math.ceil(count * coverage))
            and hits[0] < count / 2 <= hits[-1])


def doubled_major_third(pcm, start, pitch):
    """Check the attack of a possible dominant before later melodic notes."""
    previous = set()
    targets = frequencies(pitch)
    for samples, energy in frames(pcm, start, start + 1.5, hop=FRAME // 2):
        major = {freq: tone_power(samples, freq) for freq in targets}
        minor = {freq: tone_power(samples, freq * 2 ** (-1 / 12)) for freq in targets}
        if energy < 1 or sum(major.values()) < 3 * sum(minor.values()):
            previous.clear()
            continue
        peaks = {freq for freq, power in major.items()
                 if power >= 0.002 * energy and power >= 3 * minor[freq]}
        if len(previous & peaks) >= 2:
            return True
        previous = peaks
    return False


def suspension_resolution(pcm, start, end, root, third, beats):
    """Find one sustained second or fourth resolving to the original third."""
    # Use separate frames so a re-articulated note cannot cancel across
    # overlapping windows. Require at least 1.5 seconds on each side.
    if not 2 * MIN_FRAMES * FRAME / RATE <= end - start <= 6:
        return None
    notes = {step: frequencies((root + step) % 12) for step in (0, 2, 3, 4, 5, 7)}
    steps = []
    for samples, energy in frames(pcm, start, end):
        power = {step: max(tone_power(samples, f) for f in octave)
                 for step, octave in notes.items()}
        if energy < 1:
            return None
        if min(power[0], power[7]) < 0.05 * energy:
            steps.append(None)
            continue
        best, rival = sorted((2, 3, 4, 5), key=power.get, reverse=True)[:2]
        clear = power[best] >= max(0.05 * energy, 9 * power[rival])
        steps.append(best if clear else None)

    if not steps or steps[0] not in (2, 5) or third not in steps:
        return None
    split = steps.index(third)
    # Permit one ambiguous frame exactly at the resolution. It can contain
    # both notes or lose a shared tone to phase cancellation at re-attack.
    prefix = split - int(steps[split - 1] is None)
    if (min(prefix, len(steps) - split) < MIN_FRAMES
            or any(step != steps[0] for step in steps[:prefix])
            or any(step != third for step in steps[split:])):
        return None

    spacing = (end - start - FRAME / RATE) / (len(steps) - 1)
    change = start + FRAME / (2 * RATE) + (prefix - 1 + split) * spacing / 2
    beat = min(beats, key=lambda t: abs(t - change), default=None)
    if beat is None or not start < beat < end or abs(beat - change) > 0.15:
        return None
    return ("sus2" if steps[0] == 2 else "sus4"), beat


def confirmed_low_root(pcm, start, end, root, interval):
    """Check a suspected slash third or fifth against the lowest guitar register."""
    third = interval in (3, 4)
    midi = 40 + (root - 40) % 12
    frequency = 440 * 2 ** ((midi - 69) / 12)
    # A bass instrument can play below the guitar in either register.
    distances = (5, 17, 12 - interval, 24 - interval) if third else (5, 17)
    lower = [frequency * 2 ** (-step / 12) for step in distances]
    supported = 0
    hits = []
    count = 0
    for samples, energy in frames(pcm, start, end):
        count += 1
        if energy >= 1 and any(tone_power(samples, f) >= 0.0002 * energy for f in lower):
            return False
        power = tone_power(samples, frequency)
        if energy < 1 or power < 0.001 * energy:
            if third:
                return False
            continue
        # A quiet fundamental may outlast its octave. For slash thirds
        # require continuous power, but allow the octave to decay.
        strong = power >= 0.05 * energy or tone_power(samples, 2 * frequency) >= 0.005 * energy
        if strong:
            supported += 1
        elif not third:
            continue
        ratio = 3 if third else 9
        if all(power >= ratio * tone_power(samples, frequency * 2 ** (step / 12)) for step in (-1, 1)):
            hits.append(count - 1)
    required = max(MIN_FRAMES, math.ceil(count * 0.6))
    return (len(hits) >= required and supported >= required
            and hits[0] < count / 2 <= hits[-1])


def isolated_pitches(pcm, at):
    """Return frame energy and distinct pitches of a possible short strum."""
    windowed, energy = read_frame(pcm, round(at * RATE))
    if energy < 1:
        return energy, ()
    # E2 through E5 plus a neighbour on either side for peak rejection.
    power = {n: tone_power(windowed, 440 * 2 ** ((n - 69) / 12)) for n in range(39, 78)}
    peaks = [n for n in range(40, 77)
             if power[n] >= max(0.004 * energy, 12 * max(power[n - 1], power[n + 1]))]
    strong = {n % 12 for n in peaks if power[n] >= 0.01 * energy}
    return energy, peaks if len(strong) >= 3 else ()


def attack_energy(pcm, at):
    """Mean square over 50 ms, short enough to separate muted strums."""
    count = RATE // 20
    pcm.seek(2 * round(at * RATE))
    data = pcm.read(2 * count)
    if len(data) != 2 * count:
        raise EOFError("Incomplete attack samples")
    return sum(x * x for x in struct.unpack(f"<{count}h", data)) / count


def delayed_fifth_attack(pcm, start, beat, root, third):
    """Check for a repeated root/fifth dyad followed by a fresh triad attack."""
    # A held note decaying across the original boundary is insufficient.
    levels = [attack_energy(pcm, start + i * 0.05) for i in range(8)]
    if not any(levels[i] > 4 * max(1, levels[i - 1]) for i in range(2, 7)):
        return False
    # Reject anticipated strums. Allow small onset jitter around the next beat.
    quiet = max(attack_energy(pcm, beat - offset) for offset in (0.15, 0.1))
    onset = max(attack_energy(pcm, beat), attack_energy(pcm, beat + 0.05))
    if min(onset, max(levels)) < 4 * max(1, quiet):
        return False

    def strengths(at):
        samples, energy = read_frame(pcm, round(at * RATE))
        return [max(tone_power(samples, f) for f in frequencies((root + step) % 12))
                / max(1, energy) for step in (0, 7, 7 + third, 14)]

    # Relative dominance handles different guitar voicings and mic levels.
    # Veto incoming tones on either side of the disputed beat.
    outgoing, shared, new_third, new_fifth = strengths(start)
    if min(outgoing, shared) < max(0.005, 3 * max(new_third, new_fifth)):
        return False
    outgoing, shared, new_third, new_fifth = strengths(beat - FRAME / RATE)
    # Short, loud notes leak into neighbouring pitch bins. Scale the
    # rejection threshold only when both outgoing notes remain strong.
    if max(new_third, new_fifth) > max(0.005, 0.1 * min(outgoing, shared)):
        return False
    outgoing, shared, new_third, new_fifth = strengths(beat - 0.15)
    return min(shared, new_third, new_fifth) >= max(0.004, 3 * outgoing)
