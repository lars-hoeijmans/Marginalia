export interface Note {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
}

export type QuickCapturePosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface AppSettings {
  quickCapture: {
    enabled: boolean;
    position: QuickCapturePosition;
    shortcut: string;
  };
}

export interface AppleNoteEntry {
  id: string;
  name: string;
  folder: string;
  modifiedDate: string;
  preview: string;
}

export interface WhisperDownloadProgress {
  percent: number;
  downloadedMB: number;
  totalMB: number;
}

export interface WhisperBuildToolsStatus {
  supported: boolean;
  ok: boolean;
  missing: string[];
}

export interface WhisperRebuildProgress {
  line: string;
  stream: "stdout" | "stderr";
}

export interface WhisperRebuildResult {
  success: boolean;
  error?: string;
}

export interface WhisperModelInfo {
  filename: string;
  label: string;
  size: string;
  description: string;
  recommended: boolean;
  installed: boolean;
  selected: boolean;
}
