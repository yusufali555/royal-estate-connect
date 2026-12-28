"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Users } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { Language } from "@/lib/i18n/translations";
import { Card, CardContent } from "@/components/ui/Card";

export default function AboutPage() {
  const { lang } = useLanguage();

  const copy: Record<
    "en" | "hi" | "gu",
    {
      title: string;
      intro: string;
      rexTitle: string;
      rexDesc: string;
      pillars: { title: string; desc: string }[];
      ctaBtn: string;
      browseBtn: string;
    }
  > = {
    en: {
      title: `About ${brandConfig.name} (REX)`,
      intro: `${brandConfig.name} is a privacy-first real estate marketplace and referral network serving Ahmedabad & Gujarat. We bring buyers, tenants, property owners, referrers, brokers, and builders together in a clean, spam-free environment.`,
      rexTitle: "What REX Stands For",
      rexDesc:
        "R = Royal (Trusted Service) • E = Estate (Verified Homes, Plots & Commercial) • X = Exchange, Connections & Opportunities.",
      pillars: [
        {
          title: "Zero Public Contact Leakage",
          desc: "Owner phone numbers, personal details, and exact flat/plot addresses stay hidden from public visitors—eliminating spam calls.",
        },
        {
          title: "Coordinated Visits & Slot Booking",
          desc: "Customers book confirmed site visits without wasting time, while owners only meet serious, pre-screened visitors.",
        },
        {
          title: "Side Income & Network Collaboration",
          desc: "Anyone with a genuine property lead or buyer requirement can participate and grow alongside verified brokers and builders.",
        },
      ],
      ctaBtn: "See Benefits for Your Role",
      browseBtn: "Explore Properties",
    },
    hi: {
      title: `${brandConfig.name} (REX) के बारे में`,
      intro: `${brandConfig.name} अहमदाबाद और गुजरात के लिए एक गोपनीयता-सुरक्षित प्रॉपर्टी मार्केटप्लेस और नेटवर्किंग प्लेटफ़ॉर्म है। हम खरीदारों, किरायेदारों, मालिकों, रेफरर्स, ब्रोकर और बिल्डर्स को एक भरोसेमंद और स्पैम-मुक्त मंच पर जोड़ते हैं।`,
      rexTitle: "REX का अर्थ",
      rexDesc:
        "R = रॉयल (भरोसेमंद सेवा) • E = एस्टेट (सत्यापित घर, प्लॉट और कमर्शियल) • X = एक्सचेंज, कनेक्शन और नए अवसर।",
      pillars: [
        {
          title: "संपर्क नंबर पूरी तरह गोपनीय",
          desc: "मालिक का फ़ोन नंबर, व्यक्तिगत जानकारी और सटीक पता कभी सार्वजनिक नहीं किया जाता—जिससे स्पैम कॉल नहीं आते।",
        },
        {
          title: "समय की बचत और स्लॉट बुकिंग",
          desc: "ग्राहक तय समय पर कन्फ़र्म साइट विज़िट बुक करते हैं और मालिक केवल गंभीर खरीदारों से ही मिलते हैं।",
        },
        {
          title: "साइड इनकम और नेटवर्क सहयोग",
          desc: "सही प्रॉपर्टी या खरीदार की जानकारी रखने वाला कोई भी व्यक्ति नेटवर्क के साथ जुड़कर कमा सकता है।",
        },
      ],
      ctaBtn: "अपनी भूमिका के फायदे देखें",
      browseBtn: "प्रॉपर्टी देखें",
    },
    gu: {
      title: `${brandConfig.name} (REX) વિશે`,
      intro: `${brandConfig.name} અમદાવાદ અને ગુજરાત માટે ગોપનીયતા-સુરક્ષિત પ્રોપર્ટી માર્કેટપ્લેસ અને નેટવર્કિંગ પ્લેટફોર્મ છે. અમે ખરીદનારાઓ, ભાડૂઆતો, માલિકો, રેફરર્સ, બ્રોકર અને બિલ્ડરોને એક વિશ્વસનીય અને સ્પામ-મુક્ત મંચ પર જોડીએ છીએ.`,
      rexTitle: "REX નો અર્થ",
      rexDesc:
        "R = રોયલ (વિશ્વસનીય સેવા) • E = એસ્ટેટ (ચકાસાયેલ ઘર, પ્લોટ અને કોમર્શિયલ) • X = એક્સચેન્જ, કનેક્શન અને તકો.",
      pillars: [
        {
          title: "સંપર્ક નંબર સંપૂર્ણપણે ખાનગી",
          desc: "માલિકનો ફોન નંબર, ખાનગી વિગતો અને ચોક્કસ સરનામું ક્યારેય જાહેર થતું નથી—જેથી સ્પામ કોલ્સ આવતા નથી.",
        },
        {
          title: "સમયની બચત અને સ્લોટ બુકિંગ",
          desc: "ગ્રાહકો નક્કી સમયે કન્ફર્મ સાઇટ વિઝિટ બુક કરે છે અને માલિકો ફક્ત ગંભીર મુલાકાતીઓને જ મળે છે.",
        },
        {
          title: "સાઇડ ઇન્કમ અને નેટવર્ક સહયોગ",
          desc: "સાચી પ્રોપર્ટી કે ખરીદનારની માહિતી ધરાવતી કોઈ પણ વ્યક્તિ નેટવર્ક સાથે જોડાઈને કમાણી કરી શકે છે.",
        },
      ],
      ctaBtn: "તમારી ભૂમિકાના ફાયદા જુઓ",
      browseBtn: "પ્રોપર્ટી જુઓ",
    },
  };

  const t = copy[lang === "hinglish" ? "en" : lang];
  const icons = [Lock, CheckCircle2, Users];

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-slate-900">{t.title}</h1>
        <p className="text-base leading-relaxed text-slate-600">{t.intro}</p>
      </div>

      <div className="rounded-2xl border border-[#9A7B4F]/30 bg-[#FAF9F6] p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
          <ShieldCheck className="h-4 w-4" />
          {t.rexTitle}
        </div>
        <p className="mt-1.5 text-sm font-medium text-slate-800">{t.rexDesc}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {t.pillars.map((p, idx) => {
          const Icon = icons[idx] ?? Lock;
          return (
            <Card key={p.title}>
              <CardContent className="space-y-2 pt-6">
                <Icon className="h-5 w-5 text-[#9A7B4F]" />
                <h2 className="text-base font-semibold text-slate-900">{p.title}</h2>
                <p className="text-xs leading-relaxed text-slate-600">{p.desc}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/how-it-works"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 sm:text-sm"
        >
          {t.ctaBtn} <ArrowRight className="h-4 w-4 text-[#D6B88C]" />
        </Link>
        <Link
          href="/buy"
          className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 sm:text-sm"
        >
          {t.browseBtn}
        </Link>
      </div>
    </div>
  );
}
