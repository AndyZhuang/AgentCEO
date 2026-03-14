"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";

type ViewportSize = "mobile" | "tablet" | "desktop";

interface ViewportConfig {
  width: number;
  height: number;
  label: string;
  icon: string;
}

const VIEWPORT_CONFIGS: Record<ViewportSize, ViewportConfig> = {
  mobile: { width: 375, height: 667, label: "Mobile", icon: "M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" },
  tablet: { width: 768, height: 1024, label: "Tablet", icon: "M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" },
  desktop: { width: 1280, height: 800, label: "Desktop", icon: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
};

interface WebsitePreviewProps {
  /** HTML content to render in the iframe */
  content: string;
  /** CSS to inject into the preview */
  styles?: string;
  /** Title shown in the preview header */
  title?: string;
  /** Callback when viewport changes */
  onViewportChange?: (viewport: ViewportSize) => void;
  /** Show device frame around preview */
  showDeviceFrame?: boolean;
  /** Additional CSS classes */
  className?: string;
}

export default function WebsitePreview({
  content,
  styles = "",
  title = "Preview",
  onViewportChange,
  showDeviceFrame = true,
  className = "",
}: WebsitePreviewProps) {
  const [viewport, setViewport] = useState<ViewportSize>("desktop");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previousContentRef = useRef<string>("");

  // Calculate scale to fit container
  useEffect(() => {
    const calculateScale = () => {
      if (!containerRef.current) return;
      
      const containerWidth = containerRef.current.clientWidth - 48; // padding
      const viewportWidth = VIEWPORT_CONFIGS[viewport].width;
      
      // Scale down if viewport is larger than container
      const newScale = Math.min(1, containerWidth / viewportWidth);
      setScale(newScale);
    };

    calculateScale();
    window.addEventListener("resize", calculateScale);
    return () => window.removeEventListener("resize", calculateScale);
  }, [viewport]);

  // Handle viewport change with transition
  const handleViewportChange = useCallback((newViewport: ViewportSize) => {
    if (newViewport === viewport) return;
    
    setIsTransitioning(true);
    setViewport(newViewport);
    onViewportChange?.(newViewport);
    
    // Reset transition state after animation
    setTimeout(() => setIsTransitioning(false), 300);
  }, [viewport, onViewportChange]);

  // Generate iframe content with injected styles
  const iframeContent = useMemo(() => {
    // Base styles for preview
    const baseStyles = `
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { 
        width: 100%; 
        height: 100%; 
        overflow-x: hidden;
        font-family: system-ui, -apple-system, sans-serif;
      }
      body { 
        background: #ffffff;
        color: #1a1a1a;
      }
    `;
    
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>${baseStyles}${styles}</style>
        </head>
        <body>${content}</body>
      </html>
    `;
  }, [content, styles]);

  // Update iframe content without flicker using srcdoc
  useEffect(() => {
    if (!iframeRef.current) return;
    
    // Only update if content actually changed
    if (previousContentRef.current !== iframeContent) {
      iframeRef.current.srcdoc = iframeContent;
      previousContentRef.current = iframeContent;
    }
  }, [iframeContent]);

  const currentConfig = VIEWPORT_CONFIGS[viewport];

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0a] ${className}`}>
      {/* Header with viewport controls */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a1a1a] bg-[#0f0f0f]">
        {/* Title section */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_8px_#00d4ff]" />
            <span className="text-sm font-mono text-zinc-400 tracking-wide">{title}</span>
          </div>
          <div className="h-4 w-px bg-[#1a1a1a]" />
          <span className="text-xs font-mono text-zinc-600">
            {currentConfig.width} × {currentConfig.height}
          </span>
        </div>

        {/* Viewport switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
          {(Object.keys(VIEWPORT_CONFIGS) as ViewportSize[]).map((v) => {
            const config = VIEWPORT_CONFIGS[v];
            const isActive = viewport === v;
            
            return (
              <button
                key={v}
                onClick={() => handleViewportChange(v)}
                className={`
                  relative flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-mono tracking-wide
                  transition-all duration-300 group
                  ${isActive 
                    ? "text-[#00d4ff] bg-[#00d4ff]/10" 
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                  }
                `}
                aria-label={`Switch to ${config.label} view`}
                aria-pressed={isActive}
              >
                <svg 
                  className={`w-4 h-4 transition-all duration-300 ${isActive ? "drop-shadow-[0_0_4px_#00d4ff]" : ""}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={config.icon} />
                </svg>
                <span className="hidden sm:inline">{config.label}</span>
                
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute inset-0 rounded-md border border-[#00d4ff]/30 pointer-events-none" />
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (iframeRef.current?.contentWindow) {
                iframeRef.current.contentWindow.location.reload();
              }
            }}
            className="p-2 text-zinc-500 hover:text-[#00d4ff] transition-colors duration-300 rounded-md hover:bg-white/5"
            aria-label="Refresh preview"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
          <button
            onClick={() => {
              if (iframeRef.current?.contentDocument) {
                const link = document.createElement("a");
                link.href = URL.createObjectURL(new Blob([iframeContent], { type: "text/html" }));
                link.download = "preview.html";
                link.click();
              }
            }}
            className="p-2 text-zinc-500 hover:text-[#00d4ff] transition-colors duration-300 rounded-md hover:bg-white/5"
            aria-label="Download preview"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Preview container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-hidden relative"
      >
        {/* Background grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.02)_1px,transparent_1px)] bg-[size:32px_32px]" />
        
        {/* Gradient orbs */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-[#00d4ff]/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-[#00ffea]/5 rounded-full blur-[80px] pointer-events-none" />

        {/* Device frame */}
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div
            className={`
              relative transition-all duration-300 ease-out
              ${isTransitioning ? "opacity-50 scale-95" : "opacity-100 scale-100"}
              ${showDeviceFrame ? "rounded-lg overflow-hidden shadow-2xl" : ""}
            `}
            style={{
              width: currentConfig.width,
              height: currentConfig.height,
              transform: `scale(${scale})`,
              transformOrigin: "center center",
            }}
          >
            {/* Device bezel */}
            {showDeviceFrame && (
              <div className="absolute inset-0 border border-[#2a2a2a] rounded-lg pointer-events-none z-10" />
            )}

            {/* Browser chrome for desktop */}
            {viewport === "desktop" && showDeviceFrame && (
              <div className="absolute top-0 left-0 right-0 h-8 bg-[#1a1a1a] border-b border-[#2a2a2a] flex items-center px-3 gap-2 z-20">
                {/* Traffic lights */}
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                </div>
                
                {/* URL bar */}
                <div className="flex-1 flex items-center justify-center">
                  <div className="px-3 py-1 bg-[#0a0a0a] rounded text-xs text-zinc-500 font-mono">
                    preview://localhost
                  </div>
                </div>
              </div>
            )}

            {/* Notch for mobile */}
            {viewport === "mobile" && showDeviceFrame && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-[#1a1a1a] rounded-b-2xl z-20 flex items-center justify-center">
                <div className="w-16 h-4 bg-[#0a0a0a] rounded-full" />
              </div>
            )}

            {/* Home indicator for mobile */}
            {viewport === "mobile" && showDeviceFrame && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-zinc-600 rounded-full z-20" />
            )}

            {/* iframe */}
            <iframe
              ref={iframeRef}
              srcDoc={iframeContent}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              className={`
                w-full h-full bg-white
                ${viewport === "desktop" ? "pt-8" : ""}
              `}
              style={{
                transform: `scale(${1})`,
                transformOrigin: "top left",
              }}
              title="Website Preview"
            />

            {/* Loading overlay */}
            {isTransitioning && (
              <div className="absolute inset-0 bg-[#0a0a0a]/50 backdrop-blur-sm flex items-center justify-center z-30 transition-opacity duration-300">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 border-2 border-[#00d4ff] border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-mono text-[#00d4ff]">Resizing...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scale indicator */}
        {scale < 1 && (
          <div className="absolute bottom-4 right-4 px-2 py-1 bg-[#0f0f0f] border border-[#1a1a1a] rounded text-xs font-mono text-zinc-500">
            {Math.round(scale * 100)}%
          </div>
        )}
      </div>
    </div>
  );
}