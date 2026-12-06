const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

export interface VoiceCommandResponse {
  intent: string;
  spoken_response: string;
  display_text: string;
  detected_language: string;
  provider_mode?: string;
  is_simulated?: boolean;
  suggested_actions: string[];
  extracted_entities?: Record<string, any>;
}

export interface SupportedLanguage {
  code: string;
  name: string;
  native_name: string;
}

export interface ExampleCommand {
  category: string;
  command_en: string;
  command_hi: string;
  description: string;
}

export async function sendVoiceCommand(
  command: string,
  language: string = 'en-US',
  currentProduct?: any
): Promise<VoiceCommandResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/voice/process-command`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      command,
      language,
      current_product: currentProduct,
    }),
  });

  if (!res.ok) {
    throw new Error(`Voice command processing failed with status ${res.status}`);
  }

  return res.json();
}

export async function fetchSupportedLanguages(): Promise<SupportedLanguage[]> {
  const res = await fetch(`${API_BASE_URL}/api/v1/voice/supported-languages`);
  if (!res.ok) {
    return [
      { code: 'en-US', name: 'English (US)', native_name: 'English' },
      { code: 'hi-IN', name: 'Hindi (India)', native_name: 'हिन्दी' },
    ];
  }
  return res.json();
}

export async function fetchExampleCommands(): Promise<ExampleCommand[]> {
  const res = await fetch(`${API_BASE_URL}/api/v1/voice/example-commands`);
  if (!res.ok) {
    return [];
  }
  return res.json();
}
