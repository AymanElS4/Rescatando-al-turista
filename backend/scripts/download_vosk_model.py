import hashlib
import os
import shutil
import stat
import tempfile
from pathlib import Path, PurePosixPath
from urllib.request import Request, urlopen
from zipfile import ZipFile


BASE_DIR = Path(__file__).resolve().parents[1]
MODEL_NAME = "vosk-model-small-en-us-0.15"
MODEL_URL = f"https://alphacephei.com/vosk/models/{MODEL_NAME}.zip"
MODEL_SHA256 = "30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498"
DEFAULT_MODEL_PATH = BASE_DIR / "models" / MODEL_NAME / MODEL_NAME
MODEL_PATH = Path(os.getenv("VOSK_MODEL_PATH", str(DEFAULT_MODEL_PATH))).expanduser()
if not MODEL_PATH.is_absolute():
    MODEL_PATH = BASE_DIR / MODEL_PATH


def _is_model_directory(path):
    return path.is_dir() and (path / "conf" / "model.conf").is_file()


def _download_archive(archive_path):
    request = Request(MODEL_URL, headers={"User-Agent": "Rescatando-al-turista"})
    digest = hashlib.sha256()

    with urlopen(request, timeout=60) as response, archive_path.open("wb") as archive:
        while chunk := response.read(1024 * 1024):
            digest.update(chunk)
            archive.write(chunk)

    if digest.hexdigest() != MODEL_SHA256:
        raise ValueError("La suma SHA-256 del modelo Vosk no coincide.")


def _extract_model(archive_path, destination):
    destination.mkdir(parents=True, exist_ok=True)

    with ZipFile(archive_path) as archive:
        for member in archive.infolist():
            path = PurePosixPath(member.filename)
            mode = member.external_attr >> 16
            if (
                path.is_absolute()
                or not path.parts
                or ".." in path.parts
                or "\\" in member.filename
                or ":" in path.parts[0]
                or stat.S_ISLNK(mode)
            ):
                raise ValueError("El archivo del modelo contiene una ruta no permitida.")
            archive.extract(member, destination)


def main():
    if _is_model_directory(MODEL_PATH):
        print(f"Modelo Vosk disponible en {MODEL_PATH}")
        return
    if MODEL_PATH.exists():
        raise FileExistsError(
            f"VOSK_MODEL_PATH existe pero no contiene un modelo válido: {MODEL_PATH}"
        )

    with tempfile.TemporaryDirectory(prefix="vosk-model-") as temporary_directory:
        temporary_path = Path(temporary_directory)
        archive_path = temporary_path / "model.zip"
        extraction_path = temporary_path / "extracted"
        _download_archive(archive_path)
        _extract_model(archive_path, extraction_path)

        model_directories = [
            path.parent.parent
            for path in extraction_path.rglob("model.conf")
            if path.parent.name == "conf"
        ]
        if len(model_directories) != 1:
            raise ValueError("El archivo no contiene exactamente un modelo Vosk válido.")

        MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
        shutil.copytree(model_directories[0], MODEL_PATH)

    if not _is_model_directory(MODEL_PATH):
        raise RuntimeError("No se pudo instalar el modelo Vosk.")
    print(f"Modelo Vosk instalado en {MODEL_PATH}")


if __name__ == "__main__":
    main()
