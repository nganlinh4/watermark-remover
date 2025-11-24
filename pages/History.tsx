import React, { useState, useEffect } from 'react';
import { ProcessedImage } from '../types';
import { getHistory, clearHistory, deleteFromHistory } from '../services/historyService';
import { downloadImage } from '../services/imageProcessing';

const History: React.FC = () => {
  const [images, setImages] = useState<ProcessedImage[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredImages, setFilteredImages] = useState<ProcessedImage[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredImages(images);
    } else {
      setFilteredImages(images.filter(img => 
        img.fileName.toLowerCase().includes(searchTerm.toLowerCase())
      ));
    }
  }, [searchTerm, images]);

  const loadHistory = () => {
    setImages(getHistory());
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteFromHistory(id);
    loadHistory();
  };

  const handleClearAll = () => {
    if(confirm('Are you sure you want to clear all history?')) {
      clearHistory();
      loadHistory();
    }
  };

  // Group images by date (simple string key)
  const groupedImages = filteredImages.reduce((groups, image) => {
    const date = new Date(image.date).toLocaleDateString(undefined, {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(image);
    return groups;
  }, {} as Record<string, ProcessedImage[]>);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
            My History
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Your images are processed and stored locally in your browser.
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-xl p-4 mb-8 flex flex-col sm:flex-row gap-4 justify-between items-center shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search by filename..."
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg leading-5 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {images.length > 0 && (
          <button 
            onClick={handleClearAll}
            className="flex items-center px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear History
          </button>
        )}
      </div>

      {/* Content */}
      {filteredImages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border-2 border-dashed border-gray-200 dark:border-dark-border rounded-2xl bg-gray-50/50 dark:bg-dark-card/30">
           <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-full mb-4">
             <svg className="w-10 h-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
             </svg>
           </div>
           <h3 className="text-lg font-medium text-gray-900 dark:text-white">No images found</h3>
           <p className="text-gray-500 dark:text-gray-400 max-w-sm mt-1">
             {searchTerm ? "Try adjusting your search term." : "Once you process images, they will appear here."}
           </p>
        </div>
      ) : (
        <div className="space-y-10">
          {Object.entries(groupedImages).map(([date, groupItems]) => (
            <div key={date} className="animate-fade-in">
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 mb-4 ml-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                {date}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {groupItems.map((item) => (
                  <div 
                    key={item.id} 
                    className="group relative bg-white dark:bg-dark-card rounded-xl border border-gray-200 dark:border-dark-border overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                  >
                    {/* Image Aspect Ratio Container */}
                    <div className="aspect-[4/3] w-full bg-gray-100 dark:bg-gray-800 relative overflow-hidden">
                      <img 
                        src={item.processedUrl} 
                        alt={item.fileName}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      
                      {/* Overlay Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      
                      {/* Overlay Actions */}
                      <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-2 group-hover:translate-y-0">
                        <button 
                          onClick={() => downloadImage(item.processedUrl, item.fileName)}
                          className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-green-500 hover:border-transparent border border-white/30 transition-all"
                          title="Download"
                        >
                           <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                           </svg>
                        </button>
                        <button 
                          onClick={(e) => handleDelete(item.id, e)}
                          className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-red-500 hover:border-transparent border border-white/30 transition-all"
                          title="Delete"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white truncate" title={item.fileName}>
                        {item.fileName}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Processed {new Date(item.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
