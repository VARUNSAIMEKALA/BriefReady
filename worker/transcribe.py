from fastapi import FastAPI, Request, HTTPException
from faster_whisper import WhisperModel
from tempfile import TemporaryDirectory
from pathlib import Path
from starlette.concurrency import run_in_threadpool
import threading

app = FastAPI()
_model = None
_lock = threading.Lock()


def get_model():
    global _model
    if _model is None:
        with _lock:
            if _model is None:
                _model = WhisperModel("small", device="cpu", compute_type="int8")
    return _model


def decode(payload):
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "clip"
        path.write_bytes(payload)
        segments, info = get_model().transcribe(str(path), vad_filter=True)
        return {"text": " ".join(s.text for s in segments), "language": info.language}


@app.get("/health")
async def health():
    return {"status": "ok", "loaded": _model is not None}


@app.post("/transcribe")
async def transcribe(request: Request):
    body = await request.body()
    if not body:
        raise HTTPException(400, detail="Empty audio payload")
    if len(body) > 8388608:
        raise HTTPException(413)
    return await run_in_threadpool(decode, body)
