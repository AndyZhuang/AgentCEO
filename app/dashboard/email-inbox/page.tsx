"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

// Types
interface GmailHeader {
  name: string;
  value: string;
}

interface EmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  internalDate: string;
  payload: {
    headers?: GmailHeader[];
    body?: {
      data?: string;
    };
    parts?: {
      mimeType?: string;
      body?: {
        data?: string;
      };
    }[];
  };
  labelIds?: string[];
}

interface EmailListItem {
  id: string;
  threadId: string;
}

interface EmailListResponse {
  messages: EmailListItem[];
  nextPageToken?: string;
  resultSizeEstimate: number;
}

interface GmailStatus {
  configured: boolean;
  connected: boolean;
  message?: string;
  tokenExpired?: boolean;
}

interface ParsedEmail {
  id: string;
  from: string;
  fromEmail: string;
  subject: string;
  date: string;
  snippet: string;
  body?: string;
  isUnread: boolean;
}

// AI Reply Suggestion (mock)
interface AIReplySuggestion {
  tone: string;
  suggestion: string;
}

// Decode base64 email body
function decodeBase64(data: string | undefined): string {
  if (!data) return "";
  try {
    const decoded = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
    return decoded;
  } catch {
    return "";
  }
}

// Parse email headers
function parseHeaders(headers: GmailHeader[] | undefined): { from: string; fromEmail: string; subject: string; date: string } {
  if (!headers) return { from: "Unknown", fromEmail: "", subject: "No Subject", date: "" };
  
  const fromHeader = headers.find(h => h.name.toLowerCase() === "from")?.value || "";
  const subjectHeader = headers.find(h => h.name.toLowerCase() === "subject")?.value || "No Subject";
  const dateHeader = headers.find(h => h.name.toLowerCase() === "date")?.value || "";
  
  // Extract name and email from "Name <email@example.com>" format
  const fromMatch = fromHeader.match(/(.+?)\s*<(.+?)>/);
  const from = fromMatch ? fromMatch[1].trim().replace(/"/g, "") : fromHeader;
  const fromEmail = fromMatch ? fromMatch[2] : fromHeader;
  
  return { from, fromEmail, subject: subjectHeader, date: dateHeader };
}

// Format date
function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    } else if (days === 1) {
      return "Yesterday";
    } else if (days < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    } else {
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }
  } catch {
    return "";
  }
}

// Mock AI reply suggestions
function generateMockReply(email: ParsedEmail | null): AIReplySuggestion[] {
  if (!email) return [];
  
  return [
    {
      tone: "Professional",
      suggestion: `Hi ${email.from.split(" ")[0]},\n\nThank you for your email. I'll review the details and get back to you shortly.\n\nBest regards`,
    },
    {
      tone: "Friendly",
      suggestion: `Hey ${email.from.split(" ")[0]}!\n\nThanks for reaching out! I'll take a look and follow up soon.\n\nCheers`,
    },
    {
      tone: "Concise",
      suggestion: `Hi,\n\nReceived. Will respond shortly.\n\nThanks`,
    },
  ];
}

// Loading skeleton component
function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="animate-pulse flex items-center gap-4 p-4 rounded-lg bg-[#0f0f0f] border border-[#1a1a1a]">
          <div className="w-10 h-10 rounded-full bg-[#1a1a1a]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-[#1a1a1a] rounded w-1/4" />
            <div className="h-3 bg-[#1a1a1a] rounded w-3/4" />
          </div>
          <div className="h-3 bg-[#1a1a1a] rounded w-16" />
        </div>
      ))}
    </div>
  );
}

// Connect Gmail prompt
function ConnectGmailPrompt({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
      <div className="relative max-w-md w-full">
        {/* Glow effect */}
        <div className="absolute inset-0 bg-[#00d4ff]/10 blur-[64px] rounded-full" />
        
        <div className="relative bg-[#0f0f0f] border border-[#1a1a1a] rounded-2xl p-8 text-center">
          {/* Gmail Icon */}
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-red-500/20 to-yellow-500/20 flex items-center justify-center">
            <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none">
              <path d="M2 6C2 4.89543 2.89543 4 4 4H20C21.1046 4 22 4.89543 22 6V18C22 19.1046 21.1046 20 20 20H4C2.89543 20 2 19.1046 2 18V6Z" stroke="currentColor" strokeWidth="1.5" className="text-zinc-400"/>
              <path d="M22 6L12 13L2 6" stroke="currentColor" strokeWidth="1.5" className="text-zinc-400"/>
            </svg>
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-2">Connect Gmail</h2>
          <p className="text-zinc-400 mb-6">
            Link your Gmail account to enable AI-powered email management and smart reply suggestions.
          </p>
          
          <button
            onClick={onConnect}
            className="w-full px-6 py-3 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg hover:bg-[#00ffea] transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
          >
            Connect Gmail Account
          </button>
          
          <p className="mt-4 text-xs text-zinc-500">
            Your data is encrypted and never shared with third parties.
          </p>
        </div>
      </div>
    </div>
  );
}

