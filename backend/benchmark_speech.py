"""Benchmark local Vosk and Whisper implementations on the same WAV files.

Optional reference transcripts are read from adjacent files with the same
basename and a .txt extension. WER is omitted when no reference is available.
faster-whisper is the default Whisper engine; OpenAI Whisper is also supported.
"""

from __future__ import annotations

import argparse
import csv
import gc
import json
import os
import statistics
import time
import unicodedata
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

BACKEND_DIR = Path(__file__).resolve().parent


@dataclass(frozen=True)
class AudioCase:
    path: Path
    duration_seconds: float
    channels: int
    sample_width: int
    compression: str
    reference: str | None


@dataclass(frozen=True)
class LoadedModel:
    name: str
    device: str
    load_seconds: float
    transcribe: Callable[[Path], str]
    compute_type: str | None = None


def _normalize_words(text: str) -> list[str]:
    normalized = unicodedata.normalize("NFKC", text).casefold()
    without_punctuation = "".join(
        " " if unicodedata.category(char).startswith(("P", "S")) else char
        for char in normalized
    )
    return without_punctuation.split()


def word_error_rate(reference: str, hypothesis: str) -> float | None:
    """Return WER as a ratio, or None when no reference words are available."""
    reference_words = _normalize_words(reference)
    hypothesis_words = _normalize_words(hypothesis)
    if not reference_words:
        return None

    previous_row = list(range(len(hypothesis_words) + 1))
    for ref_index, ref_word in enumerate(reference_words, start=1):
        current_row = [ref_index]
        for hyp_index, hyp_word in enumerate(hypothesis_words, start=1):
            substitution_cost = 0 if ref_word == hyp_word else 1
            current_row.append(
                min(
                    previous_row[hyp_index] + 1,
                    current_row[hyp_index - 1] + 1,
                    previous_row[hyp_index - 1] + substitution_cost,
                )
            )
        previous_row = current_row

    return previous_row[-1] / len(reference_words)


def _collect_audio(paths: list[Path]) -> list[AudioCase]:
    audio_files: set[Path] = set()
    for path in paths:
        if not path.exists():
            raise FileNotFoundError(f"No se encontró el audio: {path}")
        if path.is_dir():
            audio_files.update(
                candidate.resolve()
                for candidate in path.rglob("*")
                if candidate.is_file() and candidate.suffix.lower() == ".wav"
            )
        elif path.suffix.lower() == ".wav":
            audio_files.add(path.resolve())
        else:
            raise ValueError(f"El benchmark solo acepta archivos WAV: {path}")

    if not audio_files:
        raise ValueError("No se encontraron archivos WAV para evaluar.")

    cases = []
    for path in sorted(audio_files):
        try:
            with wave.open(str(path), "rb") as wav_file:
                frame_rate = wav_file.getframerate()
                frame_count = wav_file.getnframes()
                if frame_rate <= 0 or frame_count <= 0:
                    raise ValueError(f"El WAV está vacío o no es válido: {path}")

                duration = frame_count / frame_rate
                channels = wav_file.getnchannels()
                sample_width = wav_file.getsampwidth()
                compression = wav_file.getcomptype()
        except wave.Error as exc:
            raise ValueError(f"No se pudo leer el WAV {path}: {exc}") from exc

        reference_path = path.with_suffix(".txt")
        reference = (
            reference_path.read_text(encoding="utf-8-sig").strip()
            if reference_path.is_file()
            else None
        )
        cases.append(
            AudioCase(
                path=path,
                duration_seconds=duration,
                channels=channels,
                sample_width=sample_width,
                compression=compression,
                reference=reference or None,
            )
        )
    return cases


def _load_vosk(model_path_arg: Path | None) -> LoadedModel:
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django

    django.setup()

    from django.conf import settings
    from apps.speech.services.voice_services import (
        VoiceService,
        _load_vosk_model,
    )

    model_path = model_path_arg or Path(settings.VOSK_MODEL_PATH)
    if not model_path.is_dir():
        raise FileNotFoundError(f"No se encontró el modelo Vosk: {model_path}")

    started = time.perf_counter()
    _load_vosk_model(str(model_path))
    load_seconds = time.perf_counter() - started
    service = VoiceService()

    def transcribe(path: Path) -> str:
        with path.open("rb") as audio_file:
            result = service.transcribe_wav(audio_file)
        return result["text"]

    return LoadedModel(
        name="vosk",
        device="cpu",
        load_seconds=load_seconds,
        transcribe=transcribe,
    )


