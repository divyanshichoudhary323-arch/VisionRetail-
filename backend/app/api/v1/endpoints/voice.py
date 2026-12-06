from fastapi import APIRouter
from typing import List

from backend.app.schemas.voice import (
    VoiceCommandRequest,
    VoiceCommandResponse,
    SupportedLanguage,
    ExampleCommand,
)
from backend.app.services.voice_service import voice_processor

router = APIRouter()

@router.post("/process-command", response_model=VoiceCommandResponse)
def process_voice_command(req: VoiceCommandRequest):
    """
    Processes spoken or typed natural language commands for visually impaired shoppers.
    Returns intent classification, natural spoken audio response text, and display cards.
    Fully supports English and Hindi.
    """
    response = voice_processor.process(
        command_text=req.command,
        language=req.language,
        current_product=req.current_product
    )
    return response

@router.get("/supported-languages", response_model=List[SupportedLanguage])
def get_supported_languages():
    """
    Returns the supported voice input/output languages.
    """
    return [
        SupportedLanguage(code="en-US", name="English (United States)", native_name="English"),
        SupportedLanguage(code="en-IN", name="English (India)", native_name="English (India)"),
        SupportedLanguage(code="hi-IN", name="Hindi (India)", native_name="हिन्दी"),
    ]

@router.get("/example-commands", response_model=List[ExampleCommand])
def get_example_commands():
    """
    Returns list of example voice commands recommended for blind and visually impaired shoppers.
    """
    return [
        ExampleCommand(
            category="Product Identification",
            command_en="Identify this product.",
            command_hi="इस उत्पाद को पहचानें।",
            description="Uses camera to recognize product name and category."
        ),
        ExampleCommand(
            category="OCR & Ingredients",
            command_en="Read the ingredients.",
            command_hi="सामग्री पढ़ें।",
            description="Extracts package ingredients and allergen alerts."
        ),
        ExampleCommand(
            category="Expiry Date Check",
            command_en="Tell me the expiry date.",
            command_hi="समाप्ति तिथि बताएं।",
            description="Reads manufacturing and expiration dates on packaging."
        ),
        ExampleCommand(
            category="Product Search",
            command_en="Find low-fat milk.",
            command_hi="कम वसा वाला दूध खोजें।",
            description="Searches store catalogue for dietary preferences."
        ),
        ExampleCommand(
            category="Product Comparison",
            command_en="Compare these two products.",
            command_hi="इन दो उत्पादों की तुलना करें।",
            description="Compares calories, sugar, and prices side-by-side."
        ),
    ]


from fastapi import HTTPException, Response
from pydantic import BaseModel, Field
from backend.app.services.tts_service import synthesize_hindi


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000)
    language: str = "hi-IN"


@router.post("/tts")
async def text_to_speech(req: TTSRequest):
    """Natural Hindi speech (MP3) for the voice assistant and product comparison."""
    if not req.language.lower().startswith("hi"):
        raise HTTPException(status_code=400, detail="Only Hindi server speech is supported.")
    try:
        audio = await synthesize_hindi(req.text)
    except Exception:
        raise HTTPException(status_code=503, detail="Hindi speech service is unavailable.")
    return Response(content=audio, media_type="audio/mpeg")