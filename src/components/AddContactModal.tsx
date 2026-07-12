import React, { useState } from "react";
import { X, User, Phone, Tag } from "lucide-react";
import { ContactStatus } from "../types";

interface AddContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddContact: (name: string, phone: string, status: ContactStatus) => Promise<void>;
}

export default function AddContactModal({ isOpen, onClose, onAddContact }: AddContactModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<ContactStatus>("Prospect");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Le nom complet est requis.");
      return;
    }

    // Clean phone number format
    let cleanPhone = phone.trim().replace(/\s+/g, "");
    if (!cleanPhone.startsWith("+")) {
      setError("Le numéro de téléphone doit être au format international (ex: +33612345678).");
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddContact(name.trim(), cleanPhone, status);
      // Reset & Close
      setName("");
      setPhone("");
      setStatus("Prospect");
      onClose();
    } catch (err: any) {
      setError(err.message || "Erreur lors de la création du contact.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl max-w-md w-full shadow-2xl border border-white/40 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-white/40 backdrop-blur-sm border-b border-white/20 flex justify-between items-center">
          <h3 className="text-base font-bold text-gray-800 font-display">Nouveau Contact CRM</h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:bg-white/50 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-100/70 border border-red-300 text-red-750 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Name Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5 text-gray-400" />
              <span>Nom Complet</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Jean Dupont"
              className="w-full bg-white/50 border border-white/60 rounded-xl px-4 py-2 text-sm text-gray-800 outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] transition-all"
            />
          </div>

          {/* Phone Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5">
              <Phone className="w-3.5 h-3.5 text-gray-400" />
              <span>Numéro WhatsApp (Format International)</span>
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex: +33612345678"
              className="w-full bg-white/50 border border-white/60 rounded-xl px-4 py-2 text-sm text-gray-800 font-mono outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] transition-all"
            />
            <p className="text-[10px] text-gray-400">Toujours inclure l'indicatif pays (+33, +32, +1...)</p>
          </div>

          {/* Status Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5">
              <Tag className="w-3.5 h-3.5 text-gray-400" />
              <span>Statut CRM</span>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
              className="w-full bg-white/50 border border-white/60 rounded-xl px-4 py-2 text-sm text-gray-800 outline-none focus:border-[#128c7e] focus:ring-1 focus:ring-[#128c7e] transition-all"
            >
              <option value="Prospect">Prospect</option>
              <option value="Panier abandonné">Panier abandonné</option>
              <option value="Client VIP">Client VIP</option>
            </select>
          </div>

          {/* Actions */}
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
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-[#128c7e] hover:bg-[#075e54] text-white text-sm font-semibold transition-all shadow-md disabled:bg-gray-300"
            >
              {isSubmitting ? "Création..." : "Ajouter Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
