
const fs = require("fs");
const path = require("path");
const mammoth = require("mammoth");

const ROOT = process.cwd();
const RESUME_DIR = path.join(ROOT, "resumes");
const OUTPUT_DIR = path.join(ROOT, "src", "data");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "candidates.json");

const KEYWORDS = {
  LCA: [
    "life cycle assessment",
    "lca",
    "simaPro",
    "GaBi",
    "iso 14040",
    "iso 14044",
    "life cycle inventory",
    "lci",
    "environmental impact assessment",
    "carbon footprint",
    "environmental product declaration",
    "epd",
    "sustainability assessment",
    "impact assessment",
    "life cycle modelling",
    "life cycle modeling",
    "greenhouse gas",
    "ghg emissions",
    "ecoinvent",
  ],
  "UI/UX": [
    "figma",
    "adobe xd",
    "sketch",
    "wireframe",
    "wireframing",
    "prototyping",
    "prototype",
    "user research",
    "user experience",
    "ux design",
    "ui design",
    "user interface",
    "usability testing",
    "human-centered design",
    "design thinking",
    "interaction design",
    "visual design",
    "user journey",
    "information architecture",
    "usability",
    "persona",
    "high-fidelity",
  ],
};

const EDUCATION_TERMS = [
  "b.tech",
  "b.e.",
  "bachelor",
  "master",
  "m.tech",
  "m.sc",
  "m.sc.",
  "b.sc",
  "b.sc.",
  "mba",
  "ph.d",
  "phd",
  "diploma",
  "degree",
  "university",
  "college",
];


const PROJECT_HEADINGS = [
  "projects",
  "projects / deliverables",
  "projects/deliverables",
  "academic projects",
  "professional projects",
  "key projects",
  "selected projects",
  "project experience",
  "personal projects",
  "technical projects",
];


function normalizeText(text) {
  return text
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function findKeywordEvidence(text, keywords) {
  const lower = text.toLowerCase();
  const matches = [];

  for (const keyword of keywords) {
    const index = lower.indexOf(keyword.toLowerCase());

    if (index !== -1) {
      const start = Math.max(0, index - 100);
      const end = Math.min(text.length, index + keyword.length + 130);

      matches.push({
        keyword,
        evidence: text.slice(start, end).replace(/\s+/g, " ").trim(),
      });
    }
  }

  return matches;
}


function extractExperience(text) {
  const wordNumbers = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
  };

  const pattern =
    /\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:industry\s+|professional\s+|work\s+|relevant\s+)?experience\b/gi;

  const values = [];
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
    evidenceFound: values.length > 0,
  };
}


function extractEducation(text) {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);

  return lines
    .filter((line) =>
      EDUCATION_TERMS.some((term) =>
        line.toLowerCase().includes(term)
      )
    )
    .slice(0, 10);
}

function extractProjects(text) {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const results = [];
  let insideProjects = false;

  for (const line of lines) {
    const lower = line.toLowerCase();

    const isHeading = PROJECT_HEADINGS.some(
      (heading) => lower === heading || lower === heading + ":"
    );

    if (isHeading) {
      insideProjects = true;
      continue;
    }

    if (
      insideProjects &&
      /^(experience|education|skills|certifications|achievements|technical skills)\s*:?$/i.test(line)
    ) {
      insideProjects = false;
    }

    if (insideProjects && line.length > 12) {
      results.push(line);
    }
  }

  return results.slice(0, 12);
}

function classifyCandidate(lcaCount, uxCount) {
  if (lcaCount > 0 && uxCount > 0) return "both";
  if (lcaCount > 0) return "LCA";
  if (uxCount > 0) return "UI/UX";
  return "neither/uncertain";
}

async function processResume(file, index) {
  const candidateId = `C${String(index + 1).padStart(3, "0")}`;

  const candidate = {
    candidateId,
    sourceFile: file,
    extractionStatus: "success",
    warnings: [],
    skills: [],
    lcaEvidence: [],
    uiuxEvidence: [],
    experience: {
      years: null,
      explicitlyMentioned: false,
    },
    education: [],
    projects: [],
    classification: "neither/uncertain",
  };

  try {
    const filePath = path.join(RESUME_DIR, file);

    const result = await mammoth.extractRawText({ path: filePath });
    const text = normalizeText(result.value || "");

    if (result.messages.length) {
      candidate.warnings.push(
        ...result.messages.map((message) => message.message)
      );
    }

    if (!text || text.length < 20) {
      candidate.extractionStatus = "failed";
      candidate.warnings.push("No readable resume text was extracted.");
      return candidate;
    }

    const lcaMatches = findKeywordEvidence(text, KEYWORDS.LCA);
    const uxMatches = findKeywordEvidence(text, KEYWORDS["UI/UX"]);

    candidate.lcaEvidence = lcaMatches;
    candidate.uiuxEvidence = uxMatches;

    candidate.skills = [
      ...new Set([
        ...lcaMatches.map((item) => item.keyword),
        ...uxMatches.map((item) => item.keyword),
      ]),
    ];

    const experience = extractExperience(text);

    candidate.experience = {
      years: experience.years,
      explicitlyMentioned: experience.evidenceFound,
    };

    candidate.education = extractEducation(text);
    candidate.projects = extractProjects(text);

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

    candidate.classification = classifyCandidate(
      lcaMatches.length,
      uxMatches.length
    );

    return candidate;
  } catch (error) {
    candidate.extractionStatus = "failed";
    candidate.warnings.push(
      error instanceof Error ? error.message : "Unknown extraction error"
    );

    return candidate;
  }
}

async function main() {
  if (!fs.existsSync(RESUME_DIR)) {
    throw new Error("The resumes folder was not found.");
  }

  const files = fs
    .readdirSync(RESUME_DIR)
    .filter((file) => file.toLowerCase().endsWith(".docx"))
    .sort();

  if (!files.length) {
    throw new Error("No DOCX resumes were found.");
  }

  console.log(`Found ${files.length} DOCX resumes.`);
  console.log("Starting extraction...\n");

  const candidates = [];

  for (let i = 0; i < files.length; i++) {
    const candidate = await processResume(files[i], i);

    candidates.push(candidate);

    console.log(
      `${candidate.candidateId} | ${candidate.extractionStatus} | ${candidate.sourceFile}`
    );
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const summary = {
    generatedAt: new Date().toISOString(),
    totalFiles: files.length,
    successfullyProcessed: candidates.filter(
      (candidate) => candidate.extractionStatus === "success"
    ).length,
    failed: candidates.filter(
      (candidate) => candidate.extractionStatus === "failed"
    ).length,
    candidates,
  };

  fs.writeFileSync(
    OUTPUT_FILE,
    JSON.stringify(summary, null, 2),
    "utf8"
  );

  console.log("\nExtraction completed.");
  console.log(`Total: ${summary.totalFiles}`);
  console.log(`Successful: ${summary.successfullyProcessed}`);
  console.log(`Failed: ${summary.failed}`);
  console.log(`Output: ${OUTPUT_FILE}`);
}

main().catch((error) => {
  console.error("Processing failed:", error);
  process.exit(1);
});
