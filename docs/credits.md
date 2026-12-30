# Acknowledgements

[Documentation](README.md) · [Back to TwangLab](../README.md)

TwangLab owes a lot to the musicians, researchers and open-source maintainers who share their recordings, annotations, models and code. Thank you for making it possible to go from a recording to a chord chart you can play along with.

- **Chords and beats.** [Chordotomy](https://github.com/zeikar/chordotomy) brings together [lv-chordia](https://pypi.org/project/lv-chordia/) for chord recognition and [Beat This!](https://github.com/CPJKU/beat_this) for beat tracking. Both models run on [PyTorch](https://pytorch.org/).
- **Listening for individual notes.** [FFmpeg](https://ffmpeg.org/) decodes the audio. TwangLab’s [pitch checks](../scripts/pitch_evidence.py) then look for sustained notes that help distinguish similar chords. For example, an E or an F can help tell C major from Csus4.
- **From notes to fingers.** [Tonal](https://github.com/tonaljs/tonal) identifies the notes in a chord, [chord-fingering](https://github.com/hyvyys/chord-fingering) finds ways to play it on guitar and [SVGuitar](https://github.com/omnibrain/svguitar) draws the diagrams.
- **Checking our work.** Thanks to the guitarists and researchers behind [GuitarSet](https://guitarset.weebly.com/). Their recordings and annotations let us [compare TwangLab’s predictions](benchmarks/guitarset.md) with the chords and individual notes played on real guitars.
