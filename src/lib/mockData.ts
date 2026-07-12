import { doc, writeBatch, collection, serverTimestamp, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { ContactStatus } from "../types";

export interface DemoContact {
  phone: string;
  name: string;
  status: ContactStatus;
  last_message: string;
  notes: string;
  messages: Array<{
    direction: "incoming" | "outgoing";
    type: "text" | "audio";
    body: string;
    media_url?: string;
  }>;
}

const DEMO_CONTACTS: DemoContact[] = [
  {
    phone: "+33612345678",
    name: "Jean Dupont",
    status: "Prospect",
    last_message: "Bonjour, je suis intéressé par votre offre !",
    notes: "Jean est très intéressé par la formule Premium. Il souhaite en savoir plus sur le support 24/7 avant de s'engager. À rappeler lundi matin à 10h.",
    messages: [
      {
        direction: "incoming",
        type: "text",
        body: "Bonjour, j'ai vu votre site web et je suis intéressé par vos offres CRM."
      },
      {
        direction: "outgoing",
        type: "text",
        body: "Bonjour Jean ! Merci pour votre intérêt. Nous proposons trois formules adaptées à vos besoins. Souhaitez-vous un appel de démonstration ?"
      },
      {
        direction: "incoming",
        type: "text",
        body: "Bonjour, je suis intéressé par votre offre ! Surtout la partie automatisation de relance."
      }
    ]
  },
  {
    phone: "+33698765432",
    name: "Alice Martin",
    status: "Panier abandonné",
    last_message: "Message vocal reçu (0:15)",
    notes: "A abandonné un panier d'une valeur de 189€ contenant l'abonnement annuel. Clé d'activation générée.",
    messages: [
      {
        direction: "incoming",
        type: "text",
        body: "Bonjour, j'ai essayé de valider mon panier mais ma carte a été refusée deux fois."
      },
      {
        direction: "outgoing",
        type: "text",
        body: "Bonjour Alice, désolé pour ce désagrément. Je viens de vérifier notre passerelle de paiement, elle fonctionne correctement. Souhaitez-vous un lien de paiement alternatif ?"
      },
      {
        direction: "incoming",
        type: "audio",
        body: "Message vocal reçu (0:15)",
        media_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" // Standard test MP3 audio
      }
    ]
  },
  {
    phone: "+33755443322",
    name: "Sébastien Robert",
    status: "Client VIP",
    last_message: "Merci pour la livraison rapide, au top !",
    notes: "Client VIP depuis 2 ans. Dirigeant d'une agence de communication de 15 personnes. Très influent.",
    messages: [
      {
        direction: "outgoing",
        type: "text",
        body: "Bonjour Sébastien ! Votre accès prioritaire CRM WhatsApp est désormais activé. Merci pour votre confiance."
      },
      {
        direction: "incoming",
        type: "text",
        body: "Génial ! Je viens de tester la synchronisation temps réel, c'est ultra rapide."
      },
      {
        direction: "outgoing",
        type: "text",
        body: "Parfait ! N'hésite pas à me faire tes retours si tu as besoin de fonctionnalités supplémentaires."
      },
      {
        direction: "incoming",
        type: "text",
        body: "Merci pour la livraison rapide, au top !"
      }
    ]
  }
];

export async function initializeDemoData() {
  try {
    for (const demo of DEMO_CONTACTS) {
      const contactRef = doc(db, "contacts", demo.phone);
      
      // Create contact
      await setDoc(contactRef, {
        phone: demo.phone,
        name: demo.name,
        status: demo.status,
        last_message: demo.last_message,
        notes: demo.notes,
        updated_at: serverTimestamp()
      });

      // Add messages in sequence
      const messagesCollectionRef = collection(db, "contacts", demo.phone, "messages");
      
      for (let i = 0; i < demo.messages.length; i++) {
        const msg = demo.messages[i];
        const msgRef = doc(messagesCollectionRef, `msg_${Date.now()}_${i}`);
        await setDoc(msgRef, {
          direction: msg.direction,
          type: msg.type,
          body: msg.body,
          ...(msg.media_url ? { media_url: msg.media_url } : {}),
          // Set incremental timestamp to order them properly
          timestamp: new Date(Date.now() - (demo.messages.length - i) * 60000)
        });
      }
    }
    console.log("Demo data initialized successfully!");
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "contacts");
  }
}
