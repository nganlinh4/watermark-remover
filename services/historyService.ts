import { ProcessedImage } from '../types';

// In-memory store for the session. 
// For production, use IndexedDB (e.g., idb-keyval) to persist heavy blobs.
let historyStore: ProcessedImage[] = [
  {
    id: 'mock-1',
    fileName: 'mountain_view.jpg',
    originalUrl: 'https://picsum.photos/id/29/800/600',
    processedUrl: 'https://picsum.photos/id/29/800/600', // Placeholder
    date: Date.now() - 1000 * 60 * 60 * 24 * 2, // 2 days ago
    width: 800,
    height: 600
  },
  {
    id: 'mock-2',
    fileName: 'city_lights_final.png',
    originalUrl: 'https://picsum.photos/id/48/800/600',
    processedUrl: 'https://picsum.photos/id/48/800/600',
    date: Date.now() - 1000 * 60 * 60 * 24 * 3, // 3 days ago
    width: 800,
    height: 600
  },
   {
    id: 'mock-3',
    fileName: 'dog_portrait.jpg',
    originalUrl: 'https://picsum.photos/id/237/800/600',
    processedUrl: 'https://picsum.photos/id/237/800/600',
    date: Date.now() - 1000 * 60 * 60 * 24 * 3, 
    width: 800,
    height: 600
  }
];

export const getHistory = (): ProcessedImage[] => {
  return [...historyStore].sort((a, b) => b.date - a.date);
};

export const addToHistory = (item: ProcessedImage) => {
  historyStore.unshift(item);
};

export const clearHistory = () => {
  historyStore = [];
};

export const deleteFromHistory = (id: string) => {
  historyStore = historyStore.filter(item => item.id !== id);
};
