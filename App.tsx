
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Instagram,
  Layout,
  Smartphone,
  Calendar,
  Image as ImageIcon,
  Settings2,
  Lock,
  Plus,
  Trash2,
  X,
  LogOut,
  Tag,
  ChevronLeft,
  Database,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { AppState, FloralEvent, RoseImage, ContentLanguage, OverlayPosition } from './types';
import { PORTA_NOVA_IMAGES, FLORAL_EVENTS, CONTENT_LANGUAGES, OFFICIAL_LOGO_URL } from './constants';
import { generateSocialCaptions } from './services/geminiService';
import {
  InstagramSession,
  startLogin,
  handleCallback as handleOAuthCallback,
  getSession,
  logout as igLogout,
  publishPost as igPublishPost
} from './services/instagramService';

const App: React.FC = () => {
  // Main Application State
  const [state, setState] = useState<AppState>({
    selectedImage: null,
    floristName: '',
    instagramHandle: '',
    facebookHandle: '',
    selectedEvent: FloralEvent.VALENTINES,
    contentLanguage: ContentLanguage.ENGLISH, 
    overlayPosition: OverlayPosition.BOTTOM,
    fontSize: 22,
    isGenerating: false,
    captions: [],
    selectedCaptionIndex: null
  });

  // Admin & Gallery State
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginPass, setLoginPass] = useState('');
  
  // Persistence states
  const [customImages, setCustomImages] = useState<RoseImage[]>([]);
  const [tagOverrides, setTagOverrides] = useState<Record<string, FloralEvent[]>>({});
  
  // Instagram Auth State
  const [instagramSession, setInstagramSession] = useState<InstagramSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState<{ type: 'success' | 'error'; message: string; permalink?: string } | null>(null);

  // UI States
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial Load: Load custom images and the TAG OVERRIDES map
  useEffect(() => {
    const savedCustom = localStorage.getItem('pn_custom_images_v3');
    if (savedCustom) setCustomImages(JSON.parse(savedCustom));

    const savedOverrides = localStorage.getItem('pn_tag_overrides_v3');
    if (savedOverrides) setTagOverrides(JSON.parse(savedOverrides));
  }, []);

  // Instagram OAuth: check session or handle callback
  useEffect(() => {
    const existingSession = getSession();
    if (existingSession) {
      setInstagramSession(existingSession);
      setIsAuthLoading(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      // Clean URL immediately
      window.history.replaceState({}, '', window.location.pathname);
      handleOAuthCallback(code)
        .then((session) => {
          setInstagramSession(session);
          setIsAuthLoading(false);
        })
        .catch((err) => {
          console.error('Instagram OAuth failed:', err);
          setIsAuthLoading(false);
        });
    } else {
      setIsAuthLoading(false);
    }
  }, []);

  // Compute the current list of images by merging hardcoded defaults with overrides
  const allImages = useMemo(() => {
    const mergedDefaults = PORTA_NOVA_IMAGES.map(img => ({
      ...img,
      events: tagOverrides[img.id] || img.events || []
    }));

    const mergedCustoms = customImages.map(img => ({
      ...img,
      events: tagOverrides[img.id] || img.events || []
    }));

    return [...mergedCustoms, ...mergedDefaults];
  }, [customImages, tagOverrides]);

  // Filtered images for the USER view based on selected occasion
  const filteredImages = useMemo(() => {
    return allImages.filter(img => 
      !img.events || img.events.length === 0 || img.events.includes(state.selectedEvent)
    );
  }, [state.selectedEvent, allImages]);

  // Handle Tag Toggling - Simple and persistent
  const handleToggleTag = (imageId: string, event: FloralEvent) => {
    setTagOverrides(prev => {
      const currentTags = prev[imageId] || allImages.find(i => i.id === imageId)?.events || [];
      const newTags = currentTags.includes(event) 
        ? currentTags.filter(e => e !== event) 
        : [...currentTags, event];
      
      const updated = { ...prev, [imageId]: newTags };
      localStorage.setItem('pn_tag_overrides_v3', JSON.stringify(updated));
      return updated;
    });
  };

  const handleExportConfig = () => {
    const config = {
      tagOverrides,
      customImages: customImages.map(img => ({ id: img.id, desc: img.description, tags: tagOverrides[img.id] || img.events }))
    };
    navigator.clipboard.writeText(JSON.stringify(config, null, 2));
    setExportFeedback(true);
    setTimeout(() => setExportFeedback(false), 3000);
    alert("Configuration copied! Share this JSON with the developer for the next version.");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginPass === '120373PP') { 
      setIsAdmin(true);
      setShowLogin(false);
      setLoginPass('');
    } else {
      alert("Invalid password");
    }
  };

  const handleAddImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const id = `custom-${Date.now()}`;
        const newImg: RoseImage = {
          id: id,
          url: reader.result as string,
          description: file.name,
          events: [...FLORAL_EVENTS]
        };
        const updatedCustom = [newImg, ...customImages];
        setCustomImages(updatedCustom);
        localStorage.setItem('pn_custom_images_v3', JSON.stringify(updatedCustom));
        
        setTagOverrides(prev => {
          const updated = { ...prev, [id]: [...FLORAL_EVENTS] };
          localStorage.setItem('pn_tag_overrides_v3', JSON.stringify(updated));
          return updated;
        });
        
        alert("Image uploaded!");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteImage = (id: string) => {
    if (window.confirm("Delete this custom image?")) {
      const updatedCustom = customImages.filter(img => img.id !== id);
      setCustomImages(updatedCustom);
      localStorage.setItem('pn_custom_images_v3', JSON.stringify(updatedCustom));
      
      setTagOverrides(prev => {
        const { [id]: _, ...rest } = prev;
        localStorage.setItem('pn_tag_overrides_v3', JSON.stringify(rest));
        return rest;
      });

      if (state.selectedImage?.id === id) {
        setState(prev => ({ ...prev, selectedImage: null }));
      }
    }
  };

  const handleGenerate = async () => {
    if (!state.selectedImage || !state.floristName) {
      alert("Please enter shop name and select a photo.");
      return;
    }
    setState(prev => ({ ...prev, isGenerating: true, captions: [], selectedCaptionIndex: null }));
    try {
      const results = await generateSocialCaptions(
        state.selectedEvent,
        state.floristName,
        state.instagramHandle,
        state.facebookHandle,
        state.selectedImage.description,
        state.contentLanguage
      );
      setState(prev => ({ ...prev, captions: results, isGenerating: false }));
      window.scrollTo({ top: 600, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setState(prev => ({ ...prev, isGenerating: false }));
      alert("Something went wrong during generation. Please try again.");
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(id);
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  const renderCanvas = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!state.selectedImage || !state.captions.length) return reject("No image or captions");
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d')!;
      const currentIndex = state.selectedCaptionIndex || 0;
      const activeCaption = state.captions[currentIndex];
      const img = new Image();
      img.src = state.selectedImage.url;

      img.onload = async () => {
        try {
          await document.fonts.ready;
          canvas.width = 1080; canvas.height = 1080;
          ctx.drawImage(img, 0, 0, 1080, 1080);
          
          const grad = ctx.createLinearGradient(0, 0, 0, 1080);
          if (state.overlayPosition === OverlayPosition.TOP) {
            grad.addColorStop(0, 'rgba(0,0,0,0.4)'); grad.addColorStop(0.3, 'rgba(0,0,0,0)');
          } else if (state.overlayPosition === OverlayPosition.BOTTOM) {
            grad.addColorStop(0.7, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.5)');
          }
          ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1080);
          
          const canvasFontSize = state.fontSize * 1.8;
          ctx.textAlign = "center";
          ctx.font = `italic 400 ${canvasFontSize}px 'Playfair Display', serif`;
          const lines = wrapText(ctx, activeCaption.title, 880);
          const titleLineHeight = canvasFontSize * 1.2;
          const totalTitleHeight = lines.length * titleLineHeight;
          const maxLineWidth = lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
          const subFontSize = canvasFontSize * 0.35;
          ctx.font = `bold ${subFontSize}px 'Plus Jakarta Sans', sans-serif`;
          const handleText = (state.instagramHandle || state.floristName).toUpperCase();
          const handleWidth = ctx.measureText(handleText).width;
          const totalContentHeight = totalTitleHeight + 15 + subFontSize;
          
          let targetCenterY = 540; 
          if (state.overlayPosition === OverlayPosition.TOP) targetCenterY = 180;
          if (state.overlayPosition === OverlayPosition.BOTTOM) targetCenterY = 900;
          
          const boxPadding = 25;
          const boxWidth = Math.max(maxLineWidth, handleWidth) + (boxPadding * 2);
          const boxHeight = totalContentHeight + (boxPadding * 2);
          const boxTop = targetCenterY - (boxHeight / 2);
          
          ctx.fillStyle = "rgba(160, 140, 100, 0.45)";
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect((1080 - boxWidth)/2, boxTop, boxWidth, boxHeight, 28);
          else ctx.rect((1080 - boxWidth)/2, boxTop, boxWidth, boxHeight);
          ctx.fill();
          
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `italic 400 ${canvasFontSize}px 'Playfair Display', serif`;
          lines.forEach((line, i) => {
            ctx.fillText(line, 540, boxTop + boxPadding + (i * titleLineHeight) + (canvasFontSize * 0.8));
          });
          
          ctx.font = `bold ${subFontSize}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillText(handleText, 540, boxTop + boxPadding + totalTitleHeight + 15 + (subFontSize * 0.5));
          resolve();
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject("Image failed to load. This might be due to security (CORS) restrictions on the original image server.");
    });
  };

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      if (ctx.measureText(currentLine + " " + word).width < maxWidth) { currentLine += " " + word; } 
      else { lines.push(currentLine); currentLine = word; }
    }
    lines.push(currentLine); return lines;
  };

  const handleLogout = () => {
    igLogout();
    setInstagramSession(null);
    setPublishStatus(null);
  };

  const shareToInstagram = async () => {
    if (!state.selectedImage || !state.captions.length || !instagramSession) return;
    setIsPublishing(true);
    setPublishStatus(null);
    try {
      await renderCanvas();
      const canvas = canvasRef.current!;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Could not generate image file from canvas.")), 'image/jpeg', 0.95);
      });

      const currentIndex = state.selectedCaptionIndex || 0;
      const cap = state.captions[currentIndex];
      const fullCaption = `${cap.body}\n\n${cap.hashtags}`;

      const result = await igPublishPost(blob, fullCaption, instagramSession);
      setPublishStatus({
        type: 'success',
        message: `Posted to @${instagramSession.username}!`,
        permalink: result.permalink || undefined,
      });
    } catch (err: any) {
      if (err.message?.includes('token') || err.message?.includes('Token')) {
        // Token expired — force re-login
        handleLogout();
        return;
      }
      setPublishStatus({
        type: 'error',
        message: err.message || 'Publishing failed. Please try again.',
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const activeCaption = state.captions[state.selectedCaptionIndex || 0];

  // Auth loading state
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafaf9]">
        <div className="text-center">
          <img src={OFFICIAL_LOGO_URL} alt="Porta Nova" className="h-12 mx-auto mb-6" />
          <Loader2 className="w-6 h-6 animate-spin text-[#907B4F] mx-auto" />
        </div>
      </div>
    );
  }

  // Login page — shown when no Instagram session
  if (!instagramSession) {
    return (
      <div className="min-h-screen flex flex-col bg-[#fafaf9] relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${PORTA_NOVA_IMAGES[0]?.url || ''})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(40px) saturate(1.5)' }} />

        <div className="relative z-10 flex-grow flex flex-col items-center justify-center px-6 py-16">
          <img src={OFFICIAL_LOGO_URL} alt="Porta Nova" className="h-12 md:h-16 w-auto mb-12" />

          <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-100 p-10 md:p-14 max-w-md w-full text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-[#f09433] via-[#e6683c] to-[#bc1888] rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl">
              <Instagram className="w-8 h-8 text-white" />
            </div>

            <h1 className="text-2xl md:text-3xl font-serif italic font-bold text-gray-900 mb-3">
              Social Creator
            </h1>
            <p className="text-sm text-gray-400 leading-relaxed mb-10 max-w-xs mx-auto">
              Create stunning social media content for your flower shop and publish directly to Instagram.
            </p>

            <button
              onClick={startLogin}
              className="w-full py-5 rounded-2xl font-black text-white text-xs uppercase tracking-[0.2em] flex items-center justify-center shadow-xl active:scale-95 transition-all"
              style={{ background: 'linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)' }}
            >
              <Instagram className="w-5 h-5 mr-3" />
              Connect Instagram
            </button>

            <p className="text-[10px] text-gray-300 mt-6 leading-relaxed">
              Sign in with your Instagram Business or Creator account to get started.
            </p>
          </div>

          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-300 mt-16">
            Porta Nova Red Naomi &bull; Social Portal
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf9]">
      <canvas ref={canvasRef} className="hidden" />

      {/* Publish status toast */}
      {publishStatus && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-[200] max-w-sm w-full mx-4 p-5 rounded-2xl shadow-2xl border animate-in slide-in-from-top-4 duration-300 ${publishStatus.type === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className={`text-sm font-bold ${publishStatus.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
                {publishStatus.type === 'success' ? 'Posted!' : 'Error'}
              </p>
              <p className={`text-xs mt-1 ${publishStatus.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                {publishStatus.message}
              </p>
              {publishStatus.permalink && (
                <a
                  href={publishStatus.permalink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center text-xs font-bold text-green-700 mt-2 hover:underline"
                >
                  View on Instagram <ExternalLink className="w-3 h-3 ml-1" />
                </a>
              )}
            </div>
            <button onClick={() => setPublishStatus(null)} className="text-gray-400 p-1 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white/90 backdrop-blur-xl border-b border-gray-100 sticky top-0 z-50 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <img src={OFFICIAL_LOGO_URL} alt="Porta Nova" className="h-8 md:h-10 w-auto" />
          <div className="flex items-center space-x-3">
            {isAdmin && (
              <span className="bg-red-50 text-red-500 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center shadow-sm">
                <Lock className="w-3 h-3 mr-1" /> Admin Mode
              </span>
            )}
            <span className="text-[10px] font-bold text-gray-500 flex items-center">
              <Instagram className="w-3.5 h-3.5 mr-1 text-[#907B4F]" />
              @{instagramSession.username}
            </span>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-red-500 p-2 rounded-xl hover:bg-red-50 transition-all"
              title="Disconnect Instagram"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <a href="https://www.portanova.nl" target="_blank" rel="noreferrer" className="bg-[#907B4F] text-white px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-opacity">
              Portal
            </a>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto px-4 md:px-6 py-8 w-full">
        {isAdmin ? (
          /* ADMIN MODE */
          <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-serif italic font-bold text-gray-900">Admin Control</h1>
                <p className="text-gray-400 text-sm mt-1">Manage image library and save your configuration.</p>
              </div>
              <div className="flex items-center space-x-3">
                <button 
                  onClick={handleExportConfig}
                  className="flex items-center px-6 py-3 bg-gray-100 text-gray-600 rounded-2xl font-bold text-[10px] uppercase tracking-widest hover:bg-gray-200 transition-all"
                >
                  <Database className="w-4 h-4 mr-2" /> {exportFeedback ? 'Copied!' : 'Export Tags'}
                </button>
                <button 
                  onClick={() => setIsAdmin(false)}
                  className="flex items-center px-6 py-3 bg-white border border-gray-200 rounded-2xl text-gray-500 font-bold text-[10px] uppercase tracking-widest hover:bg-gray-50 transition-all shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" /> Back to App
                </button>
              </div>
            </div>

            <section className="bg-white p-8 md:p-12 rounded-[3rem] shadow-2xl border border-gray-100">
              <div className="flex items-center justify-between mb-12">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-red-500" />
                  </div>
                  <h2 className="text-xs font-black text-gray-800 uppercase tracking-[0.3em]">Gallery Management</h2>
                </div>
                <div className="flex items-center">
                  <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleAddImage} />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center px-8 py-4 bg-red-500 text-white rounded-[1.5rem] font-bold text-xs uppercase tracking-widest hover:bg-red-600 transition-all shadow-xl shadow-red-500/20"
                  >
                    <Plus className="w-5 h-5 mr-2" /> Add Photo
                  </button>
                </div>
              </div>

              <div className="space-y-12">
                {allImages.map(img => (
                  <div key={img.id} className="group flex flex-col md:flex-row space-y-6 md:space-y-0 md:space-x-10 p-8 rounded-[2.5rem] bg-gray-50/30 border border-transparent hover:border-red-100 hover:bg-white transition-all duration-300">
                    <div className="relative w-full md:w-56 aspect-square rounded-[2rem] overflow-hidden shadow-xl flex-shrink-0">
                      <img src={img.url} className="w-full h-full object-cover" alt="" />
                      {img.id.startsWith('custom-') && (
                        <div className="absolute top-4 left-4 px-3 py-1.5 bg-white/95 backdrop-blur rounded-full text-[8px] font-black text-red-500 uppercase shadow-lg">Personal Upload</div>
                      )}
                      {img.id.startsWith('custom-') && (
                        <button 
                          onClick={() => handleDeleteImage(img.id)}
                          className="absolute top-4 right-4 bg-red-500 text-white p-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-xl"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    
                    <div className="flex-grow w-full">
                      <div className="mb-6">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Asset Reference</p>
                        <h4 className="text-gray-900 font-bold text-lg">{img.description}</h4>
                      </div>
                      
                      <div className="border-t border-gray-100 pt-6">
                        <div className="flex items-center justify-between mb-6">
                          <label className="text-[10px] font-black text-gray-700 uppercase tracking-widest flex items-center">
                            <Tag className="w-4 h-4 mr-2 text-red-400" /> Assign Occasions:
                          </label>
                          <span className="text-[9px] font-bold text-gray-400 uppercase">{img.events?.length || 0} active tags</span>
                        </div>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                          {FLORAL_EVENTS.map(ev => {
                            const isSelected = img.events?.includes(ev);
                            return (
                              <button
                                key={ev}
                                onClick={() => handleToggleTag(img.id, ev)}
                                className={`px-4 py-3.5 rounded-2xl text-[10px] font-bold transition-all border text-left flex items-center justify-between group/btn ${
                                  isSelected 
                                  ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/10' 
                                  : 'bg-white border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-500'
                                }`}
                              >
                                <span className="truncate mr-2">{ev}</span>
                                {isSelected && <Check className="w-3 h-3 flex-shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="flex flex-col items-center justify-center py-10 space-y-6">
              <button 
                onClick={() => setIsAdmin(false)}
                className="flex items-center px-16 py-6 bg-gray-900 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-[0.4em] hover:bg-black transition-all shadow-2xl active:scale-95"
              >
                <LogOut className="w-4 h-4 mr-3" /> Save & Exit Management
              </button>
            </div>
          </div>
        ) : (
          /* REGULAR USER VIEW */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-20 md:pb-32 animate-in fade-in duration-500">
            <div className="lg:col-span-4 space-y-6">
              <section className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <h2 className="text-[10px] font-black text-[#907B4F] uppercase tracking-[0.2em] mb-6 flex items-center"><Smartphone className="w-4 h-4 mr-2" /> 1. Shop Details</h2>
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase ml-2">Shop Name</label>
                    <input type="text" placeholder="e.g. The Flower Shop" className="w-full px-5 py-4 rounded-2xl border border-gray-100 bg-gray-50 focus:bg-white outline-none transition-all font-medium text-sm" value={state.floristName} onChange={(e) => setState(prev => ({ ...prev, floristName: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-400 uppercase ml-2">Instagram @</label>
                      <input type="text" placeholder="@username" className="w-full px-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 outline-none text-sm" value={state.instagramHandle} onChange={(e) => setState(prev => ({ ...prev, instagramHandle: e.target.value }))} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-400 uppercase ml-2">Language</label>
                      <select className="w-full px-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 outline-none text-sm cursor-pointer appearance-none" value={state.contentLanguage} onChange={(e) => setState(prev => ({ ...prev, contentLanguage: e.target.value as ContentLanguage }))}>
                        {CONTENT_LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <h2 className="text-[10px] font-black text-[#907B4F] uppercase tracking-[0.2em] mb-4 flex items-center"><Calendar className="w-4 h-4 mr-2" /> 2. Select Occasion</h2>
                <select className="w-full px-4 py-4 rounded-2xl border border-gray-100 bg-gray-50 outline-none text-sm appearance-none font-bold" value={state.selectedEvent} onChange={(e) => setState(prev => ({ ...prev, selectedEvent: e.target.value as FloralEvent, selectedImage: null }))}>
                  {FLORAL_EVENTS.map(event => <option key={event} value={event}>{event}</option>)}
                </select>
              </section>

              <section className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <h2 className="text-[10px] font-black text-[#907B4F] uppercase tracking-[0.2em] mb-4 flex items-center justify-between">
                  <span className="flex items-center"><ImageIcon className="w-4 h-4 mr-2" /> 3. Choose a Photo</span>
                  <span className="text-[8px] bg-[#907B4F]/10 text-[#907B4F] px-2 py-1 rounded-full">{filteredImages.length} options</span>
                </h2>
                {filteredImages.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                    {filteredImages.map((img) => (
                      <button key={img.id} onClick={() => setState(prev => ({ ...prev, selectedImage: img }))} className={`aspect-square rounded-xl overflow-hidden border-2 transition-all relative ${state.selectedImage?.id === img.id ? 'border-[#907B4F] scale-95' : 'border-transparent opacity-60'}`}>
                        <img src={img.url} className="w-full h-full object-cover" alt="" />
                        {img.id.startsWith('custom-') && <div className="absolute top-1 right-1 w-2 h-2 bg-[#907B4F] rounded-full ring-1 ring-white shadow-sm" />}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 px-4 text-center border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                    <p className="text-[10px] font-medium text-gray-400 italic">No photos assigned to {state.selectedEvent}.</p>
                  </div>
                )}
              </section>

              <button onClick={handleGenerate} disabled={state.isGenerating || !state.selectedImage || !state.floristName} className={`w-full py-6 rounded-2xl font-black text-white shadow-xl flex items-center justify-center space-x-3 transition-all active:scale-95 ${state.isGenerating || !state.selectedImage || !state.floristName ? 'bg-gray-200 cursor-not-allowed text-gray-400' : 'bg-[#907B4F] hover:bg-[#7D6A43]'}`}>
                {state.isGenerating ? <RefreshCw className="animate-spin w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                <span className="uppercase tracking-[0.2em] text-[11px]">Generate Content</span>
              </button>
            </div>

            <div className="lg:col-span-8">
              {!state.captions.length && !state.isGenerating ? (
                <div className="bg-white border border-dashed border-gray-200 rounded-[2.5rem] h-[600px] flex flex-col items-center justify-center p-12 text-center text-gray-300">
                  <Layout className="w-12 h-12 mb-6 opacity-20" /><p className="text-sm max-w-xs leading-relaxed italic font-serif">Select shop details and a photo to create your post.</p>
                </div>
              ) : state.isGenerating ? (
                <div className="space-y-8 animate-pulse"><div className="aspect-square bg-white rounded-[2.5rem] border border-gray-100" /><div className="h-48 bg-white rounded-2xl border border-gray-100" /></div>
              ) : (
                <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-700">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="bg-white p-3 rounded-[2.5rem] shadow-2xl border border-gray-50 overflow-hidden relative">
                        <div className="relative aspect-square rounded-[2rem] overflow-hidden bg-gray-50">
                          <img src={state.selectedImage?.url} className="w-full h-full object-cover" alt="" />
                          <div className={`absolute inset-0 p-6 flex flex-col text-center pointer-events-none transition-all duration-300 ${state.overlayPosition === OverlayPosition.TOP ? 'justify-start pt-6' : state.overlayPosition === OverlayPosition.CENTER ? 'justify-center' : 'justify-end pb-6'}`}>
                            <div className="bg-[#907B4F]/45 backdrop-blur-md px-5 py-4 rounded-[1.5rem] inline-block mx-auto shadow-2xl">
                              <h4 className="text-white font-serif italic leading-tight mb-2" style={{ fontSize: `${state.fontSize}px` }}>"{activeCaption?.title}"</h4>
                              <p className="text-white text-[8px] font-black uppercase tracking-[0.5em] border-t border-white/20 pt-2">{state.instagramHandle || state.floristName}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <section className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-6">
                        <h3 className="text-[10px] font-black text-[#907B4F] uppercase tracking-[0.2em] flex items-center"><Settings2 className="w-4 h-4 mr-2" /> Style Fine-Tuning</h3>
                        <div className="space-y-4">
                          <div><label className="text-[9px] font-bold text-gray-400 uppercase ml-2 block mb-3">Position</label>
                            <div className="grid grid-cols-3 gap-2">
                              {Object.values(OverlayPosition).map(pos => (
                                <button key={pos} onClick={() => setState(prev => ({ ...prev, overlayPosition: pos }))} className={`py-3 text-[9px] font-bold uppercase rounded-xl border transition-all ${state.overlayPosition === pos ? 'bg-[#907B4F] text-white border-[#907B4F] shadow-lg' : 'bg-white text-gray-400 border-gray-100'}`}>{pos}</button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center"><label className="text-[9px] font-bold text-gray-400 uppercase ml-2">Text Size</label><span className="text-[10px] font-bold text-[#907B4F]">{state.fontSize}px</span></div>
                            <input type="range" min="12" max="40" className="w-full accent-[#907B4F]" value={state.fontSize} onChange={(e) => setState(prev => ({ ...prev, fontSize: parseInt(e.target.value) }))} />
                          </div>
                        </div>
                      </section>
                      <button
                        onClick={shareToInstagram}
                        disabled={isPublishing}
                        className={`w-full py-5 rounded-3xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center shadow-2xl active:scale-95 transition-all ${isPublishing ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1a1a1a] text-white'}`}
                      >
                        {isPublishing ? <Loader2 className="animate-spin w-5 h-5 mr-3" /> : <Instagram className="w-5 h-5 mr-3" />}
                        {isPublishing ? "Publishing..." : `Post to @${instagramSession.username}`}
                      </button>
                      <div className="flex items-center justify-center space-x-3">
                        {state.captions.map((_, idx) => (
                          <button key={idx} onClick={() => setState(prev => ({ ...prev, selectedCaptionIndex: idx }))} className={`h-2 rounded-full transition-all duration-300 ${(state.selectedCaptionIndex === idx || (state.selectedCaptionIndex === null && idx === 0)) ? 'bg-[#907B4F] w-12' : 'bg-gray-200 w-2'}`} />
                        ))}
                      </div>
                    </div>
                    <div className="space-y-6">
                      <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] px-2 mb-2">Captions</h3>
                      <div className="space-y-4 max-h-[650px] overflow-y-auto pr-2 custom-scrollbar">
                        {state.captions.map((cap, idx) => {
                          const isActive = (state.selectedCaptionIndex === idx || (state.selectedCaptionIndex === null && idx === 0));
                          return (
                            <div key={idx} onClick={() => setState(prev => ({ ...prev, selectedCaptionIndex: idx }))} className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${isActive ? 'border-[#907B4F] bg-white shadow-xl scale-[1.02]' : 'border-gray-100 bg-white/50 opacity-60 hover:opacity-100'}`}>
                              <div className="flex justify-between items-start mb-3"><span className="text-[9px] font-black text-[#907B4F] uppercase tracking-[0.2em]">Option {idx + 1}</span>
                                <button onClick={(e) => { e.stopPropagation(); handleCopy(`${cap.body}\n\n${cap.hashtags}`, `copy-${idx}`); }} className={`p-2 rounded-full transition-all ${copyFeedback === `copy-${idx}` ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400 hover:text-[#907B4F]'}`}>{copyFeedback === `copy-${idx}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}</button>
                              </div>
                              <h5 className="font-serif italic text-sm font-bold text-gray-800 mb-2 leading-tight">"{cap.title}"</h5><p className="text-xs text-gray-500 leading-relaxed mb-4">{cap.body}</p><p className="text-[10px] font-bold text-[#907B4F] italic">{cap.hashtags}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Admin Login */}
      {showLogin && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-sm:max-w-xs p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl font-serif italic font-bold">Admin Login</h2>
              <button onClick={() => setShowLogin(false)} className="text-gray-400 p-2"><X className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleLogin} className="space-y-6">
              <input type="password" autoFocus className="w-full px-5 py-4 rounded-2xl border border-gray-100 bg-gray-50 outline-none" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} />
              <button type="submit" className="w-full py-4 bg-[#907B4F] text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center">Login</button>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      {!isAdmin && (
        <footer className="py-16 pb-32 text-center text-gray-300">
           <p className="text-[9px] font-black uppercase tracking-[0.4em]">Porta Nova Red Naomi &bull; Social Portal</p>
           <button onClick={() => setShowLogin(true)} className="mt-6 p-4 text-[9px] font-black uppercase tracking-widest text-gray-400 hover:text-[#907B4F] transition-colors flex items-center justify-center mx-auto rounded-xl border border-transparent hover:border-gray-200">
             <Lock className="w-3 h-3 mr-2" /> Admin Access
           </button>
        </footer>
      )}

      {/* Mobile Nav */}
      {!isAdmin && (
        <nav className="fixed bottom-0 inset-x-0 bg-white/80 backdrop-blur-xl border-t border-gray-100 flex items-center justify-around py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] z-50 md:hidden shadow-[0_-5px_20px_rgba(0,0,0,0.05)]">
          <button onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})} className="flex flex-col items-center text-[#907B4F]"><Smartphone className="w-6 h-6" /><span className="text-[8px] font-bold uppercase mt-1">Design</span></button>
          <button onClick={handleGenerate} className="bg-[#907B4F] p-4 rounded-2xl -mt-10 shadow-xl shadow-[#907B4F]/30 active:scale-90 transition-transform"><Sparkles className="w-6 h-6 text-white" /></button>
          <button onClick={shareToInstagram} disabled={isPublishing} className="flex flex-col items-center text-gray-400"><Instagram className="w-6 h-6" /><span className="text-[8px] font-bold uppercase mt-1">Post</span></button>
        </nav>
      )}
    </div>
  );
};

export default App;
