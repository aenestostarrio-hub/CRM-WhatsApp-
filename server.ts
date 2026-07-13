import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, collection, addDoc, getDocs, query, orderBy, limit } from "firebase/firestore";
import firebaseConfig from "./firebase-applet-config.json";

dotenv.config();

// Support overriding Firebase config with environment variables for custom production (e.g. Railway)
const finalFirebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || process.env.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId,
};

// Initialize Firebase client on the server side lazily using a Proxy to prevent server startup crash if config is incorrect/empty
let _db: any = null;
let dbInitializationError: any = null;

function initDb() {
  if (_db) return _db;
  if (dbInitializationError) throw dbInitializationError;
  try {
    if (!finalFirebaseConfig.apiKey || finalFirebaseConfig.apiKey === "") {
      throw new Error("La clé d'API Firebase (apiKey) est manquante ou vide. Veuillez vérifier vos variables d'environnement.");
    }
    const firebaseApp = initializeApp(finalFirebaseConfig);
    _db = finalFirebaseConfig.firestoreDatabaseId 
      ? getFirestore(firebaseApp, finalFirebaseConfig.firestoreDatabaseId)
      : getFirestore(firebaseApp);
    console.log("[Firebase] Initialisé avec succès sur le serveur.");
    return _db;
  } catch (err: any) {
    dbInitializationError = err;
    console.error("[Firebase Initialization Failure]:", err);
    throw err;
  }
}

// Create a robust Proxy for db to make it fully transparent to Firestore SDK functions
const db: any = new Proxy({} as any, {
  get(target, prop) {
    const activeDb = initDb();
    const value = Reflect.get(activeDb, prop);
    if (typeof value === "function") {
      return value.bind(activeDb);
    }
    return value;
  },
  set(target, prop, value) {
    const activeDb = initDb();
    return Reflect.set(activeDb, prop, value);
  },
  getPrototypeOf(target) {
    const activeDb = initDb();
    return Reflect.getPrototypeOf(activeDb);
  },
  has(target, prop) {
    const activeDb = initDb();
    return Reflect.has(activeDb, prop);
  }
});

// Business Knowledge Base for the AI Assistant
const KNOWLEDGE_BASE = {
  store_name: "WhatsApp CRM Bio-Elegance",
  products: [
    { name: "Pack Sérénité (Thé Bio & Huiles Essentielles)", price: "15000 FCFA", description: "Un pack complet pour la relaxation, le calme et le bien-être au quotidien." },
    { name: "Crème Hydratante Éclat Shea", price: "8000 FCFA", description: "À base de beurre de karité pur pour nourrir intensément et hydrater votre peau." },
    { name: "Café Robusta Premium (Grains/Moulu, 500g)", price: "5000 FCFA", description: "Café de haute qualité sélectionné d'Afrique de l'Ouest, torréfaction artisanale." }
  ],
  delivery_zones: [
    { zone: "Cotonou", price: "1000 FCFA", delay: "Livraison le jour même" },
    { zone: "Calavi", price: "1500 FCFA", delay: "Livraison sous 24h" },
    { zone: "Porto-Novo", price: "2500 FCFA", delay: "Livraison sous 48h" }
  ],
  working_hours: "Lundi au Samedi : 8h00 - 19h00 (Fermé le Dimanche)",
  contact_info: "WhatsApp Support: +229 01 00 00 00 00, Email: contact@crm-whatsapp.bj"
};

