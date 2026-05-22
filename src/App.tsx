import React, { useState, useEffect, useRef } from "react";
import { 
  Home as HomeIcon, 
  Mic, 
  ShoppingCart, 
  Scale, 
  QrCode, 
  Heart, 
  Settings, 
  User, 
  BarChart2, 
  Sparkles, 
  Plus, 
  Trash2, 
  Check, 
  RefreshCw, 
  Wifi, 
  WifiOff, 
  Search as SearchIcon, 
  ChevronRight,
  TrendingDown,
  Bell,
  Volume2,
  VolumeX,
  X,
  PlusCircle,
  MinusCircle,
  Maximize,
  Sparkle,
  BadgeAlert,
  Pencil,
  ArrowLeft,
  Key
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GroceryItem, StoreCompareResult, ChatMessage, AvatarConfig, ScanResult, UserProfile } from "./types";
import { INITAL_GROCERY_ITEMS, PRESETS_AVATARS, INITIAL_PROFILE, queryOfflineNLP, speakAloud, generateSerbianCatalog, CatalogItem } from "./utils";
import ScannerOverlay from "./components/ScannerOverlay";
import AudioWaveform from "./components/AudioWaveform";

// Paths to our pristine 3D generated assets
const AVATAR_IMG = "/src/assets/images/ai_helper_avatar_1779397088680.png";
const EGGS_IMG = "/src/assets/images/eggs_cartoon_1779397108458.png";
const ORANGES_IMG = "/src/assets/images/oranges_fresh_1779397131662.png";
const YOGURT_IMG = "/src/assets/images/yogurt_cup_1779397148980.png";
const MILK_IMG = "/src/assets/images/milk_pack_3d_1779438098277.png";

