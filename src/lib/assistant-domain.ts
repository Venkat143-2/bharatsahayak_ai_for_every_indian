import type { Language } from "./translations";
import { schemeName, type Scheme } from "./scheme-types";

const topicTerms: Record<Scheme["category"], readonly string[]> = {
  Agriculture: ["farmer", "farm", "agriculture", "kisan", "किसान", "कृषि", "రైతు", "వ్యవసాయ"],
  Education: ["student", "scholarship", "education", "छात्र", "शिक्षा", "छात्रवृत्ति", "విద్యార్థి", "స్కాలర్", "విద్య"],
  "Women Empowerment": ["women", "woman", "female", "ujjwala", "महिला", "उज्ज्वला", "మహిళ", "ఉజ్జ్వల"],
  Healthcare: ["health", "hospital", "healthcare", "ayushman", "आयुष्मान", "स्वास्थ्य", "ఆరోగ్య"],
  Housing: ["housing", "house", "home", "pmay", "आवास", "घर", "గృహ", "ఇల్లు"],
  "Financial Assistance": ["bank", "jan dhan", "account", "financial", "बैंक", "खाता", "धन", "బ్యాంక్", "ఖాతా"],
  Employment: ["job", "work", "employment", "mgnrega", "रोजगार", "काम", "ఉపాధి", "పని"],
};

const copy: Record<Language, {
  intro: string;
  noMatch: string;
  beneficiaries: string;
  benefits: string;
  eligibility: string;
  documents: string;
  steps: string;
  verify: string;
}> = {
  en: {
    intro: "From the demonstration scheme directory:",
    noMatch: "I could not find a matching scheme in the current demonstration directory. Try asking about farmers, students, women, healthcare, housing, bank accounts, employment, documents, or a scheme by name.",
    beneficiaries: "Who it may support",
    benefits: "Listed support",
    eligibility: "What the listing says",
    documents: "Documents listed",
    steps: "Application steps listed",
    verify: "Please confirm current rules with the official source. This is not an eligibility decision or approval.",
  },
  hi: {
    intro: "प्रदर्शन योजना सूची के अनुसार:",
    noMatch: "मौजूदा प्रदर्शन सूची में मेल खाती योजना नहीं मिली। किसान, विद्यार्थी, महिलाएँ, स्वास्थ्य, आवास, बैंक खाता, रोज़गार, दस्तावेज़ या योजना के नाम से पूछें।",
    beneficiaries: "किसे सहायता मिल सकती है",
    benefits: "सूचीबद्ध सहायता",
    eligibility: "सूची में दी गई शर्तें",
    documents: "सूची में दिए गए दस्तावेज़",
    steps: "सूची में दिए गए आवेदन चरण",
    verify: "वर्तमान नियम आधिकारिक स्रोत से पुष्टि करें। यह पात्रता या मंज़ूरी का निर्णय नहीं है।",
  },
  te: {
    intro: "ప్రదర్శన పథకాల జాబితా ఆధారంగా:",
    noMatch: "ప్రస్తుత ప్రదర్శన జాబితాలో సరిపడే పథకం కనిపించలేదు. రైతులు, విద్యార్థులు, మహిళలు, ఆరోగ్యం, గృహం, బ్యాంక్ ఖాతా, ఉపాధి, పత్రాలు లేదా పథకం పేరుతో అడగండి.",
    beneficiaries: "ఎవరికి సహాయం అందవచ్చు",
    benefits: "జాబితాలోని సహాయం",
    eligibility: "జాబితాలో పేర్కొన్న నిబంధనలు",
    documents: "జాబితాలోని పత్రాలు",
    steps: "జాబితాలోని దరఖాస్తు దశలు",
    verify: "ప్రస్తుత నిబంధనలను అధికారిక మూలంలో నిర్ధారించండి. ఇది అర్హత లేదా ఆమోద నిర్ణయం కాదు.",
  },
};

function normalized(value: string): string {
  return value.toLocaleLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function findRelevantSchemes(question: string, schemes: Scheme[]): Scheme[] {
  const query = normalized(question);
  if (!query) return [];

  const categories = (Object.keys(topicTerms) as Scheme["category"][]).filter((category) =>
    topicTerms[category].some((term) => query.includes(normalized(term))),
  );

  if (categories.length > 0) {
    return schemes.filter((scheme) => categories.includes(scheme.category));
  }

  const exactMatches = schemes.filter((scheme) =>
    [scheme.slug.replaceAll("-", " "), scheme.name, scheme.nameHi, scheme.nameTe]
      .some((name) => normalized(name).length > 2 && query.includes(normalized(name))),
  );
  if (exactMatches.length > 0) return exactMatches;

  const asksForDetails = /document|paperwork|apply|application|दस्तावेज|कागज़|आवेदन|పత్రం|పత్రాలు|దరఖాస్తు/iu.test(question);
  return asksForDetails ? schemes : [];
}

export function buildDemoAnswer(question: string, language: Language, schemes: Scheme[]): string {
  const selected = findRelevantSchemes(question, schemes);
  const words = copy[language];

  if (selected.length === 0) return words.noMatch;

  const details = selected.map((scheme) => {
    const lines = [
      `### ${schemeName(scheme, language)}`,
      scheme.description,
      `- **${words.beneficiaries}:** ${scheme.targetBeneficiaries}`,
      `- **${words.benefits}:** ${scheme.benefits.join("; ")}`,
      `- **${words.eligibility}:** ${scheme.eligibilitySummary}`,
      `- **${words.documents}:** ${scheme.requiredDocuments.join("; ")}`,
      `- **${words.steps}:** ${scheme.applicationSteps.join(" ")}`,
    ];

    if (scheme.officialUrl.startsWith("https://") && scheme.officialSource) {
      lines.push(`- **${words.beneficiaries === "Who it may support" ? "Official source" : language === "hi" ? "आधिकारिक स्रोत" : "అధికారిక మూలం"}:** [${scheme.officialSource}](${scheme.officialUrl})`);
    }

    return lines.join("\n");
  });

  return [words.intro, ...details, words.verify].join("\n\n");
}