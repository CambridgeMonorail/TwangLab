from __future__ import annotations

from pathlib import Path

DEFAULT_MODEL = "htdemucs_6s.yaml"
PREFERRED_STEM_ORDER = ("guitar", "other", "piano", "instrumental")


def select_analysis_audio(input_path: str | Path, work_dir: str | Path, profile: str) -> Path:
    source = Path(input_path)
    if profile == "fast":
        return source
    if profile != "accurate":
        raise ValueError(f'Unknown profile "{profile}". Expected "fast" or "accurate".')

    return separate_harmonic_stem(source, Path(work_dir))


def separate_harmonic_stem(input_path: Path, work_dir: Path, model_filename: str = DEFAULT_MODEL) -> Path:
    try:
        from audio_separator.separator import Separator
    except ImportError as exc:
        raise RuntimeError(
            "The accurate profile requires audio-separator. Run detector setup first."
        ) from exc

    output_dir = work_dir / "stems"
    model_dir = work_dir / "models"
    output_dir.mkdir(parents=True, exist_ok=True)
    model_dir.mkdir(parents=True, exist_ok=True)

    separator = Separator(output_dir=str(output_dir), model_file_dir=str(model_dir))
    separator.load_model(model_filename=model_filename)
    output_files = [Path(path) for path in separator.separate(str(input_path))]

    return choose_harmonic_stem(output_files)


def choose_harmonic_stem(output_files: list[Path]) -> Path:
    if not output_files:
        raise RuntimeError("Stem separation completed without producing output files.")

    lower_name_map = {path.name.lower(): path for path in output_files}
    for preferred in PREFERRED_STEM_ORDER:
        for name, path in lower_name_map.items():
            if preferred in name:
                return path

    return output_files[0]

