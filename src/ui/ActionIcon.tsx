import { ArrowLeft, ArrowRight, BarChart3, CheckCircle, Cloud, Cpu, Download, Eye, FileText, FlaskConical, KeyRound, Mic, Pause, Play, Plus, CircleHelp, Shuffle, Volume2, Square, Trash2, Upload, AlertTriangle, X, RotateCcw, Search } from 'lucide-react';

const icons = { retry: RotateCcw, back: ArrowLeft, next: ArrowRight, confirm: CheckCircle, cloud: Cloud, local: Cpu,
  export: Download, view: Eye, paper: FileText, key: KeyRound, search: Search, pause: Pause, play: Play,
  add: Plus, stop: Square, delete: Trash2, upload: Upload, close: X,
  all: Shuffle, general: CircleHelp, methodology: FlaskConical, results: BarChart3, limitations: AlertTriangle, microphone: Mic, speaker: Volume2 };

export function ActionIcon({ kind }: { kind: keyof typeof icons }) {
  const Icon = icons[kind];
  return <Icon size={17} strokeWidth={1.8} aria-hidden="true" />;
}
