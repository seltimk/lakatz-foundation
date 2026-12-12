import { create } from "zustand";

export interface Track {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string | null;
  audioUrl: string;
  duration?: number;
}

interface PlayerState {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  progress: number;
  setQueue: (tracks: Track[], startIndex?: number) => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  setProgress: (progress: number) => void;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  queue: [],
  currentIndex: 0,
  isPlaying: false,
  progress: 0,
  setQueue: (queue, startIndex = 0) => set({ queue, currentIndex: startIndex, progress: 0, isPlaying: true }),
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  next: () => set((state) => ({ currentIndex: Math.min(state.currentIndex + 1, state.queue.length - 1), progress: 0 })),
  previous: () => set((state) => ({ currentIndex: Math.max(state.currentIndex - 1, 0), progress: 0 })),
  setProgress: (progress) => set({ progress })
}));
