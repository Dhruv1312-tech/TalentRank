
const fs = require("fs");
const path = require("path");

const INPUT = path.join(__dirname, "../src/data/candidates.json");
const OUTPUT = path.join(__dirname, "../src/data/rankings.json");

const ROLE_CONFIG = {
  LCA: {
    name: "Life Cycle Assessment",
    keywords: [
      "life cycle assessment", "lca", "simapro", "gabi",
      "iso 14040", "iso 14044", "life cycle inventory",
      "environmental impact assessment", "carbon footprint",
      "environmental product declaration", "ecoinvent",
      "sustainability assessment", "greenhouse gas",
      "ghg emissions"
    ],
    education: [
      "environment", "environmental", "chemical",
      "civil", "sustainability", "ecology",
      "energy", "industrial"
    ]
  },

  "UI/UX": {
    name: "User Interface and User Experience Design",
    keywords: [
      "figma", "adobe xd", "sketch", "wireframe",
      "wireframing", "prototyping", "prototype",
      "user research", "user experience", "ux design",
      "ui design", "user interface", "usability testing",
      "design thinking", "interaction design",
      "visual design", "user journey",
      "information architecture", "persona"
    ],
    education: [
      "design", "graphic", "interaction",
      "multimedia", "psychology", "computer",
      "human computer interaction", "hci"
    ]
  }
};

function unique(items) {
  return [...new Set(items)];
}

function calculateScore(candidate, role, config) {
  const evidenceField =
    role === "LCA" ? candidate.lcaEvidence : candidate.uiuxEvidence;

  const skillMatches = unique(
    (evidenceField || []).map(item => item.keyword.toLowerCase())
  );

  const projectMatches = unique(
    (candidate.projects || []).flatMap(project =>
      config.keywords.filter(keyword =>
        project.toLowerCase().includes(keyword.toLowerCase())
      )
    )
  );

  const relevantProjects = (candidate.projects || []).filter(project =>
    config.keywords.some(keyword =>
      project.toLowerCase().includes(keyword.toLowerCase())
    )
  );

  const educationLines = candidate.education || [];

  const relevantEducation = educationLines.filter(line =>
    config.education.some(keyword =>
      line.toLowerCase().includes(keyword)
    )
  );

  const experienceYears = candidate.experience?.years;

  // Transparent scoring: maximum 100 points.
  const skillScore = Math.min(skillMatches.length * 8, 40);

  const projectScore = Math.min(
    relevantProjects.length * 8,
    25
  );

  const educationScore = relevantEducation.length
    ? 15
    : educationLines.length
      ? 5
      : 0;

  const experienceScore =
    experienceYears !== null && experienceYears !== undefined
      ? Math.min(experienceYears * 3, 15)
      : 0;

  const completenessScore =
    candidate.extractionStatus === "success" &&
    (skillMatches.length > 0 || educationLines.length > 0 ||
      (candidate.projects || []).length > 0)
      ? 5
      : 0;

  const breakdown = {
    relevantSkills: skillScore,
    relevantProjects: projectScore,
    relevantEducation: educationScore,
    explicitlyStatedExperience: experienceScore,
    profileCompleteness: completenessScore
  };

  const score = Object.values(breakdown).reduce(
    (total, value) => total + value,
    0
  );

  const coverage = [
    skillMatches.length > 0,
    relevantProjects.length > 0,
    educationLines.length > 0,
    experienceYears !== null && experienceYears !== undefined
  ].filter(Boolean).length;

  const confidence = Math.round((coverage / 4) * 100);

  const missingInformation = [];

  if (!skillMatches.length) missingInformation.push("Relevant skills");
  if (!relevantProjects.length) missingInformation.push("Relevant projects");
  if (!educationLines.length) missingInformation.push("Education");
  if (experienceYears == null) missingInformation.push("Explicit experience");

  return {
    candidateId: candidate.candidateId,
    sourceFile: candidate.sourceFile,
    extractionStatus: candidate.extractionStatus,
    score: Math.round(score * 100) / 100,
    breakdown,
    matchedSkills: skillMatches,
    relevantProjects,
    relevantProjectCount: relevantProjects.length,
    relevantEducation,
    experienceYears,
    confidence,
    missingInformation,
    explanation:
      skillMatches.length
        ? `Matched ${skillMatches.length} relevant skill keywords and ${relevantProjects.length} relevant project entries.`
        : "No direct role-specific skill keywords were identified in the extracted resume."
  };
}

function rankRole(candidates, role, config) {
  return candidates
    .filter(candidate => candidate.extractionStatus === "success")
    .map(candidate => calculateScore(candidate, role, config))
    .filter(candidate =>
      candidate.matchedSkills.length > 0 ||
      candidate.relevantProjects.length > 0 ||
      candidate.relevantEducation.length > 0
    )
    .sort((a, b) =>
      b.score - a.score ||
      a.candidateId.localeCompare(b.candidateId)
    )
    .map((candidate, index) => ({
      rank: index + 1,
      ...candidate
    }));
}

function main() {
  if (!fs.existsSync(INPUT)) {
    throw new Error("candidates.json was not found. Run resume extraction first.");
  }

  const dataset = JSON.parse(fs.readFileSync(INPUT, "utf8"));

  const rankings = {
    generatedAt: new Date().toISOString(),
    methodology: {
      maximumScore: 100,
      weights: {
        relevantSkills: 40,
        relevantProjects: 25,
        relevantEducation: 15,
        explicitlyStatedExperience: 15,
        profileCompleteness: 5
      },
      note: "Evidence-based initial ranking. Scores are based on extracted resume evidence, not verified candidate competence. Missing information is reported separately."
    },
    totalResumes: dataset.totalFiles,
    successfullyProcessed: dataset.successfullyProcessed,
    failed: dataset.failed,
    roles: {}
  };

  for (const [role, config] of Object.entries(ROLE_CONFIG)) {
    const results = rankRole(dataset.candidates, role, config);

    rankings.roles[role] = {
      name: config.name,
      totalRanked: results.length,
      candidates: results
    };

    console.log(`\n${role} Ranking`);
    console.log("---------------------------");

    results.slice(0, 10).forEach(candidate => {
      console.log(
        `${candidate.rank}. ${candidate.candidateId} | Score: ${candidate.score}/100 | Confidence: ${candidate.confidence}%`
      );
    });
  }

  fs.writeFileSync(
    OUTPUT,
    JSON.stringify(rankings, null, 2),
    "utf8"
  );

  console.log("\nRanking completed.");
  console.log(`Output: ${OUTPUT}`);
}

main();
