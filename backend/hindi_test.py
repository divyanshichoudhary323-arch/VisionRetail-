import asyncio, edge_tts

async def main():
    text = "यह विक्स डबल पावर कफ ड्रॉप्स है। इसकी कीमत एक सौ पचास रुपये है।"
    await edge_tts.Communicate(text, "hi-IN-SwaraNeural").save("hindi_test.mp3")

asyncio.run(main())