def _load_openai_whisper(
    model_ref: str,
    requested_device: str,
    language: str | None,
) -> LoadedModel:
    try:
        import torch
        import whisper
    except ImportError as exc:
        raise RuntimeError(
            "Para este motor instala openai-whisper y sus dependencias "
            "(incluido PyTorch y ffmpeg)."
        ) from exc

    device = (
        "cuda" if torch.cuda.is_available() else "cpu"
    ) if requested_device == "auto" else requested_device
    if device == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("Se solicitó CUDA, pero PyTorch no detecta una GPU CUDA.")

    started = time.perf_counter()
    model = whisper.load_model(model_ref, device=device)
    load_seconds = time.perf_counter() - started

    def transcribe(path: Path) -> str:
        result = model.transcribe(
            str(path),
            language=language,
            fp16=device == "cuda",
            temperature=0,
            verbose=False,
        )
        return result["text"].strip()

    return LoadedModel(
        name=f"openai-whisper:{model_ref}",
        device=device,
        load_seconds=load_seconds,
        transcribe=transcribe,
        compute_type="fp16" if device == "cuda" else "fp32",
    )


def _load_faster_whisper(
    model_ref: str,
    requested_device: str,
    requested_compute_type: str,
    language: str | None,
) -> LoadedModel:
    try:
        import ctranslate2
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise RuntimeError(
            "Para evaluar faster-whisper instala las dependencias de "
            "backend/requirements-benchmark.txt."
        ) from exc

    cuda_available = ctranslate2.get_cuda_device_count() > 0
    device = (
        "cuda" if cuda_available else "cpu"
    ) if requested_device == "auto" else requested_device
    if device == "cuda" and not cuda_available:
        raise RuntimeError(
            "Se solicitó CUDA, pero CTranslate2 no detecta una GPU CUDA "
            "compatible."
        )

    compute_type = requested_compute_type
    if compute_type == "auto":
        compute_type = "float16" if device == "cuda" else "int8"

    started = time.perf_counter()
    model = WhisperModel(
        model_ref,
        device=device,
        compute_type=compute_type,
    )
    load_seconds = time.perf_counter() - started

    def transcribe(path: Path) -> str:
        segments, _ = model.transcribe(
            str(path),
            language=language,
            beam_size=5,
        )
        return "".join(segment.text for segment in segments).strip()

    return LoadedModel(
        name=f"faster-whisper:{model_ref}",
        device=device,
        load_seconds=load_seconds,
        transcribe=transcribe,
        compute_type=compute_type,
    )


def _benchmark_model(
    model: LoadedModel,
    audio_cases: list[AudioCase],
    repeats: int,
    warmup_runs: int,
) -> list[dict[str, object]]:
    if warmup_runs:
        for _ in range(warmup_runs):
            model.transcribe(audio_cases[0].path)

    rows = []
    for case in audio_cases:
        measured_seconds = []
        transcript = ""
        for _ in range(repeats):
            started = time.perf_counter()
            transcript = model.transcribe(case.path)
            measured_seconds.append(time.perf_counter() - started)

        mean_seconds = statistics.mean(measured_seconds)
        wer = (
            word_error_rate(case.reference, transcript)
            if case.reference is not None
            else None
        )
        rows.append(
            {
                "model": model.name,
                "device": model.device,
                "compute_type": model.compute_type,
                "model_load_seconds": model.load_seconds,
                "audio_file": str(case.path),
                "audio_seconds": case.duration_seconds,
                "inference_mean_seconds": mean_seconds,
                "inference_median_seconds": statistics.median(measured_seconds),
                "real_time_factor": mean_seconds / case.duration_seconds,
                "wer_percent": wer * 100 if wer is not None else None,
                "reference": case.reference,
                "transcript": transcript,
                "repeats": repeats,
            }
        )
    return rows


def _positive_int(value: str) -> int:
    parsed = int(value)
    if parsed <= 0:
        raise argparse.ArgumentTypeError("Debe ser un entero mayor que cero.")
    return parsed


