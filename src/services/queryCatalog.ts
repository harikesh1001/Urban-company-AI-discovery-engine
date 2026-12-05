export interface DiscoveryQueryEntry {
  id: string;
  platform: "GOOGLE_PLAY" | "APPLE_APP_STORE" | "YOUTUBE" | "REDDIT" | "PUBLIC_WEB";
  category: string;
  query: string;
  language: "en" | "hi-Latn";
}

const BRAND_SEEDS = ["Urban Company", "UrbanClap"];
const CATEGORY_SEEDS = [
  "AC servicing",
  "AC repair",
  "home cleaning",
  "bathroom cleaning",
  "salon at home",
  "plumbing service",
  "electrician at home",
  "appliance repair",
];
const CITY_SEEDS = ["Delhi", "Bangalore", "Mumbai", "Hyderabad", "Pune"];
const BEHAVIOR_SEEDS = [
  "repeat booking",
  "never again",
  "switched local",
  "technician trust",
  "warranty support",
  "chatbot refund",
];

export function generateDiscoveryQueryCatalog(): DiscoveryQueryEntry[] {
  const entries: DiscoveryQueryEntry[] = [];
  let idx = 1;

  for (const brand of BRAND_SEEDS) {
    for (const cat of CATEGORY_SEEDS) {
      entries.push({
        id: `Q-${String(idx++).padStart(3, "0")}`,
        platform: "REDDIT",
        category: cat,
        query: `"${brand}" "${cat}"`,
        language: "en",
      });
    }
  }

  for (const cat of ["AC repair", "home cleaning", "plumber", "electrician"]) {
    for (const city of CITY_SEEDS) {
      entries.push({
        id: `Q-${String(idx++).padStart(3, "0")}`,
        platform: "YOUTUBE",
        category: cat,
        query: `Urban Company ${cat} ${city} review`,
        language: "en",
      });
    }
  }

  for (const beh of BEHAVIOR_SEEDS) {
    entries.push({
      id: `Q-${String(idx++).padStart(3, "0")}`,
      platform: "PUBLIC_WEB",
      category: "behavioral_repeat",
      query: `"Urban Company" ${beh}`,
      language: "en",
    });
  }

  entries.push(
    {
      id: `Q-${String(idx++).padStart(3, "0")}`,
      platform: "REDDIT",
      category: "hinglish_experience",
      query: `"Urban Company" OR "UrbanClap" "local" OR "paisa" OR "service"`,
      language: "hi-Latn",
    },
    {
      id: `Q-${String(idx++).padStart(3, "0")}`,
      platform: "GOOGLE_PLAY",
      category: "app_reviews",
      query: `com.urbanclap.urbanclap (NEWEST, HELPFULNESS, RATING)`,
      language: "en",
    },
    {
      id: `Q-${String(idx++).padStart(3, "0")}`,
      platform: "APPLE_APP_STORE",
      category: "app_reviews",
      query: `id=1032480595 storefronts=[in,ae,sg,sa,au,gb]`,
      language: "en",
    }
  );

  return entries;
}
