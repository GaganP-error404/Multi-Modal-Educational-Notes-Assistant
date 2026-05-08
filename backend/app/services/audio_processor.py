from pathlib import Path


def transcribe_audio(path: Path) -> str:
    try:
        from faster_whisper import WhisperModel

        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments, _info = model.transcribe(str(path))
        text = " ".join(segment.text.strip() for segment in segments).strip()
        if text:
            return text
        return f"[Transcription fallback] No speech was detected in {path.name}."
    except Exception as exc:
        return (
            f"[Transcription fallback] Audio file {path.name} was uploaded successfully. "
            f"Install faster-whisper and model assets for real transcription. Details: {exc}"
        )
