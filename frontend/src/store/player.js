import { create } from "zustand";
export const usePlayer = create((set, get) => ({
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
