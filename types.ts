
export interface UploadedImage {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface GeneratedVariation {
  id: string;
  title: string;
  promptUsed: string;
  status: GenerationStatus;
  imageUrl?: string;
  error?: string;
}

export type PerspectiveType = string;

export interface PerspectiveConfig {
  id: string;
  type: PerspectiveType;
  title: string;
  promptSuffix: string;
}
