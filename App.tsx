
import React, { useState, useCallback, useEffect } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { VariationCard } from './components/VariationCard';
import { Button } from './components/Button';
import { UploadedImage, GeneratedVariation, GenerationStatus, PerspectiveConfig } from './types';
import { generateImageVariation } from './services/geminiService';

// Instruction: Keep the visual identity (actors, set, light) but CHANGE the action and positions.
const DYNAMIC_SCENE_INSTRUCTION = "You are a film director shooting an ALTERNATIVE TAKE of this scene. \n\n" +
  "1. VISUAL CONTINUITY: You MUST use the SAME setting, SAME lighting style, and SAME character designs (same clothes, hair, features) as the original image.\n" +
  "2. DYNAMIC VARIATION: You MUST change the positions and poses of the people. Don't just rotate the camera; RE-STAGE the scene. Have the characters interact differently, move to a new spot, or show a different moment in time.\n" +
  "3. CAMERA PERSPECTIVE: Apply the following camera angle and composition: ";

// Curated list of PURE perspectives (No filters, no effects)
const ALL_PERSPECTIVES: PerspectiveConfig[] = [
  // --- VERTICAL ANGLES ---
  { id: 'worms-eye', type: 'low-angle', title: "Worm's Eye", promptSuffix: "Place the camera on the ground looking straight up (worm's eye view). Subjects should loom over the lens." },
  { id: 'ground-level', type: 'low-angle', title: "Ground View", promptSuffix: "Camera placed directly on the floor surface looking forward. Focus on the environment texture and lower details." },
  { id: 'knee-level', type: 'low-angle', title: "Knee Level", promptSuffix: "Shoot from knee height looking slightly up at the subjects. Makes them look heroic or dominant." },
  { id: 'low-angle', type: 'low-angle', title: "Low Angle", promptSuffix: "Cinematic low angle shot from waist height, looking up. Capture the ceiling or sky in the background." },
  
  { id: 'eye-level', type: 'neutral', title: "Eye Level", promptSuffix: "Neutral eye-level shot, straight on. A candid, direct interaction with the subjects." },
  
  { id: 'high-angle', type: 'high-angle', title: "High Angle", promptSuffix: "High angle shot looking down at 45 degrees. Reveal the floor plan and the positioning of the characters." },
  { id: 'birds-eye', type: 'high-angle', title: "Bird's Eye", promptSuffix: "Steep high angle looking down at the scene. Show the spacing between characters like a map." },
  { id: 'overhead', type: 'high-angle', title: "Top-Down", promptSuffix: "Directly overhead 90-degree view looking straight down (Plan view). Geometric arrangement of the scene." },
  { id: 'high-corner', type: 'high-angle', title: "CCTV Corner", promptSuffix: "Wide shot from the upper corner of the room/scene looking down diagonally at the action." },

  // --- HORIZONTAL / ROTATION ---
  { id: 'side-profile-left', type: 'side-view', title: "Left Profile", promptSuffix: "90-degree side profile view from the left. Show the scene from the sideline." },
  { id: 'side-profile-right', type: 'side-view', title: "Right Profile", promptSuffix: "90-degree side profile view from the right. Capture the depth of the arrangement." },
  { id: 'three-quarter', type: 'side-view', title: "3/4 Angle", promptSuffix: "Classic 3/4 angle view. Show dimension and relative positions of the subjects." },
  { id: 'rear-view', type: 'side-view', title: "Rear View", promptSuffix: "View from directly behind the main subjects. Look at what they are looking at." },
  { id: 'reverse-shot', type: 'side-view', title: "Reverse Shot", promptSuffix: "180-degree reverse angle. If the original looked South, this looks North. Show the other side of the room." },

  // --- LENS / FOV ---
  { id: 'wide-angle', type: 'lens', title: "Wide Angle", promptSuffix: "Wide angle lens (24mm). Capture the subjects within the broader context of the location." },
  { id: 'ultra-wide', type: 'lens', title: "Ultra Wide", promptSuffix: "Ultra-wide 14mm lens. Expanded field of view with slight distortion at edges. Dynamic spacing." },
  { id: 'telephoto', type: 'lens', title: "Telephoto", promptSuffix: "Telephoto lens (85mm). Compress the background. Focus tightly on the interaction between subjects." },
  { id: 'close-up', type: 'lens', title: "Close-Up", promptSuffix: "Move camera very close to the main subject. Intimate macro perspective while keeping scene context." },
  { id: 'est-shot', type: 'lens', title: "Far Shot", promptSuffix: "Extreme long shot. Zoom out significantly to show the subjects small in the vast environment." },
  { id: 'fisheye', type: 'lens', title: "Fisheye", promptSuffix: "Fisheye lens effect. Spherical distortion. Make the scene feel intense and surrounding." },

  // --- CINEMATIC FRAMING ---
  { id: 'dutch-angle', type: 'cinematic', title: "Dutch Angle", promptSuffix: "Camera tilted sideways on its roll axis (Dutch tilt). Create a sense of unease or dynamism in the pose." },
  { id: 'over-shoulder', type: 'cinematic', title: "Over Shoulder", promptSuffix: "View from over the shoulder of one character looking at the others/scene." },
  { id: 'pov', type: 'cinematic', title: "POV", promptSuffix: "First-person point of view shot. As if seen through the eyes of a participant in the scene." },
  { id: 'isometric', type: 'technical', title: "Isometric", promptSuffix: "Isometric orthographic projection. Parallel lines, no vanishing point. Video game RPG view." },
  { id: 'tracking', type: 'cinematic', title: "Action Tracking", promptSuffix: "Dynamic shot as if the camera is moving alongside the subjects. Slight motion blur in background." },
];

