"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeIndianRupee,
  Building2,
  CalendarClock,
  CheckCircle2,
  Handshake,
  Home,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

type GuideLang = "en" | "hi" | "gu";
type RoleTabId = "customers" | "owners" | "brokers" | "builders";

interface RoleContent {
  id: RoleTabId;
  tabLabel: Record<GuideLang, string>;
  badge: Record<GuideLang, string>;
  headline: Record<GuideLang, string>;
  summary: Record<GuideLang, string>;
  perks: {
    icon: React.ComponentType<{ className?: string }>;
    title: Record<GuideLang, string>;
    desc: Record<GuideLang, string>;
  }[];
  steps: {
    num: string;
    title: Record<GuideLang, string>;
    desc: Record<GuideLang, string>;
  }[];
  ctaLabel: Record<GuideLang, string>;
  ctaHref: string;
}

const ROLE_TABS: RoleContent[] = [
  {
    id: "customers",
    tabLabel: {
      en: "Buyers & Tenants",
      hi: "खरीदार और किरायेदार",
      gu: "ખરીદનાર અને ભાડૂઆત",
    },
    badge: {
      en: "For Home & Commercial Seekers",
      hi: "घर और कमर्शियल खोजने वालों के लिए",
      gu: "ઘર અને કોમર્શિયલ શોધનારાઓ માટે",
    },
    headline: {
      en: "Save weekends with confirmed slot bookings and zero spam calls.",
      hi: "कन्फ़र्म स्लॉट बुकिंग और ज़ीरो स्पैम कॉल के साथ अपना समय बचाएं।",
      gu: "કન્ફર્મ સ્લોટ બુકિંગ અને ઝીરો સ્પામ કોલ સાથે તમારો સમય બચાવો.",
    },
    summary: {
      en: "Browse genuine listings, submit your budget once, and visit properties on your schedule—without sharing your number with dozens of strangers.",
      hi: "असली लिस्टिंग देखें, एक बार अपना बजट और ज़रूरत भेजें, और अपने समय के अनुसार प्रॉपर्टी विज़िट करें।",
      gu: "સાચા લિસ્ટિંગ જુઓ, એકવાર તમારું બજેટ અને જરૂરિયાત મોકલો અને તમારા સમય મુજબ સાઇટ વિઝિટ કરો.",
    },
    perks: [
      {
        icon: CalendarClock,
        title: {
          en: "Confirmed Site-Visit Slot Booking",
          hi: "कन्फ़र्म साइट-विज़िट स्लॉट बुकिंग",
          gu: "કન્ફર્મ સાઇટ-વિઝિટ સ્લોટ બુકિંગ",
        },
        desc: {
          en: "Book preferred date & time slots in advance so you don't waste weekends waiting for keys.",
          hi: "अपनी पसंद की तारीख और समय पहले से बुक करें ताकि आपका समय बर्बाद न हो।",
          gu: "તમારી પસંદગીની તારીખ અને સમય અગાઉથી બુક કરો જેથી વીકએન્ડ બગડે નહીં.",
        },
      },
      {
        icon: Lock,
        title: {
          en: "No Unwanted Spam Calls",
          hi: "अनचाहे स्पैम कॉल नहीं",
          gu: "બિનજરૂરી સ્પામ કોલ નહીં",
        },
        desc: {
          en: "Your mobile number is never sold or broadcast to random cold-callers.",
          hi: "आपका मोबाइल नंबर कभी भी अनजान कॉलर्स को नहीं बेचा जाता।",
          gu: "તમારો મોબાઇલ નંબર ક્યારેય અજાણ્યા કોલર્સને આપવામાં આવતો નથી.",
        },
      },
      {
        icon: Sparkles,
        title: {
          en: "Submit Requirement Once",
          hi: "एक बार अपनी ज़रूरत भेजें",
          gu: "એકવાર તમારી જરૂરિયાત મોકલો",
        },
        desc: {
          en: "Tell us your budget, locality, and type once—get matched automatically as matching properties arrive.",
          hi: "अपना बजट और इलाका एक बार बताएं—सही प्रॉपर्टी आते ही अपने-आप मैच हो जाएगा।",
          gu: "તમારું બજેટ અને વિસ્તાર એકવાર જણાવો—યોગ્ય પ્રોપર્ટી આવતા જ ઓટોમેટિક મેચ મળશે.",
        },
      },
      {
        icon: ShieldCheck,
        title: {
          en: "Verified & Clean Listings",
          hi: "सत्यापित और साफ़-सुथरी लिस्टिंग",
          gu: "ચકાસાયેલ અને સ્પષ્ટ લિસ્ટિંગ",
        },
        desc: {
          en: "Automated checks block fake ₹1 spam and misleading bait-and-switch ads.",
          hi: "ऑटोमैटिक जांच नकली ₹1 स्पैम और भ्रामक विज्ञापनों को रोकती है।",
          gu: "ઓટોમેટિક સિસ્ટમ નકલી ₹1 સ્પામ અને ખોટી જાહેરાતોને રોકે છે.",
        },
      },
    ],
    steps: [
      {
        num: "01",
        title: {
          en: "Explore or Post Requirement",
          hi: "प्रॉपर्टी देखें या ज़रूरत भेजें",
          gu: "પ્રોપર્ટી જુઓ અથવા જરૂરિયાત મોકલો",
        },
        desc: {
          en: "Search approved properties or submit your budget & preferred area in 1 minute.",
          hi: "स्वीकृत प्रॉपर्टी खोजें या 1 मिनट में अपना बजट और पसंदीदा इलाका भेजें।",
          gu: "મંજૂર પ્રોપર્ટી શોધો અથવા 1 મિનિટમાં તમારું બજેટ અને વિસ્તાર મોકલો.",
        },
      },
      {
        num: "02",
        title: {
          en: "Book Your Visit Slot",
          hi: "अपना विज़िट स्लॉट बुक करें",
          gu: "તમારો વિઝિટ સ્લોટ બુક કરો",
        },
        desc: {
          en: "Pick a date & time that suits you—we coordinate the visit cleanly.",
          hi: "अपनी सुविधा के अनुसार तारीख और समय चुनें—हम विज़िट की पूरी व्यवस्था करते हैं।",
          gu: "તમારી અનુકૂળ તારીખ અને સમય પસંદ કરો—અમે વિઝિટ ગોઠવી આપીએ છીએ.",
        },
      },
      {
        num: "03",
        title: {
          en: "Inspect & Close Safely",
          hi: "प्रॉपर्टी देखें और सुरक्षित डील करें",
          gu: "પ્રોપર્ટી જુઓ અને સુરક્ષિત ડીલ કરો",
        },
        desc: {
          en: "Visit shortlisted homes or offices and move forward with transparent support.",
          hi: "पसंदीदा प्रॉपर्टी देखें और पारदर्शी सहायता के साथ डील पूरी करें।",
          gu: "પસંદ કરેલી પ્રોપર્ટી જુઓ અને પારદર્શક સહાય સાથે આગળ વધો.",
        },
      },
    ],
    ctaLabel: {
      en: "Submit Buyer / Tenant Requirement",
      hi: "खरीदार / किरायेदार की ज़रूरत भेजें",
      gu: "ખરીદનાર / ભાડૂઆતની જરૂરિયાત મોકલો",
    },
    ctaHref: "/register?role=buyer",
  },
  {
    id: "owners",
    tabLabel: {
      en: "Property Owners",
      hi: "प्रॉपर्टी मालिक",
      gu: "પ્રોપર્ટી માલિકો",
    },
    badge: {
      en: "For House, Flat, Shop & Plot Owners",
      hi: "मकान, फ्लैट, दुकान और प्लॉट मालिकों के लिए",
      gu: "મકાન, ફ્લેટ, દુકાન અને પ્લોટ માલિકો માટે",
    },
    headline: {
      en: "List once for free—save time with zero spam calls and screened visits.",
      hi: "मुफ़्त में लिस्ट करें—बिना स्पैम कॉल और फ़ालतू पूछताछ के समय बचाएं।",
      gu: "મફતમાં લિસ્ટ કરો—સ્પામ કોલ વગર સમય બચાવો અને ગંભીર મુલાકાતીઓ મેળવો.",
    },
    summary: {
      en: "Your mobile number and exact address stay strictly private. Only genuine, pre-qualified buyers or tenants are scheduled for visits.",
      hi: "आपका मोबाइल नंबर और सटीक पता पूरी तरह गोपनीय रहता है। केवल गंभीर खरीदार या किरायेदार ही विज़िट के लिए शेड्यूल किए जाते हैं।",
      gu: "તમારો મોબાઇલ નંબર અને ચોક્કસ સરનામું સંપૂર્ણ ખાનગી રહે છે. ફક્ત ગંભીર ખરીદનાર કે ભાડૂઆત જ વિઝિટ માટે આવે છે.",
    },
    perks: [
      {
        icon: Lock,
        title: {
          en: "Zero Public Phone Exposure",
          hi: "फ़ोन नंबर कभी सार्वजनिक नहीं",
          gu: "ફોન નંબર ક્યારેય જાહેર નહીં",
        },
        desc: {
          en: "Avoid 30 random telemarketer and broker calls a day—your number stays private.",
          hi: "रोज़ आने वाले अनचाहे कॉल्स से बचें—आपका नंबर हमेशा सुरक्षित रहता है।",
          gu: "રોજના 30 બિનજરૂરી ફોન કોલ્સથી બચો—તમારો નંબર હંમેશા ખાનગી રહે છે.",
        },
      },
      {
        icon: CalendarClock,
        title: {
          en: "Screened Visits Save Your Time",
          hi: "जांचे गए विज़िट से समय की बचत",
          gu: "ચકાસાયેલ વિઝિટથી સમયની બચત",
        },
        desc: {
          en: "We verify interest and budget first so you only meet serious buyers or tenants.",
          hi: "हम पहले बजट और ज़रूरत की जांच करते हैं ताकि आपका कीमती समय बचे।",
          gu: "અમે પહેલા બજેટ અને જરૂરિયાત ચકાસીએ છીએ જેથી તમારો સમય બચે.",
        },
      },
      {
        icon: KeyRound,
        title: {
          en: "Full Listing Control Anytime",
          hi: "लिस्टिंग पर पूरा नियंत्रण",
          gu: "લિસ્ટિંગ પર સંપૂર્ણ નિયંત્રણ",
        },
        desc: {
          en: "List for free in 2 minutes, edit price, pause, or mark Sold / Rented in 1 click.",
          hi: "2 मिनट में मुफ़्त लिस्ट करें, कीमत बदलें, पॉज़ करें या 1 क्लिक में Sold / Rented मार्क करें।",
          gu: "2 મિનિટમાં મફત લિસ્ટ કરો, કિંમત બદલો, પોઝ કરો કે 1 ક્લિકમાં Sold / Rented માર્ક કરો.",
        },
      },
      {
        icon: Handshake,
        title: {
          en: "Professional Deal Coordination",
          hi: "प्रोफेशनल डील कोऑर्डिनेशन",
          gu: "પ્રોફેશનલ ડીલ કોઓર્ડિનેશન",
        },
        desc: {
          en: "Clear communication, organized site visits, and smooth deal closure.",
          hi: "साफ़ बातचीत, व्यवस्थित साइट विज़िट और बिना झंझट डील क्लोज़िंग।",
          gu: "સ્પષ્ટ વાતચીત, વ્યવસ્થિત સાઇટ વિઝિટ અને સરળ ડીલ ક્લોઝિંગ.",
        },
      },
    ],
    steps: [
      {
        num: "01",
        title: {
          en: "Submit Property Free",
          hi: "प्रॉपर्टी मुफ़्त में डालें",
          gu: "પ્રોપર્ટી મફતમાં ઉમેરો",
        },
        desc: {
          en: "Add photos, area, price, and general locality—your personal contact stays hidden.",
          hi: "फोटो, क्षेत्रफल, कीमत और इलाका जोड़ें—आपका निजी नंबर गुप्त रहेगा।",
          gu: "ફોટા, વિસ્તાર, કિંમત અને માહિતી ઉમેરો—તમારો ખાનગી નંબર ગુપ્ત રહેશે.",
        },
      },
      {
        num: "02",
        title: {
          en: "We Screen & Match Leads",
          hi: "हम खरीदारों की जांच करते हैं",
          gu: "અમે ખરીદનારાઓની ચકાસણી કરીએ છીએ",
        },
        desc: {
          en: "Interested buyers/tenants are matched and verified before scheduling a visit.",
          hi: "विज़िट तय करने से पहले खरीदार या किरायेदार की गंभीरता की जांच की जाती है।",
          gu: "વિઝિટ નક્કી કરતા પહેલા ખરીદનાર કે ભાડૂઆતની યોગ્યતા ચકાસવામાં આવે છે.",
        },
      },
      {
        num: "03",
        title: {
          en: "Visit & Close Professionally",
          hi: "विज़िट और प्रोफेशनल डील",
          gu: "વિઝિટ અને પ્રોફેશનલ ડીલ",
        },
        desc: {
          en: "Host scheduled visits smoothly and close your sale or rental faster.",
          hi: "तय समय पर विज़िट कराएं और अपनी डील तेज़ी से पूरी करें।",
          gu: "નક્કી સમયે વિઝિટ કરાવો અને તમારી ડીલ ઝડપથી પૂરી કરો.",
        },
      },
    ],
    ctaLabel: {
      en: "List Your Property Free",
      hi: "मुफ़्त प्रॉपर्टी लिस्ट करें",
      gu: "મફત પ્રોપર્ટી લિસ્ટ કરો",
    },
    ctaHref: "/register?role=owner",
  },
  {
    id: "brokers",
    tabLabel: {
      en: "Brokers & Referrers",
      hi: "ब्रोकर और रेफरर",
      gu: "બ્રોકર અને રેફરર",
    },
    badge: {
      en: "Earn Side Income & Grow Your Network",
      hi: "साइड इनकम और नेटवर्किंग के अवसर",
      gu: "સાઇડ ઇન્કમ અને નેટવર્ક વૃદ્ધિ",
    },
    headline: {
      en: "Turn local property leads into side income—no big office or RERA required to start.",
      hi: "अपने आसपास की प्रॉपर्टी जानकारी से साइड इनकम कमाएं—शुरू करने के लिए बड़े ऑफिस की ज़रूरत नहीं।",
      gu: "તમારી આસપાસની પ્રોપર્ટી માહિતીથી સાઇડ ઇન્કમ કમાઓ—શરૂ કરવા માટે મોટી ઓફિસની જરૂર નથી.",
    },
    summary: {
      en: "Whether you are an independent broker, society watchman, driver, or local resident—upload available properties or buyer leads in 2 minutes and collaborate safely.",
      hi: "चाहे आप इंडिपेंडेंट ब्रोकर हों, वॉचमैन, ड्राइवर या स्थानीय निवासी—2 मिनट में उपलब्ध प्रॉपर्टी या खरीदार की जानकारी डालें और सुरक्षित कमाई करें।",
      gu: "તમે ઇન્ડિપેન્ડન્ટ બ્રોકર હો, વોચમેન, ડ્રાઇવર કે સ્થાનિક રહેવાસી—2 મિનિટમાં ખાલી મકાન કે ખરીદનારની માહિતી મૂકો અને સુરક્ષિત કમાણી કરો.",
    },
    perks: [
      {
        icon: BadgeIndianRupee,
        title: {
          en: "Easy Side Income for Anyone",
          hi: "हर किसी के लिए आसान साइड इनकम",
          gu: "દરેક માટે સરળ સાઇડ ઇન્કમ",
        },
        desc: {
          en: "Know a flat, shop, or plot for sale/rent? Submit it without needing RERA or mandatory owner phone numbers.",
          hi: "किसी खाली फ्लैट, दुकान या प्लॉट की जानकारी है? बिना RERA या मालिक का नंबर डाले लिस्ट करें।",
          gu: "કોઈ ખાલી ફ્લેટ, દુકાન કે પ્લોટની જાણ છે? RERA કે માલિકનો નંબર આપ્યા વગર પણ લિસ્ટ કરો.",
        },
      },
      {
        icon: ShieldCheck,
        title: {
          en: "Protected Referrals & Deal IDs",
          hi: "सुरक्षित रेफरल और Deal ID",
          gu: "સુરક્ષિત રેફરલ અને Deal ID",
        },
        desc: {
          en: "Every property and lead you share stays recorded under your account so your credit is protected.",
          hi: "आपके द्वारा डाली गई हर प्रॉपर्टी और लीड आपके नाम पर रिकॉर्ड रहती है।",
          gu: "તમે શેર કરેલી દરેક પ્રોપર્ટી અને લીડ તમારા એકાઉન્ટમાં સુરક્ષિત રીતે નોંધાયેલી રહે છે.",
        },
      },
      {
        icon: Users,
        title: {
          en: "Grow Through Co-Broking Network",
          hi: "नेटवर्क के साथ ज़्यादा डील्स क्लोज़ करें",
          gu: "નેટવર્ક દ્વારા વધુ ડીલ્સ પૂરી કરો",
        },
        desc: {
          en: "Connect your property with another broker's verified buyer—or match your buyer with network inventory.",
          hi: "अपनी प्रॉपर्टी को दूसरे ब्रोकर के खरीदार से जोड़ें या अपने खरीदार के लिए सही प्रॉपर्टी पाएं।",
          gu: "તમારી પ્રોપર્ટીને બીજા બ્રોકરના ખરીદનાર સાથે જોડો અથવા તમારા ગ્રાહક માટે યોગ્ય પ્રોપર્ટી મેળવો.",
        },
      },
      {
        icon: Handshake,
        title: {
          en: "Instant Onboarding",
          hi: "तुरंत शुरुआत",
          gu: "તાત્કાલિક શરૂઆત",
        },
        desc: {
          en: "Register as a Broker/Referrer and start submitting properties or requirements right away.",
          hi: "रजिस्टर करते ही तुरंत प्रॉपर्टी या खरीदार की ज़रूरत सबमिट करना शुरू करें।",
          gu: "રજિસ્ટર કરતાની સાથે જ પ્રોપર્ટી કે જરૂરિયાત સબમિટ કરવાનું શરૂ કરો.",
        },
      },
    ],
    steps: [
      {
        num: "01",
        title: {
          en: "Join & Share a Lead",
          hi: "जुड़ें और प्रॉपर्टी/लीड डालें",
          gu: "જોડાઓ અને પ્રોપર્ટી/લીડ મૂકો",
        },
        desc: {
          en: "Sign up in 30 seconds and submit any available property or buyer requirement you know.",
          hi: "30 सेकंड में साइन अप करें और उपलब्ध प्रॉपर्टी या खरीदार की जानकारी डालें।",
          gu: "30 સેકન્ડમાં સાઇન અપ કરો અને ઉપલબ્ધ પ્રોપર્ટી કે ખરીદનારની વિગત મૂકો.",
        },
      },
      {
        num: "02",
        title: {
          en: "Network Matches & Coordinates",
          hi: "नेटवर्क मैचिंग और विज़िट",
          gu: "નેટવર્ક મેચિંગ અને વિઝિટ",
        },
        desc: {
          en: "Your listing gets matched with active buyers/tenants and visits are coordinated smoothly.",
          hi: "आपकी लिस्टिंग को सक्रिय खरीदारों से मैच किया जाता है और विज़िट तय होती है।",
          gu: "તમારા લિસ્ટિંગને સક્રિય ખરીદનારાઓ સાથે મેચ કરવામાં આવે છે અને વિઝિટ ગોઠવાય છે.",
        },
      },
      {
        num: "03",
        title: {
          en: "Close & Earn Commission",
          hi: "डील क्लोज़ करें और कमाएं",
          gu: "ડીલ પૂરી કરો અને કમાઓ",
        },
        desc: {
          en: "Track deal progress transparently under your Deal ID and earn your agreed share.",
          hi: "अपनी Deal ID के तहत प्रगति ट्रैक करें और अपना तय कमीशन प्राप्त करें।",
          gu: "તમારા Deal ID હેઠળ પ્રગતિ ટ્રેક કરો અને નક્કી કરેલ કમિશન મેળવો.",
        },
      },
    ],
    ctaLabel: {
      en: "Join as Broker / Referrer",
      hi: "ब्रोकर / रेफरर के रूप में जुड़ें",
      gu: "બ્રોકર / રેફરર તરીકે જોડાઓ",
    },
    ctaHref: "/register?role=broker",
  },
  {
    id: "builders",
    tabLabel: {
      en: "Builders & Partners",
      hi: "बिल्डर और पार्टनर",
      gu: "બિલ્ડર અને પાર્ટનર",
    },
    badge: {
      en: "For Developers & Channel Partner Agencies",
      hi: "डेवलपर्स और चैनल पार्टनर एजेंसियों के लिए",
      gu: "ડેવલપર્સ અને ચેનલ પાર્ટનર એજન્સીઓ માટે",
    },
    headline: {
      en: "Organized project distribution, conflict-free leads, and tracked site visits.",
      hi: "व्यवस्थित प्रोजेक्ट वितरण, साफ़ लीड रजिस्ट्रेशन और ट्रैक की गई साइट विज़िट।",
      gu: "વ્યવસ્થિત પ્રોજેક્ટ વિતરણ, સ્પષ્ટ લીડ રજિસ્ટ્રેશન અને ટ્રેક કરેલ સાઇટ વિઝિટ.",
    },
    summary: {
      en: "Builders publish RERA-verified projects and official brochures while authorized channel partners register leads and manage site visits cleanly.",
      hi: "बिल्डर RERA-सत्यापित प्रोजेक्ट और ब्रोशर साझा करते हैं और चैनल पार्टनर लीड व विज़िट को आसानी से ट्रैक करते हैं।",
      gu: "બિલ્ડરો RERA-ચકાસાયેલ પ્રોજેક્ટ અને બ્રોશર મૂકે છે અને ચેનલ પાર્ટનરો લીડ તથા સાઇટ વિઝિટ ટ્રેક કરે છે.",
    },
    perks: [
      {
        icon: Building2,
        title: {
          en: "RERA-Verified Project Directory",
          hi: "RERA-सत्यापित प्रोजेक्ट डायरेक्टरी",
          gu: "RERA-ચકાસાયેલ પ્રોજેક્ટ ડિરેક્ટરી",
        },
        desc: {
          en: "Showcase approved residential & commercial projects with official brochures and unit details.",
          hi: "आधिकारिक ब्रोशर और यूनिट विवरण के साथ अपने प्रोजेक्ट दिखाएं।",
          gu: "સત્તાવાર બ્રોશર અને યુનિટ વિગતો સાથે તમારા પ્રોજેક્ટ રજૂ કરો.",
        },
      },
      {
        icon: CheckCircle2,
        title: {
          en: "Conflict-Free Lead Registration",
          hi: "बिना विवाद लीड रजिस्ट्रेशन",
          gu: "વિવાદ વગર લીડ રજિસ્ટ્રેશન",
        },
        desc: {
          en: "Timestamped partner lead entries prevent duplicate claims and protect partner relationships.",
          hi: "टाइमस्टैम्प के साथ लीड एंट्री होने से डुप्लिकेट दावों का विवाद नहीं होता।",
          gu: "ટાઇમસ્ટેમ્પ સાથે લીડ નોંધાતી હોવાથી ડુપ્લિકેટ દાવા કે વિવાદ થતો નથી.",
        },
      },
      {
        icon: CalendarClock,
        title: {
          en: "Centralized Site Visit Tracking",
          hi: "केंद्रीकृत साइट विज़िट ट्रैकिंग",
          gu: "કેન્દ્રિત સાઇટ વિઝિટ ટ્રેકિંગ",
        },
        desc: {
          en: "Schedule, confirm, and follow up on project visits from one clean dashboard.",
          hi: "एक ही डैशबोर्ड से प्रोजेक्ट विज़िट शेड्यूल और ट्रैक करें।",
          gu: "એક જ ડેશબોર્ડથી પ્રોજેક્ટ વિઝિટ શેડ્યૂલ અને ટ્રેક કરો.",
        },
      },
      {
        icon: Handshake,
        title: {
          en: "Clear Commission Eligibility",
          hi: "स्पष्ट कमीशन शर्तें",
          gu: "સ્પષ્ટ કમિશન નિયમો",
        },
        desc: {
          en: "Publish official partner commission structures upfront so everyone works with clarity.",
          hi: "आधिकारिक पार्टनर कमीशन शर्तें पहले से स्पष्ट रहती हैं।",
          gu: "સત્તાવાર પાર્ટનર કમિશન શરતો પહેલેથી જ સ્પષ્ટ રહે છે.",
        },
      },
    ],
    steps: [
      {
        num: "01",
        title: {
          en: "Verify Agency or Builder",
          hi: "एजेंसी या बिल्डर सत्यापन",
          gu: "એજન્સી કે બિલ્ડર ચકાસણી",
        },
        desc: {
          en: "Submit your firm details for quick Admin verification.",
          hi: "त्वरित एडमिन सत्यापन के लिए अपनी कंपनी का विवरण सबमिट करें।",
          gu: "ઝડપી એડમિન ચકાસણી માટે તમારી કંપનીની વિગત સબમિટ કરો.",
        },
      },
      {
        num: "02",
        title: {
          en: "Publish Projects or Register Leads",
          hi: "प्रोजेक्ट जोड़ें या लीड रजिस्टर करें",
          gu: "પ્રોજેક્ટ મૂકો અથવા લીડ નોંધો",
        },
        desc: {
          en: "Builders list projects; channel partners register qualified client leads.",
          hi: "बिल्डर प्रोजेक्ट डालते हैं और चैनल पार्टनर अपने क्लाइंट की लीड रजिस्टर करते हैं।",
          gu: "બિલ્ડરો પ્રોજેક્ટ મૂકે છે અને ચેનલ પાર્ટનરો ગ્રાહકની લીડ રજિસ્ટર કરે છે.",
        },
      },
      {
        num: "03",
        title: {
          en: "Track Visits to Closure",
          hi: "विज़िट से बुकिंग तक ट्रैक करें",
          gu: "વિઝિટથી બુકિંગ સુધી ટ્રેક કરો",
        },
        desc: {
          en: "Monitor every visit and booking milestone transparently.",
          hi: "हर साइट विज़िट और बुकिंग की स्थिति को पारदर्शी रूप से ट्रैक करें।",
          gu: "દરેક સાઇટ વિઝિટ અને બુકિંગની સ્થિતિ પારદર્શક રીતે ટ્રેક કરો.",
        },
      },
    ],
    ctaLabel: {
      en: "Become a Channel Partner",
      hi: "चैनल पार्टनर बनें",
      gu: "ચેનલ પાર્ટનર બનો",
    },
    ctaHref: "/register?role=channel_partner",
  },
];

