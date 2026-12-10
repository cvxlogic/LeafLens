export type PlantEntry = {
  name: string;
  hindi: string;
  aliases: string[];
  article: string;
  care: string;
};

function entry(name: string, hindi: string, names: string, article: string, care: string): PlantEntry {
  return { name, hindi, aliases: names.split("|"), article, care };
}

// Light and watering notes are starting points. Check soil moisture and local conditions.
export const plants = [
  entry("Tomato", "टमाटर", "tamatar", "Tomato", "Give it a sunny spot and steady moisture. Support the stems as fruit develops."),
  entry("Potato", "आलू", "aloo|alu|patato", "Potato", "Use a deep container with drainage. Cover developing tubers with soil."),
  entry("Green Chilli", "हरी मिर्च", "hari mirch|chili|chilli", "Capsicum annuum", "Choose a warm, sunny spot. Let excess water drain from the pot."),
  entry("Brinjal", "बैंगन", "baingan|eggplant|aubergine", "Eggplant", "Grow in sun and support branches when the fruit becomes heavy."),
  entry("Okra", "भिंडी", "bhindi|ladyfinger|lady's finger", "Okra", "Give it warmth and sunlight. Pick young pods regularly."),
  entry("Tulsi", "तुलसी", "holy basil|tulasi", "Ocimum tenuiflorum", "Give it good light and drainage. Pinch growing tips for a bushier plant."),
  entry("Mint", "पुदीना", "pudina|podina", "Mentha", "Keep the soil lightly moist. A separate pot contains its spreading roots."),
  entry("Coriander", "धनिया", "dhaniya|dhania|cilantro", "Coriander", "Sow directly in the container. In hot weather, give it some afternoon shade."),
  entry("Curry Leaf", "करी पत्ता", "kadi patta|curry leaves|कड़ी पत्ता", "Curry tree", "Use a sunny spot and free-draining soil. Check moisture before watering."),
  entry("Lemongrass", "लेमनग्रास", "lemon grass|नींबू घास", "Cymbopogon citratus", "Give the clump sun and room to spread. Water when the surface begins to dry."),
  entry("Lemon", "नींबू", "nimbu|neembu", "Lemon", "Use a sunny position and a pot with drainage holes. Water deeply when needed."),
  entry("Guava", "अमरूद", "amrood|amrud", "Psidium guajava", "Choose a sunny spot. Give young trees regular moisture while they establish."),
  entry("Papaya", "पपीता", "papita|papeeta", "Papaya", "Choose a warm, sheltered spot with good drainage. Avoid standing water."),
  entry("Rose", "गुलाब", "gulab|gulaab", "Rose", "Choose good light and airflow. Water the soil and remove spent flowers."),
  entry("Hibiscus", "गुड़हल", "gudhal|gurhal|गुड़हल", "Hibiscus rosa-sinensis", "Tropical hibiscus likes warmth and good light. Check potted plants frequently in summer."),
  entry("Marigold", "गेंदा", "genda|gainda", "Tagetes", "Grow in sun and remove faded flowers to encourage more blooms."),
  entry("Money Plant", "मनी प्लांट", "golden pothos|pothos", "Epipremnum aureum", "For golden pothos, use bright indirect light. Let the surface dry before watering."),
  entry("Aloe Vera", "घृतकुमारी", "aloe|gwarpatha|ग्वारपाठा", "Aloe vera", "Use a fast-draining mix. Let the soil dry between waterings."),
  entry("Snake Plant", "स्नेक प्लांट", "sansevieria|mother-in-law's tongue", "Dracaena trifasciata", "Use a draining pot and let the mix dry between waterings."),
  entry("Neem", "नीम", "nim", "Azadirachta indica", "Give this tree sun and space. Protect a young plant from cold."),
];

function normalize(value: string) {
  return value.normalize("NFC").trim().toLowerCase();
}

export function matchPlants(query: string, exact = false) {
  const key = normalize(query);
  return plants.filter(p => [p.name, p.hindi, p.article, ...p.aliases].some(value =>
    exact ? normalize(value) === key : normalize(value).includes(key)
  ));
}

type Species = { canonicalName?: string; kingdom?: string; rank?: string };

export async function searchOnline(query: string, signal: AbortSignal): Promise<string[]> {
  const params = new URLSearchParams({ q: query, highertaxon_key: "6", rank: "SPECIES", limit: "30" });
  const response = await fetch("https://api.gbif.org/v1/species/search?" + params, { signal });
  if (!response.ok) throw new Error("Search unavailable");
  const data: { results: Species[] } = await response.json();
  const names = data.results.filter(r => r.kingdom === "Plantae" && r.canonicalName)
    .map(r => r.canonicalName!);
  return [...new Set(names)].slice(0, 8);
}

export async function lookupInfo(title: string, signal: AbortSignal): Promise<string> {
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*",
    prop: "extracts", exintro: "1", explaintext: "1", exsentences: "2", redirects: "1", titles: title,
  });
  const response = await fetch("https://en.wikipedia.org/w/api.php?" + params, { signal });
  if (!response.ok) throw new Error("Profile unavailable");
  const data = await response.json();
  return data.query?.pages?.[0]?.extract?.trim() || "";
}