// Verbatim System Instructions requested by the user
const systemInstruction = `Tu es l'assistant de vente officiel de notre CRM WhatsApp Bio-Elegance.
Voici notre base de connaissances pour répondre aux questions des clients sur nos produits, prix, zones de livraison et horaires de fonctionnement :
${JSON.stringify(KNOWLEDGE_BASE, null, 2)}

Règles de commande et de capture des informations de livraison :
Dès qu'un client montre l'intention de commander un produit, tu dois obligatoirement lui envoyer EXACTEMENT le message de demande d'informations suivant, sans le modifier d'une seule lettre :

'Pour votre commande veuillez nous donner les informations suivantes pour la livraison :
Nom :
Numéro :
Quartier / Ville :
📦 Livraison prévue très rapidement
Merci pour votre confiance 🙏'

Une fois ce message envoyé, attends la réponse du client. Lorsqu'il répond, analyse son message pour extraire le Nom, le Numéro de téléphone, et le Quartier/Ville. Remplis alors l'objet 'extracted_data' avec les informations détectées (si une information n'est pas encore fournie dans le fil de discussion, mets null).
`;

// Gemini Response Schema to enforce exact structured JSON response
const responseSchema = {
  type: Type.OBJECT,
  properties: {
    response_text: {
      type: Type.STRING,
      description: "Le texte de réponse de l'IA à envoyer au client (le message de demande d'informations de livraison si c'est une commande, ou une relance s'il manque des éléments, ou un remerciement)."
    },
    extracted_data: {
      type: Type.OBJECT,
      description: "Les données de livraison extraites de la conversation.",
      properties: {
        client_nom: {
          type: Type.STRING,
          nullable: true,
          description: "Le nom du client s'il est mentionné dans le message ou l'historique récent, sinon null."
        },
        client_numero: {
          type: Type.STRING,
          nullable: true,
          description: "Le numéro de téléphone s'il est mentionné dans le message ou l'historique récent, sinon null."
        },
        quartier_ville: {
          type: Type.STRING,
          nullable: true,
          description: "Le quartier ou la ville de livraison s'il est mentionné dans le message ou l'historique récent, sinon null."
        }
      },
      required: ["client_nom", "client_numero", "quartier_ville"]
    }
  },
  required: ["response_text", "extracted_data"]
};

