import React, { useState } from "react";
import { X, MessageSquare, Phone, User, Volume2, Sparkles } from "lucide-react";
import { Contact, ContactStatus } from "../types";

interface SimulateMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  onSimulateIncoming: (
    phone: string,
    name: string,
    body: string,
    type: "text" | "audio",
    mediaUrl?: string,
    newStatus?: ContactStatus
  ) => Promise<void>;
}

export default function SimulateMessageModal({
  isOpen,
  onClose,
  contacts,
  onSimulateIncoming
}: SimulateMessageModalProps) {
  const [targetType, setTargetType] = useState<"existing" | "new">("existing");
  const [selectedPhone, setSelectedPhone] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newName, setNewName] = useState("");
  const [newStatus, setNewStatus] = useState<ContactStatus>("Prospect");
  const [msgType, setMsgType] = useState<"text" | "audio">("text");
  const [textBody, setTextBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  // Set default selected phone if list has contacts
  if (targetType === "existing" && !selectedPhone && contacts.length > 0) {
    setSelectedPhone(contacts[0].phone);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    let phone = "";
    let name = "";

    if (targetType === "existing") {
      if (!selectedPhone) {
        setError("Veuillez sélectionner un contact existant.");
        return;
      }
      const matchingContact = contacts.find((c) => c.phone === selectedPhone);
      phone = selectedPhone;
      name = matchingContact ? matchingContact.name : "Client";
    } else {
      if (!newName.trim() || !newPhone.trim()) {
        setError("Le nom et le numéro sont requis pour un nouveau contact.");
        return;
      }
      let cleanPhone = newPhone.trim().replace(/\s+/g, "");
      if (!cleanPhone.startsWith("+")) {
        setError("Le numéro doit être au format international (ex: +33611223344).");
        return;
      }
      phone = cleanPhone;
      name = newName.trim();
    }

    let finalBody = textBody.trim();
    let mediaUrl = "";

    if (msgType === "audio") {
      finalBody = finalBody || "Message vocal reçu (0:12)";
      // Use a funny, recognizable short music track or generic MP3
      mediaUrl = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3";
    } else {
      if (!finalBody) {
        setError("Le contenu du message textuel ne peut pas être vide.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await onSimulateIncoming(
        phone,
        name,
        finalBody,
        msgType,
        mediaUrl || undefined,
        targetType === "new" ? newStatus : undefined
      );
      // Reset text inputs
      setTextBody("");
      onClose();
    } catch (err: any) {
      setError(err.message || "Erreur de simulation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPresetMessage = (preset: string) => {
    setTextBody(preset);
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl max-w-md w-full shadow-2xl border border-white/40 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-white/40 backdrop-blur-sm border-b border-white/20 flex justify-between items-center">
          <div className="flex items-center space-x-1.5 text-emerald-850">
            <MessageSquare className="w-5 h-5 text-emerald-700" />
            <h3 className="text-base font-bold font-display">Simulateur Webhook WhatsApp</h3>
          </div>
          <button onClick={onClose} className="p-1 text-gray-500 hover:bg-white/50 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info label */}
        <div className="bg-emerald-100/60 px-6 py-2.5 border-b border-emerald-200/40 text-[11px] text-emerald-900 font-bold">
          Simule l'événement d'un message entrant WhatsApp Cloud API de Meta.
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-100/70 border border-red-300 text-red-750 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Target Selector */}
          <div className="grid grid-cols-2 gap-2 bg-white/45 p-1 rounded-xl border border-white/35">
            <button
              type="button"
              onClick={() => setTargetType("existing")}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                targetType === "existing" ? "bg-white text-gray-800 shadow-sm border border-white/50" : "text-gray-550 hover:text-gray-700"
              }`}
            >
              Contact existant
            </button>
            <button
              type="button"
              onClick={() => setTargetType("new")}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                targetType === "new" ? "bg-white text-gray-800 shadow-sm border border-white/50" : "text-gray-550 hover:text-gray-700"
              }`}
            >
              Nouveau numéro
            </button>
          </div>

          {/* Target Specific Fields */}
          {targetType === "existing" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Sélectionner l'expéditeur
              </label>
              {contacts.length === 0 ? (
                <div className="p-3 bg-amber-100/70 border border-amber-300 text-amber-900 text-xs rounded-xl">
                  Aucun contact existant pour simuler un message. Créez un contact ou lancez la démo d'abord !
                </div>
              ) : (
                <select
                  value={selectedPhone}
                  onChange={(e) => setSelectedPhone(e.target.value)}
                  className="w-full bg-white/50 border border-white/60 rounded-xl px-4 py-2 text-sm text-gray-800 outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e]"
                >
                  {contacts.map((c) => (
                    <option key={c.phone} value={c.phone}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Nom Complet</label>
                  <input
                    type="text"
                    required={targetType === "new"}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Moussa Dembélé"
                    className="w-full bg-white/50 border border-white/60 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Numéro de Téléphone</label>
                  <input
                    type="text"
                    required={targetType === "new"}
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+33699887766"
                    className="w-full bg-white/50 border border-white/60 rounded-xl px-3 py-2 text-xs text-gray-800 font-mono outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Statut initial CRM</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as ContactStatus)}
                  className="w-full bg-white/50 border border-white/60 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] transition-all"
                >
                  <option value="Prospect">Prospect</option>
                  <option value="Panier abandonné">Panier abandonné</option>
                  <option value="Client VIP">Client VIP</option>
                </select>
              </div>
            </div>
          )}

          {/* Message Type Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Type de message WhatsApp
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center text-xs text-gray-700 font-medium cursor-pointer">
                <input
                  type="radio"
                  name="msgType"
                  checked={msgType === "text"}
                  onChange={() => setMsgType("text")}
                  className="mr-1.5 accent-[#128c7e]"
                />
                Message Texte
              </label>
              <label className="flex items-center text-xs text-gray-700 font-medium cursor-pointer">
                <input
                  type="radio"
                  name="msgType"
                  checked={msgType === "audio"}
                  onChange={() => setMsgType("audio")}
                  className="mr-1.5 accent-[#128c7e]"
                />
                <span className="flex items-center">
                  <Volume2 className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                  Note Vocale Audio
                </span>
              </label>
            </div>
          </div>

          {/* Message Content Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {msgType === "text" ? "Contenu du message" : "Titre optionnel de l'audio"}
            </label>
            <textarea
              value={textBody}
              onChange={(e) => setTextBody(e.target.value)}
              placeholder={
                msgType === "text"
                  ? "Saisissez le texte que le client enverrait..."
                  : "Ex: Enregistrement audio (0:22). L'audio se jouera directement dans le chat."
              }
              rows={3}
              className="w-full bg-white/50 border border-white/60 rounded-xl px-4 py-2 text-sm text-gray-800 outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] resize-none transition-all"
            />
          </div>

          {/* Preset Buttons for easy testing */}
          {msgType === "text" && (
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase">Raccourcis de simulation</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Bonjour, quel est le prix ?",
                  "Je n'arrive pas à commander !",
                  "Merci beaucoup, j'adore le produit !",
                  "Pouvez-vous me rappeler ?"
                ].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => getPresetMessage(p)}
                    className="text-[10px] bg-white/50 hover:bg-white/80 border border-white/50 rounded-lg px-2 py-1 text-gray-700 font-semibold transition-colors shadow-xs cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex justify-end space-x-2 pt-4 border-t border-white/20">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-gray-600 hover:bg-white/40 text-sm font-semibold transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (targetType === "existing" && contacts.length === 0)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all shadow-md flex items-center space-x-1 disabled:bg-gray-300"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? "Simulation..." : "Simuler Réception"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
