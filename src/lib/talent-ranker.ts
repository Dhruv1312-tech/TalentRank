import mammoth from "mammoth";

const KEYWORDS = {
  LCA: [
    "life cycle assessment", "lca", "simapro", "gabi",
    "iso 14040", "iso 14044", "life cycle inventory",
    "environmental impact assessment", "carbon footprint",
    "environmental product declaration", "epd",
    "ecoinvent", "sustainability assessment",
    "greenhouse gas", "ghg emissions",
  ],
  "UI/UX": [
    "figma", "adobe xd", "sketch", "wireframe",
    "wireframing", "prototyping", "prototype",
    "user research", "user experience", "ux design",
    "ui design", "user interface", "usability testing",
    "human-centered design", "design thinking",
    "interaction design", "visual design", "user journey",
    "information architecture", "usability", "persona",
    "high-fidelity",
  ],
};

const EDUCATION_TERMS = [
  "b.tech", "b.e.", "bachelor", "master", "m.tech",
  "m.sc", "b.sc", "mba", "ph.d", "phd", "diploma",
  "degree", "university", "college",
];

const PROJECT_HEADINGS = [
  "projects", "projects / deliverables", "projects/deliverables",
  "academic projects", "professional projects", "key projects",
  "selected projects", "project experience", "personal projects",
  "technical projects",
];

const ROLE_CONFIG = {
  LCA: {
    name: "Life Cycle Assessment",
    keywords: [
      "life cycle assessment", "lca", "simapro", "gabi",
      "iso 14040", "iso 14044", "life cycle inventory",
      "environmental impact assessment", "carbon footprint",
      "environmental product declaration", "ecoinvent",
      "sustainability assessment", "greenhouse gas", "ghg emissions",
    ],
    education: [
      "environment", "environmental", "chemical", "civil",
      "sustainability", "ecology", "energy", "industrial",
    ],
  },
  "UI/UX": {
    name: "User Interface and User Experience Design",
    keywords: [
      "figma", "adobe xd", "sketch", "wireframe", "wireframing",
      "prototyping", "prototype", "user research", "user experience",
      "ux design", "ui design", "user interface", "usability testing",
      "design thinking", "interaction design", "visual design",
      "user journey", "information architecture", "persona",
    ],
    education: [
      "design", "graphic", "interaction", "multimedia",
      "psychology", "computer", "human computer interaction", "hci",
    ],
  },
};

function unique(items: string[]) {
  return [...new Set(items)];
}

function findKeywordEvidence(text: string, keywords: string[]) {
  const lower = text.toLowerCase();

  return keywords.flatMap((keyword) => {
    const index = lower.indexOf(keyword.toLowerCase());

    if (index === -1) return [];

    return [{
      keyword,
      evidence: text.slice(
        Math.max(0, index - 100),
        Math.min(text.length, index + keyword.length + 130)
      ).replace(/\s+/g, " ").trim(),
    }];
  });
}

function extractExperience(text: string) {
  const wordNumbers: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  };

  const pattern =
    /\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:industry\s+|professional\s+|work\s+|relevant\s+)?experience\b/gi;

  const values: number[] = [];
  let match;

  while ((match = pattern.exec(text)) !== null) {
    const raw = match[1].toLowerCase();
    const value = wordNumbers[raw] ?? Number(raw);

    if (Number.isFinite(value) && value >= 0 && value <= 60) {
      values.push(value);
    }
  }

  return {
    years: values.length ? Math.max(...values) : null,
    explicitlyMentioned: values.length > 0,
  };
}

function extractEducation(text: string) {
  return text.split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) =>
      EDUCATION_TERMS.some((term) => line.toLowerCase().includes(term))
    )
    .slice(0, 10);
}

function extractProjects(text: string) {
  const lines = text.split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const results: string[] = [];
  let insideProjects = false;

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (PROJECT_HEADINGS.some(
      (heading) => lower === heading || lower === heading + ":"
    )) {
      insideProjects = true;
      continue;
    }

    if (/^(experience|education|skills|certifications|achievements|technical skills)\s*:?$/i.test(line)) {
      insideProjects = false;
    }

    if (insideProjects && line.length > 12) results.push(line);
  }

  return results.slice(0, 12);
}

function classifyCandidate(lcaCount: number, uxCount: number) {
  if (lcaCount > 0 && uxCount > 0) return "both";
  if (lcaCount > 0) return "LCA";
  if (uxCount > 0) return "UI/UX";
  return "neither/uncertain";
}

