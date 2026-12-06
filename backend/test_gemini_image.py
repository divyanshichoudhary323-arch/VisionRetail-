import os, sys, base64, requests
from dotenv import load_dotenv
load_dotenv()
key = os.getenv("GEMINI_API_KEY")
model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
img = open(sys.argv[1], "rb").read()
url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
payload = {"contents": [{"parts": [
    {"text": "Name the product in this image as JSON."},
    {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(img).decode()}}]}]}
r = requests.post(url, headers={"x-goog-api-key": key}, json=payload, timeout=30)
print(r.status_code)
print(r.text[:600])