const getRandomPerspectives = (count: number = 4): PerspectiveConfig[] => {
  // 1. Group by type to ensure diversity (we don't want 4 high-angle shots)
  const grouped = ALL_PERSPECTIVES.reduce((acc, curr) => {
    if (!acc[curr.type]) acc[curr.type] = [];
    acc[curr.type].push(curr);
    return acc;
  }, {} as Record<string, PerspectiveConfig[]>);

  const types = Object.keys(grouped);
  const selected: PerspectiveConfig[] = [];
  
  // 2. Shuffle the category order
  const shuffledTypes = types.sort(() => 0.5 - Math.random());

  // 3. Pick one random perspective from each distinct category first
  for (const type of shuffledTypes) {
    if (selected.length >= count) break;
    const options = grouped[type];
    const randomOption = options[Math.floor(Math.random() * options.length)];
    selected.push(randomOption);
  }

  // 4. If we still need more (e.g., fewer categories than count), fill with random others 
  // ensuring no duplicates
  if (selected.length < count) {
    const remaining = ALL_PERSPECTIVES.filter(p => !selected.find(s => s.id === p.id));
    const shuffledRemaining = remaining.sort(() => 0.5 - Math.random());
    selected.push(...shuffledRemaining.slice(0, count - selected.length));
  }

  // 5. Final shuffle so the categories aren't always in the same grid order
  return selected.sort(() => 0.5 - Math.random());
};