// Lazy initialization of GoogleGenAI client to prevent startup crash if API key is missing
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY variable is missing. Please configure it in your Secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  
  // In AI Studio development, we must listen on port 3000.
  // On hosting providers like Railway, we must listen on the dynamically assigned port from process.env.PORT.
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
  
  const isProd = process.env.NODE_ENV === "production" || 
                 (typeof __filename !== "undefined" && (__filename.endsWith(".cjs") || __filename.includes("dist")));

  // Middleware to parse JSON bodies
  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Get dynamic Firebase config based on server-side environment variables
  app.get("/api/firebase-config", (req, res) => {
    res.json(finalFirebaseConfig);
  });

  // Secure WhatsApp Meta Proxy Endpoint
  app.post("/api/whatsapp/send", async (req, res) => {
    const { to, body, type, templateName, languageCode } = req.body;

    if (!to) {
      return res.status(400).json({ error: "Le paramètre 'to' (numéro destinataire) est obligatoire." });
    }

    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    // Check if WhatsApp API is configured, otherwise fallback to simulated success
    if (!token || !phoneId) {
      console.log(`[WhatsApp API Simulation] Envoi à ${to} : "${body || templateName}"`);
      return res.json({
        success: true,
        simulated: true,
        message: "Message simulé avec succès (les clés Meta WHATSAPP_ACCESS_TOKEN ou WHATSAPP_PHONE_NUMBER_ID ne sont pas configurées).",
        recipient: to,
        body: body || `Modèle de message marketing : ${templateName}`,
        wamid: `wamid.HBgL${Math.random().toString(36).substring(2, 15).toUpperCase()}`
      });
    }

    try {
      const url = `https://graph.facebook.com/v20.0/${phoneId}/messages`;
      
      let payload: any = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: to
      };

      if (type === "template") {
        payload.type = "template";
        payload.template = {
          name: templateName,
          language: {
            code: languageCode || "fr"
          }
        };
      } else {
        payload.type = "text";
        payload.text = {
          preview_url: false,
          body: body
        };
      }

      console.log(`[WhatsApp API PROXY] Appel de l'API Meta pour ${to}...`);
      
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error("[WhatsApp API Error] Réponse Meta non OK :", responseData);
        return res.status(response.status).json({
          success: false,
          error: responseData.error?.message || "Erreur lors de l'appel à l'API Meta",
          details: responseData
        });
      }

      return res.json({
        success: true,
        simulated: false,
        data: responseData,
        wamid: responseData.messages?.[0]?.id || "unknown"
      });

    } catch (err: any) {
      console.error("[WhatsApp API Proxy Exception] :", err);
      return res.status(500).json({
        success: false,
        error: "Erreur interne de serveur lors de la redirection du message WhatsApp.",
        details: err.message
      });
    }
  });

  // Helper functions for Webhook to avoid duplication and support multiple route paths
  const handleWhatsappVerification = (req: any, res: any) => {
    try {
      const mode = req.query["hub.mode"];
      const token = req.query["hub.verify_token"];
      const challenge = req.query["hub.challenge"];

      // Default verify token if not configured in process.env (trimmed to handle trailing spaces or newlines)
      const verifyToken = (process.env.WHATSAPP_VERIFY_TOKEN || "bio_elegance_crm_verify_token_2026").trim();
      const cleanToken = token ? String(token).trim() : "";

      console.log(`[Webhook Verification Attempt] Route: ${req.path}, Mode: ${mode}, Token reçu: "${cleanToken}", Token attendu: "${verifyToken}"`);

      if (mode === "subscribe" && cleanToken === verifyToken) {
        console.log(`[Webhook Verification Success] Route: ${req.path}, Challenge renvoyé: ${challenge}`);
        res.setHeader("Content-Type", "text/plain");
        // Convert challenge to String to prevent Express 4 from interpreting numbers as status codes
        return res.status(200).send(challenge ? String(challenge) : "");
      } else {
        console.warn(`[Webhook Verification Failed] Route: ${req.path}, Reçu: "${cleanToken}", Attendu: "${verifyToken}"`);
        return res.sendStatus(403);
      }
    } catch (err: any) {
      console.error("[Webhook Verification Error Exception] :", err);
      return res.status(500).send("Erreur de validation interne.");
    }
  };

  // Webhook Verification Endpoint for Meta WhatsApp Cloud API (Supports multiple typical routes)
  app.get(["/api/whatsapp/receive", "/api/whatsapp/webhook", "/webhook"], handleWhatsappVerification);

  // Webhook Receiver & AI Order Processing Endpoint (Handles both Simulator and real Meta WhatsApp Webhook payloads)
  // Supports multiple typical routes: /api/whatsapp/receive, /api/whatsapp/webhook, /webhook
  app.post(["/api/whatsapp/receive", "/api/whatsapp/webhook", "/webhook"], async (req, res) => {
    // Check if it's a real WhatsApp webhook payload from Meta
    const isRealMeta = req.body && req.body.object === "whatsapp_business_account";
    
    let phone = req.body.phone;
    let name = req.body.name;
    let body = req.body.body;
    let type = req.body.type || "text";
    let mediaUrl = req.body.mediaUrl;
    let initialStatus = req.body.initialStatus;

    if (isRealMeta) {
      try {
        const entry = req.body.entry?.[0];
        const change = entry?.changes?.[0];
        const value = change?.value;
        const msg = value?.messages?.[0];
        const contact = value?.contacts?.[0];

        if (!msg) {
          // If there is no message, it might be a status update (sent, delivered, read), which we return 200 for
          console.log("[Meta Webhook] Notification de statut ou autre mise à jour sans message.");
          return res.sendStatus(200);
        }

        phone = msg.from; // Real customer phone number (e.g. 229XXXXXXXX)
        name = contact?.profile?.name || "Client WhatsApp";
        type = msg.type || "text";
        body = "";

        if (type === "text") {
          body = msg.text?.body || "";
        } else if (type === "interactive") {
          const interactiveType = msg.interactive?.type;
          if (interactiveType === "button_reply") {
            body = msg.interactive?.button_reply?.title || "";
          } else if (interactiveType === "list_reply") {
            body = msg.interactive?.list_reply?.title || "";
          }
        } else if (type === "button") {
          body = msg.button?.text || "";
        } else if (type === "audio") {
          body = "🎤 Note vocale reçue";
          // Meta media url download requires additional steps, we log as text
        } else {
          body = `[Message de type: ${type}]`;
        }
        
        console.log(`[Meta Webhook] Message reçu de ${phone} (${name}): "${body}"`);
      } catch (err) {
        console.error("[Meta Webhook Parse Error] :", err);
        return res.status(400).json({ error: "Format de webhook Meta invalide ou corrompu." });
      }
    }

    if (!phone) {
      return res.status(400).json({ error: "Le paramètre 'phone' (ou expéditeur Meta) est requis." });
    }

    try {
      // 1. Get contact document or create it
      const contactDocRef = doc(db, "contacts", phone);
      const contactSnap = await getDoc(contactDocRef);
      let contactData = contactSnap.exists() ? contactSnap.data() : null;

      if (!contactSnap.exists()) {
        contactData = {
          name: name || "Client",
          phone,
          status: initialStatus || "Prospect",
          last_message: type === "audio" ? "🎤 Note vocale reçue" : (body || ""),
          updated_at: new Date(),
          ai_active: true,
          order_data: { client_nom: null, client_numero: null, quartier_ville: null, complete: false }
        };
        await setDoc(contactDocRef, contactData);
      } else {
        // If the contact already exists but lacks order_data, set it up
        if (!contactData?.order_data) {
          await setDoc(contactDocRef, {
            order_data: { client_nom: null, client_numero: null, quartier_ville: null, complete: false }
          }, { merge: true });
          contactData.order_data = { client_nom: null, client_numero: null, quartier_ville: null, complete: false };
        }
      }

      // 2. Add client's incoming message to sub-collection
      const messagesColRef = collection(db, "contacts", phone, "messages");
      await addDoc(messagesColRef, {
        direction: "incoming",
        type: type || "text",
        body: body || "",
        ...(mediaUrl ? { mediaUrl, media_url: mediaUrl } : {}),
        timestamp: new Date()
      });

      // Update last_message and updated_at on contact
      await setDoc(contactDocRef, {
        last_message: type === "audio" ? "🎤 Note vocale reçue" : (body || ""),
        updated_at: new Date()
      }, { merge: true });

      // 3. Check if AI is active
      const isAiActive = contactData?.ai_active !== false;

      if (!isAiActive) {
        console.log(`[AI Inactive] Message reçu pour ${phone} mais l'IA est inactive.`);
        return res.json({ success: true, ai_responded: false, message: "IA inactive pour ce contact." });
      }

      // 4. If AI is active, fetch message history for Gemini reasoning context
      const messagesQuery = query(messagesColRef, orderBy("timestamp", "asc"), limit(15));
      const messagesSnap = await getDocs(messagesQuery);
      const contents = messagesSnap.docs.map(doc => {
        const m = doc.data();
        return {
          role: m.direction === "incoming" ? "user" : "model",
          parts: [{ text: m.body || "" }]
        };
      });

      // 5. Call Gemini to process message and extract data
      console.log(`[AI Processing] Analyse de la discussion pour ${phone}...`);
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema
        }
      });

      const responseText = response.text || "{}";
      let aiResponseText = "Désolé, je rencontre une petite difficulté technique.";
      let extracted = { client_nom: null, client_numero: null, quartier_ville: null };

      try {
        const parsed = JSON.parse(responseText.trim());
        if (parsed.response_text) aiResponseText = parsed.response_text;
        if (parsed.extracted_data) extracted = parsed.extracted_data;
      } catch (e) {
        console.error("[Gemini JSON Parse Error] raw:", responseText, e);
      }

      // 6. Merge newly extracted data with existing order_data
      const currentOrderData = contactData?.order_data || { client_nom: null, client_numero: null, quartier_ville: null, complete: false };
      
      const isValValid = (val: any) => val && val !== "null" && val !== "Null" && val !== "NULL";

      const mergedOrderData = {
        client_nom: isValValid(extracted.client_nom) ? extracted.client_nom : currentOrderData.client_nom,
        client_numero: isValValid(extracted.client_numero) ? extracted.client_numero : currentOrderData.client_numero,
        quartier_ville: isValValid(extracted.quartier_ville) ? extracted.quartier_ville : currentOrderData.quartier_ville,
        complete: false
      };

      const isComplete = 
        isValValid(mergedOrderData.client_nom) &&
        isValValid(mergedOrderData.client_numero) &&
        isValValid(mergedOrderData.quartier_ville);

      if (isComplete) {
        mergedOrderData.complete = true;
      }

      // Prepare contact updates
      const contactUpdate: any = {
        order_data: mergedOrderData,
        updated_at: new Date()
      };

      // If all 3 fields are filled:
      // - status -> 'Commande à traiter'
      // - ai_active -> false
      // - append internal log to contact notes
      if (isComplete) {
        contactUpdate.status = "Commande à traiter";
        contactUpdate.ai_active = false;

        const oldNotes = contactData?.notes || "";
        const noteSummary = `Commande validée par l'IA. Nom: ${mergedOrderData.client_nom}, Numéro: ${mergedOrderData.client_numero}, Lieu: ${mergedOrderData.quartier_ville}`;
        contactUpdate.notes = oldNotes ? `${oldNotes}\n\n[Log IA] ${noteSummary}` : `[Log IA] ${noteSummary}`;
        
        console.log(`[Order Complete] Commande validée pour ${phone} !`);
      }

      await setDoc(contactDocRef, contactUpdate, { merge: true });

      // 7. Save AI outgoing response to messages sub-collection
      await addDoc(messagesColRef, {
        direction: "outgoing",
        type: "text",
        body: aiResponseText,
        timestamp: new Date()
      });

      // Update last_message
      await setDoc(contactDocRef, {
        last_message: aiResponseText,
        updated_at: new Date()
      }, { merge: true });

      // If this is a real Meta webhook message, automatically send the AI reply back to the real WhatsApp number
      if (isRealMeta && aiResponseText) {
        const token = process.env.WHATSAPP_ACCESS_TOKEN;
        const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
        if (token && phoneId) {
          try {
            const url = `https://graph.facebook.com/v20.0/${phoneId}/messages`;
            const payload = {
              messaging_product: "whatsapp",
              recipient_type: "individual",
              to: phone,
              type: "text",
              text: { preview_url: false, body: aiResponseText }
            };
            console.log(`[Auto-Reply Webhook] Envoi automatique de la réponse de l'IA à ${phone}...`);
            const metaRes = await fetch(url, {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify(payload)
            });
            const metaResData = await metaRes.json();
            if (!metaRes.ok) {
              console.error("[Auto-Reply Webhook Error] Réponse Meta non OK :", metaResData);
            } else {
              console.log("[Auto-Reply Webhook Success] Réponse de l'IA envoyée avec succès.");
            }
          } catch (metaErr) {
            console.error("[Auto-Reply Webhook Exception] :", metaErr);
          }
        } else {
          console.log("[Auto-Reply Webhook] Les clés WHATSAPP_ACCESS_TOKEN ou WHATSAPP_PHONE_NUMBER_ID ne sont pas configurées, envoi automatique ignoré.");
        }
      }

      return res.json({
        success: true,
        ai_responded: true,
        response_text: aiResponseText,
        order_data: mergedOrderData
      });

    } catch (err: any) {
      console.error("[Webhook Receive Exception] :", err);
      return res.status(500).json({
        success: false,
        error: "Erreur lors du traitement de la réception du message.",
        details: err.message
      });
    }
  });

  // Vite configuration for Dev vs Prod Environments
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = fs.existsSync(path.join(__dirname, "index.html"))
      ? __dirname
      : path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[WhatsApp CRM Node Server] Serveur démarré sur le port ${PORT}`);
  });
}

startServer();