export async function extractCandidate(
  buffer: Buffer,
  candidateId: string,
  sourceFile: string
) {
  const candidate = {
    candidateId,
    sourceFile,
    extractionStatus: "success",
    warnings: [] as string[],
    skills: [] as string[],
    lcaEvidence: [] as { keyword: string; evidence: string }[],
    uiuxEvidence: [] as { keyword: string; evidence: string }[],
    experience: {
      years: null as number | null,
      explicitlyMentioned: false,
    },
    education: [] as string[],
    projects: [] as string[],
    classification: "neither/uncertain",
  };

  try {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value
      .replace(/\r/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    candidate.warnings.push(
      ...result.messages.map((message) => message.message)
    );

    if (!text || text.length < 20) {
      candidate.extractionStatus = "failed";
      candidate.warnings.push("No readable resume text was extracted.");
      return candidate;
    }

    const lca = findKeywordEvidence(text, KEYWORDS.LCA);
    const ux = findKeywordEvidence(text, KEYWORDS["UI/UX"]);

    candidate.lcaEvidence = lca;
    candidate.uiuxEvidence = ux;
    candidate.skills = unique([
      ...lca.map((item) => item.keyword),
      ...ux.map((item) => item.keyword),
    ]);

    candidate.experience = extractExperience(text);
    candidate.education = extractEducation(text);
    candidate.projects = extractProjects(text);
    candidate.classification = classifyCandidate(lca.length, ux.length);

    if (!candidate.experience.explicitlyMentioned) {
      candidate.warnings.push(
        "Exact years of experience could not be reliably identified."
      );
    }

    if (!candidate.education.length) {
      candidate.warnings.push("Education details were not identified.");
    }

    if (!candidate.projects.length) {
      candidate.warnings.push(
        "A dedicated projects section could not be identified."
      );
    }

    return candidate;
  } catch (error) {
    candidate.extractionStatus = "failed";
    candidate.warnings.push(
      error instanceof Error ? error.message : "Unknown extraction error"
    );
    return candidate;
  }
}

function calculateScore(candidate: any, role: "LCA" | "UI/UX", config: any) {
  const evidence = role === "LCA"
    ? candidate.lcaEvidence
    : candidate.uiuxEvidence;

  const skillMatches = unique(
    (evidence || []).map((item: any) => item.keyword.toLowerCase())
  );

  const relevantProjects = (candidate.projects || []).filter(
    (project: string) => config.keywords.some(
      (keyword: string) => project.toLowerCase().includes(keyword.toLowerCase())
    )
  );

  const educationLines = candidate.education || [];

  const relevantEducation = educationLines.filter(
    (line: string) => config.education.some(
      (keyword: string) => line.toLowerCase().includes(keyword)
    )
  );

  const experienceYears = candidate.experience?.years;

  const breakdown = {
    relevantSkills: Math.min(skillMatches.length * 8, 40),
    relevantProjects: Math.min(relevantProjects.length * 8, 25),
    relevantEducation: relevantEducation.length
      ? 15
      : educationLines.length ? 5 : 0,
    explicitlyStatedExperience:
      experienceYears != null ? Math.min(experienceYears * 3, 15) : 0,
    profileCompleteness:
      candidate.extractionStatus === "success" &&
      (skillMatches.length > 0 || educationLines.length > 0 ||
        (candidate.projects || []).length > 0) ? 5 : 0,
  };

  const score = Object.values(breakdown).reduce(
    (total, value) => total + value, 0
  );

  const coverage = [
    skillMatches.length > 0,
    relevantProjects.length > 0,
    educationLines.length > 0,
    experienceYears != null,
  ].filter(Boolean).length;

  const missingInformation = [];

  if (!skillMatches.length) missingInformation.push("Relevant skills");
  if (!relevantProjects.length) missingInformation.push("Relevant projects");
  if (!educationLines.length) missingInformation.push("Education");
  if (experienceYears == null) missingInformation.push("Explicit experience");

  return {
    candidateId: candidate.candidateId,
    sourceFile: candidate.sourceFile,
    extractionStatus: candidate.extractionStatus,
    score,
    breakdown,
    matchedSkills: skillMatches,
    relevantProjects,
    relevantProjectCount: relevantProjects.length,
    relevantEducation,
    experienceYears,
    confidence: Math.round((coverage / 4) * 100),
    missingInformation,
    explanation: skillMatches.length
      ? `Matched ${skillMatches.length} relevant skill keywords and ${relevantProjects.length} relevant project entries.`
      : "No direct role-specific skill keywords were identified in the extracted resume.",
  };
}

function rankRole(candidates: any[], role: "LCA" | "UI/UX", config: any) {
  return candidates
    .filter((candidate) => candidate.extractionStatus === "success")
    .map((candidate) => calculateScore(candidate, role, config))
    .filter((candidate) =>
      candidate.matchedSkills.length > 0 ||
      candidate.relevantProjects.length > 0 ||
      candidate.relevantEducation.length > 0
    )
    .sort((a, b) =>
      b.score - a.score || a.candidateId.localeCompare(b.candidateId)
    )
    .map((candidate, index) => ({ rank: index + 1, ...candidate }));
}

export function rankCandidates(dataset: any) {
  const rankings: any = {
    generatedAt: new Date().toISOString(),
    methodology: {
      maximumScore: 100,
      weights: {
        relevantSkills: 40,
        relevantProjects: 25,
        relevantEducation: 15,
        explicitlyStatedExperience: 15,
        profileCompleteness: 5,
      },
      note: "Evidence-based initial ranking. Scores are based on extracted resume evidence, not verified candidate competence. Missing information is reported separately.",
    },
    totalResumes: dataset.totalFiles,
    successfullyProcessed: dataset.successfullyProcessed,
    failed: dataset.failed,
    roles: {},
  };

  for (const [role, config] of Object.entries(ROLE_CONFIG) as [ "LCA" | "UI/UX", any ][]) {
    const results = rankRole(dataset.candidates, role, config);

    rankings.roles[role] = {
      name: config.name,
      totalRanked: results.length,
      candidates: results,
    };
  }

  return rankings;
}