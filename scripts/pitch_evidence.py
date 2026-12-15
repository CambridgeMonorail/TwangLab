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


def frames(pcm, start, end, hop=FRAME):
    """Sample across the interval without reading into a neighbouring chord."""
    first = round(start * RATE)
    span = round(end * RATE) - first - FRAME
    count = min(24, 1 + span // hop)
    if count < MIN_FRAMES:
        return
    for i in range(count):
        pcm.seek(2 * (first + round(span * i / (count - 1))))
        data = pcm.read(2 * FRAME)
        if len(data) != 2 * FRAME:
            raise EOFError("Incomplete note samples")
        samples = struct.unpack(f"<{FRAME}h", data)
        energy = 2 * sum(x * x for x in samples) / FRAME
        yield [s * w for s, w in zip(samples, WINDOW)], energy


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
