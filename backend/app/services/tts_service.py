import re
import edge_tts

HINDI_VOICE = "hi-IN-SwaraNeural"

# Written-out forms make the voice sound more natural.
# Add more brand names or units here whenever you find one read badly.
_REPLACEMENTS = [
    (r"[*_#`]", ""),
    (r"₹\s*(\d[\d,\.]*)", r"\1 रुपये"),
    (r"(\d[\d\.]*)\s*%", r"\1 प्रतिशत"),
    (r"\bkcal\b", "कैलोरी"),
    (r"\bcalories?\b", "कैलोरी"),
    (r"\bml\b", "मिलीलीटर"),
    (r"\bmg\b", "मिलीग्राम"),
    (r"\bkg\b", "किलोग्राम"),
    (r"(\d)\s*g\b", r"\1 ग्राम"),
    (r"\bVicks\b", "विक्स"),
    (r"\bDouble Power\b", "डबल पावर"),
    (r"\bCough Drops\b", "कफ ड्रॉप्स"),
]


def normalize_hindi_text(text: str) -> str:
    out = text
    for pattern, repl in _REPLACEMENTS:
        out = re.sub(pattern, repl, out, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", out).strip()


async def synthesize_hindi(text: str) -> bytes:
    clean = normalize_hindi_text(text)
    if not clean:
        raise ValueError("Empty text")
    communicate = edge_tts.Communicate(clean, HINDI_VOICE)
    audio = bytearray()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
    if not audio:
        raise RuntimeError("No audio returned")
    return bytes(audio)