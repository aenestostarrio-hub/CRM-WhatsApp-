import React, { useState } from "react";
import { Search, UserPlus, Sparkles, MessageSquare, Phone, Trash2 } from "lucide-react";
import { Contact, ContactStatus } from "../types";

interface SidebarProps {
  contacts: Contact[];
  selectedPhone: string | null;
  onSelectContact: (phone: string) => void;
  onOpenAddModal: () => void;
  onOpenSimulateModal: () => void;
  onInitializeDemo: () => void;
  onDeleteContact: (phone: string) => void;
  isDemoEmpty: boolean;
}

export default function Sidebar({
  contacts,
  selectedPhone,
  onSelectContact,
  onOpenAddModal,
  onOpenSimulateModal,
  onInitializeDemo,
  onDeleteContact,
  isDemoEmpty
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredContacts = contacts.filter((contact) => {
    const query = searchQuery.toLowerCase();
    return (
      contact.name.toLowerCase().includes(query) ||
      contact.phone.toLowerCase().includes(query)
    );
  });

  const getStatusColor = (status: ContactStatus) => {
    switch (status) {
      case "Prospect":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Panier abandonné":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Client VIP":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "Commande à traiter":
        return "bg-red-100 text-red-800 border-red-200 font-semibold animate-pulse";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div id="sidebar-container" className="flex flex-col h-full bg-white/40 backdrop-blur-md border-r border-white/20 w-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white/40 backdrop-blur-sm border-b border-white/20">
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 rounded-full bg-[#128c7e] text-white flex items-center justify-center font-bold text-lg font-display shadow-sm">
            CRM
          </div>
          <div>
            <h1 className="text-base font-semibold font-display text-gray-800 leading-tight">WhatsApp CRM</h1>
            <p className="text-xs text-emerald-700 font-medium">Temps réel actif</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-1">
          {isDemoEmpty && (
            <button
              onClick={onInitializeDemo}
              title="Charger données de démonstration"
              className="p-2 text-amber-700 hover:bg-white/40 rounded-full transition-colors flex items-center justify-center"
            >
              <Sparkles className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={onOpenAddModal}
            title="Ajouter un contact"
            className="p-2 text-gray-700 hover:bg-white/40 rounded-full transition-colors flex items-center justify-center"
          >
            <UserPlus className="w-5 h-5" />
          </button>
          <button
            onClick={onOpenSimulateModal}
            title="Simuler un message entrant"
            className="p-2 text-emerald-700 hover:bg-emerald-50/50 rounded-full transition-colors flex items-center justify-center"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-2 bg-white/20 border-b border-white/10">
        <div className="relative flex items-center bg-white/50 border border-white/40 rounded-lg px-3 py-1.5">
          <Search className="w-4 h-4 text-gray-500 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="Rechercher ou démarrer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none text-sm w-full placeholder-gray-500"
          />
        </div>
      </div>

      {/* Demo helper info */}
      {isDemoEmpty && (
        <div className="p-3 m-2 bg-white/60 backdrop-blur-xs border border-white/40 rounded-xl text-xs text-amber-900 shadow-sm">
          <p className="font-semibold mb-1">💡 Base de données vide</p>
          <p className="mb-2">Cliquez ci-dessous pour injecter des clients et des conversations fictives (audio incluse) :</p>
          <button
            onClick={onInitializeDemo}
            className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center space-x-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Générer les données de démo</span>
          </button>
        </div>
      )}

      {/* Contact List */}
      <div className="flex-1 overflow-y-auto bg-white/10">
        {filteredContacts.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <p className="text-sm">Aucun contact trouvé</p>
            {searchQuery && <p className="text-xs mt-1">Essayez un autre nom ou numéro</p>}
          </div>
        ) : (
          filteredContacts.map((contact) => {
            const isSelected = selectedPhone === contact.phone;
            return (
              <div
                key={contact.phone}
                className={`flex items-start px-4 py-3 border-b border-white/20 cursor-pointer transition-all hover:bg-white/30 relative group ${
                  isSelected ? "bg-[#25d366]/20 border-l-4 border-[#25d366]" : ""
                }`}
                onClick={() => onSelectContact(contact.phone)}
              >
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-white/60 border border-white/40 text-gray-700 font-bold flex items-center justify-center text-base shrink-0 mr-3 shadow-xs">
                  {contact.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                </div>

                {/* Content details */}
                <div className="flex-1 min-w-0 pr-2">
                  <div className="flex items-baseline justify-between mb-0.5">
                    <h3 className="text-sm font-semibold text-gray-800 truncate">
                      {contact.name}
                    </h3>
                    <span className="text-[10px] text-gray-500 shrink-0 uppercase">
                      {formatTime(contact.updated_at)}
                    </span>
                  </div>

                  <p className="text-xs text-gray-500 font-mono mb-1 flex items-center">
                    <Phone className="w-3 h-3 mr-1 shrink-0" />
                    {contact.phone}
                  </p>

                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-600 truncate max-w-[150px] italic">
                      {contact.last_message || "Aucun message"}
                    </p>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium uppercase shrink-0 ${getStatusColor(
                        contact.status
                      )}`}
                    >
                      {contact.status}
                    </span>
                  </div>
                </div>

                {/* Danger Delete Option on Hover */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Supprimer ${contact.name} du CRM ainsi que tous ses messages ?`)) {
                      onDeleteContact(contact.phone);
                    }
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-500 bg-white/90 shadow-sm rounded-md border border-white/40 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Supprimer contact"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
