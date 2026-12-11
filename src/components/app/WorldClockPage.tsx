import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Globe,
  Moon,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageBanner } from "@/components/app/PageBanner";
import { useGoHome } from "@/lib/native-back";
import { readCache, writeCache } from "@/lib/offline";
import { mmNum } from "@/lib/mm";

type CityClock = {
  id: string;
  region: string;
  nameMy: string;
  nameEn: string;
  countryCode: string;
  flag: string;
  timeZone: string;
  utcLabel: string;
};

const WORLD_CITIES: CityClock[] = [
  // ၁။ အာရှ (၃၂ မြို့)
  { id: "yangon", region: "အာရှ", nameMy: "ရန်ကုန်", nameEn: "Yangon", countryCode: "MM", flag: "🇲🇲", timeZone: "Asia/Yangon", utcLabel: "UTC+6:30" },
  { id: "tokyo", region: "အာရှ", nameMy: "တိုကျို", nameEn: "Tokyo", countryCode: "JP", flag: "🇯🇵", timeZone: "Asia/Tokyo", utcLabel: "UTC+9" },
  { id: "osaka", region: "အာရှ", nameMy: "အိုဆာကာ", nameEn: "Osaka", countryCode: "JP", flag: "🇯🇵", timeZone: "Asia/Tokyo", utcLabel: "UTC+9" },
  { id: "seoul", region: "အာရှ", nameMy: "ဆိုးလ်", nameEn: "Seoul", countryCode: "KR", flag: "🇰🇷", timeZone: "Asia/Seoul", utcLabel: "UTC+9" },
  { id: "busan", region: "အာရှ", nameMy: "ဘူဆန်", nameEn: "Busan", countryCode: "KR", flag: "🇰🇷", timeZone: "Asia/Seoul", utcLabel: "UTC+9" },
  { id: "beijing", region: "အာရှ", nameMy: "ပေကျင်း", nameEn: "Beijing", countryCode: "CN", flag: "🇨🇳", timeZone: "Asia/Shanghai", utcLabel: "UTC+8" },
  { id: "shanghai", region: "အာရှ", nameMy: "ရှန်ဟိုင်း", nameEn: "Shanghai", countryCode: "CN", flag: "🇨🇳", timeZone: "Asia/Shanghai", utcLabel: "UTC+8" },
  { id: "kunming", region: "အာရှ", nameMy: "ကူမင်း", nameEn: "Kunming", countryCode: "CN", flag: "🇨🇳", timeZone: "Asia/Shanghai", utcLabel: "UTC+8" },
  { id: "guangzhou", region: "အာရှ", nameMy: "ကွမ်ကျိုး", nameEn: "Guangzhou", countryCode: "CN", flag: "🇨🇳", timeZone: "Asia/Shanghai", utcLabel: "UTC+8" },
  { id: "hongkong", region: "အာရှ", nameMy: "ဟောင်ကောင်", nameEn: "Hong Kong", countryCode: "HK", flag: "🇭🇰", timeZone: "Asia/Hong_Kong", utcLabel: "UTC+8" },
  { id: "macau", region: "အာရှ", nameMy: "မကာအို", nameEn: "Macau", countryCode: "MO", flag: "🇲🇴", timeZone: "Asia/Macau", utcLabel: "UTC+8" },
  { id: "taipei", region: "အာရှ", nameMy: "တိုင်ပေ", nameEn: "Taipei", countryCode: "TW", flag: "🇹🇼", timeZone: "Asia/Taipei", utcLabel: "UTC+8" },
  { id: "singapore", region: "အာရှ", nameMy: "စင်ကာပူ", nameEn: "Singapore", countryCode: "SG", flag: "🇸🇬", timeZone: "Asia/Singapore", utcLabel: "UTC+8" },
  { id: "kualalumpur", region: "အာရှ", nameMy: "ကွာလာလမ်ပူ", nameEn: "Kuala Lumpur", countryCode: "MY", flag: "🇲🇾", timeZone: "Asia/Kuala_Lumpur", utcLabel: "UTC+8" },
  { id: "bangkok", region: "အာရှ", nameMy: "ဘန်ကောက်", nameEn: "Bangkok", countryCode: "TH", flag: "🇹🇭", timeZone: "Asia/Bangkok", utcLabel: "UTC+7" },
  { id: "chiangmai", region: "အာရှ", nameMy: "ချင်းမိုင်", nameEn: "Chiang Mai", countryCode: "TH", flag: "🇹🇭", timeZone: "Asia/Bangkok", utcLabel: "UTC+7" },
  { id: "hanoi", region: "အာရှ", nameMy: "ဟနွိုင်း", nameEn: "Hanoi", countryCode: "VN", flag: "🇻🇳", timeZone: "Asia/Ho_Chi_Minh", utcLabel: "UTC+7" },
  { id: "hochiminh", region: "အာရှ", nameMy: "ဟိုချီမင်း", nameEn: "Ho Chi Minh", countryCode: "VN", flag: "🇻🇳", timeZone: "Asia/Ho_Chi_Minh", utcLabel: "UTC+7" },
  { id: "vientiane", region: "အာရှ", nameMy: "ဗီယင်ကျန်း", nameEn: "Vientiane", countryCode: "LA", flag: "🇱🇦", timeZone: "Asia/Vientiane", utcLabel: "UTC+7" },
  { id: "phnompenh", region: "အာရှ", nameMy: "ဖနွမ်းပင်", nameEn: "Phnom Penh", countryCode: "KH", flag: "🇰🇭", timeZone: "Asia/Phnom_Penh", utcLabel: "UTC+7" },
  { id: "jakarta", region: "အာရှ", nameMy: "ဂျကာတာ", nameEn: "Jakarta", countryCode: "ID", flag: "🇮🇩", timeZone: "Asia/Jakarta", utcLabel: "UTC+7" },
  { id: "bali", region: "အာရှ", nameMy: "ဘာလီ", nameEn: "Bali", countryCode: "ID", flag: "🇮🇩", timeZone: "Asia/Makassar", utcLabel: "UTC+8" },
  { id: "manila", region: "အာရှ", nameMy: "မနီလာ", nameEn: "Manila", countryCode: "PH", flag: "🇵🇭", timeZone: "Asia/Manila", utcLabel: "UTC+8" },
  { id: "newdelhi", region: "အာရှ", nameMy: "နယူးဒေလီ", nameEn: "New Delhi", countryCode: "IN", flag: "🇮🇳", timeZone: "Asia/Kolkata", utcLabel: "UTC+5:30" },
  { id: "mumbai", region: "အာရှ", nameMy: "မွမ်ဘိုင်း", nameEn: "Mumbai", countryCode: "IN", flag: "🇮🇳", timeZone: "Asia/Kolkata", utcLabel: "UTC+5:30" },
  { id: "dhaka", region: "အာရှ", nameMy: "ဒါကာ", nameEn: "Dhaka", countryCode: "BD", flag: "🇧🇩", timeZone: "Asia/Dhaka", utcLabel: "UTC+6" },
  { id: "colombo", region: "အာရှ", nameMy: "ကိုလံဘို", nameEn: "Colombo", countryCode: "LK", flag: "🇱🇰", timeZone: "Asia/Colombo", utcLabel: "UTC+5:30" },
  { id: "kathmandu", region: "အာရှ", nameMy: "ခတ္တမန္ဒူ", nameEn: "Kathmandu", countryCode: "NP", flag: "🇳🇵", timeZone: "Asia/Kathmandu", utcLabel: "UTC+5:45" },
  { id: "islamabad", region: "အာရှ", nameMy: "အစ္စလာမာဘတ်", nameEn: "Islamabad", countryCode: "PK", flag: "🇵🇰", timeZone: "Asia/Karachi", utcLabel: "UTC+5" },
  { id: "tashkent", region: "အာရှ", nameMy: "တာ့ရှ်ကင့်", nameEn: "Tashkent", countryCode: "UZ", flag: "🇺🇿", timeZone: "Asia/Tashkent", utcLabel: "UTC+5" },
  { id: "almaty", region: "အာရှ", nameMy: "အယ်လ်မာတီ", nameEn: "Almaty", countryCode: "KZ", flag: "🇰🇿", timeZone: "Asia/Almaty", utcLabel: "UTC+5" },
  { id: "ulaanbaatar", region: "အာရှ", nameMy: "အူလန်ဘာတာ", nameEn: "Ulaanbaatar", countryCode: "MN", flag: "🇲🇳", timeZone: "Asia/Ulaanbaatar", utcLabel: "UTC+8" },

  // ၂။ အရှေ့အလယ်ပိုင်း (၁၄ မြို့)
  { id: "dubai", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ဒူဘိုင်း", nameEn: "Dubai", countryCode: "AE", flag: "🇦🇪", timeZone: "Asia/Dubai", utcLabel: "UTC+4" },
  { id: "abudhabi", region: "အရှေ့အလယ်ပိုင်း", nameMy: "အဘူဒါဘီ", nameEn: "Abu Dhabi", countryCode: "AE", flag: "🇦🇪", timeZone: "Asia/Dubai", utcLabel: "UTC+4" },
  { id: "doha", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ဒိုဟာ", nameEn: "Doha", countryCode: "QA", flag: "🇶🇦", timeZone: "Asia/Qatar", utcLabel: "UTC+3" },
  { id: "riyadh", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ရီယာ့ဒ်", nameEn: "Riyadh", countryCode: "SA", flag: "🇸🇦", timeZone: "Asia/Riyadh", utcLabel: "UTC+3" },
  { id: "jeddah", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ဂျစ်ဒါ", nameEn: "Jeddah", countryCode: "SA", flag: "🇸🇦", timeZone: "Asia/Riyadh", utcLabel: "UTC+3" },
  { id: "muscat", region: "အရှေ့အလယ်ပိုင်း", nameMy: "မတ်စ်ကတ်", nameEn: "Muscat", countryCode: "OM", flag: "🇴🇲", timeZone: "Asia/Muscat", utcLabel: "UTC+4" },
  { id: "kuwait", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ကူဝိတ်", nameEn: "Kuwait City", countryCode: "KW", flag: "🇰🇼", timeZone: "Asia/Kuwait", utcLabel: "UTC+3" },
  { id: "manama", region: "အရှေ့အလယ်ပိုင်း", nameMy: "မနာမာ", nameEn: "Manama", countryCode: "BH", flag: "🇧🇭", timeZone: "Asia/Bahrain", utcLabel: "UTC+3" },
  { id: "amman", region: "အရှေ့အလယ်ပိုင်း", nameMy: "အမ်မန်", nameEn: "Amman", countryCode: "JO", flag: "🇯🇴", timeZone: "Asia/Amman", utcLabel: "UTC+3" },
  { id: "beirut", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ဘေရွတ်", nameEn: "Beirut", countryCode: "LB", flag: "🇱🇧", timeZone: "Asia/Beirut", utcLabel: "UTC+2" },
  { id: "telaviv", region: "အရှေ့အလယ်ပိုင်း", nameMy: "တဲလ်အဗီး", nameEn: "Tel Aviv", countryCode: "IL", flag: "🇮🇱", timeZone: "Asia/Jerusalem", utcLabel: "UTC+2" },
  { id: "tehran", region: "အရှေ့အလယ်ပိုင်း", nameMy: "တီဟီရန်", nameEn: "Tehran", countryCode: "IR", flag: "🇮🇷", timeZone: "Asia/Tehran", utcLabel: "UTC+3:30" },
  { id: "baghdad", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ဘဂ္ဂဒက်", nameEn: "Baghdad", countryCode: "IQ", flag: "🇮🇶", timeZone: "Asia/Baghdad", utcLabel: "UTC+3" },
  { id: "baku", region: "အရှေ့အလယ်ပိုင်း", nameMy: "ဘာကူ", nameEn: "Baku", countryCode: "AZ", flag: "🇦🇿", timeZone: "Asia/Baku", utcLabel: "UTC+4" },

  // ၃။ ဥရောပ (၂၈ မြို့)
  { id: "london", region: "ဥရောပ", nameMy: "လန်ဒန်", nameEn: "London", countryCode: "GB", flag: "🇬🇧", timeZone: "Europe/London", utcLabel: "UTC+0" },
  { id: "manchester", region: "ဥရောပ", nameMy: "မန်ချက်စတာ", nameEn: "Manchester", countryCode: "GB", flag: "🇬🇧", timeZone: "Europe/London", utcLabel: "UTC+0" },
  { id: "dublin", region: "ဥရောပ", nameMy: "ဒပ်ဗလင်", nameEn: "Dublin", countryCode: "IE", flag: "🇮🇪", timeZone: "Europe/Dublin", utcLabel: "UTC+0" },
  { id: "paris", region: "ဥရောပ", nameMy: "ပဲရစ်", nameEn: "Paris", countryCode: "FR", flag: "🇫🇷", timeZone: "Europe/Paris", utcLabel: "UTC+1" },
  { id: "berlin", region: "ဥရောပ", nameMy: "ဘာလင်", nameEn: "Berlin", countryCode: "DE", flag: "🇩🇪", timeZone: "Europe/Berlin", utcLabel: "UTC+1" },
  { id: "frankfurt", region: "ဥရောပ", nameMy: "ဖရန့်ဖတ်", nameEn: "Frankfurt", countryCode: "DE", flag: "🇩🇪", timeZone: "Europe/Berlin", utcLabel: "UTC+1" },
  { id: "munich", region: "ဥရောပ", nameMy: "မြူးနစ်", nameEn: "Munich", countryCode: "DE", flag: "🇩🇪", timeZone: "Europe/Berlin", utcLabel: "UTC+1" },
  { id: "rome", region: "ဥရောပ", nameMy: "ရောမ", nameEn: "Rome", countryCode: "IT", flag: "🇮🇹", timeZone: "Europe/Rome", utcLabel: "UTC+1" },
  { id: "milan", region: "ဥရောပ", nameMy: "မီလန်", nameEn: "Milan", countryCode: "IT", flag: "🇮🇹", timeZone: "Europe/Rome", utcLabel: "UTC+1" },
  { id: "madrid", region: "ဥရောပ", nameMy: "မက်ဒရစ်", nameEn: "Madrid", countryCode: "ES", flag: "🇪🇸", timeZone: "Europe/Madrid", utcLabel: "UTC+1" },
  { id: "barcelona", region: "ဥရောပ", nameMy: "ဘာစီလိုနာ", nameEn: "Barcelona", countryCode: "ES", flag: "🇪🇸", timeZone: "Europe/Madrid", utcLabel: "UTC+1" },
  { id: "lisbon", region: "ဥရောပ", nameMy: "လစ္စဘွန်း", nameEn: "Lisbon", countryCode: "PT", flag: "🇵🇹", timeZone: "Europe/Lisbon", utcLabel: "UTC+0" },
  { id: "amsterdam", region: "ဥရောပ", nameMy: "အမ်စတာဒမ်", nameEn: "Amsterdam", countryCode: "NL", flag: "🇳🇱", timeZone: "Europe/Amsterdam", utcLabel: "UTC+1" },
  { id: "brussels", region: "ဥရောပ", nameMy: "ဘရပ်ဆဲလ်", nameEn: "Brussels", countryCode: "BE", flag: "🇧🇪", timeZone: "Europe/Brussels", utcLabel: "UTC+1" },
  { id: "zurich", region: "ဥရောပ", nameMy: "ဇူးရစ်", nameEn: "Zurich", countryCode: "CH", flag: "🇨🇭", timeZone: "Europe/Zurich", utcLabel: "UTC+1" },
  { id: "geneva", region: "ဥရောပ", nameMy: "ဂျီနီဗာ", nameEn: "Geneva", countryCode: "CH", flag: "🇨🇭", timeZone: "Europe/Zurich", utcLabel: "UTC+1" },
  { id: "vienna", region: "ဥရောပ", nameMy: "ဗီယင်နာ", nameEn: "Vienna", countryCode: "AT", flag: "🇦🇹", timeZone: "Europe/Vienna", utcLabel: "UTC+1" },
  { id: "prague", region: "ဥရောပ", nameMy: "ပရာ့ဂ်", nameEn: "Prague", countryCode: "CZ", flag: "🇨🇿", timeZone: "Europe/Prague", utcLabel: "UTC+1" },
  { id: "warsaw", region: "ဥရောပ", nameMy: "ဝါဆော", nameEn: "Warsaw", countryCode: "PL", flag: "🇵🇱", timeZone: "Europe/Warsaw", utcLabel: "UTC+1" },
  { id: "stockholm", region: "ဥရောပ", nameMy: "စတော့ဟုမ်း", nameEn: "Stockholm", countryCode: "SE", flag: "🇸🇪", timeZone: "Europe/Stockholm", utcLabel: "UTC+1" },
  { id: "oslo", region: "ဥရောပ", nameMy: "အော်စလို", nameEn: "Oslo", countryCode: "NO", flag: "🇳🇴", timeZone: "Europe/Oslo", utcLabel: "UTC+1" },
  { id: "copenhagen", region: "ဥရောပ", nameMy: "ကိုပင်ဟေဂင်", nameEn: "Copenhagen", countryCode: "DK", flag: "🇩🇰", timeZone: "Europe/Copenhagen", utcLabel: "UTC+1" },
  { id: "helsinki", region: "ဥရောပ", nameMy: "ဟယ်လ်ဆင်ကီ", nameEn: "Helsinki", countryCode: "FI", flag: "🇫🇮", timeZone: "Europe/Helsinki", utcLabel: "UTC+2" },
  { id: "athens", region: "ဥရောပ", nameMy: "အေသင်", nameEn: "Athens", countryCode: "GR", flag: "🇬🇷", timeZone: "Europe/Athens", utcLabel: "UTC+2" },
  { id: "istanbul", region: "ဥရောပ", nameMy: "အစ္စတန်ဘူလ်", nameEn: "Istanbul", countryCode: "TR", flag: "🇹🇷", timeZone: "Europe/Istanbul", utcLabel: "UTC+3" },
  { id: "bucharest", region: "ဥရောပ", nameMy: "ဘူခါရက်စ်", nameEn: "Bucharest", countryCode: "RO", flag: "🇷🇴", timeZone: "Europe/Bucharest", utcLabel: "UTC+2" },
  { id: "kyiv", region: "ဥရောပ", nameMy: "ကိယက်ဗ်", nameEn: "Kyiv", countryCode: "UA", flag: "🇺🇦", timeZone: "Europe/Kyiv", utcLabel: "UTC+2" },
  { id: "moscow", region: "ဥရောပ", nameMy: "မော်စကို", nameEn: "Moscow", countryCode: "RU", flag: "🇷🇺", timeZone: "Europe/Moscow", utcLabel: "UTC+3" },

  // ၄။ မြောက်အမေရိက (၂၂ မြို့)
  { id: "newyork", region: "မြောက်အမေရိက", nameMy: "နယူးယောက်", nameEn: "New York", countryCode: "US", flag: "🇺🇸", timeZone: "America/New_York", utcLabel: "UTC-5" },
  { id: "washington", region: "မြောက်အမေရိက", nameMy: "ဝါရှင်တန် ဒီစီ", nameEn: "Washington DC", countryCode: "US", flag: "🇺🇸", timeZone: "America/New_York", utcLabel: "UTC-5" },
  { id: "boston", region: "မြောက်အမေရိက", nameMy: "ဘော်စတွန်", nameEn: "Boston", countryCode: "US", flag: "🇺🇸", timeZone: "America/New_York", utcLabel: "UTC-5" },
  { id: "miami", region: "မြောက်အမေရိက", nameMy: "မိုင်ယာမီ", nameEn: "Miami", countryCode: "US", flag: "🇺🇸", timeZone: "America/New_York", utcLabel: "UTC-5" },
  { id: "atlanta", region: "မြောက်အမေရိက", nameMy: "အတ္တလန်တာ", nameEn: "Atlanta", countryCode: "US", flag: "🇺🇸", timeZone: "America/New_York", utcLabel: "UTC-5" },
  { id: "chicago", region: "မြောက်အမေရိက", nameMy: "ချီကာဂို", nameEn: "Chicago", countryCode: "US", flag: "🇺🇸", timeZone: "America/Chicago", utcLabel: "UTC-6" },
  { id: "dallas", region: "မြောက်အမေရိက", nameMy: "ဒါးလပ်စ်", nameEn: "Dallas", countryCode: "US", flag: "🇺🇸", timeZone: "America/Chicago", utcLabel: "UTC-6" },
  { id: "houston", region: "မြောက်အမေရိက", nameMy: "ဟူစတန်", nameEn: "Houston", countryCode: "US", flag: "🇺🇸", timeZone: "America/Chicago", utcLabel: "UTC-6" },
  { id: "denver", region: "မြောက်အမေရိက", nameMy: "ဒန်ဗာ", nameEn: "Denver", countryCode: "US", flag: "🇺🇸", timeZone: "America/Denver", utcLabel: "UTC-7" },
  { id: "phoenix", region: "မြောက်အမေရိက", nameMy: "ဖီးနစ်", nameEn: "Phoenix", countryCode: "US", flag: "🇺🇸", timeZone: "America/Phoenix", utcLabel: "UTC-7" },
  { id: "losangeles", region: "မြောက်အမေရိက", nameMy: "လော့စ်အိန်ဂျလိစ်", nameEn: "Los Angeles", countryCode: "US", flag: "🇺🇸", timeZone: "America/Los_Angeles", utcLabel: "UTC-8" },
  { id: "sanfrancisco", region: "မြောက်အမေရိက", nameMy: "ဆန်ဖရန်စစ္စကို", nameEn: "San Francisco", countryCode: "US", flag: "🇺🇸", timeZone: "America/Los_Angeles", utcLabel: "UTC-8" },
  { id: "seattle", region: "မြောက်အမေရိက", nameMy: "ဆီယက်တယ်", nameEn: "Seattle", countryCode: "US", flag: "🇺🇸", timeZone: "America/Los_Angeles", utcLabel: "UTC-8" },
  { id: "lasvegas", region: "မြောက်အမေရိက", nameMy: "လာ့စ်ဗီးဂတ်စ်", nameEn: "Las Vegas", countryCode: "US", flag: "🇺🇸", timeZone: "America/Los_Angeles", utcLabel: "UTC-8" },
  { id: "honolulu", region: "မြောက်အမေရိက", nameMy: "ဟိုနိုလူလူ (ဟာဝိုင်အီ)", nameEn: "Honolulu", countryCode: "US", flag: "🇺🇸", timeZone: "Pacific/Honolulu", utcLabel: "UTC-10" },
  { id: "anchorage", region: "မြောက်အမေရိက", nameMy: "အန်ကာရေ့ဂျ် (အလက်စကာ)", nameEn: "Anchorage", countryCode: "US", flag: "🇺🇸", timeZone: "America/Anchorage", utcLabel: "UTC-9" },
  { id: "toronto", region: "မြောက်အမေရိက", nameMy: "တိုရွန်တို", nameEn: "Toronto", countryCode: "CA", flag: "🇨🇦", timeZone: "America/Toronto", utcLabel: "UTC-5" },
  { id: "montreal", region: "မြောက်အမေရိက", nameMy: "မွန်ထရီရယ်", nameEn: "Montreal", countryCode: "CA", flag: "🇨🇦", timeZone: "America/Toronto", utcLabel: "UTC-5" },
  { id: "vancouver", region: "မြောက်အမေရိက", nameMy: "ဗန်ကူးဗား", nameEn: "Vancouver", countryCode: "CA", flag: "🇨🇦", timeZone: "America/Vancouver", utcLabel: "UTC-8" },
  { id: "calgary", region: "မြောက်အမေရိက", nameMy: "ကယ်လ်ဂရီ", nameEn: "Calgary", countryCode: "CA", flag: "🇨🇦", timeZone: "America/Edmonton", utcLabel: "UTC-7" },
  { id: "mexicocity", region: "မြောက်အမေရိက", nameMy: "မက္ကဆီကိုစီးတီး", nameEn: "Mexico City", countryCode: "MX", flag: "🇲🇽", timeZone: "America/Mexico_City", utcLabel: "UTC-6" },
  { id: "panamacity", region: "မြောက်အမေရိက", nameMy: "ပနားမားစီးတီး", nameEn: "Panama City", countryCode: "PA", flag: "🇵🇦", timeZone: "America/Panama", utcLabel: "UTC-5" },

  // ၅။ တောင်အမေရိက (၁၂ မြို့)
  { id: "saopaulo", region: "တောင်အမေရိက", nameMy: "ဆောပိုလို", nameEn: "Sao Paulo", countryCode: "BR", flag: "🇧🇷", timeZone: "America/Sao_Paulo", utcLabel: "UTC-3" },
  { id: "riodejaneiro", region: "တောင်အမေရိက", nameMy: "ရီယိုဒီဂျနေရိုး", nameEn: "Rio de Janeiro", countryCode: "BR", flag: "🇧🇷", timeZone: "America/Sao_Paulo", utcLabel: "UTC-3" },
  { id: "brasilia", region: "တောင်အမေရိက", nameMy: "ဘရာစီးလီးယား", nameEn: "Brasilia", countryCode: "BR", flag: "🇧🇷", timeZone: "America/Sao_Paulo", utcLabel: "UTC-3" },
  { id: "buenosaires", region: "တောင်အမေရိက", nameMy: "ဗျူနိုအေးရိစ်", nameEn: "Buenos Aires", countryCode: "AR", flag: "🇦🇷", timeZone: "America/Argentina/Buenos_Aires", utcLabel: "UTC-3" },
  { id: "santiago", region: "တောင်အမေရိက", nameMy: "ဆန်တီယာဂို", nameEn: "Santiago", countryCode: "CL", flag: "🇨🇱", timeZone: "America/Santiago", utcLabel: "UTC-4" },
  { id: "lima", region: "တောင်အမေရိက", nameMy: "လီမာ", nameEn: "Lima", countryCode: "PE", flag: "🇵🇪", timeZone: "America/Lima", utcLabel: "UTC-5" },
  { id: "bogota", region: "တောင်အမေရိက", nameMy: "ဘိုဂိုတာ", nameEn: "Bogota", countryCode: "CO", flag: "🇨🇴", timeZone: "America/Bogota", utcLabel: "UTC-5" },
  { id: "caracas", region: "တောင်အမေရိက", nameMy: "ကာရာကတ်စ်", nameEn: "Caracas", countryCode: "VE", flag: "🇻🇪", timeZone: "America/Caracas", utcLabel: "UTC-4" },
  { id: "quito", region: "တောင်အမေရိက", nameMy: "ကွီတို", nameEn: "Quito", countryCode: "EC", flag: "🇪🇨", timeZone: "America/Guayaquil", utcLabel: "UTC-5" },
  { id: "montevideo", region: "တောင်အမေရိက", nameMy: "မွန်တီဗီဒီယို", nameEn: "Montevideo", countryCode: "UY", flag: "🇺🇾", timeZone: "America/Montevideo", utcLabel: "UTC-3" },
  { id: "lapaz", region: "တောင်အမေရိက", nameMy: "လာပက်ဇ်", nameEn: "La Paz", countryCode: "BO", flag: "🇧🇴", timeZone: "America/La_Paz", utcLabel: "UTC-4" },
  { id: "asuncion", region: "တောင်အမေရိက", nameMy: "အာဆွန်စီယွန်", nameEn: "Asuncion", countryCode: "PY", flag: "🇵🇾", timeZone: "America/Asuncion", utcLabel: "UTC-4" },

  // ၆။ သမုဒ္ဒရာပိုင်း (၁၂ မြို့)
  { id: "sydney", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ဆစ်ဒနီ", nameEn: "Sydney", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Sydney", utcLabel: "UTC+10" },
  { id: "melbourne", region: "သမုဒ္ဒရာပိုင်း", nameMy: "မဲလ်ဘုန်း", nameEn: "Melbourne", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Melbourne", utcLabel: "UTC+10" },
  { id: "brisbane", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ဘရစ္စဘိန်း", nameEn: "Brisbane", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Brisbane", utcLabel: "UTC+10" },
  { id: "perth", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ပါ့သ်", nameEn: "Perth", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Perth", utcLabel: "UTC+8" },
  { id: "adelaide", region: "သမုဒ္ဒရာပိုင်း", nameMy: "အက်ဒလိတ်", nameEn: "Adelaide", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Adelaide", utcLabel: "UTC+9:30" },
  { id: "canberra", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ကင်ဘာရာ", nameEn: "Canberra", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Sydney", utcLabel: "UTC+10" },
  { id: "darwin", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ဒါဝင်", nameEn: "Darwin", countryCode: "AU", flag: "🇦🇺", timeZone: "Australia/Darwin", utcLabel: "UTC+9:30" },
  { id: "auckland", region: "သမုဒ္ဒရာပိုင်း", nameMy: "အော့ကလန်", nameEn: "Auckland", countryCode: "NZ", flag: "🇳🇿", timeZone: "Pacific/Auckland", utcLabel: "UTC+12" },
  { id: "wellington", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ဝယ်လင်တန်", nameEn: "Wellington", countryCode: "NZ", flag: "🇳🇿", timeZone: "Pacific/Auckland", utcLabel: "UTC+12" },
  { id: "christchurch", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ခရိုက်ချပ်ချ်", nameEn: "Christchurch", countryCode: "NZ", flag: "🇳🇿", timeZone: "Pacific/Auckland", utcLabel: "UTC+12" },
  { id: "suva", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ဆူဗာ (ဖီဂျီ)", nameEn: "Suva", countryCode: "FJ", flag: "🇫🇯", timeZone: "Pacific/Fiji", utcLabel: "UTC+12" },
  { id: "portmoresby", region: "သမုဒ္ဒရာပိုင်း", nameMy: "ပို့တ်မောစဘီ", nameEn: "Port Moresby", countryCode: "PG", flag: "🇵🇬", timeZone: "Pacific/Port_Moresby", utcLabel: "UTC+10" },

  // ၇။ အာဖရိက (၁၄ မြို့)
  { id: "cairo", region: "အာဖရိက", nameMy: "ကိုင်ရို", nameEn: "Cairo", countryCode: "EG", flag: "🇪🇬", timeZone: "Africa/Cairo", utcLabel: "UTC+2" },
  { id: "alexandria", region: "အာဖရိက", nameMy: "အလက်ဇန္ဒြီးယား", nameEn: "Alexandria", countryCode: "EG", flag: "🇪🇬", timeZone: "Africa/Cairo", utcLabel: "UTC+2" },
  { id: "johannesburg", region: "အာဖရိက", nameMy: "ဂျိုဟန်နက်စ်ဘတ်", nameEn: "Johannesburg", countryCode: "ZA", flag: "🇿🇦", timeZone: "Africa/Johannesburg", utcLabel: "UTC+2" },
  { id: "capetown", region: "အာဖရိက", nameMy: "ကိပ်တောင်း", nameEn: "Cape Town", countryCode: "ZA", flag: "🇿🇦", timeZone: "Africa/Johannesburg", utcLabel: "UTC+2" },
  { id: "nairobi", region: "အာဖရိက", nameMy: "နိုင်ရိုဘီ", nameEn: "Nairobi", countryCode: "KE", flag: "🇰🇪", timeZone: "Africa/Nairobi", utcLabel: "UTC+3" },
  { id: "lagos", region: "အာဖရိက", nameMy: "လာဂို့စ်", nameEn: "Lagos", countryCode: "NG", flag: "🇳🇬", timeZone: "Africa/Lagos", utcLabel: "UTC+1" },
  { id: "abuja", region: "အာဖရိက", nameMy: "အဘူဂျာ", nameEn: "Abuja", countryCode: "NG", flag: "🇳🇬", timeZone: "Africa/Lagos", utcLabel: "UTC+1" },
  { id: "accra", region: "အာဖရိက", nameMy: "အက်ခရာ", nameEn: "Accra", countryCode: "GH", flag: "🇬🇭", timeZone: "Africa/Accra", utcLabel: "UTC+0" },
  { id: "casablanca", region: "အာဖရိက", nameMy: "ကာဆာဘလန်ကာ", nameEn: "Casablanca", countryCode: "MA", flag: "🇲🇦", timeZone: "Africa/Casablanca", utcLabel: "UTC+1" },
  { id: "algiers", region: "အာဖရိက", nameMy: "အယ်လ်ဂျီးယား", nameEn: "Algiers", countryCode: "DZ", flag: "🇩🇿", timeZone: "Africa/Algiers", utcLabel: "UTC+1" },
  { id: "tunis", region: "အာဖရိက", nameMy: "တူးနစ်", nameEn: "Tunis", countryCode: "TN", flag: "🇹🇳", timeZone: "Africa/Tunis", utcLabel: "UTC+1" },
  { id: "addisababa", region: "အာဖရိက", nameMy: "အက်ဒစ်အဘာဘာ", nameEn: "Addis Ababa", countryCode: "ET", flag: "🇪🇹", timeZone: "Africa/Addis_Ababa", utcLabel: "UTC+3" },
  { id: "daressalaam", region: "အာဖရိက", nameMy: "ဒါရက်စ်ဆလမ်", nameEn: "Dar es Salaam", countryCode: "TZ", flag: "🇹🇿", timeZone: "Africa/Dar_es_Salaam", utcLabel: "UTC+3" },
  { id: "kampala", region: "အာဖရိက", nameMy: "ကမ်ပါလာ", nameEn: "Kampala", countryCode: "UG", flag: "🇺🇬", timeZone: "Africa/Kampala", utcLabel: "UTC+3" },

  // ၈။ အခြား / UTC (၃ မြို့)
  { id: "utc", region: "အခြား / UTC", nameMy: "ကမ္ဘာ့စံတော်ချိန် (UTC)", nameEn: "UTC", countryCode: "UTC", flag: "🌐", timeZone: "UTC", utcLabel: "UTC+0" },
  { id: "gmt", region: "အခြား / UTC", nameMy: "ဂရင်းနစ်စံတော်ချိန် (GMT)", nameEn: "GMT", countryCode: "GMT", flag: "🕰️", timeZone: "Europe/London", utcLabel: "GMT+0" },
  { id: "zulu", region: "အခြား / UTC", nameMy: "လေကြောင်း/ရေကြောင်း စံတော်ချိန် (Zulu)", nameEn: "Zulu Time", countryCode: "Z", flag: "🧭", timeZone: "UTC", utcLabel: "UTC+0" },
];

const REGION_ORDER = [
  "အာရှ",
  "အရှေ့အလယ်ပိုင်း",
  "ဥရောပ",
  "မြောက်အမေရိက",
  "တောင်အမေရိက",
  "သမုဒ္ဒရာပိုင်း",
  "အာဖရိက",
  "အခြား / UTC",
];

const WEEKDAYS_MY: Record<string, string> = {
  Sun: "တနင်္ဂနွေ",
  Mon: "တနင်္လာ",
  Tue: "အင်္ဂါ",
  Wed: "ဗုဒ္ဓဟူး",
  Thu: "ကြာသပတေး",
  Fri: "သောကြာ",
  Sat: "စနေ",
};

const FAV_KEY = "world-clock-favorites-v1";

function formatCityDateTime(now: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const hourNum = Number(get("hour")) % 24;
    const hourStr = String(hourNum).padStart(2, "0");
    const minStr = get("minute");
    const secStr = get("second");
    const dayStr = get("day");
    const monthStr = get("month");
    const yearStr = get("year");
    const weekday = WEEKDAYS_MY[get("weekday")] ?? get("weekday");
    const isDay = hourNum >= 6 && hourNum < 18;

    return {
      timeText: mmNum(`${hourStr}:${minStr}:${secStr}`),
      dateText: `${mmNum(`${dayStr}/${monthStr}/${yearStr}`)} ${weekday}`,
      isDay,
    };
  } catch {
    return {
      timeText: "--:--:--",
      dateText: "",
      isDay: true,
    };
  }
}

export function WorldClockPage() {
  const goHome = useGoHome();
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => readCache<string[]>(FAV_KEY) ?? ["yangon", "tokyo", "seoul", "singapore"]);
  const [expandedRegions, setExpandedRegions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeCache(FAV_KEY, next);
      return next;
    });
  }

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD_CITIES.filter((c) => {
      if (onlyFavorites && !favorites.includes(c.id)) return false;
      if (!q) return true;
      return (
        c.nameMy.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.countryCode.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
      );
    });
  }, [query, onlyFavorites, favorites]);

  const grouped = useMemo(() => {
    return REGION_ORDER.map((region) => ({
      region,
      cities: filteredCities.filter((c) => c.region === region),
    })).filter((g) => g.cities.length > 0);
  }, [filteredCities]);

  async function handleShare() {
    const sampleCities = WORLD_CITIES.filter((c) => favorites.includes(c.id)).slice(0, 5);
    const list = sampleCities.length ? sampleCities : WORLD_CITIES.slice(0, 4);
    const lines = list.map((c) => {
      const dt = formatCityDateTime(now, c.timeZone);
      return `${c.flag} ${c.nameMy}: ${dt.timeText} (${dt.dateText})`;
    });
    const text = `🌍 ကမ္ဘာ့နာရီ\n${lines.join("\n")}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: "🌍 ကမ္ဘာ့နာရီ", text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success("ကမ္ဘာ့အချိန်စာရင်းကို Copy ကူးပြီးပါပြီ။");
    } catch {
      toast.info("မျှဝေရန် အဆင်သင့်ဖြစ်ပါပြီ။");
    }
  }

  return (
    <div className="min-h-screen bg-background pb-10">
      <header className="surface-header sticky top-0 z-30 px-4 py-3 shadow-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="ပင်မစာမျက်နှာ" onClick={goHome}>
            <ArrowLeft className="text-primary-foreground" />
          </Button>
          <Globe className="size-5 text-primary-foreground" />
          <h1 className="flex-1 text-base font-bold text-primary-foreground">ကမ္ဘာ့နာရီ</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <PageBanner />

        {/* Title & Action Buttons */}
        <section className="space-y-3 text-center">
          <div className="space-y-1">
            <h2 className="flex items-center justify-center gap-2 text-2xl font-extrabold text-foreground">
              <span>🌍</span> ကမ္ဘာ့နာရီ
            </h2>
            <p className="text-xs text-muted-foreground">ကမ္ဘာ့မြို့အသီးသီး၏ ရက်စွဲနှင့်အချိန် ပြသ</p>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button type="button" variant="outline" size="sm" className="gap-1.5 rounded-xl bg-card" onClick={() => void handleShare()}>
              <Share2 className="size-4" /> မျှဝေ
            </Button>
            <Button
              type="button"
              variant={onlyFavorites ? "default" : "outline"}
              size="sm"
              className="gap-1.5 rounded-xl"
              onClick={() => setOnlyFavorites((v) => !v)}
            >
              <Star className={`size-4 ${onlyFavorites ? "fill-current" : ""}`} />
              နှစ်သက်ရာများ ({mmNum(String(favorites.length))})
            </Button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="မြို့အမည် သို့မဟုတ် နိုင်ငံကုဒ်ဖြင့် ရှာဖွေပါ (ဥပမာ - Tokyo, JP, ဆိုးလ်)"
              className="h-11 rounded-xl bg-card pl-9 pr-9 text-sm shadow-card"
            />
            {query ? (
              <button
                type="button"
                aria-label="ရှင်းမည်"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </section>

        {/* Region Lists */}
        {grouped.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            {onlyFavorites
              ? "နှစ်သက်ရာ မြို့ မရွေးရသေးပါ။ မြို့ကတ်ပေါ်ရှိ ကြယ်ပွင့် (☆) ကို နှိပ်၍ မှတ်သားနိုင်ပါသည်။"
              : "ရှာဖွေသော မြို့ သို့မဟုတ် နိုင်ငံကုဒ် မတွေ့ပါ။"}
          </div>
        ) : (
          grouped.map(({ region, cities }) => {
            const isSearching = Boolean(query.trim()) || onlyFavorites;
            const isExpanded = isSearching || Boolean(expandedRegions[region]);
            const visibleCities = isExpanded ? cities : cities.slice(0, 4);
            const hasMore = !isSearching && cities.length > 4;

            return (
              <section key={region} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-foreground">{region}</h3>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                    {mmNum(String(cities.length))}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {visibleCities.map((city) => {
                    const dt = formatCityDateTime(now, city.timeZone);
                    const isFav = favorites.includes(city.id);
                    return (
                      <article
                        key={city.id}
                        className="rounded-2xl border border-border bg-card p-4 shadow-card transition hover:border-primary/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="text-xl">{city.flag}</span>
                            <span className="truncate text-base font-bold text-foreground">{city.nameMy}</span>
                            {dt.isDay ? (
                              <Sun className="size-4 shrink-0 text-amber-500" aria-label="နေ့" />
                            ) : (
                              <Moon className="size-4 shrink-0 text-indigo-500" aria-label="ည" />
                            )}
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              {city.countryCode}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label="နှစ်သက်ရာ မှတ်သားမည်"
                            onClick={() => toggleFavorite(city.id)}
                            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-amber-500"
                          >
                            <Star className={`size-4 ${isFav ? "fill-amber-400 text-amber-500" : ""}`} />
                          </button>
                        </div>

                        <p className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-foreground">
                          {dt.timeText}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {dt.dateText} · {city.utcLabel}
                        </p>
                      </article>
                    );
                  })}
                </div>

                {hasMore ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full rounded-xl bg-card text-xs font-bold"
                    onClick={() => setExpandedRegions((prev) => ({ ...prev, [region]: !prev[region] }))}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="size-4" /> လျှော့ပြမည်
                      </>
                    ) : (
                      <>
                        <ChevronDown className="size-4" /> ပိုမိုကြည့်ရှုမည် ({mmNum(String(cities.length - 4))} မြို့ ကျန်ရှိသည်)
                      </>
                    )}
                  </Button>
                ) : null}
              </section>
            );
          })
        )}

        {/* Highlights Card */}
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
            <Sparkles className="size-4 text-primary" /> ထူးခြားချက်များ
          </h3>
          <div className="space-y-2.5">
            <div className="flex items-start gap-3 rounded-xl border border-border/70 p-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Zap className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">ကမ္ဘာ့ဒေသ ၈ ခု၏ မြို့များ ပံ့ပိုး</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  အဓိက မြို့ {mmNum(String(WORLD_CITIES.length))} မြို့၏ ဒေသန္တရအချိန်ကို စုစည်းစာရင်းပြသ
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-border/70 p-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Clock className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">အချိန်ကို real-time ပြင်ဆင်</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  စက္ကန့်အလိုက် အလိုအလျောက် ပြင်ဆင်ပြီး အမြဲ နောက်ဆုံးအချိန် ပြသ
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-border/70 p-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">နေ့/ည icon ဖြင့် တစ်ချက်ကြည့်ဖော်ထုတ်</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  မြို့တစ်ခုစီသည် နေ့ဖြစ်မဖြစ် ည ဖြစ်မဖြစ်ကို icon ဖြင့် ချက်ချင်းခွဲခြား
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-border/70 p-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Globe className="size-4" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">မြို့အမည်/နိုင်ငံ code ဖြင့် ရှာဖွေ</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  ရည်ရွယ်သော မြို့ကို ထည့်သွင်းမှုတစ်ခုဖြင့် လျင်မြန်စွာ ကျဉ်းချုံ့
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How to use Card */}
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
          <h3 className="text-sm font-extrabold text-foreground">☰ အသုံးပြုနည်း</h3>
          <ol className="space-y-3">
            <li className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                ၁
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">မြို့စာရင်း စစ်ဆေး</p>
                <p className="text-xs text-muted-foreground">
                  ဒေသအလိုက် စီထားသော မြို့ card ဖြင့် လက်ရှိအချိန်နှင့် ရက်စွဲ ပြသ
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                ၂
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">ရှာဖွေကွက်တွင် မြို့ကို ကျဉ်းချုံ့</p>
                <p className="text-xs text-muted-foreground">
                  ရှာဖွေကွက်တွင် မြို့အမည် သို့မဟုတ် နိုင်ငံ code ထည့်၍ ပစ်မှတ်ကို ဖော်ထုတ်
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                ၃
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-foreground">ပိုမိုကြည့်ရှုဖြင့် အားလုံးပြသ</p>
                <p className="text-xs text-muted-foreground">
                  မြို့အရေအတွက်များသော ဒေသများကို ပိုမိုကြည့်ရှုခလုတ်ဖြင့် ကျန်ရှိသည်တို့ကိုလည်း ဖြန့်ပြ
                </p>
              </div>
            </li>
          </ol>
        </section>
      </main>
    </div>
  );
}
