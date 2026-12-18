type Recognition = { continuous: boolean; interimResults: boolean; lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null; start(): void; stop(): void };
type RecognitionConstructor = new () => Recognition;

function constructor(): RecognitionConstructor | undefined {
  const speechWindow = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
}
export function speechRecognitionAvailable() { return !!constructor(); }
export function nativeSpeechAvailable() { return '__TAURI_INTERNALS__' in window; }
export function speak(text: string, onEnd?: () => void) { if (!('speechSynthesis' in window)) return false; window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(text); utterance.rate = .95; utterance.onend = () => onEnd?.(); utterance.onerror = () => onEnd?.(); window.speechSynthesis.speak(utterance); return true; }
export function stopSpeaking() { window.speechSynthesis?.cancel(); }
export async function startRecognition(onText: (text: string) => void, onError: (message: string) => void, onEnd: () => void) {
  const Constructor = constructor(); if (!Constructor) { onError('Speech recognition is unavailable here. Type your answer instead.'); return () => undefined; }
  try { await navigator.mediaDevices?.getUserMedia({ audio: true }).then(stream => stream.getTracks().forEach(track => track.stop())); } catch { onError('Microphone access is blocked. Allow microphone access in Windows, then try again.'); return () => undefined; }
  const recognition = new Constructor(); recognition.continuous = true; recognition.interimResults = false; recognition.lang = navigator.language || 'en-US';
  recognition.onresult = event => { const text = Array.from({ length: event.results.length }, (_, index) => event.results[index][0].transcript).join(' '); if (text.trim()) onText(text.trim()); };
  recognition.onerror = event => onError(event.error === 'not-allowed' ? 'Microphone permission was denied. Allow microphone access or type your answer.' : event.error === 'network' ? 'Speech recognition is unavailable in this Windows webview. Use browser mode or type your answer.' : `Speech recognition error: ${event.error}. Try again or type your answer.`); recognition.onend = onEnd; recognition.start(); return () => recognition.stop();
}
