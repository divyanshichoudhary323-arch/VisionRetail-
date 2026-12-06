from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class VoiceCommandRequest(BaseModel):
    command: str = Field(..., min_length=1, description="Recognized speech text or typed command")
    language: str = Field("en-US", description="Language code: en-US, en-IN, or hi-IN")
    current_product: Optional[Dict[str, Any]] = None

class VoiceCommandResponse(BaseModel):
    intent: str
    spoken_response: str
    display_text: str
    detected_language: str
    provider_mode: str = "local_nlu_adapter"
    is_simulated: bool = True
    suggested_actions: List[str] = []
    extracted_entities: Optional[Dict[str, Any]] = None

class SupportedLanguage(BaseModel):
    code: str
    name: str
    native_name: str

class ExampleCommand(BaseModel):
    category: str
    command_en: str
    command_hi: str
    description: str