export function RoleBenefitsGuide() {
  const { lang } = useLanguage();
  const uiLang: GuideLang = lang === "hinglish" ? "en" : lang;
  const [activeTab, setActiveTab] = useState<RoleTabId>("customers");
  const current = ROLE_TABS.find((t) => t.id === activeTab) ?? ROLE_TABS[0];

  const pageTitle: Record<GuideLang, string> = {
    en: "How Royal Estate Connect Works for You",
    hi: "Royal Estate Connect आपके लिए कैसे काम करता है",
    gu: "Royal Estate Connect તમારા માટે કેવી રીતે કામ કરે છે",
  };

  const pageSubtitle: Record<GuideLang, string> = {
    en: "Choose your role below to see your exact benefits, privacy protections, and how to get started.",
    hi: "नीचे अपनी भूमिका चुनें और देखें कि आपको क्या फायदे मिलते हैं और शुरुआत कैसे करें।",
    gu: "નીચે તમારી ભૂમિકા પસંદ કરો અને જાણો કે તમને શું ફાયદા મળે છે અને કેવી રીતે શરૂ કરવું.",
  };

  const stepsHeading: Record<GuideLang, string> = {
    en: "How It Works in 3 Simple Steps",
    hi: "3 आसान चरणों में कैसे काम करता है",
    gu: "3 સરળ પગલાંમાં કેવી રીતે કામ કરે છે",
  };

  const promiseTitle: Record<GuideLang, string> = {
    en: "Our Privacy & Trust Promise",
    hi: "हमारी गोपनीयता और भरोसे का वादा",
    gu: "અમારી ગોપનીયતા અને વિશ્વાસનું વચન",
  };

  const promiseDesc: Record<GuideLang, string> = {
    en: "Your phone number is never sold. Every site visit is coordinated. Every referral and lead is tracked.",
    hi: "आपका फ़ोन नंबर कभी बेचा नहीं जाता। हर साइट विज़िट व्यवस्थित होती है। हर रेफरल और लीड सुरक्षित रूप से ट्रैक होता है।",
    gu: "તમારો ફોન નંબર ક્યારેય વેચવામાં આવતો નથી. દરેક સાઇટ વિઝિટ વ્યવસ્થિત થાય છે. દરેક રેફરલ અને લીડ સુરક્ષિત રીતે ટ્રેક થાય છે.",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{pageTitle[uiLang]}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          {pageSubtitle[uiLang]}
        </p>
      </div>

      {/* Role Selector Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        {ROLE_TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[140px] cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-[#0F172A] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.tabLabel[uiLang]}
            </button>
          );
        })}
      </div>

      {/* Active Role Summary */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-[#FAF9F6] to-white p-6 sm:p-8">
        <Badge variant="bronze">{current.badge[uiLang]}</Badge>
        <h2 className="mt-3 text-2xl font-bold text-slate-900">
          {current.headline[uiLang]}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          {current.summary[uiLang]}
        </p>

        {/* 4 Key Benefits */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {current.perks.map((perk) => (
            <Card key={perk.title.en}>
              <CardContent className="flex items-start gap-3.5 pt-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <perk.icon className="h-4 w-4 text-[#D6B88C]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {perk.title[uiLang]}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {perk.desc[uiLang]}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 3-Step Journey */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#9A7B4F]">
            {stepsHeading[uiLang]}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {current.steps.map((s) => (
              <div
                key={s.num}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <span className="font-mono text-xs font-bold text-[#9A7B4F]">
                  STEP {s.num}
                </span>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {s.title[uiLang]}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {s.desc[uiLang]}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Role Action CTA */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
          <Link
            href={current.ctaHref}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 sm:text-sm"
          >
            {current.ctaLabel[uiLang]} <ArrowRight className="h-4 w-4 text-[#D6B88C]" />
          </Link>
          <Link
            href="/buy"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:underline"
          >
            <Home className="h-3.5 w-3.5 text-[#9A7B4F]" />
            {uiLang === "hi"
              ? "लाइव प्रॉपर्टी देखें"
              : uiLang === "gu"
                ? "લાઇવ પ્રોપર્ટી જુઓ"
                : "Browse Live Properties"}
          </Link>
        </div>
      </div>

      {/* Trust & Privacy Promise */}
      <div className="rounded-2xl border border-[#0F172A] bg-[#0F172A] p-6 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-[#E5C99B]" />
          <p className="text-sm font-bold">{promiseTitle[uiLang]}</p>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
          {promiseDesc[uiLang]}
        </p>
      </div>
    </div>
  );
}
