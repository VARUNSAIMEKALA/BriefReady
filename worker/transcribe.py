from fastapi import FastAPI, Request, HTTPException
from faster_whisper import WhisperModel
from tempfile import TemporaryDirectory
from pathlib import Path
from starlette.concurrency import run_in_threadpool

app = FastAPI()
model = WhisperModel("small", device="cpu", compute_type="int8")

def decode(payload):
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "clip"
        path.write_bytes(payload)
        segments, info = model.transcribe(str(path), vad_filter=True)
        return {"text": " ".join(s.text for s in segments), "language": info.language}

@app.post("/transcribe")
async def transcribe(request: Request):
    body = await request.body()
    if len(body) > 8388608:
        raise HTTPException(413)
    return await run_in_threadpool(decode, body)
