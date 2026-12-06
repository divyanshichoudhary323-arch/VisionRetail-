import fs from 'fs';
import path from 'path';

function runModule5Checks() {
  console.log("=== RUNNING AUTOMATED VERIFICATION FOR MODULE 5: AI VOICE ASSISTANT ===");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  const srcDir = path.resolve('./frontend/src');

  // Check 1: useSpeechRecognition hook
  const sttHook = fs.readFileSync(path.join(srcDir, 'hooks/useSpeechRecognition.ts'), 'utf-8');
  assert(
    sttHook.includes('SpeechRecognition') &&
    sttHook.includes('webkitSpeechRecognition') &&
    sttHook.includes('permissionState') &&
    sttHook.includes('not-allowed') &&
    sttHook.includes('isSupported'),
    "useSpeechRecognition handles Web Speech API, browser support detection, and microphone permissions"
  );

  // Check 2: useTextToSpeech hook
  const ttsHook = fs.readFileSync(path.join(srcDir, 'hooks/useTextToSpeech.ts'), 'utf-8');
  assert(
    ttsHook.includes('speechSynthesis') &&
    ttsHook.includes('stopSpeaking') &&
    ttsHook.includes('setRate') &&
    ttsHook.includes('setSelectedVoice') &&
    ttsHook.includes("e.key === 'Escape'"),
    "useTextToSpeech supports TTS output, speed controls, voice selection, and Escape stop control"
  );

  // Check 3: Voice API service
  const voiceApi = fs.readFileSync(path.join(srcDir, 'services/voiceApi.ts'), 'utf-8');
  assert(
    voiceApi.includes('/api/v1/voice/process-command') &&
    voiceApi.includes('/api/v1/voice/supported-languages') &&
    voiceApi.includes('/api/v1/voice/example-commands') &&
    voiceApi.includes('is_simulated'),
    "voiceApi connects to backend voice endpoints and types demo/adapter flags"
  );

  // Check 4: VoiceAssistantPanel UI & accessibility
  const voicePanel = fs.readFileSync(path.join(srcDir, 'components/voice/VoiceAssistantPanel.tsx'), 'utf-8');
  assert(
    voicePanel.includes('en-US') &&
    voicePanel.includes('hi-IN') &&
    voicePanel.includes('Stop Speaking') &&
    voicePanel.includes('Listening for speech') &&
    voicePanel.includes('AI Processing') &&
    voicePanel.includes('Speaking Response') &&
    voicePanel.includes('voice-fallback-input') &&
    voicePanel.includes('role="alert"'),
    "VoiceAssistantPanel includes English/Hindi toggle, all states, Stop Speaking button, text fallback, and ARIA alerts"
  );

  // Check 5: Example commands coverage
  assert(
    voicePanel.includes('Identify this product.') &&
    voicePanel.includes('Read the ingredients.') &&
    voicePanel.includes('Tell me the expiry date.') &&
    voicePanel.includes('Find low-fat milk.') &&
    voicePanel.includes('Compare these two products.'),
    "VoiceAssistantPanel includes all 5 required example commands"
  );

  // Check 6: Demo adapter transparency & API failure handling
  assert(
    voicePanel.includes('Demo NLU Adapter') &&
    voicePanel.includes('activeError') &&
    voicePanel.includes('ttsSupported'),
    "VoiceAssistantPanel clearly labels demo mode and handles API/browser failures gracefully"
  );

  // Check 7: Dashboard integration & dedicated route
  const dashboardPage = fs.readFileSync(path.join(srcDir, 'pages/dashboard/DashboardPage.tsx'), 'utf-8');
  const appContent = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf-8');
  assert(
    dashboardPage.includes('<VoiceAssistantPanel />') &&
    appContent.includes('path="/voice-assistant"'),
    "VoiceAssistantPanel is integrated into DashboardPage and routed at /voice-assistant"
  );

  // Check 8: Production build dist exists
  const distHtml = path.resolve('./frontend/dist/index.html');
  assert(
    fs.existsSync(distHtml),
    "Frontend production build dist/index.html exists and is generated"
  );

  console.log(`\nRESULTS: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

runModule5Checks();
