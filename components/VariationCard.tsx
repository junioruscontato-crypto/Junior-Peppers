import React from 'react';
import { GeneratedVariation, GenerationStatus } from '../types';

interface VariationCardProps {
  variation: GeneratedVariation;
  onRetry: (id: string) => void;
  onClick?: () => void;
}

export const VariationCard: React.FC<VariationCardProps> = ({ variation, onRetry, onClick }) => {
  
  return (
    <div 
      className="group relative bg-neutral-900 rounded-xl overflow-hidden border border-neutral-800 hover:border-orange-500/50 transition-colors duration-300 shadow-xl flex flex-col h-full cursor-pointer"
      onClick={() => {
        if (variation.status === GenerationStatus.SUCCESS && onClick) {
          onClick();
        }
      }}
    >
      <div className="absolute top-0 left-0 right-0 p-3 z-10 flex justify-between items-start pointer-events-none">
        <span className="text-[10px] font-bold uppercase tracking-widest text-orange-100 bg-orange-600/90 backdrop-blur-md px-2 py-1 rounded border border-orange-500/20 shadow-lg">
          {variation.title}
        </span>
      </div>

      <div className="flex-1 relative min-h-[250px] bg-[#0a0a0a] flex items-center justify-center overflow-hidden">
        {variation.status === GenerationStatus.IDLE && (
           <div className="text-neutral-600 text-sm flex flex-col items-center">
             <svg className="w-8 h-8 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
             <span className="font-mono text-xs opacity-50">READY TO GENERATE</span>
           </div>
        )}

        {variation.status === GenerationStatus.LOADING && (
          <div className="flex flex-col items-center justify-center p-6 text-center w-full h-full">
            <div className="w-8 h-8 border-2 border-orange-500/20 border-t-orange-500 rounded-full animate-spin mb-4"></div>
            <p className="text-orange-500/80 font-mono text-xs animate-pulse">PROCESSING...</p>
          </div>
        )}

        {variation.status === GenerationStatus.ERROR && (
          <div className="p-6 text-center w-full" onClick={(e) => e.stopPropagation()}>
             <svg className="w-8 h-8 text-red-500/50 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <p className="text-neutral-400 text-xs mb-3">{variation.error || "Generation failed"}</p>
            <button 
              onClick={() => onRetry(variation.id)}
              className="text-[10px] uppercase tracking-wider font-bold bg-red-500/10 hover:bg-red-500/20 text-red-400 px-4 py-2 rounded transition-colors border border-red-500/20"
            >
              Retry
            </button>
          </div>
        )}

        {variation.status === GenerationStatus.SUCCESS && variation.imageUrl && (
          <>
            <img 
              src={variation.imageUrl} 
              alt={variation.title} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90 group-hover:opacity-100"
            />
            
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
              <div className="bg-black/50 backdrop-blur-sm p-3 rounded-full border border-white/10">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};