export interface ProcessedImage {
  id: string;
  originalUrl: string;
  processedUrl: string;
  fileName: string;
  date: number; // Timestamp
  width: number;
  height: number;
}

export enum AppState {
  IDLE = 'IDLE',
  MASKING = 'MASKING',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface ProcessingStep {
  label: string;
  status: 'pending' | 'active' | 'completed';
  progress?: number; // 0-100
}
