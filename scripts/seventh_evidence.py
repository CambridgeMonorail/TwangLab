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


def sustained(pcm, start, end, pitch, repeated):
    """Count frames with a distinct peak in any octave of the proposed note."""
    first = round(start * RATE)
    count = min(24, (round(end * RATE) - first) // FRAME)
    if count < MIN_FRAMES:
        return False
    span = round(end * RATE) - first - FRAME
    # C3 through B5. Count a pitch class at most once per frame.
    frequencies = [440 * 2 ** ((pitch - 21) / 12 + octave) for octave in range(3)]
    # Allow a quieter, intermittent voicing only when the model independently
    # recognised this seventh chord at least twice in the same recording.
    min_power, coverage = (0.0005, 1 / 3) if repeated else (0.05, 0.6)
    hits = []
    for i in range(count):
        pcm.seek(2 * (first + round(span * i / (count - 1))))
        data = pcm.read(2 * FRAME)
        if len(data) != 2 * FRAME:
            return False
        samples = struct.unpack(f"<{FRAME}h", data)
        energy = 2 * sum(x * x for x in samples) / FRAME
        if energy < 1:
            continue
        windowed = [s * w for s, w in zip(samples, WINDOW)]
        for frequency in frequencies:
            power = tone_power(windowed, frequency)
            if power < energy * min_power:
                continue
            neighbours = (tone_power(windowed, frequency * 2 ** (step / 12)) for step in (-1, 1))
            if power >= 9 * max(neighbours):
                hits.append(i)
                break
    # A short burst confined to one half may just be a passing melody note.
    return (len(hits) >= max(MIN_FRAMES, math.ceil(count * coverage))
            and hits[0] < count / 2 <= hits[-1])
