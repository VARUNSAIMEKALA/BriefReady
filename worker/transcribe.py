from fastapi import FastAPI, Request, HTTPException
from faster_whisper import WhisperModel
from io import BytesIO
import numpy as np
from starlette.concurrency import run_in_threadpool
import os
import threading
import av

app = FastAPI()
_model = None
_lock = threading.Lock()
_capacity = threading.BoundedSemaphore(2)


def get_model():
    global _model
    if _model is None:
        with _lock:
            if _model is None:
                _model = WhisperModel(
                    os.getenv("WHISPER_MODEL", "small"), device="cpu", compute_type="int8"
                )
    return _model


def samples(payload):
    frames = []
    count = 0
    try:
        with av.open(BytesIO(payload), options={"protocol_whitelist": "pipe"}) as clip:
            if not clip.streams.audio or clip.streams.video:
                raise HTTPException(400, detail="Expected an audio recording")
            resampler = av.AudioResampler(format="flt", layout="mono", rate=16000)
            # Count actual samples, including streams lacking duration metadata.
            for packet in clip.decode(audio=0):
                for frame in resampler.resample(packet):
                    count += frame.samples
                    if count > 600 * 16000:
                        raise HTTPException(413, detail="Maximum 10 minutes")
                    frames.append(frame.to_ndarray().flatten())
            for frame in resampler.resample(None):
                count += frame.samples
                frames.append(frame.to_ndarray().flatten())
    except (av.error.FFmpegError, ValueError):
        raise HTTPException(400, detail="Unreadable audio") from None
    if not count or count > 600 * 16000:
        raise HTTPException(400, detail="Check the recording length")
    return np.concatenate(frames)


def decode(payload):
    if not _capacity.acquire(blocking=False):
        raise HTTPException(429, detail="Worker busy")
    try:
        waveform = samples(payload)
        try:
            segments, info = get_model().transcribe(waveform, vad_filter=True)
            text = " ".join(s.text for s in segments).strip()
        except Exception:
            raise HTTPException(503, detail="Transcription unavailable") from None
        if not text or len(text) > 30000:
            raise HTTPException(422, detail="Check the recording or split the clip")
        return {"text": text, "language": info.language}
    finally:
        _capacity.release()


@app.get("/health")
async def health():
    return {"status": "ok", "loaded": _model is not None}


@app.post("/transcribe")
async def transcribe(request: Request):
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > 8388608:
            raise HTTPException(413)
        body.extend(chunk)
    if not body:
        raise HTTPException(400, detail="Empty audio payload")
    return await run_in_threadpool(decode, body)
