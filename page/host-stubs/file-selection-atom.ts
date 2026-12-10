// Bundle-local replacement for the host's `selectedFileInfoAtom`.
// Host's atom is global across panes/applets; bundle gets one atom per
// applet instance (via jotai store scoping at mount).

import { atom } from "jotai";

export interface SelectedFileInfo {
  path: string;
  resourceId: string;
  size?: number;
  modifiedAt?: number;
}

export const selectedFileInfoAtom = atom<SelectedFileInfo | null>(null);

export interface SelectedStorageInfo {
  id: string;
  name: string;
  type: "file" | "folder";
  size?: number;
  modifiedAt?: number;
  ext: string;
  fileUrl?: string;
  key: string;
  provider: string;
  bucket?: string;
  storageClass?: string;
  etag?: string;
  contentType?: string;
  metadata?: Record<string, unknown>;
}

export const selectedStorageInfoAtom = atom<SelectedStorageInfo | null>(null);
