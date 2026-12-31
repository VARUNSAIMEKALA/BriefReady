import unittest
import wave
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException

from worker import transcribe


def wav():
    data = BytesIO()
    with wave.open(data, "wb") as clip:
        clip.setparams((1, 2, 8000, 0, "NONE", ""))
        clip.writeframes(b"\0\0" * 8000)
    return data.getvalue()


class TranscriptionTest(unittest.TestCase):
    @patch.object(transcribe, "get_model")
    def test_decodes_before_inference(self, model):
        model.return_value.transcribe.return_value = (
            [SimpleNamespace(text="text")], SimpleNamespace(language="en")
        )
        self.assertEqual(transcribe.decode(wav())["text"], "text")
        waveform = model.return_value.transcribe.call_args.args[0]
        self.assertEqual(waveform.shape, (16000,))

    @patch.object(transcribe, "get_model")
    def test_invalid_format_never_loads_model(self, model):
        with self.assertRaises(HTTPException) as err:
            transcribe.decode(b"RIFF0000WAVEpayload")
        self.assertEqual(err.exception.status_code, 400)
        model.assert_not_called()

    @patch.object(transcribe, "get_model", side_effect=RuntimeError("private"))
    def test_unavailable(self, _model):
        with self.assertRaises(HTTPException) as err:
            transcribe.decode(wav())
        self.assertEqual(err.exception.status_code, 503)
        self.assertNotIn("private", err.exception.detail)