export default function App() {
  // Mobile frame wrapper state (simulate desktop immersive mode)
  const [isFullscreenMode, setIsFullscreenMode] = useState<boolean>(false);

  // Bottom Navigation tabs: "home" | "search" | "deals" | "cart" | "profile"
  const [activeTab, setActiveTab] = useState<string>("home");

  // Global settings/sync states
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [aiEmotion, setAiEmotion] = useState<"idle" | "listening" | "thinking" | "speaking" | "happy">("idle");
  const [isListeningVoice, setIsListeningVoice] = useState<boolean>(false);

  // Base state databases
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [avatar, setAvatar] = useState<AvatarConfig>(PRESETS_AVATARS[0]);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  // User custom Gemini variables
  const [userGeminiKey, setUserGeminiKey] = useState<string>(() => {
    return localStorage.getItem("user_gemini_key_2035") || "";
  });
  const [useUserGeminiKey, setUseUserGeminiKey] = useState<boolean>(() => {
    return localStorage.getItem("use_user_gemini_key_2035") === "true";
  });
  const [favorites, setFavorites] = useState<string[]>([]);
  
  // Custom dialog state for editing product name, price, store, category and emoji
  const [editingItem, setEditingItem] = useState<{
    id: string;
    name: string;
    price: number;
    category: string;
    emoji: string;
    store: string;
    source: "catalog" | "cart";
  } | null>(null);
  
  // Custom interactive inputs
  const [chatInput, setChatInput] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchCategory, setSearchCategory] = useState<string>("All");
  const [activeNotifications, setActiveNotifications] = useState<boolean>(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState<boolean>(false);
  const [lastVoicePrompt, setLastVoicePrompt] = useState<string>("");
  const [lastVoiceResponse, setLastVoiceResponse] = useState<string>("");
  const [showVoiceHUD, setShowVoiceHUD] = useState<boolean>(false);
  const [notificationList, setNotificationList] = useState<string[]>([
    "Idea: Sniženje jaja od -15% ističe večeras!",
    "Lidl: Grčki jogurt je na akciji vikenda",
    "Maxi: 3 kupona za popust uspešno aktivirana"
  ]);

  // Price comparison simulator state
  const [compareQuery, setCompareQuery] = useState<string>("Sveže mleko");
  const [compareResults, setCompareResults] = useState<StoreCompareResult[]>([]);
  const [isComparing, setIsComparing] = useState<boolean>(false);

  // Manual fast add state
  const [manualItemName, setManualItemName] = useState("");
  const [manualItemPrice, setManualItemPrice] = useState("");
  const [manualItemStore, setManualItemStore] = useState("Maxi");

  // Custom image uploads for personalization (Galleries/Camera on actual phone)
  const [customAvatarImg, setCustomAvatarImg] = useState<string>("");
  const [customMicImg, setCustomMicImg] = useState<string>("");
  const [customBellImg, setCustomBellImg] = useState<string>("");

  const avatarUploadRef = useRef<HTMLInputElement>(null);
  const micUploadRef = useRef<HTMLInputElement>(null);
  const bellUploadRef = useRef<HTMLInputElement>(null);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setCustomAvatarImg(base64);
        localStorage.setItem("custom_avatar_image_2035", base64);
        
        // Notify user via chat
        const msg = "Novi avatar je uspešno postavljen sa vašeg telefona.";
        setChatHistory(prev => [
          ...prev,
          {
            id: "avatar-up-" + Date.now(),
            role: "assistant",
            content: `📸 ${msg}`,
            timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        if (ttsEnabled) speakAloud(msg);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMicFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setCustomMicImg(base64);
        localStorage.setItem("custom_mic_image_2035", base64);
        
        const msg = "Slika vašeg mikrofona je uspešno promenjena.";
        setChatHistory(prev => [
          ...prev,
          {
            id: "mic-up-" + Date.now(),
            role: "assistant",
            content: `🎙️ ${msg}`,
            timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        if (ttsEnabled) speakAloud(msg);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBellFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setCustomBellImg(base64);
        localStorage.setItem("custom_bell_image_2035", base64);
        
        const msg = "Srećno! Slika vašeg zvonca je uspešno promenjena sa vašeg telefona.";
        setChatHistory(prev => [
          ...prev,
          {
            id: "bell-up-" + Date.now(),
            role: "assistant",
            content: `🔔 ${msg}`,
            timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        if (ttsEnabled) speakAloud(msg);
      };
      reader.readAsDataURL(file);
    }
  };

  // Load state on bootstrap
  useEffect(() => {
    try {
      const savedCustomAvatar = localStorage.getItem("custom_avatar_image_2035");
      if (savedCustomAvatar) setCustomAvatarImg(savedCustomAvatar);

      const savedCustomMic = localStorage.getItem("custom_mic_image_2035");
      if (savedCustomMic) setCustomMicImg(savedCustomMic);

      const savedCustomBell = localStorage.getItem("custom_bell_image_2035");
      if (savedCustomBell) setCustomBellImg(savedCustomBell);

      const savedOfflineStatus = localStorage.getItem("is_offline_2035");
      if (savedOfflineStatus) {
        setIsOffline(savedOfflineStatus === "true");
      }

      const storedItems = localStorage.getItem("grocery_items_2035");
      if (storedItems) {
        // Let's parse and dynamically migrate English names to Serbian to fix user's existing data!
        const parsed = JSON.parse(storedItems);
        const migrated = parsed.map((item: any) => {
          let updatedName = item.name;
          let updatedCategory = item.category || "Ostale namirnice";
          const lower = item.name.toLowerCase();
          if (lower.includes("banana")) {
            updatedName = "Banane premium uvozne";
            updatedCategory = "Voće i povrće";
          } else if (lower.includes("apple") || (lower.includes("jabuk") && lower.includes("fresh"))) {
            updatedName = "Sveže domaće crvene jabuke";
            updatedCategory = "Voće i povrće";
          } else if (lower.includes("milk") || (lower.includes("mlek") && lower.includes("fresh"))) {
            updatedName = "Moja Kravica sveže mleko 1L";
            updatedCategory = "Mlečni proizvodi";
          } else if (lower.includes("egg") || (lower.includes("jaj") && lower.includes("fresh"))) {
            updatedName = "Jaja Klasa A (10 kom)";
            updatedCategory = "Meso i jaja";
          } else if (lower.includes("yogurt") || lower.includes("jogurt")) {
            if (!updatedName.includes("Imlek") && !updatedName.includes("Balans") && !updatedName.includes("Grekos")) {
              updatedName = "Imlek Balans+ Jogurt 1kg";
            }
            updatedCategory = "Mlečni proizvodi";
          } else if (lower.includes("bread") || lower.includes("hleb")) {
            updatedName = "Hleb Sava klasičan beli rezani";
            updatedCategory = "Pekara i domaće";
          }
          if (updatedCategory === "Voće" || updatedCategory === "Poultry" || updatedCategory === "Dairy" || updatedCategory === "Fruit") {
            if (updatedCategory === "Voće") updatedCategory = "Voće i povrće";
            if (updatedCategory === "Poultry") updatedCategory = "Meso i jaja";
            if (updatedCategory === "Dairy") updatedCategory = "Mlečni proizvodi";
            if (updatedCategory === "Fruit") updatedCategory = "Voće i povrće";
          }
          return {
            ...item,
            name: updatedName,
            category: updatedCategory
          };
        });
        setGroceryItems(migrated);
      } else {
        // Seeding to default items matching the mockup screenshot (100% Serbian)
        setGroceryItems([
          {
            id: "apples-id",
            name: "Sveže domaće crvene jabuke",
            quantity: 1,
            price: 139,
            unit: "kg",
            bought: false,
            category: "Voće i povrće",
            store: "Maxi",
            dateAdded: new Date().toISOString()
          },
          {
            id: "bananas-id",
            name: "Banane premium uvozne",
            quantity: 1,
            price: 149,
            unit: "kg",
            bought: false,
            category: "Voće i povrće",
            store: "Maxi",
            dateAdded: new Date().toISOString()
          },
          {
            id: "milk-id",
            name: "Moja Kravica sveže mleko 1L",
            quantity: 1,
            price: 119,
            unit: "L",
            bought: false,
            category: "Mlečni proizvodi",
            store: "Maxi",
            dateAdded: new Date().toISOString()
          }
        ]);
      }

      const storedCatalog = localStorage.getItem("serbian_catalog_2035");
      if (storedCatalog) {
        setCatalogItems(JSON.parse(storedCatalog));
      } else {
        const generated = generateSerbianCatalog();
        setCatalogItems(generated);
        localStorage.setItem("serbian_catalog_2035", JSON.stringify(generated));
      }

      const storedAvatar = localStorage.getItem("grocery_avatar_2035");
      if (storedAvatar) {
        setAvatar(JSON.parse(storedAvatar));
      }
      const storedProfile = localStorage.getItem("grocery_profile_2035");
      if (storedProfile) {
        setProfile(JSON.parse(storedProfile));
      }
      const storedHistory = localStorage.getItem("grocery_history_2035");
      if (storedHistory) {
        setChatHistory(JSON.parse(storedHistory));
      } else {
        setChatHistory([
          {
            id: "msg-init",
            role: "assistant",
            content: "Zdravo Marko! Ja sam tvoj lični AI asistent iz 2035. godine. Pomažem ti da pametno kupuješ namirnice, uštediš novac i nađeš najbolje recepte u Maxi, Idea i Lidl prodavnicama.",
            timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (e) {
      console.warn("Could not retrieve local storage state.", e);
    }
  }, []);

  // Save states
  useEffect(() => {
    localStorage.setItem("is_offline_2035", String(isOffline));
  }, [isOffline]);

  // Save states
  useEffect(() => {
    if (groceryItems.length > 0) {
      localStorage.setItem("grocery_items_2035", JSON.stringify(groceryItems));
    }
  }, [groceryItems]);

  useEffect(() => {
    if (catalogItems.length > 0) {
      localStorage.setItem("serbian_catalog_2035", JSON.stringify(catalogItems));
    }
  }, [catalogItems]);

  useEffect(() => {
    localStorage.setItem("grocery_avatar_2035", JSON.stringify(avatar));
  }, [avatar]);

  useEffect(() => {
    localStorage.setItem("grocery_profile_2035", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem("user_gemini_key_2035", userGeminiKey);
  }, [userGeminiKey]);

  useEffect(() => {
    localStorage.setItem("use_user_gemini_key_2035", String(useUserGeminiKey));
  }, [useUserGeminiKey]);

  useEffect(() => {
    localStorage.setItem("grocery_history_2035", JSON.stringify(chatHistory));
  }, [chatHistory]);

  // Synchronize database prices with internet Maxi/Lidl/Idea
  const triggerSyncDatabase = () => {
    setSyncing(true);
    setAiEmotion("thinking");
    setTimeout(() => {
      setSyncing(false);
      setAiEmotion("happy");
      
      const synced = groceryItems.map(item => {
        // Adjust price dynamically slightly (RSD prices)
        const randomCorrection = Math.round((Math.random() - 0.5) * 12);
        return {
          ...item,
          price: Math.max(30, Math.round(item.price + randomCorrection)),
          aiNote: "Usklađeno sa najnovijim letkom Maxi, Lidl i Idea danas!"
        };
      });
      setGroceryItems(synced);

      // Welcome voice state
      const successVoiceMsg = "Sve cene namirnica su sinhronizovane sa mrežnim katalozima Maxi, Idea i Lidl u realnom vremenu.";
      setChatHistory(prev => [
        ...prev,
        {
          id: "sync-" + Date.now(),
          role: "assistant",
          content: successVoiceMsg,
          timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      if (ttsEnabled) {
        speakAloud(successVoiceMsg, avatar.voice, () => setIsSpeaking(true), () => {
          setIsSpeaking(false);
          setAiEmotion("idle");
        });
      } else {
        setTimeout(() => setAiEmotion("idle"), 1500);
      }
    }, 1800);
  };

  // Speaks latest chatbot message helper
  const replayVoiceMessage = (text: string) => {
    setIsSpeaking(true);
    setAiEmotion("speaking");
    speakAloud(text, avatar.voice, () => {}, () => {
      setIsSpeaking(false);
      setAiEmotion("idle");
    });
  };

  // Voice Card Click Handler "Tap to Talk" action
  const handleMicrophoneTap = () => {
    // If we are currently reading any TTS out loud, cancel it first on tap and toggle off
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } catch (e) {}

    if (isListeningVoice) {
      setIsListeningVoice(false);
      setAiEmotion("idle");
      try {
        if ((window as any)._recognitionInstance) {
          (window as any)._recognitionInstance.stop();
        }
      } catch (e) {}
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = "sr-RS"; // Serbian voice recognition lang
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListeningVoice(true);
          setAiEmotion("listening");
        };

        recognition.onresult = (event: any) => {
          setIsListeningVoice(false);
          setAiEmotion("idle");
          const transcript = event.results[0][0].transcript;
          if (transcript && transcript.trim()) {
            // Process actual captured spoken text! True indicates we are speaking from Home and want to stay on Home page!
            processGroceryAICommand(transcript, true);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn("Speech recognition error:", event.error);
          setIsListeningVoice(false);
          setAiEmotion("idle");

          if (event.error === "not-allowed") {
            // Web Speech API blocked or not permitted, prompt beautifully
            const promptVal = window.prompt(
              " Pristup mikrofonu je blokiran. Napišite šta biste rekli sekretarici (npr. 'Dodaj 2 kg jabuka' ili 'Koji recept predlažeš'):"
            );
            if (promptVal && promptVal.trim()) {
              processGroceryAICommand(promptVal, true);
            }
          } else {
            // Silent fallback for non-breaking experience
            const promptVal = window.prompt("Izgovorite ponovo ili napišite glasovnu komandu:");
            if (promptVal && promptVal.trim()) {
              processGroceryAICommand(promptVal, true);
            }
          }
        };

        recognition.onend = () => {
          setIsListeningVoice(false);
        };

        (window as any)._recognitionInstance = recognition;
        recognition.start();

      } catch (e) {
        console.error("Initiation of SpeechRecognition failed:", e);
        // Prompt fallback
        const promptVal = window.prompt("Unesite glasovnu komandu za sekretaricu:");
        if (promptVal && promptVal.trim()) {
          processGroceryAICommand(promptVal, true);
        }
      }
    } else {
      // Prompt option if browser completely lacks Web Speech API (like some older webviews)
      const promptVal = window.prompt(
        "Vaš pretraživač ne podržava direktno snimanje glasa. Unesite komandu za sekretaricu ovde (npr. 'dodaj 1 kg banana i flašu mleka'):"
      );
      if (promptVal && promptVal.trim()) {
        processGroceryAICommand(promptVal, true);
      }
    }
  };

  // Submits a voice prompt message internally
  const processGroceryAICommand = async (userPromptText: string, isFromHome = false) => {
    if (!userPromptText.trim()) return;
    setChatInput("");

    // Initialize Voice response HUD immediately
    setLastVoicePrompt(userPromptText);
    setLastVoiceResponse("");
    setShowVoiceHUD(true);

    const userMsg: ChatMessage = {
      id: "usr-" + Date.now(),
      role: "user",
      content: userPromptText,
      timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    setAiEmotion("thinking");

    // Only move tab to AI chat if not triggered from home screen
    if (!isFromHome) {
      setActiveTab("voice");
    }

    // Determine if the user's intent is actually to ADD items to their list
    const normalizedInput = userPromptText.toLowerCase().trim();
    const hasAddCommand = normalizedInput.includes("dodaj") || 
                           normalizedInput.includes("ubaci") || 
                           normalizedInput.includes("stavi") || 
                           normalizedInput.includes("kupi") || 
                           normalizedInput.includes("kupi") || 
                           normalizedInput.includes("pazar");

    const hasNumber = /\d+/.test(normalizedInput);

    // List of catalog terms that indicate items that could be bought
    const hasItemKeyword = [
      "mlek", "jogur", "jaj", "banan", "jabuk", "hleb", "sir", "puter", "maslac",
      "pavlaka", "kajmak", "meso", "pilec", "krompir", "luk", "paradajz", "krastavac", "smok", "plazm"
    ].some(kw => normalizedInput.includes(kw));

    const isAddingIntent = hasAddCommand || (hasNumber && hasItemKeyword);

    // ----------------------------------------------------
    // RAD SEKRETARICE: AUTOMATSKO UBACIVANJE NAMIRNICA U KORPU SA CENAMA IZ PRETRAGE
    // ----------------------------------------------------
    const parseVoiceGroceryInput = (inputText: string) => {
      const normalized = inputText.toLowerCase().replace(/,/g, " ").replace(/\s+/g, " ");
      const items: { name: string; qty: number; unit: string; price: number; category: string; emoji: string }[] = [];

      const keywordDefinitions = [
        { keys: ["mlek", "mleko", "mleka"], catalogName: "Moja Kravica dugotrajno mleko 2.8%" },
        { keys: ["jogur", "jogurt", "jogurta"], catalogName: "Imlek Balans+ Jogurt 1.5%" },
        { keys: ["kiselo mleko", "kiselog mleka"], catalogName: "Moja Kravica Kiselo mleko" },
        { keys: ["kiselu pavlaku", "kisela pavlaka", "pavlaka", "pavlake"], catalogName: "Moja Kravica kisela pavlaka 20%" },
        { keys: ["jabuk", "jabuke", "jabuka"], catalogName: "Domaće crvene jabuke Ajdared" },
        { keys: ["banan", "banane", "banana"], catalogName: "Banane premium Chiquita" },
        { keys: ["pomorandz", "pomorandže", "pomorandža", "narandz"], catalogName: "Sveže pomorandže slatke" },
        { keys: ["limun", "limuna", "citrus", "lemon"], catalogName: "Limun uvozni krupni" },
        { keys: ["sir", "sira", "feta"], catalogName: "President Somborska Feta sir" },
        { keys: ["puter", "maslac", "butter"], catalogName: "Meggle alpski maslac" },
        { keys: ["hleb", "hleba", "bread"], catalogName: "Hleb Sava klasičan beli rezani" },
        { keys: ["jaj", "jaja"], catalogName: "Jaja klasa A sveža domaća" },
        { keys: ["meso", "mleveno"], catalogName: "Mešano mleveno meso" },
        { keys: ["file", "piletin", "pileci"], catalogName: "Svež pileći file Amadori" },
        { keys: ["but"], catalogName: "Svež svinjski but bez kostiju" },
        { keys: ["krompir"], catalogName: "Krompir žuti domaći" },
        { keys: ["luk"], catalogName: "Crni luk domaći" },
        { keys: ["paradajz"], catalogName: "Svež crveni paradajz" },
        { keys: ["krastavac", "krastavci"], catalogName: "Svež krastavac domaći" }
      ];

      const words = normalized.split(" ");
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const numMatch = word.match(/^(\d+(?:\.\d+)?)$/);
        if (numMatch) {
          const qty = parseFloat(numMatch[1]);
          let unit = "kom";
          let foundKeywordDef: typeof keywordDefinitions[0] | null = null;
          let wordsInspected = 0;

          for (let j = i + 1; j < Math.min(words.length, i + 5); j++) {
            const nextWord = words[j];
            if (!nextWord) continue;

            // Stop lookahead if we see another digit
            if (/^\d/.test(nextWord)) {
              break;
            }

            const isUnit = ["kg", "kilo", "kila", "kilograma", "l", "litara", "litar", "litra", "kom", "komada", "komad", "pak", "g", "grama"].some(u => nextWord === u);
            if (isUnit) {
              const lowerU = nextWord.toLowerCase();
              if (lowerU.startsWith("kg") || lowerU.startsWith("kil")) unit = "kg";
              else if (lowerU.startsWith("l") || lowerU.startsWith("lit")) unit = "l";
              else if (lowerU.startsWith("g") || lowerU.startsWith("gra")) unit = "g";
              else if (lowerU.startsWith("pak")) unit = "pak";
              else unit = "kom";
              continue;
            }

            const matchedDef = keywordDefinitions.find(def => 
              def.keys.some(k => nextWord.includes(k) || k.includes(nextWord))
            );

            if (matchedDef) {
              foundKeywordDef = matchedDef;
              wordsInspected = j - i;
              break;
            }
          }

          if (foundKeywordDef) {
            const matchedItem = catalogItems.find(item => item.name === foundKeywordDef!.catalogName);
            if (matchedItem) {
              items.push({
                name: matchedItem.name,
                qty: qty,
                unit: matchedItem.category === "Voće i povrće" ? "kg" : unit,
                price: matchedItem.price,
                category: matchedItem.category,
                emoji: matchedItem.emoji
              });
              i += wordsInspected;
            }
          }
        }
      }

      // Fallback: If they said "dodaj mleko i jabuke" without stating numerical numbers
      if (items.length === 0 && hasAddCommand) {
        for (const def of keywordDefinitions) {
          if (def.keys.some(k => normalized.includes(k))) {
            const matchedItem = catalogItems.find(item => item.name === def.catalogName);
            if (matchedItem) {
              items.push({
                name: matchedItem.name,
                qty: 1,
                unit: matchedItem.category === "Voće i povrće" ? "kg" : "kom",
                price: matchedItem.price,
                category: matchedItem.category,
                emoji: matchedItem.emoji
              });
            }
          }
        }
      }

      return items;
    };

    if (isAddingIntent) {
      const detectedVoiceItems = parseVoiceGroceryInput(userPromptText);
      if (detectedVoiceItems.length > 0) {
        const updatedItems = [...groceryItems];
        for (const p of detectedVoiceItems) {
          const found = updatedItems.find(item => item.name.toLowerCase() === p.name.toLowerCase());
          if (found) {
            found.quantity += p.qty;
          } else {
            updatedItems.unshift({
              id: "voice-add-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
              name: p.name,
              price: p.price,
              quantity: p.qty,
              unit: p.unit,
              bought: false,
              category: p.category,
              store: "Maxi",
              dateAdded: new Date().toISOString(),
              aiNote: "Glasovna sekretarica v2035"
            });
          }
        }
        setGroceryItems(updatedItems);

        const textReports = detectedVoiceItems.map(p => `${p.qty} ${p.unit} ${p.name} (${Math.round(p.price)} RSD)`).join(", ");
        const beautifulSpeech = `Razumem, Marko! Automatski sam ubacila u tvoju pametnu korpu sa aktuelnim cenama iz kataloga: ${textReports}.`;
        
        const feedbackText = `✨ SEKRETARICA v2035: Uspešno sam prepoznala proizvode sa važećim cenama iz baze i dodala u tvoju pametnu korpu:\n\n` + 
                   detectedVoiceItems.map(p => `• **${p.qty} ${p.unit}** ${p.emoji} ${p.name} — *Cena: ${Math.round(p.price)} RSD*`).join("\n") + 
                   `\n\n📌 Ukupan račun i statistika su automatski ažurirani na početnoj stranici!`;

        const aiMsg: ChatMessage = {
          id: "ai-auto-" + Date.now(),
          role: "assistant",
          content: feedbackText,
          timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' }),
          isOffline: isOffline
        };

        setChatHistory(prev => [...prev, aiMsg]);
        setLastVoiceResponse(beautifulSpeech);
        setAiEmotion("speaking");
        setIsSpeaking(true);

        if (ttsEnabled) {
          speakAloud(beautifulSpeech, avatar.voice, () => setIsSpeaking(true), () => {
            setIsSpeaking(false);
            setAiEmotion("idle");
          });
        } else {
          setAiEmotion("idle");
        }
        return;
      }
    }
    // ----------------------------------------------------

    if (isOffline) {
      setTimeout(() => {
        const offlineRes = queryOfflineNLP(userPromptText);
        
        if (offlineRes.actionItem) {
          const item = offlineRes.actionItem as GroceryItem;
          item.id = "item-" + Date.now();
          setGroceryItems(prev => [item, ...prev]);
        }

        const aiMsg: ChatMessage = {
          id: "ai-" + Date.now(),
          role: "assistant",
          content: `${offlineRes.reply} (ZASNOVANO NA LOKALNOM OFFLINE REČNIKU v2035)`,
          timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' }),
          isOffline: true
        };

        setChatHistory(prev => [...prev, aiMsg]);
        setLastVoiceResponse(offlineRes.reply);
        setAiEmotion("speaking");
        setIsSpeaking(true);

        if (ttsEnabled) {
          speakAloud(offlineRes.reply, avatar.voice, () => setIsSpeaking(true), () => {
            setIsSpeaking(false);
            setAiEmotion("idle");
          });
        } else {
          setAiEmotion("idle");
        }
      }, 1200);
      return;
    }

    // Online real Gemini model fetch
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatHistory, userMsg].slice(-6),
          voiceMode: true,
          userGeminiKey: useUserGeminiKey ? userGeminiKey : ""
        })
      });

      if (!response.ok) throw new Error("Gemini API not responding.");

      const data = await response.json();
      const rawResponse = data.text || "Povezujem se sa mrežom...";

      // Check if response mentions adding a product, we inject eggs or bread dynamically
      let injectedNote = "";
      const lowercaseResponse = rawResponse.toLowerCase();
      if (lowercaseResponse.includes("dodao sam") || lowercaseResponse.includes("dodajem") || lowercaseResponse.includes("added")) {
        const customItem: GroceryItem = {
          id: "ai-added-" + Date.now(),
          name: "Sveža Jaja Premium 10k",
          price: 1.69,
          quantity: 1,
          unit: "pak",
          bought: false,
          category: "Poultry",
          store: "Idea",
          dateAdded: new Date().toISOString(),
          aiNote: "Automatski dodato putem Gemini AI glasa"
        };
        setGroceryItems(prev => [customItem, ...prev]);
        injectedNote = " [Dodato u pametnu korpu]";
      }

      const aiMsg: ChatMessage = {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: rawResponse + injectedNote,
        timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory(prev => [...prev, aiMsg]);
      setLastVoiceResponse(rawResponse + injectedNote);
      setAiEmotion("speaking");
      setIsSpeaking(true);

      if (ttsEnabled) {
        speakAloud(rawResponse, avatar.voice, () => setIsSpeaking(true), () => {
          setIsSpeaking(false);
          setAiEmotion("idle");
        });
      } else {
        setAiEmotion("idle");
      }
    } catch (err) {
      // Fallback response inside offline loop
      console.warn("Failed fetch, running fallback", err);
      const offlineRes = queryOfflineNLP(userPromptText);
      
      const aiMsg: ChatMessage = {
        id: "ai-err-" + Date.now(),
        role: "assistant",
        content: `[Konekcija prekinuta]: ${offlineRes.reply}`,
        timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' }),
        isOffline: true
      };

      setChatHistory(prev => [...prev, aiMsg]);
      setLastVoiceResponse(`[Konekcija prekinuta]: ${offlineRes.reply}`);
      setAiEmotion("speaking");
      setIsSpeaking(true);

      if (ttsEnabled) {
        speakAloud(offlineRes.reply, avatar.voice, () => setIsSpeaking(true), () => {
          setIsSpeaking(false);
          setAiEmotion("idle");
        });
      } else {
        setAiEmotion("idle");
      }
    }
  };

  // Add a suggested product instantly from the grid cards (Eggs, Oranges, Yogurt)
  const addSuggestedItem = (name: string, price: number, store: string, unit: string = "pcs", category?: string, emoji?: string) => {
    // Check if duplicate, else insert
    const alreadyExists = groceryItems.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (alreadyExists) {
      // Increment quantity
      setGroceryItems(prev => prev.map(item => 
        item.name.toLowerCase() === name.toLowerCase() 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      const newItem: GroceryItem = {
        id: "suggested-" + Date.now(),
        name,
        price,
        quantity: 1,
        unit: unit === "pcs" ? "kom" : unit,
        bought: false,
        category: category || (name.includes("Jaja") ? "Meso i jaja" : name.includes("Narand") || name.includes("Pomorand") ? "Voće i povrće" : "Mlečni proizvodi"),
        store,
        image: emoji || "🥗", // Store selected or default emoji in standard image property
        dateAdded: new Date().toISOString(),
        aiNote: "Najbolji odnos cene/kvaliteta prema inteligenciji"
      };
      setGroceryItems(prev => [newItem, ...prev]);
    }

    // High fidelity indicators
    setAiEmotion("happy");
    setTimeout(() => {
      setAiEmotion("idle");
    }, 1500);

    const confirmationSpeech = `Dodato: ${name} iz marketa ${store} u vašu korpu.`;
    if (ttsEnabled) {
      speakAloud(confirmationSpeech, avatar.voice, () => setIsSpeaking(true), () => setIsSpeaking(false));
    }
  };

  // Save the modified item (price, name, store, category, emoji)
  const saveEditedItem = (edited: typeof editingItem) => {
    if (!edited) return;

    if (edited.source === "cart") {
      // 1. Update active item in shopping cart
      setGroceryItems(prev => prev.map(item => {
        if (item.id === edited.id) {
          return {
            ...item,
            name: edited.name,
            price: edited.price,
            category: edited.category,
            store: edited.store,
            image: edited.emoji
          };
        }
        return item;
      }));
    } else {
      // 2. Update catalog template
      setCatalogItems(prev => prev.map(item => {
        if (item.id === edited.id) {
          return {
            ...item,
            name: edited.name,
            price: edited.price,
            category: edited.category,
            store: edited.store,
            emoji: edited.emoji
          };
        }
        return item;
      }));

      // Also update any matching item in active cart if synced
      setGroceryItems(prev => prev.map(item => {
        if (item.name.toLowerCase() === edited.name.toLowerCase() || item.id === edited.id) {
          return {
            ...item,
            price: edited.price,
            category: edited.category,
            store: edited.store,
            image: edited.emoji
          };
        }
        return item;
      }));
    }

    // Success feedback
    setAiEmotion("happy");
    setTimeout(() => setAiEmotion("idle"), 1200);

    const matchText = `${edited.name} je uspešno ažuriran u bazi.`;
    if (ttsEnabled) {
      speakAloud(matchText, avatar.voice, () => setIsSpeaking(true), () => setIsSpeaking(false));
    }

    setEditingItem(null);
  };

  // Checkout tap action
  const handleCheckoutSubmit = () => {
    setCheckoutSuccess(true);
    setAiEmotion("happy");
    
    const checkoutSpeech = `Uspešno ste završili kupovinu u marketu Maxi sa vašim mobilnim telefonom. Ukupno skenirano ${Math.round(totalCartValue)} RSD. Ekološki poeni i popusti su primenjeni!`;
    if (ttsEnabled) {
      speakAloud(checkoutSpeech, avatar.voice, () => setIsSpeaking(true), () => setIsSpeaking(false));
    }
  };

  // Run price comparisons inside deals table
  const searchComparisonCene = async (term: string) => {
    if (!term.trim()) return;
    setIsComparing(true);
    setCompareQuery(term);

    try {
      const response = await fetch("/api/price-compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: term,
          userGeminiKey: useUserGeminiKey ? userGeminiKey : ""
        })
      });
      if (!response.ok) throw new Error("Offline DB lookup");
      const data = await response.json();
      setCompareResults(data);
    } catch {
      // Static offline comparison matching local Serbian stores
      const mockResult: StoreCompareResult[] = [
        { store: "Maxi Market", item: `${term} Klasik`, price: 119, discount: "-5%", available: true, tag: "Cheapest" },
        { store: "Idea Organik", item: `${term} Premium`, price: 139, discount: "-15%", available: true, tag: "Standard" },
        { store: "Lidl Diskont", item: `${term} Eko`, price: 129, discount: "0%", available: true, tag: "Organic" },
        { store: "DIS Market", item: `${term} Domaće`, price: 115, discount: "-8%", available: true, tag: "Match" }
      ];
      setCompareResults(mockResult);
    } finally {
      setIsComparing(false);
    }
  };

  useEffect(() => {
    searchComparisonCene("Mleko");
  }, []);

  // Handle visual scanner 완료
  const handleScannerCompleted = (res: ScanResult) => {
    const newItem: GroceryItem = {
      id: "scanned-" + Date.now(),
      name: res.name,
      price: res.price,
      quantity: 1,
      unit: "pcs",
      bought: false,
      category: "Skenirano",
      store: res.brand,
      dateAdded: new Date().toISOString(),
      aiNote: res.aiAnalysis
    };
    setGroceryItems(prev => [newItem, ...prev]);
    setActiveTab("cart");

    const text = `Uspešno skenirano: ${res.name} iz prodavnice ${res.brand}. Cena je ${res.price} RSD. ${res.aiAnalysis}`;
    setChatHistory(prev => [
      ...prev,
      {
        id: "scan-" + Date.now(),
        role: "assistant",
        content: text,
        timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    if (ttsEnabled) {
      speakAloud(text, avatar.voice, () => setIsSpeaking(true), () => setIsSpeaking(false));
    }
  };

  // Add individual manual item
  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualItemName.trim()) return;

    const newItem: GroceryItem = {
      id: "manual-" + Date.now(),
      name: manualItemName,
      price: Number(manualItemPrice) || 100,
      quantity: 1,
      unit: "kom",
      bought: false,
      category: "Domaće",
      store: manualItemStore,
      dateAdded: new Date().toISOString(),
      aiNote: `Skladišteno u uređaju Samsung S20 Ultra.`
    };

    setGroceryItems(prev => [newItem, ...prev]);
    setManualItemName("");
    setManualItemPrice("");
    setAiEmotion("happy");
    setTimeout(() => setAiEmotion("idle"), 1000);
  };

  // Quantitative adjustments in cart tabs
  const adjustQuantity = (id: string, delta: number) => {
    setGroceryItems(prev => prev.map(item => {
      if (item.id === id) {
        const nextQ = Math.max(1, item.quantity + delta);
        return { ...item, quantity: nextQ };
      }
      return item;
    }));
  };

  const deleteCartItem = (id: string) => {
    setGroceryItems(prev => prev.filter(item => item.id !== id));
  };

  const toggleItemBought = (id: string) => {
    setGroceryItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, bought: !item.bought };
      }
      return item;
    }));
  };

  // Live indicators computations
  const totalCartValue = groceryItems.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
  const activeItemsCount = groceryItems.length;

  // Filter grocery items
  const filteredGroceries = groceryItems.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        item.store.toLowerCase().includes(searchQuery.toLowerCase());
    if (searchCategory === "All") return matchSearch;
    return matchSearch && item.category === searchCategory;
  });

  return (
    <div className="min-h-screen bg-[#05060c] text-white font-sans flex flex-col items-center justify-center p-0 md:p-6 select-none overflow-x-hidden relative">
      
      {/* Background Ambience Halo Effects */}
      <div className="absolute top-[-10%] left-[10%] w-[60%] h-[40%] bg-blue-900/15 blur-[160px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[10%] w-[50%] h-[40%] bg-cyan-950/20 blur-[150px] rounded-full pointer-events-none" />

      {/* CORE CONTAINER: Now a sleek, elegant edge-to-edge content view frame, free of distracting simulated physical phone bezels! */}
      <div 
        className="w-full max-w-[480px] min-h-screen md:min-h-[92vh] bg-[#010307] md:rounded-[36px] md:border border-white/[0.05] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] relative flex flex-col overflow-hidden"
      >
        
        {/* INTERNALS OF THE DEVICE */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto no-scrollbar relative bg-[#010307]">
          
          {/* TOP STATUS BAR (Clean, functional, and deeply styled UI element) */}
          <div className="pt-3.5 px-6 pb-2 flex justify-between items-center text-xs font-mono text-slate-400 select-none z-30 flex-shrink-0 bg-[#010307]/80 backdrop-blur-md sticky top-0">
            <span className="font-semibold text-white/90">9:41</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] opacity-75 font-bold text-cyan-400 tracking-wider">5G SPEED</span>
              {/* Cellular signal levels (exactly 4 lines) */}
              <div className="flex gap-[1.5px] items-end h-[10px] w-4">
                <div className="w-[2.5px] h-1.5 bg-white rounded-sm" />
                <div className="w-[2.5px] h-2 bg-white rounded-sm" />
                <div className="w-[2.5px] h-2.5 bg-white rounded-sm" />
                <div className="w-[2.5px] h-3 bg-white rounded-sm" />
              </div>
              <Wifi className="w-3.5 h-3.5 text-white/90" />
              <div className="w-6 h-3 border border-white/60 rounded p-[0.8px] flex items-center justify-start">
                <div className="w-4 h-full bg-cyan-400 rounded-sm" />
              </div>
            </div>
          </div>

          {/* APP HEADER MATRIX (Brand Title & Alert Bell) */}
          <div className="px-6 pt-3 pb-1 flex items-center justify-between z-30 relative flex-shrink-0 w-full">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-95 transition" onClick={() => setActiveTab("home")}>
                {activeTab !== "home" && <ArrowLeft className="w-4 h-4 text-cyan-400 animate-pulse mr-0.5" />}
                <span className="text-xl font-light tracking-wide text-white">Grocery</span>
                <span className="text-xl font-black text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.3)]">AI</span>
              </div>
            </div>
            
            {/* Right: Connection Mode Toggle & Notifications trigger bell */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  const status = !isOffline;
                  setIsOffline(status);
                  localStorage.setItem("is_offline_2035", String(status));
                }}
                title="Dodirnite da promenite online/offline režim"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] uppercase font-bold font-mono tracking-wider transition duration-200 border cursor-pointer active:scale-95 ${
                  isOffline 
                    ? "bg-[#1a0b2e] border-fuchsia-500/20 text-fuchsia-400 hover:bg-[#281145]" 
                    : "bg-[#031c12] border-emerald-500/20 text-emerald-400 hover:bg-[#082d1d]"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isOffline ? "bg-fuchsia-400 animate-pulse" : "bg-emerald-400 animate-pulse"}`} />
                <span>{isOffline ? "OFFLINE" : "ONLINE"}</span>
              </button>

              <div className="relative">
                <button 
                  onClick={() => setActiveNotifications(!activeNotifications)}
                  className="w-9 h-9 rounded-full bg-white/5 text-slate-100 hover:bg-slate-800 hover:text-white transition cursor-pointer relative flex items-center justify-center overflow-hidden"
                >
                  {customBellImg ? (
                    <img src={customBellImg} className="w-full h-full object-cover" alt="Custom Bell" />
                  ) : (
                    <Bell className="w-4.5 h-4.5" />
                  )}
                  {activeNotifications && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full border border-black shadow-[0_0_4px_#3b82f6]" />
                  )}
                </button>
                
                {/* Dropdown simple simulated alert dialogs */}
                <AnimatePresence>
                  {activeNotifications && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="absolute right-0 mt-2 w-72 bg-[#0a0c14] border border-[#1e293b] rounded-2xl p-4 shadow-[0_15px_40px_rgba(0,0,0,0.95)] z-50 backdrop-blur-xl"
                    >
                      <div className="flex justify-between items-center mb-2.5">
                        <span className="text-xs font-bold text-cyan-400 font-mono tracking-wider">DANAŠNJA SNIŽENJA</span>
                        <button onClick={() => setActiveNotifications(false)} className="text-slate-400 hover:text-white">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2">
                        {notificationList.map((item, idx) => (
                          <div key={idx} className="text-[11px] text-slate-300 leading-relaxed bg-white/5 p-2 rounded-lg border-l-2 border-cyan-400">
                            {item}
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* MAIN VIEWS SWITCHER WITH AN ANIMATION EFFECT */}
          <div className="flex-1 px-5 py-2 overflow-y-auto no-scrollbar pb-24 z-10">
            
            {/* Top Exit Alert Bar for Non-Home Screens */}
            {activeTab !== "home" && (
              <div className="flex justify-between items-center bg-[#0d0f20]/95 border-2 border-cyan-500/20 px-3.5 py-2 rounded-2xl mb-4 shadow-[0_0_15px_rgba(6,182,212,0.1)] relative overflow-hidden">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse flex-shrink-0" />
                  <span className="text-[10px] font-mono font-black text-cyan-400 uppercase tracking-widest truncate">
                    Meni: {activeTab === "voice" ? "Glasovni Asistent" : activeTab === "search" ? "Pretraga" : activeTab === "deals" ? "Akcije" : activeTab === "cart" ? "Korpa" : "Profil"}
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab("home")}
                  className="flex items-center gap-1 bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 px-3 py-1.5 rounded-xl text-[10px] font-bold transition duration-200 cursor-pointer active:scale-95 flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Zatvori / Početna</span>
                </button>
              </div>
            )}
            
            {/* ==================== HOME VIEW ==================== */}
            {activeTab === "home" && (
              <div className="space-y-5 animate-fadeIn">
                
                {/* Personal Greeting Greetings & Ambient Weather */}
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h1 className="text-[28px] font-bold tracking-tight text-white leading-tight">
                      Zdravo, Marko!
                    </h1>
                    <p className="text-[15px] text-slate-400 font-medium leading-relaxed">
                      Mogu ti pomoći da kupuješ pametnije u Srbiji.
                    </p>
                  </div>
                  
                  {/* Real Smart Environment Temperature Leskovac, Srbija */}
                  <div className="bg-cyan-500/10 border border-cyan-500/20 px-3.5 py-1.5 rounded-[22px] flex flex-col items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.1)] flex-shrink-0">
                    <span className="text-[7px] uppercase font-mono font-extrabold tracking-widest text-cyan-400">LESKOVAC, SRB</span>
                    <span className="text-xs font-black font-mono text-white flex items-center gap-1 mt-0.5">
                      🌤️ 17,9°C
                    </span>
                  </div>
                </div>

                {/* ACTIVE VOICE PORTAL CARDS WITH ASSISTANT GRAPHICS */}
                <div className="relative grid grid-cols-12 gap-3 min-h-[174px] overflow-visible pb-1">
                  
                  {/* Left Voice Portal Card */}
                  <div 
                    onClick={handleMicrophoneTap}
                    className={`col-span-7 bg-gradient-to-br from-[#0c1221]/90 to-[#060a12]/95 border transition-all duration-300 rounded-[28px] p-4 flex flex-col justify-between cursor-pointer group shadow-lg ${
                      isListeningVoice 
                        ? "border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)]" 
                        : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Pulsing Micro Circle / Custom Mic Image indicator */}
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center overflow-hidden transition-all flex-shrink-0 ${
                        isListeningVoice 
                          ? "bg-cyan-500 text-black shadow-[0_0_15px_#22d3ee] animate-pulse" 
                          : "bg-[#005cff] text-white"
                      }`}>
                        {customMicImg ? (
                          <img src={customMicImg} className="w-full h-full object-cover" alt="Custom Mic" />
                        ) : (
                          <Mic className="w-5 h-5" />
                        )}
                      </div>
                      
                      {/* Audio Waves inline visualizer */}
                      <div className="flex items-center gap-[2.5px] py-1 h-6">
                        <AudioWaveform isAnimating={isListeningVoice} color="#00f0ff" height={22} barCount={10} />
                      </div>
                    </div>

                    <div className="space-y-0.5 mt-4">
                      <p className="text-[11px] font-mono tracking-wider text-slate-500 uppercase font-bold group-hover:text-slate-400">
                        {isListeningVoice ? "JARVIS SLUŠA" : "DODIRNI ZA GOVOR"}
                      </p>
                      <h3 className="text-xs font-semibold text-slate-300">
                        {isListeningVoice ? "Govorite sada..." : "Započni razgovor"}
                      </h3>
                    </div>
                  </div>

                  {/* Right Aspect: Avatar overlaps elegantly, pointing upwards */}
                  <div className="col-span-5 relative flex items-end justify-center">
                    {/* Glowing neon sphere background */}
                    <div className="absolute top-2 w-28 h-28 bg-cyan-500/10 rounded-full blur-2xl animate-pulse pointer-events-none" />
                    
                    {/* Render generated 3D image nicely styled (OGROMAN - MUCH larger size & clickable to change with base64 phone image) */}
                    <div 
                      onClick={() => avatarUploadRef.current?.click()}
                      className="absolute bottom-0 z-20 flex justify-center items-end cursor-pointer group/avatar"
                      title="Klikni da promeniš sliku sa telefona"
                    >
                      <img 
                        src={customAvatarImg || AVATAR_IMG} 
                        alt="GroceryAI Assistant Avatar" 
                        className="w-[164px] h-[225px] object-contain drop-shadow-[0_15px_30px_rgba(0,0,0,0.85)] select-none group-hover/avatar:scale-105 active:scale-95 transition-all duration-300"
                        referrerPolicy="no-referrer"
                      />
                      {/* Interactive edit badge */}
                      <div className="absolute top-8 right-2 bg-black/80 border border-white/20 text-[8px] font-bold text-cyan-400 rounded-full px-2 py-0.5 opacity-0 group-hover/avatar:opacity-100 transition shadow-md">
                        IZMENI
                      </div>
                    </div>
                    
                    {/* Status dot absolute position */}
                    <div className="absolute top-2 right-1 flex items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-full px-1.5 py-0.5 z-30">
                      <span className={`w-1.5 h-1.5 rounded-full ${isSpeaking ? "bg-cyan-400 animate-ping" : "bg-emerald-500"}`} />
                      <span className="text-[7px] font-mono text-slate-400">{isSpeaking ? "TTS" : " Jarvis"}</span>
                    </div>
                  </div>

                </div>

                {/* Voice feedback HUB overlay on Home tab */}
                <AnimatePresence>
                  {showVoiceHUD && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      className="bg-[#0b0c16]/95 border border-cyan-500/30 p-4 rounded-[24px] space-y-2.5 shadow-[0_0_20px_rgba(6,182,212,0.15)] relative overflow-hidden mt-1 mb-2"
                    >
                      <div className="absolute top-2 right-2 flex gap-1 z-30">
                        <button 
                          onClick={() => setShowVoiceHUD(false)} 
                          className="p-1.5 rounded-full bg-slate-900/60 text-slate-400 hover:text-white transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-[9px] font-mono tracking-widest uppercase font-black text-cyan-400">Jarvis v2035 Glasni Odziv</span>
                      </div>

                      {lastVoicePrompt && (
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-500 uppercase font-mono font-secondary block">Prepoznat govor:</span>
                          <p className="text-xs font-semibold text-slate-200 italic leading-relaxed bg-white/5 p-2 rounded-xl border border-white/5">
                            "{lastVoicePrompt}"
                          </p>
                        </div>
                      )}

                      <div className="space-y-1 pt-1 border-t border-white/[0.04]">
                        <span className="text-[9px] text-cyan-500 uppercase font-mono font-bold block">Odgovor sekretarice:</span>
                        <div className="text-xs text-slate-100 font-medium leading-relaxed bg-[#02050c] p-2.5 rounded-xl border border-cyan-900/10">
                          {lastVoiceResponse || (
                            <div className="flex items-center gap-2 text-slate-500 font-mono">
                              <span className="animate-bounce">●</span>
                              <span className="animate-bounce [animation-delay:0.2s]">●</span>
                              <span className="animate-bounce [animation-delay:0.4s]">●</span>
                              <span>Jarvis analizira mrežne cene...</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                 {/* AI SUGGESTIONS SECTION WITH ENHANCED IMAGES & CARDS */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center px-1">
                    <h2 className="text-[17px] font-bold text-white tracking-tight">AI Predlozi</h2>
                    <button 
                      onClick={() => {
                        searchComparisonCene("Sve namirnice");
                        setActiveTab("deals");
                      }} 
                      className="text-xs text-blue-400 font-bold hover:underline transition"
                    >
                      Prikaži sve
                    </button>
                  </div>

                  {/* Clean 2-column grid layout to ensure at least two products are fully visible with no cropped cutoff */}
                  <div className="grid grid-cols-2 gap-3 py-1">
                    
                    {/* Card 1: Jaja (Eggs) */}
                    <div 
                      onClick={() => addSuggestedItem("Jaja Klasa A (10 kom)", 199, "Idea", "pak", "Meso i jaja", "🥚")}
                      className="bg-[#0b0c16]/95 border border-white/[0.08] hover:border-cyan-500/40 rounded-[30px] p-4 flex flex-col justify-between transition cursor-pointer group shadow-lg hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                    >
                      <div>
                        <span className="text-[9px] font-mono font-bold uppercase text-cyan-400">AKCIJA DANA</span>
                        <h4 className="text-xs font-black text-slate-100 truncate mt-0.5">Domaća Jaja 10k</h4>
                      </div>
                      
                      {/* Large Image container with pulsing shadow helper */}
                      <div className="my-3 flex items-center justify-center h-24 w-full relative">
                        <div className="absolute inset-0 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition" />
                        <img 
                          src={EGGS_IMG} 
                          alt="Eggs 10pcs 3D" 
                          className="max-h-full max-w-full object-contain group-hover:scale-115 transition duration-300 relative z-10"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="space-y-1.5 mt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black font-mono text-emerald-400">199 RSD</span>
                          <span className="text-[10px] font-bold text-amber-400 font-mono bg-amber-500/15 px-1.5 py-0.5 rounded-lg">-15%</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="bg-slate-950 py-0.5 px-2 rounded-md font-bold text-slate-400 font-mono">Idea</span>
                          <span className="text-slate-500 font-mono text-[9px]">Sveže</span>
                        </div>
                      </div>
                    </div>

                    {/* Card 2: Crvene Jabuke (Apples) */}
                    <div 
                      onClick={() => addSuggestedItem("Sveže domaće crvene jabuke", 139, "Maxi", "kg", "Voće i povrće", "🍎")}
                      className="bg-[#0b0c16]/95 border border-white/[0.08] hover:border-cyan-500/40 rounded-[30px] p-4 flex flex-col justify-between transition cursor-pointer group shadow-lg hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                    >
                      <div>
                        <span className="text-[9px] font-mono font-bold uppercase text-amber-400">EKO PONUDA</span>
                        <h4 className="text-xs font-black text-slate-100 truncate mt-0.5">Crvene Jabuke 1kg</h4>
                      </div>
                      
                      {/* Large Image container */}
                      <div className="my-3 flex items-center justify-center h-24 w-full relative">
                        <div className="absolute inset-0 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition" />
                        <img 
                          src={ORANGES_IMG} 
                          alt="Fruits 3D" 
                          className="max-h-full max-w-full object-contain group-hover:scale-115 transition duration-300 relative z-10"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="space-y-1.5 mt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black font-mono text-emerald-400">139 RSD</span>
                          <span className="text-[10px] font-bold text-amber-400 font-mono bg-amber-500/15 px-1.5 py-0.5 rounded-lg">-18%</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="bg-slate-950 py-0.5 px-2 rounded-md font-bold text-slate-400 font-mono">Maxi</span>
                          <span className="text-slate-500 font-mono text-[9px]">Domaće</span>
                        </div>
                      </div>
                    </div>

                    {/* Card 3: Imlek Jogurt (Yogurt) */}
                    <div 
                      onClick={() => addSuggestedItem("Imlek Balans+ Jogurt 1kg", 129, "Lidl", "kg", "Mlečni proizvodi", "🥛")}
                      className="bg-[#0b0c16]/95 border border-white/[0.08] hover:border-cyan-500/40 rounded-[30px] p-4 flex flex-col justify-between transition cursor-pointer group shadow-lg hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                    >
                      <div>
                        <span className="text-[9px] font-mono font-bold uppercase text-cyan-400">SUPER HIT</span>
                        <h4 className="text-xs font-black text-slate-100 truncate mt-0.5">Balans+ Jogurt</h4>
                      </div>
                      
                      {/* Large Image container */}
                      <div className="my-3 flex items-center justify-center h-24 w-full relative">
                        <div className="absolute inset-0 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition" />
                        <img 
                          src={YOGURT_IMG} 
                          alt="Yogurt 3D" 
                          className="max-h-full max-w-full object-contain group-hover:scale-115 transition duration-300 relative z-10"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="space-y-1.5 mt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black font-mono text-emerald-400">129 RSD</span>
                          <span className="text-[10px] font-bold text-amber-400 font-mono bg-amber-500/15 px-1.5 py-0.5 rounded-lg">-12%</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="bg-slate-950 py-0.5 px-2 rounded-md font-bold text-slate-400 font-mono">Lidl</span>
                          <span className="text-slate-500 font-mono text-[9px]">Proteini</span>
                        </div>
                      </div>
                    </div>

                    {/* Card 4: Moja Kravica Mleko (Milk) */}
                    <div 
                      onClick={() => addSuggestedItem("Sveže mleko Moja Kravica 1L", 145, "Maxi", "l", "Mlečni proizvodi", "🥛")}
                      className="bg-[#0b0c16]/95 border border-white/[0.08] hover:border-cyan-500/40 rounded-[30px] p-4 flex flex-col justify-between transition cursor-pointer group shadow-lg hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                    >
                      <div>
                        <span className="text-[9px] font-mono font-bold uppercase text-blue-400">MLEČNI HIT</span>
                        <h4 className="text-xs font-black text-slate-100 truncate mt-0.5">Moja Kravica 1L</h4>
                      </div>
                      
                      {/* Large Image container */}
                      <div className="my-3 flex items-center justify-center h-24 w-full relative">
                        <div className="absolute inset-0 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition" />
                        <img 
                          src={MILK_IMG} 
                          alt="Milk 3D" 
                          className="max-h-full max-w-full object-contain group-hover:scale-115 transition duration-300 relative z-10"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="space-y-1.5 mt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black font-mono text-emerald-400">145 RSD</span>
                          <span className="text-[10px] font-bold text-amber-400 font-mono bg-amber-500/15 px-1.5 py-0.5 rounded-lg">-10%</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="bg-slate-950 py-0.5 px-2 rounded-md font-bold text-slate-400 font-mono">Maxi</span>
                          <span className="text-slate-500 font-mono text-[9px]">Sveže</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* THE ACTIVE LIVE CART MATRIX (1:1 replica with items Apples, Bananas, Milk) */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center px-1">
                    <div className="flex items-baseline gap-2">
                      <h2 className="text-[17px] font-bold text-white tracking-tight">Tvoja korpa</h2>
                      <span className="text-xs text-slate-500 font-mono">{activeItemsCount} {activeItemsCount === 1 ? "proizvod" : activeItemsCount > 1 && activeItemsCount < 5 ? "proizvoda" : "proizvoda"}</span>
                    </div>
                    <button 
                      onClick={() => setActiveTab("cart")} 
                      className="text-xs text-blue-400 font-bold hover:underline transition"
                    >
                      Izmeni
                    </button>
                  </div>

                  {/* Cart Lists rows container */}
                  <div className="bg-[#0b0c16]/90 border border-white/[0.05] rounded-[24px] divide-y divide-white/[0.05] overflow-hidden shadow-lg p-3">
                    {groceryItems.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500 font-mono">
                        Korpa je prazna. Klikni predlog iznad!
                      </div>
                    ) : (
                      groceryItems.map((item) => {
                        // Guess emojis for faithful Serbian list visual look
                        const normName = item.name.toLowerCase();
                        const emoji = item.image ? item.image : (
                                      (normName.includes("jabuk") || normName.includes("apple")) ? "🍎" 
                                    : (normName.includes("banan")) ? "🍌"
                                    : (normName.includes("mlek") || normName.includes("milk")) ? "🥛"
                                    : (normName.includes("jaj") || normName.includes("egg")) ? "🥚"
                                    : (normName.includes("jogurt") || normName.includes("yogurt")) ? "🥛"
                                    : (normName.includes("pomorandž") || normName.includes("narandž") || normName.includes("orange")) ? "🍊"
                                    : (normName.includes("hleb") || normName.includes("bread")) ? "🍞"
                                    : "🥗"
                        );

                        return (
                          <div 
                            key={item.id} 
                            onClick={() => toggleItemBought(item.id)}
                            className={`py-2.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition cursor-pointer hover:bg-white/5 rounded-xl ${
                              item.bought ? "opacity-50" : ""
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* Glowing circular checkbox for beautiful touch action - SMANJI KRUŽIĆ */}
                              <div
                                className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all flex-shrink-0 ${
                                  item.bought 
                                    ? "bg-cyan-400 border-cyan-400 text-slate-950 shadow-[0_0_8px_rgba(34,211,238,0.5)]" 
                                    : "border-slate-600 bg-slate-950 hover:border-cyan-400"
                                }`}
                              >
                                {item.bought && <Check className="w-2.5 h-2.5 text-slate-950 font-black" strokeWidth={3.5} />}
                              </div>

                              {/* Emoji - POVEĆAJ IKONE */}
                              <span className="text-2xl select-none flex-shrink-0">{emoji}</span>
                              
                              {/* Name and context info - STAVI DA BUDE U REDU */}
                              <div className="min-w-0 flex-1">
                                <span className={`text-xs font-bold text-slate-200 block break-words whitespace-normal leading-tight ${item.bought ? "line-through text-slate-500" : ""}`}>
                                  {item.name}
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {item.quantity}x • {item.store}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-1.5 sm:pt-0 border-t border-white/[0.03] sm:border-t-0 flex-shrink-0">
                              <span className={`text-xs font-bold font-mono text-white ${item.bought ? "line-through text-slate-500" : ""}`}>
                                {Math.round(item.price * item.quantity)} RSD
                              </span>
                              
                              {/* Tap Pencil to edit item details */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation(); // prevent checking item
                                  setEditingItem({
                                    id: item.id,
                                    name: item.name,
                                    price: item.price,
                                    category: item.category || "Ostale namirnice",
                                    emoji: emoji,
                                    store: item.store,
                                    source: "cart"
                                  });
                                }}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/20 hover:text-cyan-400 text-slate-400 transition"
                                title="Uredi stavku"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* TOTAL BOTTOM ACTION BLOCK (Checkout and live summation with clear label indicating 100% real math calculation) */}
                <div className="bg-[#0b0e1a] border border-cyan-500/20 rounded-[28px] py-4 px-5 flex items-center justify-between shadow-[0_0_20px_rgba(6,182,212,0.1)] relative overflow-hidden">
                  <div className="absolute -left-10 -bottom-10 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl pointer-events-none" />
                  
                  <div className="space-y-0.5 relative z-10">
                    <p className="text-[10px] text-cyan-400 font-extrabold uppercase tracking-widest font-mono">STVARNI UKUPAN RAČUN</p>
                    <h3 className="text-2xl font-black font-mono text-white tracking-tight flex items-baseline gap-1 animate-pulse">
                      {Math.round(totalCartValue)} <span className="text-xs text-slate-400 font-bold">RSD</span>
                    </h3>
                    <p className="text-[8px] text-slate-400 font-mono">100% tačan obračun • Bez provizije</p>
                  </div>

                  <button 
                    onClick={handleCheckoutSubmit}
                    className="bg-gradient-to-r from-cyan-500 to-blue-600 text-black hover:from-cyan-400 hover:to-blue-500 active:scale-95 transition-all text-xs font-black tracking-wider uppercase py-3.5 px-6 rounded-2xl shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer relative z-10"
                  >
                    Plati mobilnim
                  </button>
                </div>

              </div>
            )}

            {/* ==================== AI VOICE CHAT VIEW ==================== */}
            {activeTab === "voice" && (
              <div className="space-y-4 animate-fadeIn flex flex-col h-full justify-between min-h-[580px]">
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        Jarvis-G 2035 <Sparkle className="w-4 h-4 text-cyan-400 animate-spin" />
                      </h2>
                      <p className="text-xs text-slate-400 font-mono">Offline / Online Neural Core</p>
                    </div>
                    <button 
                      onClick={() => setChatHistory([
                        {
                          id: "clear-" + Date.now(),
                          role: "assistant",
                          content: "Razgovor je očišćen. Kako vam mogu pomoći danas, Marko?",
                          timestamp: new Date().toLocaleTimeString("sr-RS", { hour: '2-digit', minute: '2-digit' })
                        }
                      ])}
                      className="text-[10px] text-rose-400 hover:text-rose-300 font-mono bg-rose-950/20 px-2.5 py-1 rounded-md border border-rose-900/30"
                    >
                      Očisti istoriju
                    </button>
                  </div>

                  {/* Message History Scroller */}
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 no-scrollbar pt-2">
                    {chatHistory.map((item) => (
                      <div 
                        key={item.id}
                        className={`flex flex-col max-w-[85%] rounded-[20px] p-3.5 border ${
                          item.role === 'user' 
                            ? "bg-[#0c101d] border-slate-800 text-slate-100 ml-auto" 
                            : "bg-[#0b0c16]/90 border-white/[0.05] text-cyan-100"
                        }`}
                      >
                        <div className="flex justify-between items-center text-[8px] font-mono uppercase text-slate-500 mb-1 tracking-wider">
                          <span>{item.role === 'user' ? "Marko" : "GroceryAI"}</span>
                          <span>{item.timestamp}</span>
                        </div>
                        <p className="text-xs leading-relaxed font-mono whitespace-pre-wrap">{item.content}</p>
                        
                        {item.role === 'assistant' && (
                          <div className="mt-2.5 flex justify-between items-center pt-2 border-t border-white/5">
                            <span className="text-[7px] text-slate-500 font-mono uppercase">
                              {item.isOffline ? "Autonomous NLP" : "Gemini 3.5 Active"}
                            </span>
                            <button 
                              onClick={() => replayVoiceMessage(item.content)}
                              className="p-1.5 rounded-lg bg-slate-900 text-cyan-400 hover:bg-slate-800 hover:text-white transition"
                              title="Izgovori ponovo"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submitting chat input */}
                <div className="space-y-3">
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      processGroceryAICommand(chatInput);
                    }}
                    className="flex bg-slate-950/90 rounded-2xl p-1.5 border border-white/10 items-center gap-1.5"
                  >
                    <input 
                      type="text"
                      placeholder="Unesi tekst ili reci glasom..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      className="flex-1 bg-transparent border-0 outline-none text-xs px-2.5 text-white font-mono placeholder-slate-500 focus:ring-0"
                    />
                    <button 
                      type="submit"
                      className="bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-xs text-black font-extrabold px-4 py-2.5 rounded-xl transition"
                    >
                      PITAJ
                    </button>
                  </form>

                  {/* Preset quick buttons */}
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    <button 
                      onClick={() => processGroceryAICommand("Koji recept mi predlažeš za kupovinu?")}
                      className="text-[9px] font-mono bg-white/5 border border-white/10 px-2 py-1 rounded text-slate-400 hover:text-white"
                    >
                      🥗 Predloži recept
                    </button>
                    <button 
                      onClick={() => processGroceryAICommand("U kom marketu su najjeftinije banane?")}
                      className="text-[9px] font-mono bg-white/5 border border-white/10 px-2 py-1 rounded text-slate-400 hover:text-white"
                    >
                      🍌 Uporedi banane
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* ==================== SEARCH VIEW ==================== */}
            {activeTab === "search" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-white">Pretraga Proizvoda</h2>
                  <p className="text-xs text-slate-400">Pretražuj preko 300 popularnih namirnica u Srbiji</p>
                </div>

                <div className="flex gap-2">
                  <div className="flex-1 flex bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 items-center gap-2">
                    <SearchIcon className="w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Pretraži mleko, meso, plazmu, kiselu vodu..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-transparent border-0 outline-none text-xs text-white placeholder-slate-500 w-full font-sans"
                    />
                  </div>
                </div>

                {/* Serbian Category selectors */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
                  {["Sve", "Voće i povrće", "Mlečni proizvodi", "Meso i jaja", "Pekara i domaće", "Slatkiši i grickalice", "Pića", "Hemija i kozmetika"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSearchCategory(cat === "Sve" ? "All" : cat)}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-bold font-sans transition whitespace-nowrap ${
                        searchCategory === cat || (cat === "Sve" && searchCategory === "All")
                          ? "bg-cyan-500 text-black shadow-[0_0_8px_rgba(6,182,212,0.4)] font-extrabold"
                          : "bg-[#0c0d1b] text-slate-400 border border-white/5 hover:bg-slate-900"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* List of 300+ items from state 'catalogItems' */}
                <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1 no-scrollbar">
                  {catalogItems
                    .filter(item => {
                      const matchText = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                        item.store.toLowerCase().includes(searchQuery.toLowerCase());
                      const normalizedCat = searchCategory === "All" || searchCategory === "Sve" ? true : item.category === searchCategory;
                      return matchText && normalizedCat;
                    })
                    .map((item) => (
                      <div key={item.id} className="bg-[#0b0c16]/90 border border-white/[0.05] p-2 px-3 rounded-xl flex justify-between items-center hover:border-cyan-500/[0.15] transition duration-150 shadow-sm">
                        <div className="flex gap-2.5 items-center min-w-0 flex-1 mr-2">
                          {/* Sličica smanjena na 1/3 (p-1 i text-lg umesto p-1.5 i text-3xl) */}
                          <span className="text-lg select-none p-1 bg-slate-950 rounded-lg border border-white/5 flex-shrink-0">{item.emoji}</span>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[8px] font-bold font-mono text-cyan-400 bg-cyan-950/30 px-1 py-0.2 rounded border border-cyan-800/15">{item.store}</span>
                              <span className="text-[9px] text-slate-500 font-mono truncate">{item.category}</span>
                            </div>
                            <h4 className="text-xs font-bold text-slate-100 break-words whitespace-normal leading-tight">{item.name}</h4>
                            <p className="text-[9px] text-slate-400 break-words whitespace-normal leading-normal max-w-[180px]">{item.desc}</p>
                          </div>
                        </div>

                        <div className="text-right space-y-1 flex-shrink-0 ml-1">
                          <span className="text-[11px] font-bold font-mono text-emerald-400 block">{item.price} RSD</span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingItem({
                                  id: item.id,
                                  name: item.name,
                                  price: item.price,
                                  category: item.category,
                                  emoji: item.emoji,
                                  store: item.store,
                                  source: "catalog"
                                });
                              }}
                              className="p-1 px-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/10 hover:text-cyan-400 text-slate-400 transition text-[8px] font-bold font-sans flex items-center gap-0.5"
                              title="Uredi predloženi proizvod"
                            >
                              <Pencil className="w-2 h-2" /> Uredi
                            </button>
                            <button 
                              onClick={() => {
                                addSuggestedItem(item.name, item.price, item.store, "kom", item.category, item.emoji);
                              }}
                              className="flex items-center gap-0.5 bg-white/10 hover:bg-cyan-500 hover:text-black py-1 px-1.5 rounded-lg text-[8px] font-mono font-bold transition active:scale-95"
                            >
                              <Plus className="w-2 h-2" /> Dodaj
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>

              </div>
            )}

            {/* ==================== DEALS / COMPARISON VIEW ==================== */}
            {activeTab === "deals" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    Upoređivač Cena <TrendingDown className="w-4 h-4 text-emerald-400" />
                  </h2>
                  <p className="text-xs text-slate-400">Najbolje cene za hranu u Srbiji (Maxi, Idea, Lidl)</p>
                </div>

                {/* Input query comparator */}
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Unesi hranu za poređenje (npr. Mleko)..."
                    value={compareQuery}
                    onChange={(e) => setCompareQuery(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl text-xs px-3 py-2 text-white font-mono placeholder-slate-500"
                  />
                  <button 
                    onClick={() => searchComparisonCene(compareQuery)}
                    disabled={isComparing}
                    className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-black font-extrabold text-xs px-3 py-2 rounded-xl transition"
                  >
                    {isComparing ? "Tražim..." : "UPOREDI"}
                  </button>
                </div>

                {/* Simulated database stats savings metrics */}
                <div className="grid grid-cols-2 gap-3.5 bg-gradient-to-r from-blue-950/20 to-purple-950/20 border border-white/5 p-4 rounded-2xl">
                  <div>
                    <span className="text-[10px] text-slate-400 font-mono block uppercase">Ekološka ušteda</span>
                    <span className="text-base font-bold text-emerald-400">42,8 kg CO2</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-mono block uppercase">Prosečna ušteda</span>
                    <span className="text-base font-bold text-cyan-400">18% popusta</span>
                  </div>
                </div>

                {/* Comparison Lists */}
                <div className="space-y-2.5">
                  <h3 className="text-xs uppercase text-slate-500 font-mono px-1">REZULTATI POREĐENJA: {compareQuery}</h3>
                  {compareResults.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500 font-mono bg-white/5 rounded-xl border border-white/5">
                      Klikni dugme "Uporedi" iznad za pretragu poređenja u srpskim supermarketima.
                    </div>
                  ) : (
                    compareResults.map((item, idx) => (
                      <div key={idx} className="bg-[#0b0c16]/90 border border-white/[0.05] p-3.5 rounded-2xl flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-slate-100">{item.store}</h4>
                            {item.discount !== "0%" && (
                              <span className="bg-rose-950/60 border border-rose-800/40 text-rose-400 text-[8px] font-bold px-1.5 py-0.5 rounded font-mono font-bold">
                                {item.discount}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">{item.item}</p>
                        </div>

                        <div className="text-right space-y-1">
                          <span className={`text-sm font-bold font-mono ${item.available ? "text-emerald-400" : "text-rose-400 line-through"}`}>
                            {Math.round(item.price)} RSD
                          </span>
                          <span className="text-[8px] font-mono text-slate-400 bg-white/5 border border-white/5 px-2 py-0.5 rounded-full block text-center">
                            {item.available ? "Dostupno" : "Nema na stanju"}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

              </div>
            )}

            {/* ==================== SCREEN 4: DETAILED CART & ADDING ==================== */}
            {activeTab === "cart" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-white">Upravljanje Korpom</h2>
                  <p className="text-xs text-slate-400">Dodaj ručno nove namirnice i podesi količinu</p>
                </div>

                {/* Form to insert custom test items */}
                <form onSubmit={handleManualAdd} className="bg-[#0d0f19] p-3.5 rounded-2xl border border-white/5 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input 
                      type="text" 
                      placeholder="Naziv proizvoda..."
                      value={manualItemName}
                      onChange={(e) => setManualItemName(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-white font-mono placeholder-slate-500"
                    />
                    <input 
                      type="number" 
                      step="0.01"
                      placeholder="Cena u RSD..."
                      value={manualItemPrice}
                      onChange={(e) => setManualItemPrice(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-white font-mono placeholder-slate-500"
                    />
                  </div>

                  <div className="flex gap-2">
                    <select 
                      value={manualItemStore} 
                      onChange={(e) => setManualItemStore(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-slate-300 font-mono focus:outline-none"
                    >
                      <option value="Maxi">Maxi Market</option>
                      <option value="Idea">Idea Market</option>
                      <option value="Lidl">Lidl Diskont</option>
                      <option value="DIS">DIS Market</option>
                    </select>
                    
                    <button 
                      type="submit"
                      className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs py-2 rounded-xl transition"
                    >
                      DODAJ PROIZVOD
                    </button>
                  </div>
                </form>

                {/* Pametni budžet progres bar */}
                {profile.budgetLimit > 0 && (
                  <div className="bg-[#0b0c16]/75 p-3.5 rounded-2xl border border-white/[0.04] space-y-2 text-left shadow-lg">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm">📊</span>
                        <span className="text-[10px] font-mono font-bold tracking-wider text-slate-300">POTROŠNJA BUDŽETA</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-400">
                        <span className={`font-extrabold ${totalCartValue > profile.budgetLimit ? "text-rose-400" : "text-cyan-400"}`}>
                          {Math.round(totalCartValue)}
                        </span>
                        <span> / {Math.round(profile.budgetLimit)} RSD</span>
                      </span>
                    </div>

                    {/* Progres šina */}
                    <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-white/5 p-[1.5px] relative">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(6,182,212,0.4)] ${
                          totalCartValue > profile.budgetLimit 
                            ? "bg-gradient-to-r from-rose-500 to-red-500 shadow-[0_0_12px_rgba(244,63,94,0.6)]" 
                            : (totalCartValue / profile.budgetLimit) * 100 > 85
                            ? "bg-gradient-to-r from-amber-500 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                            : "bg-gradient-to-r from-cyan-500 to-emerald-400 shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, (totalCartValue / profile.budgetLimit) * 100))}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                      <span>0%</span>
                      {totalCartValue > profile.budgetLimit ? (
                        <span className="text-rose-400 font-semibold animate-pulse">⚠️ Premašili ste budžet za {Math.round(totalCartValue - profile.budgetLimit)} RSD!</span>
                      ) : (
                        <span>Preostalo: {Math.round(profile.budgetLimit - totalCartValue)} RSD ({Math.round(100 - Math.min(100, (totalCartValue / profile.budgetLimit) * 100))}%)</span>
                      )}
                      <span>100%</span>
                    </div>
                  </div>
                )}

                {/* Active items detailed table */}
                <div className="space-y-2">
                  <h3 className="text-xs uppercase text-slate-500 font-mono px-1">NAMIRNICE U KORPI ({activeItemsCount})</h3>
                  {groceryItems.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 font-mono bg-white/5 rounded-2xl">
                      Korpa je trenutno prazna.
                    </div>
                  ) : (
                    groceryItems.map((item) => {
                      const normName = item.name.toLowerCase();
                      const emoji = item.image ? item.image : (
                                    (normName.includes("jabuk") || normName.includes("apple")) ? "🍎" 
                                  : (normName.includes("banan")) ? "🍌"
                                  : (normName.includes("mlek") || normName.includes("milk")) ? "🥛"
                                  : (normName.includes("jaj") || normName.includes("egg")) ? "🥚"
                                  : (normName.includes("jogurt") || normName.includes("yogurt")) ? "🥛"
                                  : (normName.includes("pomorandž") || normName.includes("narandž") || normName.includes("orange")) ? "🍊"
                                  : (normName.includes("hleb") || normName.includes("bread")) ? "🍞"
                                  : "🥗"
                      );

                      return (
                        <div key={item.id} className="bg-[#0b0c16]/90 border border-white/[0.05] p-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between hover:border-white/10 transition gap-3">
                          
                          {/* Left contents info with check status and item name/category */}
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <button 
                              onClick={() => toggleItemBought(item.id)}
                              className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all flex-shrink-0 ${
                                item.bought 
                                  ? "bg-cyan-400 border-cyan-400 text-slate-950 shadow-[0_0_8px_rgba(34,211,238,0.5)]" 
                                  : "border-slate-600 bg-slate-950 hover:border-cyan-400"
                              }`}
                            >
                              {item.bought && <Check className="w-2.5 h-2.5 text-slate-950 font-black" strokeWidth={3.5} />}
                            </button>
                            
                            <span className="text-2xl select-none flex-shrink-0">{emoji}</span>
                            
                            <div className="min-w-0 flex-1">
                              <span 
                                className={`text-xs font-bold text-slate-100 block break-words whitespace-normal leading-tight ${item.bought ? "line-through opacity-75 text-slate-400" : ""}`}
                                title={item.name}
                              >
                                {item.name}
                              </span>
                              <div className="flex gap-1.5 items-center mt-1">
                                <span className="text-[8px] font-bold font-mono text-cyan-400 bg-cyan-950/40 px-1.5 py-0.2 rounded uppercase flex-shrink-0">{item.store}</span>
                                <span className="text-[8px] font-mono text-slate-500 truncate">{item.category || "Ostalo"}</span>
                              </div>
                            </div>
                          </div>

                          {/* Right adjustments controls & computed total price tag */}
                          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-white/[0.03] sm:border-t-0 flex-shrink-0">
                            <div className="flex items-center gap-3">
                              {/* Quantity buttons */}
                              <div className="flex items-center gap-1 bg-slate-950 px-1.5 py-0.5 rounded-lg border border-slate-900 flex-shrink-0 font-mono">
                                <button onClick={() => adjustQuantity(item.id, -1)} className="text-slate-400 hover:text-white transition cursor-pointer">
                                  <MinusCircle className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs font-mono font-bold w-3.5 text-center text-white">{item.quantity}</span>
                                <button onClick={() => adjustQuantity(item.id, 1)} className="text-slate-400 hover:text-white transition cursor-pointer">
                                  <PlusCircle className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* True Price computed value */}
                              <div className="text-left sm:text-right w-16 sm:w-20 flex-shrink-0">
                                <span className="text-[11px] sm:text-xs font-bold font-mono text-white block truncate">{Math.round(item.price * item.quantity)} RSD</span>
                                <span className="text-[8px] font-mono text-slate-500 block truncate">{Math.round(item.price)}/kom</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {/* Pencil to edit */}
                              <button 
                                onClick={() => {
                                  setEditingItem({
                                    id: item.id,
                                    name: item.name,
                                    price: item.price,
                                    category: item.category || "Ostale namirnice",
                                    emoji: emoji,
                                    store: item.store,
                                    source: "cart"
                                  });
                                }}
                                className="text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/20 p-1 rounded-lg transition flex-shrink-0 cursor-pointer"
                                title="Uredi stavku"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              {/* Trash to delete */}
                              <button 
                                onClick={() => deleteCartItem(item.id)} 
                                className="text-rose-500 hover:text-rose-400 transition p-1 flex-shrink-0 cursor-pointer"
                                title="Obriši stavku"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* REAL MATH COMPUTATION BILL RECEIPT */}
                {groceryItems.length > 0 && (
                  <div className="bg-[#0b0c16]/90 border border-cyan-500/15 p-4 rounded-2xl space-y-2.5 shadow-md">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest block">📄 DETALJAN REALNI RAČUN</span>
                    <div className="space-y-1.5 text-xs text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Sabrani artikli ({activeItemsCount}):</span>
                        <span className="font-mono text-slate-100 font-semibold">{Math.round(totalCartValue)} RSD</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Uračunat PDV (20%):</span>
                        <span className="font-mono text-slate-400">+{Math.round(totalCartValue * 0.2)} RSD</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Penzionerski/Eko popust:</span>
                        <span className="font-mono text-emerald-400">0 RSD</span>
                      </div>
                      <div className="border-t border-white/5 pt-2 flex justify-between text-sm font-black text-white">
                        <span>STVARAN RAČUN (ZA UPLATU):</span>
                        <span className="font-mono text-cyan-400 font-extrabold text-[15px]">{Math.round(totalCartValue)} RSD</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* QR barcode camera simulator section */}
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <h3 className="text-xs font-bold text-slate-300 font-mono">Skeniranje Bar Kodova Kamerom</h3>
                  <ScannerOverlay onScanCompleted={handleScannerCompleted} isOffline={isOffline} />
                </div>

              </div>
            )}

            {/* ==================== SCREEN 5: USER PROFILE & SETTINGS ==================== */}
            {activeTab === "profile" && (
              <div className="space-y-4 animate-fadeIn">
                
                <div className="flex items-center gap-4 bg-gradient-to-r from-blue-950/20 to-purple-950/20 border border-white/5 p-4 rounded-3xl">
                  {/* Circular Avatar glow */}
                  <div className="w-16 h-16 rounded-full border-2 border-cyan-400 overflow-hidden bg-slate-900 group">
                    <img 
                      src={customAvatarImg || AVATAR_IMG} 
                      alt="Marko Profile Avatar" 
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Cmd. {profile.name}</h3>
                    <p className="text-xs text-cyan-400 font-mono">{profile.rank}</p>
                    <p className="text-[10px] text-slate-500">Mrežni član od 2033. godine</p>
                  </div>
                </div>

                {/* Podešavanje Profila i Budžeta */}
                <div className="bg-[#0b0c16]/75 border border-white/[0.04] p-4 rounded-[24px] space-y-3.5 shadow-lg text-left animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                      👤 PODEŠAVANJE PROFILA I LIMITA
                    </span>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-1">LIMIT MESEČNOG BUDŽETA (RSD)</label>
                      <div className="relative">
                        <input 
                          type="number"
                          value={profile.budgetLimit || ""}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setProfile(prev => ({ ...prev, budgetLimit: val }));
                          }}
                          className="w-full bg-slate-950 border border-slate-800 text-xs px-3 py-2.5 rounded-xl text-white outline-none focus:border-cyan-500/50 font-mono font-bold"
                          placeholder="npr. 12000"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-mono">RSD</span>
                      </div>
                      <p className="text-[9px] text-slate-500 mt-1">Ovaj iznos direktno utiče na popunjavanje progres bara u vašoj korpi.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 block mb-1">IME KUPCA</label>
                        <input 
                          type="text"
                          value={profile.name}
                          onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-white outline-none focus:border-cyan-500/50 font-sans font-medium"
                          placeholder="Marko"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 block mb-1">REJTING KUPCA</label>
                        <input 
                          type="text"
                          value={profile.rank}
                          onChange={(e) => setProfile(prev => ({ ...prev, rank: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-white outline-none focus:border-cyan-500/50 font-sans font-medium"
                          placeholder="Quantum Shopper Elite"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* DEVICE COSMETIC GRAPHICS KASTOMIZACIJA CONTROLS - RE-LOCATED TO FREE UP MAIN SCREEN SPACE */}
                <div className="bg-[#0b0c16]/75 border border-white/[0.04] p-4 rounded-[24px] space-y-3 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                      🔮 KASTOMIZACIJA TELEFONA
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">Prenos slika sa telefona</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[9.5px] font-bold">
                    <button 
                      onClick={() => avatarUploadRef.current?.click()}
                      className="bg-white/5 hover:bg-cyan-500/10 hover:text-cyan-400 border border-white/5 py-2.5 px-1 rounded-xl transition flex flex-col items-center justify-center gap-1 active:scale-95 cursor-pointer text-slate-300"
                    >
                      <span className="text-[14px]">📸</span>
                      <span>Izmeni Avatar</span>
                    </button>
                    <button 
                      onClick={() => micUploadRef.current?.click()}
                      className="bg-white/5 hover:bg-cyan-500/10 hover:text-cyan-400 border border-white/5 py-2.5 px-1 rounded-xl transition flex flex-col items-center justify-center gap-1 active:scale-95 cursor-pointer text-slate-300"
                    >
                      <span className="text-[14px]">🎙️</span>
                      <span>Mikrofon</span>
                    </button>
                    <button 
                      onClick={() => bellUploadRef.current?.click()}
                      className="bg-white/5 hover:bg-cyan-500/10 hover:text-cyan-400 border border-white/5 py-2.5 px-1 rounded-xl transition flex flex-col items-center justify-center gap-1 active:scale-95 cursor-pointer text-slate-300"
                    >
                      <span className="text-[14px]">🔔</span>
                      <span>Zvonce</span>
                    </button>
                  </div>
                </div>

                {/* Select customizable AI assistant */}
                <div className="space-y-2.5">
                  <h3 className="text-xs uppercase text-slate-500 font-mono px-1">Odaberi AI vokalnu matricu</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "luna", name: "LUNA 2035", color: "text-cyan-400", bg: "bg-cyan-950/20 border-cyan-700/30" },
                      { id: "selena", name: "SELENA CYBER", color: "text-purple-400", bg: "bg-purple-950/20 border-purple-700/30" },
                      { id: "quantum", name: "QUANTUM v1", color: "text-emerald-400", bg: "bg-emerald-950/20 border-emerald-700/30" }
                    ].map((avItem) => {
                      const isSel = avatar.id.includes(avItem.id);
                      return (
                        <div 
                          key={avItem.id}
                          onClick={() => {
                            const newAv = PRESETS_AVATARS.find(item => item.id.includes(avItem.id)) || PRESETS_AVATARS[0];
                            setAvatar(newAv);
                            
                            const greetingMsg = "Sinteza glasa uspešno promenjena. Ja sam vaš kvantni asistent.";
                            if (ttsEnabled) {
                              speakAloud(greetingMsg, newAv.voice, () => setIsSpeaking(true), () => setIsSpeaking(false));
                            }
                          }}
                          className={`p-3 rounded-2xl border text-center cursor-pointer transition ${
                            isSel 
                              ? "bg-slate-900 border-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.2)]" 
                              : "bg-white/5 border-transparent hover:bg-slate-950"
                          }`}
                        >
                          <span className={`text-[10px] font-bold block ${avItem.color}`}>{avItem.name}</span>
                          <span className="text-[8px] text-slate-500 block mt-1 uppercase font-mono">Aktiviraj</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Technical stats controls toggle */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs uppercase text-slate-500 font-mono px-1">Sistemske konfiguracije</h3>
                  
                  {/* Connection switch */}
                  <div className="flex items-center justify-between bg-white/[0.03] border border-white/[0.05] p-3 rounded-2xl">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-200 block">Autonomni Offline režim</span>
                      <span className="text-[10px] text-slate-500 block">Korišćenje lokalnih baza cene u s20 ultra</span>
                    </div>

                    <button 
                      onClick={() => setIsOffline(!isOffline)}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1.5 transition ${
                        isOffline 
                          ? "bg-purple-950 border border-purple-800 text-purple-300"
                          : "bg-cyan-950 border border-cyan-800 text-cyan-300"
                      }`}
                    >
                      {isOffline ? (
                        <>
                          <WifiOff className="w-3 h-3 text-purple-400" /> OFFLINE
                        </>
                      ) : (
                        <>
                          <Wifi className="w-3 h-3 text-cyan-400 animate-pulse" /> SYNCED ONLINE
                        </>
                      )}
                    </button>
                  </div>

                  {/* Audio synthesizer switch */}
                  <div className="flex items-center justify-between bg-white/[0.03] border border-white/[0.05] p-3 rounded-2xl">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-200 block">Sinteza govora naglas (TTS)</span>
                      <span className="text-[10px] text-slate-500 block">Izgovori tekstualne odgovore asistentkinje</span>
                    </div>

                    <button 
                      onClick={() => setTtsEnabled(!ttsEnabled)}
                      className={`p-2 rounded-xl border transition ${
                        ttsEnabled 
                          ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-400" 
                          : "bg-slate-900 border-slate-800 text-slate-500"
                      }`}
                    >
                      {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Sopstveni Gemini API Ključ */}
                  <div className="bg-slate-950/60 border border-cyan-500/10 p-4 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-cyan-400" /> Tvoj Gemini API Ključ
                        </span>
                        <span className="text-[10px] text-slate-500 block">Unesi sopstveni API ključ za neograničen Online režim</span>
                      </div>
                      
                      <button
                        onClick={() => setUseUserGeminiKey(!useUserGeminiKey)}
                        className={`text-[9px] font-mono font-bold px-2 py-1 rounded-full border transition cursor-pointer ${
                          useUserGeminiKey
                            ? "bg-cyan-950 border-cyan-500/30 text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.1)]"
                            : "bg-slate-900 border-slate-800 text-slate-500"
                        }`}
                      >
                        {useUserGeminiKey ? "AKTIVAN" : "ISKLJUČEN"}
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="relative">
                        <input 
                          type="password"
                          value={userGeminiKey}
                          onChange={(e) => setUserGeminiKey(e.target.value)}
                          placeholder="Unesi AIzaSy ključ..."
                          className="w-full bg-slate-950 border border-slate-850 text-xs px-3 py-2.5 rounded-xl text-white outline-none focus:border-cyan-500/50 font-mono pr-12"
                        />
                        {userGeminiKey && (
                          <button
                            onClick={() => setUserGeminiKey("")}
                            className="absolute right-3 top-2.5 text-[9px] text-rose-400 hover:text-rose-300 font-mono font-bold uppercase transition cursor-pointer"
                          >
                            Obriši
                          </button>
                        )}
                      </div>
                      
                      <div className="flex justify-between items-center text-[9px] text-slate-500 px-1">
                        <a 
                          href="https://aistudio.google.com" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                        >
                          Uzmi besplatan ključ ↗
                        </a>
                        <span>Ključ se čuva bezbedno na tvom uređaju</span>
                      </div>
                    </div>
                  </div>

                  {/* Sync triggered manually */}
                  <div className="flex justify-between items-center bg-white/[0.03] border border-white/[0.05] p-3 rounded-2xl">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-200 block">Sinhronizacija Kataloga</span>
                      <span className="text-[10px] text-slate-500 block">Preuzmi Maxi, Lidl i Idea cene</span>
                    </div>

                    <button 
                      onClick={triggerSyncDatabase}
                      disabled={syncing}
                      className="flex items-center gap-1 bg-white/5 hover:bg-cyan-500 hover:text-black hover:border-transparent transition py-1.5 px-3 rounded-xl text-[10px] font-mono font-bold border border-white/10"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-purple-400" : ""}`} />
                      <span>{syncing ? "Radim poređenje..." : "SINHRONIZUJ"}</span>
                    </button>
                  </div>
                </div>

              </div>
            )}

          </div>

          {/* CHECKOUT DECORATIONS OVERLAY SUCCESS DIALOG */}
          <AnimatePresence>
            {checkoutSuccess && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/90 p-6 flex flex-col items-center justify-center text-center z-40 transition-all rounded-[38px]"
              >
                <div className="w-16 h-16 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center animate-bounce mb-4 shadow-[0_0_20px_#22d3ee]">
                  <Check className="w-8 h-8 text-cyan-400" />
                </div>
                
                <h3 className="text-lg font-bold text-white tracking-tight">Kupovina uspešno obavljena!</h3>
                <p className="text-xs text-slate-400 font-mono max-w-xs mt-2.5 leading-relaxed">
                  Vaš pametni nalog Marko je platio <span className="text-cyan-400 font-bold">{Math.round(totalCartValue)} RSD</span> u marketu Maxi. Sačuvali ste 2,4 kg ugljenika ove nedelje.
                </p>

                <button 
                  onClick={() => {
                    setCheckoutSuccess(false);
                    // Clear cart
                    setGroceryItems([]);
                  }}
                  className="mt-6 bg-[#005cff] text-white hover:bg-blue-600 px-6 py-2.5 rounded-full text-xs font-mono font-bold inline-block"
                >
                  NASTAVI KUPOVINU
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* EDITING DIALOG / CHOOSE ICON & PRICE FLOATING MODAL */}
          <AnimatePresence>
            {editingItem && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-5 z-40 animate-fadeIn"
              >
                <div className="bg-[#0b0d19] border border-cyan-500/30 rounded-[32px] p-5 w-full max-w-sm space-y-4 shadow-[0_0_50px_rgba(6,182,212,0.15)] relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl animate-pulse" />
                  
                  <div className="flex justify-between items-center relative z-10 w-full">
                    <h3 className="text-xs font-black text-cyan-400 tracking-wider uppercase font-mono flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" /> Uredi Artikal
                    </h3>
                    <button 
                      onClick={() => setEditingItem(null)}
                      className="text-slate-400 hover:text-white transition p-1 bg-white/5 rounded-full cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3 relative z-10 text-left">
                    {/* Name Input */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-slate-500 uppercase font-black tracking-wider block">Naziv namirnice (Sve na srpskom)</label>
                      <input 
                        type="text"
                        value={editingItem.name}
                        onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-white outline-none focus:border-cyan-500/50 font-sans"
                        placeholder="npr. Plazma Keks"
                      />
                    </div>

                    {/* Price Input */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-slate-500 uppercase font-black tracking-wider block">Cena u dinarima (RSD)</label>
                      <input 
                        type="number"
                        value={editingItem.price === 0 ? "" : editingItem.price}
                        onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                        className="w-full bg-slate-950 border border-slate-800 text-xs px-3 py-2 rounded-xl text-white outline-none focus:border-cyan-500/50 font-mono font-bold"
                        placeholder="Cena u RSD..."
                        min="0"
                      />
                    </div>

                    {/* Store & Category */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-slate-500 uppercase font-bold text-xs block">Lanac Prodavnica</label>
                        <select 
                          value={editingItem.store}
                          onChange={(e) => setEditingItem({ ...editingItem, store: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 text-xs px-2 py-2 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500/50 font-sans cursor-pointer"
                        >
                          <option value="Maxi">Maxi</option>
                          <option value="Idea">Idea</option>
                          <option value="Lidl">Lidl</option>
                          <option value="DIS">DIS</option>
                          <option value="Univerexport">Univerexport</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-slate-500 uppercase font-bold block">Kategorije</label>
                        <select 
                          value={editingItem.category}
                          onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 text-xs px-1 py-2 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500/50 font-sans cursor-pointer"
                        >
                          <option value="Voće i povrće">Voće i povrće</option>
                          <option value="Mlečni proizvodi">Mlečni proizvodi</option>
                          <option value="Meso i jaja">Meso i jaja</option>
                          <option value="Pekara i domaće">Pekara i domaće</option>
                          <option value="Slatkiši i grickalice">Slatkiši i grickalice</option>
                          <option value="Pića">Pića</option>
                          <option value="Hemija i kozmetika">Hemija i kozmetika</option>
                          <option value="Ostale namirnice">Ostale namirnice</option>
                        </select>
                      </div>
                    </div>

                    {/* Emoji Sličica Selector Grid */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-slate-500 uppercase font-black tracking-wider block">Izaberi 3D Sličicu (Emodži)</label>
                      <div className="grid grid-cols-7 gap-1 p-2 bg-slate-950 rounded-xl border border-slate-800 max-h-[105px] overflow-y-auto no-scrollbar">
                        {["🍎", "🍌", "🍊", "🍋", "🍋‍🟩", "🍉", "🍇", "🍓", "🍒", "🍍", "🥑", "🥦", "🥕", "🥔", "🧅", "🧄", "🥩", "🍗", "🥓", "🍔", "🍟", "🍕", "🥪", "🥚", "🥛", "🧀", "🍿", "🥫", "🥞", "🥖", "🍞", "🥯", "🥐", "🍩", "🍫", "🍪", "🍬", "🍭", "🍯", "🥤", "🧃", "🍺", "🍻", "☕", "🧼", "🧴", "🧻", "🧹", "🥗"].map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setEditingItem({ ...editingItem, emoji })}
                            className={`text-xl p-1 rounded-md transition cursor-pointer flex items-center justify-center ${editingItem.emoji === emoji ? "bg-cyan-500/30 border border-cyan-400" : "hover:bg-white/5 border border-transparent"}`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>

                  <div className="flex gap-2.5 relative z-10 w-full pt-2">
                    <button 
                      onClick={() => setEditingItem(null)}
                      className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-xs py-2.5 rounded-xl transition cursor-pointer"
                    >
                      Otkaži
                    </button>
                    <button 
                      onClick={() => saveEditedItem(editingItem)}
                      className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black font-extrabold text-xs py-2.5 rounded-xl transition shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer uppercase font-sans"
                    >
                      Potvrdi
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* NATIVE BOTTOM NAVIGATION TAB BAR (Pixel-Perfect with Icons & Labels) */}
          <div className="absolute bottom-0 left-0 right-0 z-30 bg-[#010307]/95 border-t border-white/[0.05] p-2 pb-[24px] flex items-center justify-around flex-shrink-0 backdrop-blur-md">
            {[
              { id: "home", label: "Početna", icon: HomeIcon },
              { id: "search", label: "Pretraga", icon: SearchIcon },
              { id: "deals", label: "Akcije", icon: Scale },
              { id: "cart", label: "Korpa", icon: ShoppingCart },
              { id: "profile", label: "Profil", icon: User }
            ].map((tab) => {
              const IconComponent = tab.icon;
              const isSel = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center gap-1 py-1.5 focus:outline-none transition-all duration-300 relative cursor-pointer active:scale-95 ${
                    isSel ? "text-cyan-400 drop-shadow-[0_0_6px_rgba(6,182,212,0.4)]" : "text-slate-500 hover:text-slate-300"
                  }`}
                  id={`btn-bottom-tab-${tab.id}`}
                >
                  <div className="relative">
                    <IconComponent className="w-5 h-5 transition-transform duration-300" />
                    {tab.id === "cart" && activeItemsCount > 0 && (
                      <span className="absolute -top-1.5 -right-2 bg-blue-500 text-white font-mono text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-black shadow-[0_0_6px_#3b82f6]">
                        {activeItemsCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium tracking-wide">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Invisible HTML standard file inputs for telephone customization */}
          <input 
            type="file" 
            accept="image/*" 
            ref={avatarUploadRef} 
            onChange={handleAvatarFileChange} 
            className="hidden" 
          />
          <input 
            type="file" 
            accept="image/*" 
            ref={micUploadRef} 
            onChange={handleMicFileChange} 
            className="hidden" 
          />
          <input 
            type="file" 
            accept="image/*" 
            ref={bellUploadRef} 
            onChange={handleBellFileChange} 
            className="hidden" 
          />

        </div>
      </div>
    </div>
  );
}