// Email list item component
function EmailListItemComponent({ 
  email, 
  isSelected, 
  onClick 
}: { 
  email: ParsedEmail; 
  isSelected: boolean; 
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-lg border transition-all duration-200 group ${
        isSelected 
          ? "bg-[#00d4ff]/10 border-[#00d4ff]/30" 
          : "bg-[#0f0f0f] border-[#1a1a1a] hover:border-[#00d4ff]/20 hover:bg-[#0f0f0f]/80"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
          email.isUnread ? "bg-[#00d4ff]/20 text-[#00d4ff]" : "bg-[#1a1a1a] text-zinc-400"
        }`}>
          <span className="text-sm font-semibold">
            {email.from.charAt(0).toUpperCase()}
          </span>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className={`font-medium truncate ${email.isUnread ? "text-white" : "text-zinc-300"}`}>
              {email.from}
            </span>
            <span className="text-xs text-zinc-500 flex-shrink-0">
              {formatDate(email.date)}
            </span>
          </div>
          <p className={`text-sm truncate mb-1 ${email.isUnread ? "text-zinc-200" : "text-zinc-400"}`}>
            {email.subject}
          </p>
          <p className="text-xs text-zinc-500 truncate">
            {email.snippet}
          </p>
        </div>
        
        {/* Unread indicator */}
        {email.isUnread && (
          <div className="w-2 h-2 rounded-full bg-[#00d4ff] flex-shrink-0 mt-2" />
        )}
      </div>
    </button>
  );
}

// Email detail panel
function EmailDetailPanel({ 
  email, 
  onClose,
  onGenerateReply,
}: { 
  email: ParsedEmail | null;
  onClose: () => void;
  onGenerateReply: () => void;
}) {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState("");
  
  if (!email) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#1a1a1a] flex items-center justify-center">
            <svg className="w-8 h-8 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-zinc-500">Select an email to view</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-[#1a1a1a]">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg bg-[#1a1a1a] text-zinc-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg bg-[#1a1a1a] text-zinc-400 hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" />
              </svg>
            </button>
            <button className="p-2 rounded-lg bg-[#1a1a1a] text-zinc-400 hover:text-red-400 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
        
        <h2 className="text-xl font-semibold text-white mb-2">{email.subject}</h2>
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#00d4ff]/20 flex items-center justify-center">
            <span className="text-sm font-semibold text-[#00d4ff]">
              {email.from.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="font-medium text-white">{email.from}</p>
            <p className="text-xs text-zinc-500">{email.fromEmail}</p>
          </div>
        </div>
        
        <p className="mt-3 text-xs text-zinc-500">
          {new Date(email.date).toLocaleString()}
        </p>
      </div>
      
      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="prose prose-invert prose-sm max-w-none">
          <p className="text-zinc-300 whitespace-pre-wrap">
            {email.body || email.snippet}
          </p>
        </div>
      </div>
      
      {/* Reply section */}
      <div className="p-4 border-t border-[#1a1a1a]">
        {showReply ? (
          <div className="space-y-3">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write your reply..."
              className="w-full h-32 p-3 bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-[#00d4ff]/50 resize-none"
            />
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowReply(false)}
                className="px-4 py-2 text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button className="px-4 py-2 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg hover:bg-[#00ffea] transition-all duration-300">
                Send Reply
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowReply(true)}
              className="flex-1 px-4 py-2 bg-[#1a1a1a] text-white rounded-lg hover:bg-[#252525] transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              Reply
            </button>
            <button
              onClick={onGenerateReply}
              className="flex-1 px-4 py-2 bg-[#00d4ff]/20 text-[#00d4ff] rounded-lg hover:bg-[#00d4ff]/30 transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              AI Suggest
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// AI Reply Panel
function AIReplyPanel({ 
  suggestions, 
  onSelect, 
  onClose 
}: { 
  suggestions: AIReplySuggestion[];
  onSelect: (suggestion: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="h-full flex flex-col bg-[#0a0a0a]">
      {/* Header */}
      <div className="p-4 border-b border-[#1a1a1a]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#00d4ff]/20 flex items-center justify-center">
              <svg className="w-4 h-4 text-[#00d4ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="font-semibold text-white">AI Reply Suggestions</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Select a tone to use as a starting point for your reply
        </p>
      </div>
      
      {/* Suggestions */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onSelect(suggestion.suggestion)}
            className="w-full text-left p-4 rounded-lg border border-[#1a1a1a] bg-[#0f0f0f] hover:border-[#00d4ff]/30 hover:bg-[#0f0f0f]/80 transition-all duration-200 group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#00d4ff]">{suggestion.tone}</span>
              <svg className="w-4 h-4 text-zinc-600 group-hover:text-[#00d4ff] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <p className="text-sm text-zinc-400 line-clamp-3 whitespace-pre-wrap">
              {suggestion.suggestion}
            </p>
          </button>
        ))}
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t border-[#1a1a1a]">
        <p className="text-xs text-zinc-500 text-center">
          AI suggestions are generated based on email context
        </p>
      </div>
    </div>
  );
}

// Main component
export default function EmailInboxPage() {
  const [status, setStatus] = useState<GmailStatus | null>(null);
  const [emails, setEmails] = useState<ParsedEmail[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<ParsedEmail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingEmails, setIsLoadingEmails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<AIReplySuggestion[]>([]);
  const [isMobileListVisible, setIsMobileListVisible] = useState(true);
  
  // Fetch Gmail status
  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/gmail/status");
      const data = await response.json();
      setStatus(data);
      
      if (data.connected) {
        fetchEmails();
      } else {
        setIsLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check Gmail status");
      setIsLoading(false);
    }
  }, []);
  
  // Fetch emails
  const fetchEmails = useCallback(async () => {
    try {
      setIsLoadingEmails(true);
      setError(null);
      
      // Get list of messages
      const listResponse = await fetch("/api/gmail/messages?maxResults=20");
      const listData: EmailListResponse = await listResponse.json();
      
      if (!listResponse.ok) {
        throw new Error(listData instanceof Error ? listData.message : "Failed to fetch emails");
      }
      
      if (!listData.messages || listData.messages.length === 0) {
        setEmails([]);
        setIsLoading(false);
        setIsLoadingEmails(false);
        return;
      }
      
      // Fetch details for each message
      const emailPromises = listData.messages.slice(0, 10).map(async (msg) => {
        const detailResponse = await fetch(`/api/gmail/messages/${msg.id}`);
        const detailData: EmailMessage = await detailResponse.json();
        return detailData;
      });
      
      const emailDetails = await Promise.all(emailPromises);
      
      // Parse emails
      const parsedEmails: ParsedEmail[] = emailDetails.map((email) => {
        const { from, fromEmail, subject, date } = parseHeaders(email.payload?.headers);
        
        // Get body
        let body = "";
        if (email.payload?.body?.data) {
          body = decodeBase64(email.payload.body.data);
        } else if (email.payload?.parts) {
          const textPart = email.payload.parts.find(p => p.mimeType === "text/plain");
          if (textPart?.body?.data) {
            body = decodeBase64(textPart.body.data);
          }
        }
        
        return {
          id: email.id,
          from,
          fromEmail,
          subject,
          date: email.internalDate ? new Date(parseInt(email.internalDate)).toISOString() : date,
          snippet: email.snippet || "",
          body,
          isUnread: email.labelIds?.includes("UNREAD") || false,
        };
      });
      
      setEmails(parsedEmails);
      setIsLoading(false);
      setIsLoadingEmails(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch emails");
      setIsLoading(false);
      setIsLoadingEmails(false);
    }
  }, []);
  
  // Connect Gmail
  const connectGmail = useCallback(async () => {
    try {
      const response = await fetch("/api/gmail/oauth");
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect Gmail");
    }
  }, []);
  
  // Generate AI reply
  const generateAIReply = useCallback(() => {
    const suggestions = generateMockReply(selectedEmail);
    setAiSuggestions(suggestions);
    setShowAIPanel(true);
  }, [selectedEmail]);
  
  // Select AI suggestion
  const selectAISuggestion = useCallback((suggestion: string) => {
    // In a real app, this would populate the reply textarea
    console.log("Selected suggestion:", suggestion);
    setShowAIPanel(false);
  }, []);
  
  // Initial fetch
  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);
  
  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-2 border-[#00d4ff]/30 border-t-[#00d4ff] rounded-full animate-spin" />
              <p className="text-zinc-500 font-mono text-sm">Loading inbox...</p>
            </div>
          </div>
        </div>
      </main>
    );
  }
  
  // Not connected state
  if (status && !status.connected) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff] animate-pulse" />
              <span className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
                Email Inbox
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
              <span className="text-white">AI Email</span>
              <span className="text-[#00d4ff]"> Agent</span>
            </h1>
          </div>
          
          <ConnectGmailPrompt onConnect={connectGmail} />
        </div>
      </main>
    );
  }
  
  return (
    <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      {/* Gradient orbs for depth */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />
      
      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff] animate-pulse" />
            <span className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
              Email Inbox
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                <span className="text-white">AI Email</span>
                <span className="text-[#00d4ff]"> Agent</span>
              </h1>
              <p className="mt-1 text-zinc-400">
                Manage your inbox with AI-powered assistance
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={fetchEmails}
                disabled={isLoadingEmails}
                className="px-4 py-2 bg-[#1a1a1a] text-zinc-300 rounded-lg hover:bg-[#252525] transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <svg className={`w-4 h-4 ${isLoadingEmails ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
              <Link
                href="/dashboard"
                className="px-4 py-2 bg-[#1a1a1a] text-zinc-300 rounded-lg hover:bg-[#252525] transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Dashboard
              </Link>
            </div>
          </div>
        </div>
        
        {/* Error state */}
        {error && (
          <div className="mb-6 p-4 rounded-lg border border-red-500/30 bg-red-500/10">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-sm text-red-400">{error}</p>
            </div>
          </div>
        )}
        
        {/* Main content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-220px)]">
          {/* Email list */}
          <div className={`lg:col-span-4 ${selectedEmail && !isMobileListVisible ? "hidden lg:block" : ""}`}>
            <div className="h-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
              <div className="p-4 border-b border-[#1a1a1a]">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-white">Inbox</h2>
                  <span className="text-xs text-zinc-500">{emails.length} emails</span>
                </div>
              </div>
              
              <div className="h-[calc(100%-60px)] overflow-y-auto p-3 space-y-2">
                {isLoadingEmails ? (
                  <LoadingSkeleton />
                ) : emails.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                    <div className="w-16 h-16 mb-4 rounded-full bg-[#1a1a1a] flex items-center justify-center">
                      <svg className="w-8 h-8 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                    </div>
                    <p className="text-zinc-500">No emails found</p>
                  </div>
                ) : (
                  emails.map((email) => (
                    <EmailListItemComponent
                      key={email.id}
                      email={email}
                      isSelected={selectedEmail?.id === email.id}
                      onClick={() => {
                        setSelectedEmail(email);
                        setIsMobileListVisible(false);
                      }}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
          
          {/* Email detail */}
          <div className={`lg:col-span-5 ${!selectedEmail && isMobileListVisible ? "hidden lg:block" : ""}`}>
            <div className="h-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
              <EmailDetailPanel
                email={selectedEmail}
                onClose={() => setIsMobileListVisible(true)}
                onGenerateReply={generateAIReply}
              />
            </div>
          </div>
          
          {/* AI Reply panel */}
          <div className={`lg:col-span-3 ${showAIPanel ? "" : "hidden lg:block"}`}>
            <div className="h-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
              {showAIPanel ? (
                <AIReplyPanel
                  suggestions={aiSuggestions}
                  onSelect={selectAISuggestion}
                  onClose={() => setShowAIPanel(false)}
                />
              ) : (
                <div className="h-full flex items-center justify-center p-8">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#00d4ff]/10 flex items-center justify-center">
                      <svg className="w-8 h-8 text-[#00d4ff]/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <p className="text-zinc-500 text-sm">Click "AI Suggest" to generate reply options</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}