import React, { useState, useEffect, useRef } from "react";
import { Send, ArrowLeft, AlertTriangle, Volume2 } from "lucide-react";
import { Contact, Message } from "../types";

interface ChatWindowProps {
  contact: Contact | null;
  messages: Message[];
  onSendMessage: (text: string) => Promise<void>;
  onBack: () => void; // Mobile view switch
  isSending: boolean;
  isMetaConfigured: boolean;
}

export default function ChatWindow({
  contact,
  messages,
  onSendMessage,
  onBack,
  isSending,
  isMetaConfigured
}: ChatWindowProps) {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when messages list updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!contact) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#efeae2]/85 chat-bg p-6 text-center h-full">
        <div className="max-w-md p-8 bg-white/70 backdrop-blur-md shadow-2xl rounded-2xl border border-white/40">
          <div className="w-16 h-16 bg-[#128c7e]/15 text-[#128c7e] rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
            <svg
              className="w-8 h-8"
              fill="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12.003 2c-5.522 0-9.997 4.477-9.997 9.997 0 1.764.459 3.421 1.265 4.873l-1.341 4.912 5.027-1.319c1.411.77 3.013 1.21 4.707 1.21 5.522 0 9.997-4.477 9.997-9.997S17.525 2 12.003 2zm3.11 13.047c-.201.564-1.015 1.055-1.579 1.13-.384.051-.884.075-1.442-.102-3.535-1.123-5.836-4.664-6.012-4.896-.176-.232-1.408-1.849-1.408-3.528 0-1.679.884-2.505 1.201-2.844.318-.339.7-.424.931-.424h.662c.211 0 .493-.082.775.584.282.666.965 2.308 1.05 2.477.085.169.141.367.028.593-.113.226-.254.339-.395.508-.141.169-.296.353-.423.472-.141.13-.289.271-.127.551.162.28 1.189 1.936 2.548 3.125 1.745 1.528 3.208 2.001 3.659 2.227.451.226.719.191.986-.114.268-.305 1.148-1.319 1.458-1.771.31-.452.62-.376 1.043-.226.423.15 2.684 1.246 2.797 1.303.113.056.189.085.273.226.084.141.084.819-.117 1.383z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold font-display text-gray-800 mb-2">
            WhatsApp CRM Hub
          </h2>
          <p className="text-gray-500 text-sm mb-4 leading-relaxed">
            Sélectionnez une discussion de client dans la liste de gauche pour afficher son historique et interagir avec la fiche client CRM.
          </p>
          <div className="inline-flex items-center space-x-1.5 text-xs text-emerald-700 bg-white/60 px-3 py-1 rounded-full font-medium shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Serveur Cloud API & Firestore en attente</span>
          </div>
        </div>
      </div>
    );
  }

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    onSendMessage(inputText);
    setInputText("");
  };

  const formatMessageTime = (timestamp: any) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div id="chat-window-container" className="flex flex-col h-full bg-[#efeae2]/45 backdrop-blur-md chat-bg flex-1">
      {/* Active Contact Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white/60 backdrop-blur-sm border-b border-white/20 shrink-0">
        <div className="flex items-center space-x-3">
          {/* Back button on mobile */}
          <button
            onClick={onBack}
            className="md:hidden p-1 text-gray-600 hover:bg-white/40 rounded-full transition-colors mr-1"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-10 h-10 rounded-full bg-[#128c7e] text-white flex items-center justify-center font-bold text-sm shadow-sm">
            {contact.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
          </div>

          <div>
            <h2 className="text-sm font-bold text-gray-800 font-display leading-tight">{contact.name}</h2>
            <p className="text-[10px] text-emerald-700 font-semibold">En ligne</p>
          </div>
        </div>

        {/* WhatsApp Meta Config Warning Banner */}
        {!isMetaConfigured && (
          <div className="hidden lg:flex items-center space-x-1 bg-white/60 border border-white/40 rounded-lg px-2.5 py-1 text-amber-800 text-[11px] font-medium shadow-xs">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mr-0.5 shrink-0" />
            <span>Mode Démo Actif</span>
          </div>
        )}
      </div>

      {/* Warning banner on smaller screens if not configured */}
      {!isMetaConfigured && (
        <div className="lg:hidden shrink-0 bg-white/60 border-b border-white/20 px-4 py-1.5 flex items-center space-x-2 text-[11px] text-amber-800">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Meta API non configuré (Mode Simulation)</span>
        </div>
      )}

      {/* Message Feed Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 text-xs">
            <p className="bg-white/60 backdrop-blur-sm border border-white/40 rounded-lg py-1 px-3 shadow-sm text-gray-600">
              Début de la conversation sécurisée
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isOutgoing = msg.direction === "outgoing";
            return (
              <div
                key={msg.id || index}
                className={`flex w-full ${isOutgoing ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] md:max-w-[70%] rounded-lg px-3 py-1.5 relative ${
                    isOutgoing ? "whatsapp-green-bubble rounded-tr-none" : "whatsapp-gray-bubble rounded-tl-none"
                  }`}
                >
                  {/* Message Content */}
                  {msg.type === "audio" ? (
                    <div className="flex flex-col space-y-2 py-1 min-w-[240px] md:min-w-[280px]">
                      <div className="flex items-center space-x-2 text-emerald-800">
                        <Volume2 className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-semibold uppercase tracking-wider">Note Vocale</span>
                      </div>
                      <audio
                        src={msg.media_url}
                        controls
                        className="w-full h-8 outline-none native-audio-player"
                        preload="auto"
                      />
                      <p className="text-[11px] text-gray-500 italic border-t border-white/30 pt-1 mt-1">
                        {msg.body}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-800 break-words whitespace-pre-wrap pr-10">
                      {msg.body}
                    </p>
                  )}

                  {/* Time Badge inside the bubble */}
                  <span className="absolute bottom-1 right-1.5 text-[9px] text-gray-500 font-mono select-none">
                    {formatMessageTime(msg.timestamp)} {isOutgoing && "✓✓"}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Text Message Input Form */}
      <form
        onSubmit={handleSendSubmit}
        className="p-3 bg-white/40 backdrop-blur-sm border-t border-white/20 flex items-center space-x-2 shrink-0"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Taper un message..."
          disabled={isSending}
          className="flex-1 bg-white/80 backdrop-blur-xs border border-white/40 outline-none rounded-full py-2 px-4 text-sm text-gray-800 placeholder-gray-500 focus:ring-0 focus:border-[#128c7e] transition-all"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className={`w-10 h-10 rounded-full text-white bg-[#128c7e] hover:bg-[#075e54] transition-colors flex items-center justify-center shadow-md disabled:bg-gray-300 disabled:shadow-none disabled:cursor-not-allowed shrink-0`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