const App: React.FC = () => {
  const [sourceImage, setSourceImage] = useState<UploadedImage | null>(null);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [variations, setVariations] = useState<GeneratedVariation[]>([]);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  
  // Lightbox State
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleImageUpload = (image: UploadedImage) => {
    setSourceImage(image);
    // Initialize with random perspectives
    shuffleVariations();
  };

  const shuffleVariations = () => {
    const randomConfigs = getRandomPerspectives(4);
    const newVariations = randomConfigs.map(config => ({
      id: config.id,
      title: config.title,
      promptUsed: config.promptSuffix,
      status: GenerationStatus.IDLE,
    }));
    setVariations(newVariations);
  };

  const triggerSingleVariation = async (variationId: string, promptSuffix: string, fullPromptOverride?: string) => {
    if (!sourceImage) return;

    setVariations(prev => prev.map(v => 
      v.id === variationId ? { ...v, status: GenerationStatus.LOADING } : v
    ));

    // Construct prompt: Scene Variation Instruction + Specific Angle + User Context
    const userContext = customPrompt.trim() ? `Additional context: ${customPrompt}.` : "";
    const finalPrompt = fullPromptOverride || `${DYNAMIC_SCENE_INSTRUCTION} ${promptSuffix} \n\n${userContext}`;

    try {
      const imageData = await generateImageVariation(
        sourceImage.base64, 
        sourceImage.mimeType, 
        finalPrompt
      );

      // Convert base64 to displayable URL
      const imageUrl = `data:image/png;base64,${imageData}`;

      setVariations(prev => prev.map(v => 
        v.id === variationId ? { 
          ...v, 
          status: GenerationStatus.SUCCESS, 
          imageUrl 
        } : v
      ));
    } catch (error: any) {
      setVariations(prev => prev.map(v => 
        v.id === variationId ? { 
          ...v, 
          status: GenerationStatus.ERROR, 
          error: error.message 
        } : v
      ));
    }
  };

  const generateAllPerspectives = useCallback(async (currentVariations = variations) => {
    if (!sourceImage) return;
    setIsGeneratingAll(true);

    // We use the passed variations or state variations to ensure we capture the latest random set if this is called immediately after shuffle
    const promises = currentVariations.map(v => {
      return triggerSingleVariation(v.id, v.promptUsed);
    });

    await Promise.allSettled(promises);
    setIsGeneratingAll(false);
  }, [sourceImage, customPrompt, variations]);

  const handleRemixAndRegenerate = async () => {
    if (!sourceImage) return;
    
    // 1. Pick new random configs
    const randomConfigs = getRandomPerspectives(4);
    
    // 2. Create new variation state objects
    const newVariations = randomConfigs.map(config => ({
      id: config.id,
      title: config.title,
      promptUsed: config.promptSuffix,
      status: GenerationStatus.IDLE,
    }));

    // 3. Set state and immediately trigger generation for these new ones
    setVariations(newVariations);
    
    // Update visual state to loading for all new items
    setVariations(newVariations.map(v => ({ ...v, status: GenerationStatus.LOADING })));
    
    // 4. Trigger generation
    setIsGeneratingAll(true);
    const promises = newVariations.map(v => {
      const userContext = customPrompt.trim() ? `Additional context: ${customPrompt}.` : "";
      const finalPrompt = `${DYNAMIC_SCENE_INSTRUCTION} ${v.promptUsed} \n\n${userContext}`;
      
      return generateImageVariation(sourceImage.base64, sourceImage.mimeType, finalPrompt)
        .then(imageData => {
          const imageUrl = `data:image/png;base64,${imageData}`;
          setVariations(prev => prev.map(prevV => prevV.id === v.id ? { ...prevV, status: GenerationStatus.SUCCESS, imageUrl } : prevV));
        })
        .catch(error => {
          setVariations(prev => prev.map(prevV => prevV.id === v.id ? { ...prevV, status: GenerationStatus.ERROR, error: error.message } : prevV));
        });
    });

    await Promise.allSettled(promises);
    setIsGeneratingAll(false);
  };

  const handleRetry = (id: string) => {
    const variation = variations.find(v => v.id === id);
    if (variation) {
      triggerSingleVariation(id, variation.promptUsed);
    }
  };

  const handleReset = () => {
    setSourceImage(null);
    setVariations([]);
    setCustomPrompt('');
    setLightboxIndex(null);
  };

  // Lightbox Logic
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (lightboxIndex === null) return;
    
    if (e.key === 'Escape') {
      setLightboxIndex(null);
    } else if (e.key === 'ArrowRight') {
      setLightboxIndex((prev) => (prev !== null ? (prev + 1) % variations.length : null));
    } else if (e.key === 'ArrowLeft') {
      setLightboxIndex((prev) => (prev !== null ? (prev - 1 + variations.length) % variations.length : null));
    }
  }, [lightboxIndex, variations.length]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const downloadImage = (url: string, title: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `perspective-${title.toLowerCase().replace(/\s/g, '-')}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-black text-slate-100 selection:bg-orange-500 selection:text-white pb-20 font-light">
      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center animate-in fade-in duration-200">
          <button 
            onClick={() => setLightboxIndex(null)}
            className="absolute top-6 right-6 p-2 text-neutral-400 hover:text-white hover:bg-white/10 rounded-full transition-colors z-[101]"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>

          {/* Nav Buttons */}
          <button 
            onClick={() => setLightboxIndex((prev) => (prev !== null ? (prev - 1 + variations.length) % variations.length : null))}
            className="absolute left-4 md:left-8 p-4 text-neutral-500 hover:text-orange-500 hover:scale-110 transition-all z-[101]"
          >
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
          </button>

          <button 
            onClick={() => setLightboxIndex((prev) => (prev !== null ? (prev + 1) % variations.length : null))}
            className="absolute right-4 md:right-8 p-4 text-neutral-500 hover:text-orange-500 hover:scale-110 transition-all z-[101]"
          >
             <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
          </button>

          {/* Content */}
          <div className="relative max-w-7xl max-h-[90vh] w-full px-16 flex flex-col items-center">
            {variations[lightboxIndex].status === GenerationStatus.SUCCESS && variations[lightboxIndex].imageUrl ? (
              <img 
                src={variations[lightboxIndex].imageUrl} 
                alt={variations[lightboxIndex].title}
                className="max-h-[80vh] w-auto object-contain shadow-2xl shadow-orange-900/20 rounded-lg"
              />
            ) : (
              <div className="h-96 w-full flex flex-col items-center justify-center text-neutral-500">
                {variations[lightboxIndex].status === GenerationStatus.LOADING ? (
                   <div className="w-12 h-12 border-4 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mb-4"></div>
                ) : (
                  <p>Image not available</p>
                )}
              </div>
            )}
            
            <div className="mt-6 text-center space-y-2">
               <h3 className="text-2xl font-bold text-white tracking-tight">{variations[lightboxIndex].title}</h3>
               <p className="text-neutral-500 text-sm max-w-2xl mx-auto">{variations[lightboxIndex].promptUsed}</p>
               {variations[lightboxIndex].imageUrl && (
                 <button 
                  onClick={() => downloadImage(variations[lightboxIndex].imageUrl!, variations[lightboxIndex].title)}
                  className="text-sm text-orange-500 hover:text-orange-400 hover:underline underline-offset-4 mt-2"
                 >
                   Download High Res
                 </button>
               )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-neutral-900 bg-black/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-orange-600 rounded flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            </div>
            <h1 className="text-xl font-bold tracking-tighter text-white">PERSPECTIVE<span className="text-orange-500">.AI</span></h1>
          </div>
          {sourceImage && (
            <Button variant="ghost" onClick={handleReset} className="text-xs uppercase tracking-wider">
              New Project
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!sourceImage ? (
          /* Empty State / Upload Screen */
          <div className="max-w-3xl mx-auto mt-12 text-center">
            <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tighter">
              Reimagine <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">your scenes</span>.
            </h2>
            <p className="text-xl text-neutral-400 mb-12 font-light">
              Generate alternative camera angles and character positions with Gemini 2.5.
            </p>
            <div className="bg-neutral-900 p-1 rounded-3xl border border-neutral-800 shadow-2xl">
              <ImageUploader onImageUpload={handleImageUpload} />
            </div>
            
            <div className="grid grid-cols-4 gap-4 mt-16 opacity-50">
               {['Dynamic Angles', 'Repositioning', 'Alternative Takes', 'New Poses'].map((item, i) => (
                 <div key={i} className="flex flex-col items-center gap-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                   <span className="text-xs font-mono uppercase tracking-widest text-neutral-500">{item}</span>
                 </div>
               ))}
            </div>
          </div>
        ) : (
          /* Workspace */
          <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-700">
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              
              {/* Left Column: Source & Controls */}
              <div className="lg:col-span-4 space-y-8">
                <div className="bg-neutral-900/50 rounded-2xl p-2 border border-neutral-800">
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-black">
                     <img 
                      src={sourceImage.previewUrl} 
                      alt="Original" 
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded border border-white/10 tracking-widest">
                      SOURCE
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-3">
                      Prompt modifier
                    </label>
                    <div className="relative group">
                      <input
                        type="text"
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="E.g. 'Make them look surprised', 'Walking away'..."
                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-4 text-white placeholder-neutral-600 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all font-light"
                      />
                      <div className="absolute right-3 top-3 p-1 bg-neutral-800 rounded text-neutral-500 text-xs border border-neutral-700">
                        Optional
                      </div>
                    </div>
                    <p className="text-xs text-neutral-600 mt-2 ml-1">
                      Tip: You can ask to change the action (e.g., "Sitting down").
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    <Button 
                      onClick={() => generateAllPerspectives()} 
                      isLoading={isGeneratingAll}
                      className="w-full py-5 text-lg font-bold tracking-tight shadow-orange-500/10"
                      icon={
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                      }
                    >
                      GENERATE VARIATIONS
                    </Button>

                    <Button 
                      onClick={shuffleVariations} 
                      variant="secondary"
                      className="w-full text-sm"
                      disabled={isGeneratingAll}
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                      }
                    >
                      Shuffle Angles (Don't Generate)
                    </Button>
                  </div>
                </div>
              </div>

              {/* Right Column: Results */}
              <div className="lg:col-span-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-3">
                    <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse"></span>
                    Scene Variations
                  </h3>
                  
                  {/* Only show these if we have done at least one attempt */}
                  {(variations.some(v => v.status !== GenerationStatus.IDLE)) && (
                    <div className="flex gap-3">
                      <button 
                        onClick={() => generateAllPerspectives()}
                        disabled={isGeneratingAll}
                        className="text-xs font-bold uppercase tracking-wider text-neutral-500 hover:text-white transition-colors disabled:opacity-50"
                      >
                        Retry Current
                      </button>
                      <div className="w-px h-4 bg-neutral-800 self-center"></div>
                      <button 
                        onClick={handleRemixAndRegenerate}
                        disabled={isGeneratingAll}
                        className="group flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-500 hover:text-orange-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="group-hover:underline underline-offset-4">Remix & Regenerate</span>
                        <div className={`p-1.5 rounded-full bg-orange-900/20 group-hover:bg-orange-500/20 text-orange-500 transition-all ${isGeneratingAll ? 'animate-spin' : ''}`}>
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
                  {variations.map((variation, idx) => (
                    <div key={variation.id + idx} className="aspect-[4/3]">
                      <VariationCard 
                        variation={variation} 
                        onRetry={handleRetry}
                        onClick={() => setLightboxIndex(idx)}
                      />
                    </div>
                  ))}
                  {variations.length === 0 && (
                    <div className="col-span-full h-96 flex flex-col items-center justify-center border border-dashed border-neutral-800 rounded-2xl text-neutral-600 bg-neutral-900/20">
                      <svg className="w-12 h-12 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                      <p className="font-mono text-xs uppercase tracking-widest">Waiting for input...</p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;