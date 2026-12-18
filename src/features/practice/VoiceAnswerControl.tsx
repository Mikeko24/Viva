import { useEffect, useRef, useState } from 'react';
import { ActionIcon } from '../../ui/ActionIcon';
import { speechRecognitionAvailable, startRecognition, stopSpeaking } from '../../services/speech/browserSpeech';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { desktop } from '../../platform/desktop';
export function VoiceAnswerControl({ onTranscript }: { onTranscript: (text: string) => void }) {
  const [recording, setRecording] = useState(false); const [message, setMessage] = useState(''); const [dialog, setDialog] = useState(''); const [volume, setVolume] = useState(0); const [waveform, setWaveform] = useState<number[]>(() => Array(40).fill(.04)); const stopRef = useRef<() => void>(() => undefined); const meterRef = useRef<() => void>(() => undefined);
  useEffect(() => () => { stopRef.current(); stopSpeaking(); }, []);
  useEffect(() => () => meterRef.current(), []);
  async function startMeter() {
    try {
      const stream = await navigator.mediaDevices?.getUserMedia({ audio: true });
      if (!stream) return;
      const context = new AudioContext(); const analyser = context.createAnalyser(); analyser.fftSize = 256; context.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize); let frame = 0;
      const tick = () => { analyser.getByteTimeDomainData(data); const levels = Array.from({ length: 40 }, (_, index) => { const start = Math.floor(index * data.length / 40); const end = Math.floor((index + 1) * data.length / 40); let total = 0; for (let i = start; i < end; i += 1) total += Math.abs(data[i] - 128) / 128; return Math.min(1, total / Math.max(1, end - start) * 4.5); }); const level = levels.reduce((sum, value) => sum + value, 0) / levels.length; setVolume(level); setWaveform(previous => [...previous.slice(1), level]); frame = requestAnimationFrame(tick); };
      tick(); meterRef.current = () => { cancelAnimationFrame(frame); stream.getTracks().forEach(track => track.stop()); void context.close(); setVolume(0); setWaveform(Array(40).fill(.04)); };
    } catch { /* Recognition reports the actionable microphone error. */ }
  }
  async function toggle() {
    if (recording) { stopRef.current(); setRecording(false); return; }
    setMessage('');
    if (!speechRecognitionAvailable()) {
      setRecording(true); void startMeter();
      try { const text = await desktop.recognizeSpeech(); onTranscript(`${text} `); setMessage('Answer captured. You can edit it before reviewing.'); }
      catch (error) { setDialog(error instanceof Error ? error.message : String(error)); }
      finally { setRecording(false); meterRef.current(); }
      return;
    }
    setRecording(true); void startMeter(); stopRef.current = await startRecognition(text => onTranscript(`${text} `), error => { setDialog(error); setRecording(false); meterRef.current(); }, () => { setRecording(false); meterRef.current(); });
  }
  const waveformPoints = waveform.map((level, index) => `${(index / (waveform.length - 1)) * 100},${28 - level * 22}`).join(' ');
  return <><div className={`voice-control ${recording ? 'is-recording' : ''}`}><button type="button" className={`btn voice-button ${recording ? 'recording' : ''}`} onClick={toggle} aria-pressed={recording} disabled={recording && !speechRecognitionAvailable()}><ActionIcon kind={recording ? 'stop' : 'microphone'} /><span>{recording ? (speechRecognitionAvailable() ? 'Stop listening' : 'Listening…') : 'Answer by voice'}</span></button>{recording && <div className="voice-meter" aria-label={`Voice level ${Math.round(volume * 100)} percent`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(volume * 100)}><svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><line className="voice-meter-baseline" x1="0" y1="28" x2="100" y2="28" /><polygon className="voice-meter-fill" points={`0,32 ${waveformPoints} 100,32`} /><polyline className="voice-meter-line" points={waveformPoints} /></svg></div>}<span className="status" role="status">{recording ? (speechRecognitionAvailable() ? 'Speak your answer.' : 'Speak, then pause.') : message}</span></div>{dialog && <ConfirmDialog title="Voice input unavailable" message={dialog} confirmLabel="Close" hideCancel onConfirm={() => setDialog('')} onCancel={() => setDialog('')} />}</>;
}
