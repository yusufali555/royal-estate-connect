"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CalendarClock,
  Camera,
  CheckCircle2,
  ExternalLink,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { formatPrice } from "@/lib/format/currency";

let msgSeq = 0;
function nextMsgId(prefix: string): string {
  msgSeq += 1;
  return `${prefix}-${msgSeq}`;
}

interface MatchCard {
  id: string;
  public_listing_id: string;
  title: string;
  locality: string;
  city: string;
  asking_price: number;
  intent: "sale" | "rent";
}

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  matches?: MatchCard[];
  suggestedAction?: "capture_lead" | "list_property" | "join_broker" | null;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal?: boolean;
}
interface SpeechRecognitionEvent extends Event {
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionErrorEvent extends Event {
  error?: string;
}
interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous?: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

export function RexAiConcierge() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showMicHelp, setShowMicHelp] = useState(false);
  const [micPlatform, setMicPlatform] = useState<"ios" | "android" | "desktop">("desktop");
  const [lastQuery, setLastQuery] = useState("");
  const [lastBudgetLabel, setLastBudgetLabel] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptRef = useRef("");
  const submittedVoiceRef = useRef(false);

  // Lead / Visit capture state inside chat
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [leadTimeline, setLeadTimeline] = useState<
    "immediate" | "1_3_months" | "just_checking"
  >("immediate");
  const [savingLead, setSavingLead] = useState(false);
  const [leadSavedCode, setLeadSavedCode] = useState<string | null>(null);

  // Assisted property listing state inside chat (for non-tech owners & brokers)
  const [showAssistedListing, setShowAssistedListing] = useState(false);
  const [assistedListerType, setAssistedListerType] = useState<
    "owner" | "broker_referrer"
  >("owner");
  const [assistedIntent, setAssistedIntent] = useState<"sale" | "rent">("sale");
  const [assistedCategory, setAssistedCategory] = useState<
    "flat" | "house" | "shop" | "plot"
  >("flat");
  const [assistedLocality, setAssistedLocality] = useState("");
  const [assistedCity, setAssistedCity] = useState("Ahmedabad");
  const [assistedPrice, setAssistedPrice] = useState("");
  const [assistedDetails, setAssistedDetails] = useState("");
  const [assistedOwnerName, setAssistedOwnerName] = useState("");
  const [assistedOwnerMobile, setAssistedOwnerMobile] = useState("");
  const [assistedPhotos, setAssistedPhotos] = useState<File[]>([]);
  const [savingAssisted, setSavingAssisted] = useState(false);
  const [assistedError, setAssistedError] = useState<string | null>(null);

  const greeting =
    lang === "hi"
      ? "नमस्ते! मैं REX AI हूँ। बोलें या लिखें कि आपको किस इलाके और बजट में कौन-सी प्रॉपर्टी चाहिए।"
      : lang === "gu"
        ? "નમસ્તે! હું REX AI છું. બોલો અથવા લખો કે તમને કયા વિસ્તાર અને બજેટમાં કેવી પ્રોપર્ટી જોઈએ છે."
        : lang === "hinglish"
          ? "Hi! Main REX AI hoon. Boliye ya likhiye aapko kis area aur budget mein kaisi property chahiye."
          : "Hi! I am REX AI. Speak or type what property, locality, and budget you are looking for.";

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const displayedMessages: ChatMessage[] =
    messages.length > 0
      ? messages
      : [{ id: "welcome", role: "assistant", text: greeting }];

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const handleVoices = () => {
      synth.getVoices();
    };
    synth.addEventListener?.("voiceschanged", handleVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", handleVoices);
      synth.cancel();
    };
  }, []);

  function stopSpeaking() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setSpeakingId(null);
  }

  function speakWithBrowserSynth(msg: ChatMessage) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeakingId((cur) => (cur === msg.id ? null : cur));
      return;
    }

    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;
    if (synth.paused) {
      synth.resume();
    }

    const utterance = new SpeechSynthesisUtterance(msg.text);
    const targetLang =
      lang === "hi"
        ? "hi-IN"
        : lang === "gu"
          ? "gu-IN"
          : lang === "hinglish"
            ? "hi-IN"
            : "en-IN";
    utterance.lang = targetLang;
    utterance.rate = 0.92;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voices = synth.getVoices();
    const baseLang = targetLang.split("-")[0].toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ||
      (lang === "hinglish"
        ? voices.find((v) => v.lang.toLowerCase() === "en-in") ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en"))
        : undefined) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
      voices.find((v) => v.default) ||
      voices[0];

    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang;
    }

    utterance.onend = () => {
      utteranceRef.current = null;
      setSpeakingId((cur) => (cur === msg.id ? null : cur));
    };
    utterance.onerror = () => {
      utteranceRef.current = null;
      setSpeakingId((cur) => (cur === msg.id ? null : cur));
    };

    utteranceRef.current = utterance;

    if (wasActive) {
      synth.cancel();
      setTimeout(() => {
        synth.speak(utterance);
      }, 60);
    } else {
      synth.speak(utterance);
    }
  }

  function toggleSpeakMessage(msg: ChatMessage) {
    if (typeof window === "undefined") return;

    if (speakingId === msg.id) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    setSpeakingId(msg.id);

    // Primary: real server-proxied MP3 audio (works on iOS Safari, Android Chrome, PWAs, and Desktop)
    const ttsUrl = `/api/ai/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(
      msg.text.slice(0, 220)
    )}`;
    const audio = new Audio(ttsUrl);
    audio.playbackRate = 0.94;
    audioRef.current = audio;

    let fellBack = false;
    const fallbackToSynth = () => {
      if (fellBack) return;
      fellBack = true;
      audioRef.current = null;
      speakWithBrowserSynth(msg);
    };

    audio.onended = () => {
      audioRef.current = null;
      setSpeakingId((cur) => (cur === msg.id ? null : cur));
    };
    audio.onerror = fallbackToSynth;

    void audio.play().catch(fallbackToSynth);
  }

  function pushAssistantNotice(text: string) {
    setMessages((prev) => [
      ...(prev.length > 0
        ? prev
        : [{ id: "welcome", role: "assistant" as const, text: greeting }]),
      {
        id: nextMsgId("sys"),
        role: "assistant",
        text,
      },
    ]);
  }

  function getVoiceErrorText(code?: string): string {
    if (code === "not-allowed" || code === "service-not-allowed") {
      return lang === "hi"
        ? "माइक की अनुमति बंद है — कृपया ब्राउज़र सेटिंग्स में Microphone Allow करें या कीबोर्ड का माइक उपयोग करें।"
        : lang === "gu"
          ? "માઇકની પરવાનગી બંધ છે — કૃપા કરીને બ્રાઉઝર સેટિંગ્સમાં Microphone Allow કરો અથવા કીબોર્ડનું માઇક વાપરો."
          : lang === "hinglish"
            ? "Mic permission blocked hai — browser settings mein Microphone Allow karein ya keyboard Mic use karein."
            : "Microphone permission is blocked. Please allow microphone access in browser settings or use your keyboard Mic.";
    }
    if (code === "no-speech") {
      return lang === "hi"
        ? "कोई आवाज़ सुनाई नहीं दी — कृपया माइक दबाकर थोड़ा तेज़ और साफ़ बोलें।"
        : lang === "gu"
          ? "કોઈ અવાજ સંભળાયો નહીં — કૃપા કરીને માઇક દબાવીને સ્પષ્ટ બોલો."
          : lang === "hinglish"
            ? "Koi awaaz sunai nahi di — Mic dabakar thoda clear bolein."
            : "No speech was detected. Please tap the mic and speak clearly.";
    }
    if (code === "audio-capture") {
      return lang === "hi"
        ? "इस डिवाइस में कोई सक्रिय माइक्रोफ़ोन नहीं मिला।"
        : lang === "gu"
          ? "આ ડિવાઇસમાં કોઈ માઇક્રોફોન મળ્યું નથી."
          : lang === "hinglish"
            ? "Is device mein koi active microphone nahi mila."
            : "No active microphone was found on this device.";
    }
    return lang === "hi"
      ? "इस ब्राउज़र में सीधा माइक काम नहीं कर रहा है — कृपया अपने कीबोर्ड का माइक उपयोग करें या टाइप करें।"
      : lang === "gu"
        ? "આ બ્રાઉઝરમાં સીધું માઇક કામ કરી રહ્યું નથી — કૃપા કરીને તમારા કીબોર્ડનું માઇક વાપરો અથવા ટાઇપ કરો."
        : lang === "hinglish"
          ? "Is browser mein direct mic kaam nahi kar raha — please apna keyboard Mic use karein ya type karein."
          : "In-app voice mic is not working in this browser—please tap your keyboard Mic or type below.";
  }

  function detectPlatform(): "ios" | "android" | "desktop" {
    if (typeof navigator === "undefined") return "desktop";
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
    if (/Android/i.test(ua)) return "android";
    return "desktop";
  }

  async function startVoiceInput() {
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      pushAssistantNotice(getVoiceErrorText("unsupported"));
      return;
    }

    // Request mic permission upfront so undecided browsers show the native Allow popup,
    // and denied browsers immediately trigger our step-by-step Enable Mic help card.
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setShowMicHelp(false);
      } catch (err) {
        const errName = err instanceof Error ? err.name : "";
        if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          pushAssistantNotice(getVoiceErrorText("audio-capture"));
          return;
        }
        setMicPlatform(detectPlatform());
        setShowMicHelp(true);
        pushAssistantNotice(getVoiceErrorText("not-allowed"));
        return;
      }
    }

    try {
      const rec = new SpeechRec();
      recognitionRef.current = rec;
      transcriptRef.current = "";
      submittedVoiceRef.current = false;

      rec.lang =
        lang === "hi" || lang === "hinglish"
          ? "hi-IN"
          : lang === "gu"
            ? "gu-IN"
            : "en-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      setListening(true);

      rec.onresult = (event) => {
        let combined = "";
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          const part = res?.[0]?.transcript || "";
          combined += part;
          if (res?.isFinal) {
            hasFinal = true;
          }
        }
        const cleaned = combined.trim();
        transcriptRef.current = cleaned;
        if (cleaned) {
          setInput(cleaned);
        }
        if (hasFinal && cleaned && !submittedVoiceRef.current) {
          submittedVoiceRef.current = true;
          try {
            rec.stop();
          } catch {
            // ignore
          }
          void sendQuery(cleaned);
        }
      };

      rec.onerror = (event) => {
        setListening(false);
        recognitionRef.current = null;
        if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
          setMicPlatform(detectPlatform());
          setShowMicHelp(true);
        }
        if (event?.error && event.error !== "aborted") {
          pushAssistantNotice(getVoiceErrorText(event.error));
        }
      };

      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
        const leftover = transcriptRef.current.trim();
        if (leftover && !submittedVoiceRef.current) {
          submittedVoiceRef.current = true;
          void sendQuery(leftover);
        }
      };

      rec.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      pushAssistantNotice(getVoiceErrorText("unsupported"));
    }
  }

  async function sendQuery(customText?: string) {
    const text = (customText ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: nextMsgId("u"),
      role: "user",
      text,
    };

    const base =
      messages.length > 0
        ? messages
        : [{ id: "welcome", role: "assistant" as const, text: greeting }];
    setMessages([...base, userMsg]);
    setInput("");
    setLastQuery(text);
    setLeadSavedCode(null);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, lang }),
      });
      const data = await res.json();
      if (data?.parsed?.budgetLabel) {
        setLastBudgetLabel(data.parsed.budgetLabel);
      }
      if (data?.suggestedAction === "capture_lead") {
        setShowAssistedListing(false);
        setShowLeadForm(true);
      }
      if (data?.suggestedAction === "list_property") {
        setShowLeadForm(false);
        setAssistedListerType("owner");
        setShowAssistedListing(true);
      }
      if (data?.suggestedAction === "join_broker") {
        setShowLeadForm(false);
        setAssistedListerType("broker_referrer");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("a"),
          role: "assistant",
          text: data.reply || "How else can I help?",
          matches: Array.isArray(data.matches) ? data.matches : [],
          suggestedAction: data.suggestedAction ?? null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("err"),
          role: "assistant",
          text: "Could not reach REX AI right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveLead(e: React.FormEvent) {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim()) return;
    setSavingLead(true);
    try {
      const res = await fetch("/api/ai/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          leadCapture: {
            name: leadName.trim(),
            phone: leadPhone.trim(),
            propertyId: selectedPropertyId,
            budgetLabel: lastBudgetLabel,
            requirementSummary: lastQuery || "Property enquiry via REX AI",
            preferredVisitTime: visitTime.trim() || null,
            timeline: leadTimeline,
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.enquiryCode) {
        setLeadSavedCode(data.enquiryCode);
        setShowLeadForm(false);
        setSelectedPropertyId(null);
        setLeadName("");
        setLeadPhone("");
        setVisitTime("");
        setMessages((prev) => [
          ...prev,
          { id: nextMsgId("saved"), role: "assistant", text: data.reply },
        ]);
      }
    } finally {
      setSavingLead(false);
    }
  }

  async function handleSaveAssistedListing(e: React.FormEvent) {
    e.preventDefault();
    setAssistedError(null);
    if (
      !assistedLocality.trim() ||
      !assistedPrice.trim() ||
      !assistedOwnerName.trim() ||
      !assistedOwnerMobile.trim()
    ) {
      setAssistedError("Please fill locality, price, your name, and mobile number.");
      return;
    }

    setSavingAssisted(true);
    try {
      const fd = new FormData();
      fd.append("listerType", assistedListerType);
      fd.append("intent", assistedIntent);
      fd.append("category", assistedCategory);
      fd.append("locality", assistedLocality.trim());
      fd.append("city", assistedCity.trim() || "Ahmedabad");
      fd.append("askingPrice", assistedPrice.trim());
      fd.append("details", assistedDetails.trim() || lastQuery);
      fd.append("ownerName", assistedOwnerName.trim());
      fd.append("ownerMobile", assistedOwnerMobile.trim());
      fd.append("lang", lang);
      assistedPhotos.slice(0, 5).forEach((file) => fd.append("photos", file));

      const res = await fetch("/api/ai/assisted-listing", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setAssistedError(data?.error || "Could not submit listing.");
        return;
      }

      setShowAssistedListing(false);
      setAssistedLocality("");
      setAssistedPrice("");
      setAssistedDetails("");
      setAssistedOwnerName("");
      setAssistedOwnerMobile("");
      setAssistedPhotos([]);
      setMessages((prev) => [
        ...prev,
        { id: nextMsgId("assisted"), role: "assistant", text: data.reply },
      ]);
    } catch {
      setAssistedError("Network error while uploading. Please try again.");
    } finally {
      setSavingAssisted(false);
    }
  }

  const starterChips =
    lang === "hi"
      ? ["जुहापुरा में 3BHK 65 लाख", "सरखेज में दुकान किराए पर", "प्रॉपर्टी बेचनी है"]
      : lang === "gu"
        ? ["જુહાપુરામાં 3BHK 65 લાખ", "સરખેજમાં દુકાન ભાડે", "પ્રોપર્ટી વેચવી છે"]
        : lang === "hinglish"
          ? ["Juhapura mein 3BHK 65 lakh", "Sarkhej mein dukaan rent pe", "Property bechni hai"]
          : ["3BHK in Juhapura 65 lakh", "Shop on rent in Sarkhej", "List my property"];

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open REX AI Assistant"
          className="group fixed bottom-[72px] right-4 z-40 flex cursor-pointer flex-col items-center lg:bottom-6 lg:right-6"
        >
          <span className="rounded-full bg-gradient-to-br from-[#2DD4BF] via-[#22D3EE]/75 to-[#E5C99B] p-[2.5px] shadow-[0_6px_22px_rgba(45,212,191,0.45)] transition duration-200 group-hover:scale-105 group-hover:shadow-[0_8px_28px_rgba(45,212,191,0.65)]">
            <span className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#162A3E,#08101E_75%)]">
              <Sparkles className="-translate-y-0.5 h-6 w-6 text-[#5EEAD4] drop-shadow-[0_0_10px_rgba(45,212,191,0.9)]" />
            </span>
          </span>
          <span className="relative z-10 -mt-2.5 rounded-full border border-slate-600/80 bg-[#0B1120] px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-white shadow-md">
            REX AI
          </span>
        </button>
      )}

      {open && (
        <>
          <div
            onClick={() => {
              stopSpeaking();
              setOpen(false);
            }}
            aria-hidden="true"
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-label="REX AI"
            className="fixed inset-x-0 bottom-0 z-50 flex h-[56vh] min-h-[380px] max-h-[75vh] flex-col overflow-hidden rounded-t-3xl border-t border-[#2DD4BF]/35 bg-[#0B1120] text-slate-100 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:h-[60vh] sm:w-[420px] sm:rounded-2xl sm:border sm:border-[#2DD4BF]/35"
          >
            {/* Mobile Drag Handle */}
            <div className="bg-[#070B14] pt-2 sm:hidden">
              <div className="mx-auto h-1 w-10 rounded-full bg-slate-700" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#070B14] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#132038] ring-1 ring-[#2DD4BF]/50">
                  <Bot className="h-4 w-4 text-[#2DD4BF]" />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-wide text-white">REX AI</p>
                  <p className="text-[10px] text-[#2DD4BF]/90">
                    Voice &amp; Chat &bull; Privacy Protected
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                aria-label="Close REX AI"
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#0B1120] p-3.5">
              {displayedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`space-y-2 ${
                    msg.role === "user" ? "text-right" : "text-left"
                  }`}
                >
                  <div
                    className={`inline-block max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-[#C59B5F] to-[#E5C99B] font-medium text-[#0B1120]"
                        : "border border-[#2DD4BF]/20 bg-[#162033] text-slate-100 shadow-sm"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.role === "assistant" && (
                    <div>
                      <button
                        type="button"
                        onClick={() => toggleSpeakMessage(msg)}
                        aria-label={speakingId === msg.id ? "Stop audio" : "Listen to REX AI"}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition ${
                          speakingId === msg.id
                            ? "border-[#E5C99B] bg-[#E5C99B]/15 text-[#E5C99B]"
                            : "border-[#2DD4BF]/30 bg-[#111A2E] text-[#2DD4BF] hover:border-[#2DD4BF]/60 hover:bg-[#182542]"
                        }`}
                      >
                        {speakingId === msg.id ? (
                          <>
                            <Square className="h-2.5 w-2.5 fill-current" />
                            <span>
                              {lang === "hi"
                                ? "रोकें"
                                : lang === "gu"
                                  ? "રોકો"
                                  : "Stop"}
                            </span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" />
                            <span>
                              {lang === "hi"
                                ? "सुनें"
                                : lang === "gu"
                                  ? "સાંભળો"
                                  : lang === "hinglish"
                                    ? "Sunein"
                                    : "Listen"}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {msg.suggestedAction === "list_property" && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAssistedListerType("owner");
                          setShowAssistedListing(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E5C99B] px-3 py-1.5 text-[11px] font-semibold text-[#0B1120] hover:bg-[#d7b682]"
                      >
                        <Camera className="h-3 w-3" />
                        {lang === "hi"
                          ? "यहीं फोटो और डिटेल भेजें"
                          : lang === "gu"
                            ? "અહીં ફોટા અને વિગત મોકલો"
                            : lang === "hinglish"
                              ? "Yahi Photos & Details Bhejein"
                              : "Submit Details & Photos Here"}
                      </button>
                      <Link
                        href="/register?role=owner"
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-[#131D31] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-slate-400"
                      >
                        Register <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  )}

                  {msg.suggestedAction === "join_broker" && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAssistedListerType("broker_referrer");
                          setShowAssistedListing(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E5C99B] px-3 py-1.5 text-[11px] font-semibold text-[#0B1120] hover:bg-[#d7b682]"
                      >
                        <Camera className="h-3 w-3" />
                        {lang === "hi"
                          ? "ब्रोकर प्रॉपर्टी भेजें"
                          : lang === "gu"
                            ? "બ્રોકર પ્રોપર્ટી મોકલો"
                            : lang === "hinglish"
                              ? "Broker Property Bhejein"
                              : "Submit Property as Broker"}
                      </button>
                      <Link
                        href="/register?role=broker"
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-[#131D31] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-slate-400"
                      >
                        Join as Broker <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  )}

                  {msg.matches && msg.matches.length > 0 && (
                    <div className="space-y-1.5 pt-1 text-left">
                      {msg.matches.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl border border-[#2DD4BF]/25 bg-[#131D31] p-2.5 text-xs shadow-sm"
                        >
                          <p className="font-mono text-[10px] font-semibold text-[#E5C99B]">
                            {m.public_listing_id}
                          </p>
                          <p className="font-semibold text-white">{m.title}</p>
                          <p className="text-[11px] text-slate-300">
                            {m.locality}, {m.city} &bull;{" "}
                            <strong className="text-[#2DD4BF]">
                              {formatPrice(m.asking_price)}
                              {m.intent === "rent" ? "/mo" : ""}
                            </strong>
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Link
                              href={`/properties/${m.id}`}
                              onClick={() => setOpen(false)}
                              className="rounded-md border border-slate-600 bg-[#0B1120] px-2.5 py-1 text-[10px] font-semibold text-slate-200 hover:border-slate-400"
                            >
                              {lang === "hi"
                                ? "देखें"
                                : lang === "gu"
                                  ? "જુઓ"
                                  : lang === "hinglish"
                                    ? "Dekhein"
                                    : "View"}
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setShowAssistedListing(false);
                                setSelectedPropertyId(m.id);
                                setShowLeadForm(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-emerald-500"
                            >
                              <CalendarClock className="h-3 w-3" />
                              {lang === "hi"
                                ? "विज़िट बुक करें"
                                : lang === "gu"
                                  ? "વિઝિટ બુક કરો"
                                  : lang === "hinglish"
                                    ? "Visit Book Karein"
                                    : "Book Visit"}
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPropertyId(null);
                          setShowLeadForm(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E5C99B]/40 bg-[#131D31] px-3 py-1 text-[10px] font-medium text-[#E5C99B] hover:border-[#E5C99B]"
                      >
                        {lang === "hi"
                          ? "पसंद नहीं आया? मेरी ज़रूरत सेव करें"
                          : lang === "gu"
                            ? "પસંદ ન આવ્યું? મારી જરૂરિયાત સેવ કરો"
                            : lang === "hinglish"
                              ? "Pasand nahi aaya? Meri Requirement Save Karein"
                              : "Didn't fit? Save / Post My Requirement"}
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <p className="text-[11px] italic text-[#2DD4BF]">
                  {lang === "hi"
                    ? "सोच रहा हूँ..."
                    : lang === "gu"
                      ? "વિચારી રહ્યો છું..."
                      : lang === "hinglish"
                        ? "Soch raha hoon..."
                        : "Thinking..."}
                </p>
              )}

              {showMicHelp && (
                <div className="space-y-2 rounded-xl border border-amber-400/40 bg-amber-950/40 p-3 text-xs text-amber-100">
                  <p className="font-semibold text-[#E5C99B]">
                    {lang === "hi"
                      ? "माइक अनुमति कैसे चालू करें:"
                      : lang === "gu"
                        ? "માઇક પરવાનગી કેવી રીતે ચાલુ કરવી:"
                        : lang === "hinglish"
                          ? "Mic Permission Kaise On Karein:"
                          : "How to Enable Microphone:"}
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-100/90">
                    {micPlatform === "ios"
                      ? lang === "hi"
                        ? "ऊपर Address Bar में aA या 🔒 पर टैप करें → Website Settings → Microphone → Allow चुनें।"
                        : lang === "gu"
                          ? "ઉપર Address Bar માં aA અથવા 🔒 પર ટૅપ કરો → Website Settings → Microphone → Allow પસંદ કરો."
                          : lang === "hinglish"
                            ? "Upar Address Bar mein aA ya 🔒 par tap karein → Website Settings → Microphone → Allow select karein."
                            : "Tap aA or 🔒 in the top address bar → Website Settings → Microphone → Allow."
                      : micPlatform === "android"
                        ? lang === "hi"
                          ? "ऊपर URL के पास 🔒 / Tune आइकन दबाएं → Permissions → Microphone → Allow करें (या Phone Settings → Apps → Permissions)।"
                          : lang === "gu"
                            ? "ઉપર URL પાસે 🔒 / Tune આઇકન દબાવો → Permissions → Microphone → Allow કરો."
                            : lang === "hinglish"
                              ? "Upar URL ke paas 🔒 / Tune icon dabayein → Permissions → Microphone → Allow karein (ya Phone Settings → Apps → Permissions)."
                              : "Tap the 🔒 / tune icon next to the URL → Permissions → Microphone → Allow (or Phone Settings → Apps → Permissions)."
                        : lang === "hi"
                          ? "ऊपर Address Bar में 🔒 / Tune आइकन पर क्लिक करें → Microphone चालू करें → पेज रीलोड करें।"
                          : lang === "gu"
                            ? "ઉપર Address Bar માં 🔒 / Tune આઇકન પર ક્લિક કરો → Microphone ચાલુ કરો → પેજ રીલોડ કરો."
                            : lang === "hinglish"
                              ? "Upar Address Bar mein 🔒 / Tune icon par click karein → Microphone ON karein → Page reload karein."
                              : "Click the 🔒 / tune icon in the top address bar → Turn Microphone ON → Reload."}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void startVoiceInput()}
                      className="cursor-pointer rounded-lg bg-[#E5C99B] px-2.5 py-1 text-[11px] font-semibold text-[#0B1120] hover:bg-[#d7b682]"
                    >
                      {lang === "hi"
                        ? "फिर से माइक आज़माएं"
                        : lang === "gu"
                          ? "ફરીથી માઇક અજમાવો"
                          : "Try Mic Again"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMicHelp(false)}
                      className="cursor-pointer rounded-lg border border-slate-600 bg-[#0B1120] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                    >
                      {lang === "hi"
                        ? "बंद करें"
                        : lang === "gu"
                          ? "બંધ કરો"
                          : "Dismiss"}
                    </button>
                  </div>
                </div>
              )}

              {/* Quick starter chips */}
              {messages.length === 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {starterChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendQuery(chip)}
                      className="cursor-pointer rounded-full border border-[#2DD4BF]/25 bg-[#131D31] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#E5C99B] hover:text-[#E5C99B]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Lead / Site Visit Capture Form */}
              {showLeadForm && !leadSavedCode && (
                <form
                  onSubmit={handleSaveLead}
                  className="space-y-2 rounded-xl border border-emerald-500/35 bg-[#131D31] p-3 text-xs"
                >
                  <p className="font-semibold text-white">
                    {lang === "hi"
                      ? "ज़रूरत सेव करें / विज़िट बुक करें"
                      : lang === "gu"
                        ? "જરૂરિયાત સેવ કરો / વિઝિટ બુક કરો"
                        : lang === "hinglish"
                          ? "Requirement Save Karein / Visit Book Karein"
                          : "Save Requirement / Book Visit"}
                  </p>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder={
                      lang === "hi"
                        ? "आपका नाम"
                        : lang === "gu"
                          ? "તમારું નામ"
                          : lang === "hinglish"
                            ? "Aapka Naam"
                            : "Your Name"
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder={
                      lang === "hi"
                        ? "मोबाइल नंबर"
                        : lang === "gu"
                          ? "મોબાઇલ નંબર"
                          : lang === "hinglish"
                            ? "Mobile Number"
                            : "Mobile Number"
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    placeholder={
                      lang === "hi"
                        ? "विज़िट का समय (वैकल्पिक)"
                        : lang === "gu"
                          ? "વિઝિટનો સમય (વૈકલ્પિક)"
                          : lang === "hinglish"
                            ? "Visit ka Time (optional)"
                            : "Preferred Visit Time (optional)"
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                  />
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-400">
                      {lang === "hi"
                        ? "आप कब तक प्लान कर रहे हैं?"
                        : lang === "gu"
                          ? "તમે ક્યારે પ્લાન કરી રહ્યા છો?"
                          : lang === "hinglish"
                            ? "Kab tak plan kar rahe hain?"
                            : "When are you planning?"}
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          [
                            "immediate",
                            lang === "hi"
                              ? "इस महीने"
                              : lang === "gu"
                                ? "આ મહિને"
                                : lang === "hinglish"
                                  ? "Is Mahine"
                                  : "This Month",
                          ],
                          [
                            "1_3_months",
                            lang === "hi"
                              ? "1–3 महीने"
                              : lang === "gu"
                                ? "1–3 મહિના"
                                : lang === "hinglish"
                                  ? "1–3 Mahine"
                                  : "1–3 Months",
                          ],
                          [
                            "just_checking",
                            lang === "hi"
                              ? "बस देख रहे हैं"
                              : lang === "gu"
                                ? "બસ જોઉં છું"
                                : lang === "hinglish"
                                  ? "Bas Dekh Rahe"
                                  : "Just Checking",
                          ],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setLeadTimeline(val)}
                          className={`cursor-pointer rounded-lg border px-1.5 py-1 text-[10px] font-medium ${
                            leadTimeline === val
                              ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]"
                              : "border-slate-700 bg-[#0B1120] text-slate-300"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={savingLead}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {savingLead
                      ? lang === "hi"
                        ? "सेव हो रहा है..."
                        : lang === "gu"
                          ? "સેવ થઈ રહ્યું છે..."
                          : "Saving..."
                      : lang === "hi"
                        ? "REX टीम को भेजें"
                        : lang === "gu"
                          ? "REX ટીમને મોકલો"
                          : lang === "hinglish"
                            ? "REX Team Ko Bhejein"
                            : "Submit to REX Team"}
                  </button>
                </form>
              )}

              {/* Assisted Property Listing Form (No Login Needed -> Goes to /admin/approvals) */}
              {showAssistedListing && (
                <form
                  onSubmit={handleSaveAssistedListing}
                  className="space-y-2.5 rounded-xl border border-[#E5C99B]/40 bg-[#131D31] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[#E5C99B]">
                      {lang === "hi"
                        ? "REX AI से प्रॉपर्टी लिस्ट करें"
                        : lang === "gu"
                          ? "REX AI થી પ્રોપર્ટી લિસ્ટ કરો"
                          : lang === "hinglish"
                            ? "REX AI Se Property List Karein"
                            : "Submit Property via REX AI"}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAssistedListing(false)}
                      className="text-[10px] text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>

                  {/* Role pills: Owner vs Broker/Referrer */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAssistedListerType("owner")}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        assistedListerType === "owner"
                          ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]"
                          : "border-slate-700 bg-[#0B1120] text-slate-300"
                      }`}
                    >
                      {lang === "hi"
                        ? "प्रॉपर्टी मालिक"
                        : lang === "gu"
                          ? "પ્રોપર્ટી માલિક"
                          : lang === "hinglish"
                            ? "Property Owner"
                            : "Property Owner"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistedListerType("broker_referrer")}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        assistedListerType === "broker_referrer"
                          ? "border-[#E5C99B] bg-[#E5C99B]/15 text-[#E5C99B]"
                          : "border-slate-700 bg-[#0B1120] text-slate-300"
                      }`}
                    >
                      {lang === "hi"
                        ? "ब्रोकर / रेफ़रर"
                        : lang === "gu"
                          ? "બ્રોકર / રેફરર"
                          : "Broker / Referrer"}
                    </button>
                  </div>

                  {/* Intent & Category pills */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAssistedIntent("sale")}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        assistedIntent === "sale"
                          ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]"
                          : "border-slate-700 bg-[#0B1120] text-slate-300"
                      }`}
                    >
                      {lang === "hi" ? "बेचें" : lang === "gu" ? "વેચો" : lang === "hinglish" ? "Bechna Hai" : "Sell"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistedIntent("rent")}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        assistedIntent === "rent"
                          ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]"
                          : "border-slate-700 bg-[#0B1120] text-slate-300"
                      }`}
                    >
                      {lang === "hi" ? "किराया" : lang === "gu" ? "ભાડું" : lang === "hinglish" ? "Kiraye Pe" : "Rent"}
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {(["flat", "house", "shop", "plot"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAssistedCategory(cat)}
                        className={`cursor-pointer rounded-lg border px-1.5 py-1 text-[10px] font-semibold capitalize ${
                          assistedCategory === cat
                            ? "border-[#E5C99B] bg-[#E5C99B] text-[#0B1120]"
                            : "border-slate-700 bg-[#0B1120] text-slate-300"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      required
                      value={assistedLocality}
                      onChange={(e) => setAssistedLocality(e.target.value)}
                      placeholder="Area (e.g. Juhapura)"
                      className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={assistedCity}
                      onChange={(e) => setAssistedCity(e.target.value)}
                      placeholder="City (Ahmedabad)"
                      className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                    />
                  </div>

                  <input
                    type="number"
                    required
                    min={1000}
                    value={assistedPrice}
                    onChange={(e) => setAssistedPrice(e.target.value)}
                    placeholder="Expected Price in ₹ (e.g. 4500000)"
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                  />

                  <input
                    type="text"
                    value={assistedDetails}
                    onChange={(e) => setAssistedDetails(e.target.value)}
                    placeholder="Details (e.g. 2BHK, 2nd floor, parking)"
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                  />

                  {/* Photo Picker */}
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#2DD4BF]/50 bg-[#0B1120] px-2.5 py-2 text-[11px] font-medium text-[#2DD4BF] hover:border-[#2DD4BF]">
                    <Camera className="h-3.5 w-3.5" />
                    <span>
                      {assistedPhotos.length > 0
                        ? `${assistedPhotos.length} photo(s) selected`
                        : lang === "hi"
                          ? "फ़ोन से फोटो जोड़ें (अधिकतम 5)"
                          : lang === "gu"
                            ? "ફોનમાંથી ફોટા ઉમેરો (વધુમાં વધુ 5)"
                            : lang === "hinglish"
                              ? "Phone Se Photos Daalein (max 5)"
                              : "Add Photos from Phone (up to 5)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []).slice(0, 5);
                        setAssistedPhotos(files);
                      }}
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      required
                      value={assistedOwnerName}
                      onChange={(e) => setAssistedOwnerName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      value={assistedOwnerMobile}
                      onChange={(e) => setAssistedOwnerMobile(e.target.value)}
                      placeholder="Mobile Number"
                      className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Your number stays private &mdash; used only for Admin approval &amp; broker share.
                  </p>

                  {assistedError && (
                    <p className="text-[11px] text-rose-400">{assistedError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={savingAssisted}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#E5C99B] px-3 py-2 text-xs font-semibold text-[#0B1120] hover:bg-[#d7b682] disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {savingAssisted
                      ? "Uploading & Saving..."
                      : "Send for Admin Approval"}
                  </button>
                </form>
              )}
            </div>

            {/* Input Bar with Voice Mic */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuery();
              }}
              className="flex items-center gap-1.5 border-t border-slate-800 bg-[#070B14] p-2.5"
            >
              <button
                type="button"
                onClick={startVoiceInput}
                aria-label={
                  listening
                    ? "Stop listening"
                    : "Speak in English, Hinglish, Hindi, or Gujarati"
                }
                className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition ${
                  listening
                    ? "border-rose-500 bg-rose-500/20 text-rose-400"
                    : "border-[#2DD4BF]/45 bg-[#131D31] text-[#2DD4BF] hover:border-[#2DD4BF] hover:bg-[#192742]"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  listening
                    ? "Listening..."
                    : lang === "hi"
                      ? "लिखें या माइक दबाएं..."
                      : lang === "gu"
                        ? "લખો અથવા માઇક દબાવો..."
                        : lang === "hinglish"
                          ? "Likhein ya Mic dabayein..."
                          : "Ask or tap Mic..."
                }
                className="h-9 flex-1 rounded-lg border border-slate-700 bg-[#131D31] px-2.5 text-xs text-white placeholder:text-slate-400 focus:border-[#2DD4BF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#E5C99B] text-[#0B1120] hover:bg-[#d7b682] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </>
      )}
    </>
  );
}
