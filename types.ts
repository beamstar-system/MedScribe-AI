export enum AnalysisType {
  SOAP = 'SOAP Note',
  SUMMARY = 'Patient Summary',
  MEDICATIONS = 'Medication List',
  ACTION_ITEMS = 'Action Items',
}

export interface AnalysisResult {
  type: AnalysisType;
  content: string;
}

export interface AudioState {
  blob: Blob | null;
  url: string | null;
  duration: number; // in seconds
  mimeType: string;
}

export enum AppStatus {
  IDLE = 'idle',
  RECORDING = 'recording',
  PROCESSING_AUDIO = 'processing_audio', // Transcribing
  TRANSCRIBED = 'transcribed',
  ANALYZING = 'analyzing', // Generating SOAP/etc
}