def _nonnegative_int(value: str) -> int:
    parsed = int(value)
    if parsed < 0:
        raise argparse.ArgumentTypeError("No puede ser negativo.")
    return parsed


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Compara Vosk y uno o más modelos locales de Whisper sobre los "
            "mismos WAV."
        ),
        epilog=(
            "Ejemplo: python benchmark_speech.py --audio record_out.wav "
            "--include-vosk --whisper-engine faster --whisper-model base"
        ),
    )
    parser.add_argument(
        "--audio",
        nargs="+",
        type=Path,
        required=True,
        help="Uno o más WAV, o directorios que contengan WAV.",
    )
    parser.add_argument(
        "--include-vosk",
        action="store_true",
        help="Incluye el VoiceService/Vosk actual como referencia.",
    )
    parser.add_argument(
        "--vosk-model",
        type=Path,
        help="Ruta del modelo Vosk; por defecto usa VOSK_MODEL_PATH de Django.",
    )
    parser.add_argument(
        "--whisper-engine",
        choices=("faster", "openai"),
        default="faster",
        help="Implementación Whisper; por defecto usa faster-whisper.",
    )
    parser.add_argument(
        "--whisper-model",
        action="append",
        default=[],
        metavar="NOMBRE_O_RUTA",
        help=(
            "Modelo local aceptado por el motor elegido, o ruta a sus pesos. "
            "Puede repetirse para comparar varios."
        ),
    )
    parser.add_argument(
        "--device",
        choices=("auto", "cpu", "cuda"),
        default="auto",
        help="Dispositivo para Whisper (por defecto detecta CUDA).",
    )
    parser.add_argument(
        "--compute-type",
        choices=("auto", "int8", "int8_float16", "float16", "float32"),
        default="auto",
        help="Tipo numérico para faster-whisper; auto usa int8 en CPU.",
    )
    parser.add_argument(
        "--language",
        default=None,
        help="Código de idioma Whisper, por ejemplo en o es; por defecto autodetecta.",
    )
    parser.add_argument(
        "--repeats",
        type=_positive_int,
        default=3,
        help="Transcripciones medidas por audio y modelo (por defecto: 3).",
    )
    parser.add_argument(
        "--warmup-runs",
        type=_nonnegative_int,
        default=1,
        help="Transcripciones iniciales no medidas por modelo (por defecto: 1).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=BACKEND_DIR / "benchmark-results.json",
        help="Archivo de salida .json o .csv.",
    )
    args = parser.parse_args()
    if not args.include_vosk and not args.whisper_model:
        parser.error("Indica --include-vosk, al menos un --whisper-model, o ambos.")
    return args


def _write_results(output_path: Path, rows: list[dict[str, object]]) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if output_path.suffix.lower() == ".csv":
        fieldnames = list(rows[0].keys())
        with output_path.open("w", newline="", encoding="utf-8-sig") as output_file:
            writer = csv.DictWriter(output_file, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)
    elif output_path.suffix.lower() == ".json":
        output_path.write_text(
            json.dumps(rows, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    else:
        raise ValueError("El archivo de salida debe terminar en .json o .csv.")


def main() -> None:
    args = _parse_args()
    audio_cases = _collect_audio(args.audio)

    if args.include_vosk:
        incompatible = [
            str(case.path)
            for case in audio_cases
            if (
                case.channels != 1
                or case.sample_width != 2
                or case.compression != "NONE"
            )
        ]
        if incompatible:
            raise ValueError(
                "Vosk requiere WAV PCM mono de 16 bits sin compresión. "
                f"Archivos incompatibles: {', '.join(incompatible)}"
            )

    results = []
    model_loaders: list[tuple[str, Callable[[], LoadedModel]]] = []
    if args.include_vosk:
        model_loaders.append(
            ("vosk", lambda: _load_vosk(args.vosk_model))
        )
    for model_ref in args.whisper_model:
        if args.whisper_engine == "faster":
            model_loader = lambda model_ref=model_ref: _load_faster_whisper(
                model_ref, args.device, args.compute_type, args.language
            )
        else:
            model_loader = lambda model_ref=model_ref: _load_openai_whisper(
                model_ref,
                args.device,
                args.language,
            )
        model_loaders.append(
            (f"{args.whisper_engine}-whisper:{model_ref}", model_loader)
        )

    for model_label, loader in model_loaders:
        print(f"Cargando {model_label}...")
        model = loader()
        print(
            f"  Carga: {model.load_seconds:.2f} s; "
            f"precision: {model.compute_type or 'n/a'}; "
            f"dispositivo: {model.device}"
        )
        results.extend(
            _benchmark_model(
                model,
                audio_cases,
                repeats=args.repeats,
                warmup_runs=args.warmup_runs,
            )
        )
        del model
        gc.collect()

    _write_results(args.output, results)
    print("\nResultados:")
    for row in results:
        wer_value = row["wer_percent"]
        wer_text = f"{wer_value:.2f}%" if wer_value is not None else "sin referencia"
        print(
            f"{row['model']} | {Path(str(row['audio_file'])).name} | "
            f"{row['inference_mean_seconds']:.2f} s | "
            f"RTF {row['real_time_factor']:.3f} | WER {wer_text}"
        )
    print(f"\nGuardado en: {args.output}")


if __name__ == "__main__":
    main()
