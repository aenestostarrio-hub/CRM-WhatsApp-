export type ContactStatus = 'Prospect' | 'Panier abandonné' | 'Client VIP' | 'Commande à traiter';

export interface Contact {
  phone: string; // Document ID (international format e.g. +33612345678)
  name: string;
  status: ContactStatus;
  last_message?: string;
  updated_at: any; // Firestore Timestamp
  notes?: string;
  ai_active?: boolean;
  order_data?: {
    client_nom: string | null;
    client_numero: string | null;
    quartier_ville: string | null;
    complete: boolean;
  };
}

export interface Message {
  id?: string;
  direction: 'incoming' | 'outgoing';
  type: 'text' | 'audio';
  body: string;
  media_url?: string;
  timestamp: any; // Firestore Timestamp
}
