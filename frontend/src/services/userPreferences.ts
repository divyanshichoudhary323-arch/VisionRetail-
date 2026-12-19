import type { UserSettings } from '@/services/module9Api';

const PREFERENCES_KEY = 'visionretail_preferences';
type LocalPreferences = Pick<UserSettings, 'language' | 'voice_name' | 'speech_speed' | 'auto_speak' | 'high_contrast_focus' | 'reduced_motion' | 'large_text'>;

export function getLocalPreferences(): Partial<LocalPreferences> {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    return raw ? JSON.parse(raw) as Partial<LocalPreferences> : {};
  } catch { return {}; }
}

export function restoreLocalPreferences(): void {
  const preferences = getLocalPreferences();
  const root = document.documentElement;
  root.classList.toggle('vision-large-text', Boolean(preferences.large_text));
  root.classList.toggle('vision-reduced-motion', Boolean(preferences.reduced_motion));
  root.classList.toggle('vision-high-contrast-focus', preferences.high_contrast_focus !== false);
}

export function applyUserPreferences(settings: UserSettings): void {
  const preferences: LocalPreferences = {
    language: settings.language,
    voice_name: settings.voice_name,
    speech_speed: settings.speech_speed,
    auto_speak: settings.auto_speak,
    high_contrast_focus: settings.high_contrast_focus,
    reduced_motion: settings.reduced_motion,
    large_text: settings.large_text,
  };
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  const root = document.documentElement;
  root.classList.toggle('vision-large-text', settings.large_text);
  root.classList.toggle('vision-reduced-motion', settings.reduced_motion);
  root.classList.toggle('vision-high-contrast-focus', settings.high_contrast_focus);
  window.dispatchEvent(new CustomEvent('visionretail:preferences-updated', { detail: preferences }));
}

export function setLocalLanguage(language: 'en-US' | 'hi-IN'): void {
  const preferences = { ...getLocalPreferences(), language };
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  window.dispatchEvent(new CustomEvent('visionretail:preferences-updated', { detail: preferences }));
}
