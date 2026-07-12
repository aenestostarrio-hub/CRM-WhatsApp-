import React, { useState, useEffect } from "react";
import { Tag, FileText, Send, Save, Check, Sparkles, TrendingUp, Heart, ShoppingBag, BellRing } from "lucide-react";
import { Contact, ContactStatus } from "../types";

interface CrmPanelProps {
  contact: Contact | null;
  onUpdateStatus: (status: ContactStatus) => Promise<void>;
  onUpdateNotes: (notes: string) => Promise<void>;
  onSendTemplate: (templateName: string, bodyText: string) => Promise<void>;
  isSendingTemplate: string | null;
  onUpdateAiActive: (active: boolean) => Promise<void>;
}

export default function CrmPanel({
  contact,
  onUpdateStatus,
  onUpdateNotes,
  onSendTemplate,
  isSendingTemplate,
  onUpdateAiActive
}: CrmPanelProps) {
  const [localNotes, setLocalNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesSaveSuccess, setNotesSaveSuccess] = useState(false);

  // Sync state when contact changes
  useEffect(() => {
    if (contact) {
      setLocalNotes(contact.notes || "");
    }
  }, [contact]);

  if (!contact) {
    return (
      <div className="w-full lg:w-80 border-l border-white/30 bg-white/50 backdrop-blur-md h-full hidden lg:flex flex-col items-center justify-center p-6 text-gray-500 text-center">
        <FileText className="w-10 h-10 mb-2 opacity-40 text-gray-400" />
        <p className="text-sm font-display font-semibold">Fiche CRM</p>
        <p className="text-xs mt-1 text-gray-500">Sélectionnez une discussion pour afficher la fiche client.</p>
      </div>
    );
  }

  const handleNotesSave = async () => {
    setIsSavingNotes(true);
    setNotesSaveSuccess(false);
    try {
      await onUpdateNotes(localNotes);
      setNotesSaveSuccess(true);
      setTimeout(() => setNotesSaveSuccess(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const marketingTemplates = [
    {
      id: "whatsapp_relance_panier",
      title: "Relance Panier",
      desc: "Idéal pour relancer un client indécis avec un coupon de réduction.",
      badge: "Indécis",
      color: "amber",
      text: "Bonjour ! Nous avons remarqué que vous n'avez pas finalisé votre panier. Profitez de -10% avec le code WELCOME10 dès aujourd'hui !"
    },
    {
      id: "whatsapp_bienvenue",
      title: "Bienvenue Prospect",
      desc: "Première prise de contact suite à une inscription.",
      badge: "Nouveau",
      color: "blue",
      text: "Bonjour ! Bienvenue chez nous. Nous sommes ravis de vous compter parmi nos prospects. Comment pouvons-nous vous aider aujourd'hui ?"
    },
    {
      id: "whatsapp_offre_vip",
      title: "Offre Spéciale VIP",
      desc: "Remercier et fidéliser vos meilleurs acheteurs.",
      badge: "VIP",
      color: "emerald",
      text: "Bonjour de la part de l'équipe ! En tant que Client VIP, nous avons le plaisir de vous offrir un accès anticipé à notre nouvelle collection."
    }
  ];

  return (
    <div id="crm-panel-container" className="w-full lg:w-80 border-l border-white/30 bg-white/50 backdrop-blur-md h-full flex flex-col">
      {/* Panel Header */}
      <div className="px-4 py-3 bg-white/40 backdrop-blur-sm border-b border-white/20 flex items-center space-x-2 shrink-0">
        <FileText className="w-4 h-4 text-gray-700" />
        <h2 className="text-sm font-bold text-gray-800 font-display">Fiche Client CRM</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Toggle AI Button */}
        <div className="p-3 bg-white/20 border border-white/30 rounded-2xl flex flex-col space-y-2 shrink-0 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Contrôle de l'IA</span>
            <span className="text-[10px] text-gray-400">Automatisation</span>
          </div>
          <button
            onClick={() => onUpdateAiActive(contact.ai_active !== false ? false : true)}
            className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 border shadow-sm backdrop-blur-md cursor-pointer ${
              contact.ai_active !== false
                ? "bg-emerald-100/80 border-emerald-400 text-emerald-800 hover:bg-emerald-200/80 shadow-emerald-100/50"
                : "bg-gray-100/80 border-gray-300 text-gray-600 hover:bg-gray-200/80"
            }`}
          >
            <span>{contact.ai_active !== false ? "🤖 IA Active" : "👤 Mode Humain"}</span>
          </button>
        </div>

        {/* Suivi de Commande IA */}
        <div className="p-3 bg-white/20 border border-white/30 rounded-2xl flex flex-col space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1">
              <ShoppingBag className="w-3.5 h-3.5 text-gray-400" />
              <span>Données de Commande</span>
            </span>
            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold border ${
              contact.order_data?.complete 
                ? "bg-emerald-100/70 border-emerald-400 text-emerald-800"
                : "bg-amber-100/70 border-amber-400 text-amber-800 animate-pulse"
            }`}>
              {contact.order_data?.complete ? "Validée" : "En attente"}
            </span>
          </div>
          
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between p-1.5 rounded-lg bg-white/20 border border-white/35">
              <span className="text-gray-500 font-medium">Nom:</span>
              <span className={`font-semibold ${contact.order_data?.client_nom ? "text-gray-800" : "text-gray-400 italic text-[11px]"}`}>
                {contact.order_data?.client_nom || "Non fourni"}
              </span>
            </div>
            <div className="flex items-center justify-between p-1.5 rounded-lg bg-white/20 border border-white/35">
              <span className="text-gray-500 font-medium">Numéro:</span>
              <span className={`font-semibold ${contact.order_data?.client_numero ? "text-gray-800" : "text-gray-400 italic text-[11px]"}`}>
                {contact.order_data?.client_numero || "Non fourni"}
              </span>
            </div>
            <div className="flex items-center justify-between p-1.5 rounded-lg bg-white/20 border border-white/35">
              <span className="text-gray-500 font-medium">Lieu/Quartier:</span>
              <span className={`font-semibold ${contact.order_data?.quartier_ville ? "text-gray-800" : "text-gray-400 italic text-[11px]"}`}>
                {contact.order_data?.quartier_ville || "Non fourni"}
              </span>
            </div>
          </div>
        </div>

        {/* Contact Status */}
        <div className="space-y-2">
          <div className="flex items-center space-x-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <Tag className="w-3.5 h-3.5 text-gray-400" />
            <span>Statut Client</span>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {(["Prospect", "Panier abandonné", "Client VIP", "Commande à traiter"] as ContactStatus[]).map((statusOption) => {
              const isSelected = contact.status === statusOption;
              let btnClass = "border text-xs px-3 py-2 rounded-xl font-medium transition-all text-left flex items-center justify-between ";
              
              if (isSelected) {
                if (statusOption === "Prospect") btnClass += "bg-blue-100/70 border-blue-400 text-blue-800 font-bold shadow-xs";
                if (statusOption === "Panier abandonné") btnClass += "bg-amber-100/70 border-amber-400 text-amber-800 font-bold shadow-xs";
                if (statusOption === "Client VIP") btnClass += "bg-emerald-100/70 border-emerald-400 text-emerald-800 font-bold shadow-xs";
                if (statusOption === "Commande à traiter") btnClass += "bg-red-100/70 border-red-400 text-red-800 font-bold shadow-xs animate-pulse";
              } else {
                btnClass += "bg-white/40 border-white/60 text-gray-700 hover:bg-white/60";
              }

              return (
                <button
                  key={statusOption}
                  onClick={() => onUpdateStatus(statusOption)}
                  className={btnClass}
                >
                  <span className="flex items-center">
                    {statusOption === "Prospect" && <Sparkles className="w-3.5 h-3.5 mr-2 text-blue-500" />}
                    {statusOption === "Panier abandonné" && <TrendingUp className="w-3.5 h-3.5 mr-2 text-amber-600" />}
                    {statusOption === "Client VIP" && <Heart className="w-3.5 h-3.5 mr-2 text-emerald-600" />}
                    {statusOption === "Commande à traiter" && <BellRing className="w-3.5 h-3.5 mr-2 text-red-600 animate-bounce" />}
                    {statusOption}
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-gray-700" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* CRM Internal Notes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <span className="flex items-center space-x-1.5">
              <FileText className="w-3.5 h-3.5 text-gray-400" />
              <span>Notes Internes</span>
            </span>
            <span className="text-[10px] text-gray-400 lowercase font-normal">Auto-enregistré</span>
          </div>

          <div className="relative">
            <textarea
              value={localNotes}
              onChange={(e) => setLocalNotes(e.target.value)}
              placeholder="Saisir des détails sur ce client..."
              className="w-full h-32 bg-white/40 border border-white/60 rounded-xl p-3 text-xs text-gray-800 placeholder-gray-500 focus:ring-1 focus:ring-green-400 focus:outline-none outline-none resize-none transition-all"
            />
            
            <div className="flex justify-end mt-1.5">
              <button
                onClick={handleNotesSave}
                disabled={isSavingNotes || localNotes === (contact.notes || "")}
                className={`text-[11px] px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1 transition-all shadow-sm ${
                  notesSaveSuccess
                    ? "bg-emerald-500 text-white"
                    : "bg-[#128c7e] text-white hover:bg-[#075e54] disabled:bg-white/20 disabled:text-gray-400 disabled:cursor-not-allowed"
                }`}
              >
                {notesSaveSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Enregistré !</span>
                  </>
                ) : isSavingNotes ? (
                  <span>Enregistrement...</span>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Enregistrer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Marketing template messaging */}
        <div className="space-y-3 pt-2 border-t border-white/20">
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5 mb-1">
              <Send className="w-3.5 h-3.5 text-gray-400" />
              <span>WhatsApp Templates</span>
            </h3>
            <p className="text-[10px] text-gray-400 leading-normal">
              Envoyez un message pré-approuvé par Meta pour lancer une automatisation.
            </p>
          </div>

          <div className="space-y-2">
            {marketingTemplates.map((tpl) => {
              const isSending = isSendingTemplate === tpl.id;
              
              return (
                <div
                  key={tpl.id}
                  className="p-3 border border-white/40 rounded-xl bg-white/40 backdrop-blur-xs hover:border-white/60 hover:bg-white/50 transition-all flex flex-col space-y-2 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">{tpl.title}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/60 border border-white/40 text-gray-700 font-semibold uppercase">
                      {tpl.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-600 leading-normal">{tpl.desc}</p>
                  
                  <button
                    onClick={() => onSendTemplate(tpl.id, tpl.text)}
                    disabled={isSending || !!isSendingTemplate}
                    className="w-full py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs disabled:bg-gray-300 disabled:shadow-none disabled:cursor-not-allowed"
                  >
                    <span>{isSending ? "Envoi en cours..." : "Template Marketing"}</span>
                    {!isSending && <Send className="w-3 h-3" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
