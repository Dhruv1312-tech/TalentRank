
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownUp,
  BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileSearch,
  FileText,
  Filter,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
  X,
} from "lucide-react";

type Profile = "LCA" | "UI/UX";

type Candidate = {
  rank: number;
  candidateId: string;
  score: number;
  confidence: number;
  matchedSkills: string[];
  relevantProjects: string[];
  relevantProjectCount: number;
  experienceYears: number | null;
  missingInformation: string[];
  explanation: string;
};

type RankingData = {
  totalResumes: number;
  successfullyProcessed: number;
  failed: number;
  roles: {
    LCA: {
      name: string;
      totalRanked: number;
      candidates: Candidate[];
    };
    "UI/UX": {
      name: string;
      totalRanked: number;
      candidates: Candidate[];
    };
  };
};

export default function Home() {
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [profile, setProfile] = useState<Profile>("LCA");
  const [search, setSearch] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
const [showFilters, setShowFilters] = useState(false);
const [minScore, setMinScore] = useState(0);
  const [activeNav, setActiveNav] = useState("Overview");
  const [rankingData, setRankingData] = useState<RankingData | null>(null);
const [loading, setLoading] = useState(true);
const [apiError, setApiError] = useState("");

useEffect(() => {
  async function loadRankings() {
    try {
      const response = await fetch("/api/rankings");

      if (!response.ok) {
        throw new Error("Unable to load rankings");
      }

      const data: RankingData = await response.json();
      setRankingData(data);
    } catch (error) {
      setApiError(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  loadRankings();
}, []);


async function handleUpload() {
  if (!selectedFile) {
    setUploadMessage("Please select a resume first.");
    return;
  }

  setUploading(true);
  setUploadMessage("");

  try {
    const formData = new FormData();
    formData.append("file", selectedFile);

    const response = await fetch("/api/resumes", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Upload failed");
    }

    const rankingResponse = await fetch("/api/rankings");

    if (!rankingResponse.ok) {
      throw new Error("Resume uploaded, but rankings could not refresh.");
    }

    const updatedRankings: RankingData =
      await rankingResponse.json();

    setRankingData(updatedRankings);
    setSelectedFile(null);
    setUploadMessage("Resume uploaded and ranked successfully!");

  } catch (error) {
    setUploadMessage(
      error instanceof Error ? error.message : "Upload failed."
    );
  } finally {
    setUploading(false);
  }
}

const candidates = rankingData?.roles[profile].candidates ?? [];

const filteredCandidates = useMemo(
  () =>
    candidates.filter((candidate) => {
      const matchesSearch = [
        candidate.candidateId,
        candidate.explanation,
        ...candidate.matchedSkills,
        ...candidate.relevantProjects,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesScore = candidate.score >= minScore;

      return matchesSearch && matchesScore;
    }),
  [candidates, search, minScore]
);

  const profiles = [
    {
      name: "Life Cycle Assessment",
      short: "LCA",
      description: "Experienced sustainability professionals",
      icon: Activity,
    },
    {
      name: "UI/UX Design",
      short: "UI/UX",
      description: "Creative product and interface designers",
      icon: Sparkles,
    },
  ] as const;

  const stats = [
  {
    label: "Total resumes",
    value: rankingData?.totalResumes ?? 0,
    note: "Resumes received",
    icon: FileText,
  },
  {
    label: "Successfully processed",
    value: rankingData?.successfullyProcessed ?? 0,
    note: `${rankingData?.failed ?? 0} extraction failures`,
    icon: ShieldCheck,
  },
  {
    label: "LCA candidates",
    value: rankingData?.roles.LCA.totalRanked ?? 0,
    note: "Ranked candidates",
    icon: Activity,
  },
  {
    label: "UI/UX candidates",
    value: rankingData?.roles["UI/UX"].totalRanked ?? 0,
    note: "Ranked candidates",
    icon: Users,
  },
];

  const filteredProfiles = useMemo(
    () => profiles.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.short.toLowerCase().includes(search.toLowerCase())
    ),
    [search]
  );

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={21} />
          </div>
          <div>
            <h1>TalentRank</h1>
            <span>INTELLIGENT RECRUITMENT</span>
          </div>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">G</div>
          <div className="workspace-text">
            <strong>GFI Workspace</strong>
            <span>Recruitment team</span>
          </div>
          <ChevronDown size={16} className="muted-icon" />
        </div>

        <div className="nav-section">
          <p className="nav-heading">WORKSPACE</p>

          {[
            { name: "Overview", icon: LayoutDashboard },
            { name: "All Resumes", icon: FileText },
            { name: "Rankings", icon: ArrowDownUp },
            { name: "Job Profiles", icon: BriefcaseBusiness },
          ].map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activeNav === item.name ? "active" : ""}`}
              onClick={() => setActiveNav(item.name)}
            >
              <item.icon size={18} />
              <span>{item.name}</span>
              {item.name === "All Resumes" && (
  <span className="nav-count">
    {rankingData?.totalResumes ?? 0}
  </span>
)}
            </button>
          ))}
        </div>

        <div className="nav-section">
          <p className="nav-heading">SYSTEM</p>
          <button
            className={`nav-item ${activeNav === "Processing Logs" ? "active" : ""}`}
            onClick={() => setActiveNav("Processing Logs")}
          >
            <Activity size={18} />
            <span>Processing Logs</span>
          </button>
          <button
            className={`nav-item ${activeNav === "Settings" ? "active" : ""}`}
            onClick={() => setActiveNav("Settings")}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={19} /></div>
            <strong>Need assistance?</strong>
            <p>Explore candidate screening and ranking methodology.</p>
            <button onClick={() => setActiveNav("Methodology")}>
              View methodology <ChevronRight size={14} />
            </button>
          </div>

          <div className="user-profile">
            <div className="user-avatar">HR</div>
            <div>
              <strong>HR Reviewer</strong>
              <span>Administrator</span>
            </div>
            <ChevronDown size={16} className="muted-icon" />
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} />{" "}
            <strong>{activeNav}</strong>
          </div>
          <div className="topbar-right">
            <span className="status-indicator">
              <span className="status-dot" /> Prototype
            </span>
            <div className="top-avatar">HR</div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow">RECRUITMENT INTELLIGENCE</div>
              <h2>{activeNav === "Overview" ? "Overview" : activeNav}</h2>
              <p className="page-description">
                Screen, compare and rank candidates using transparent,
                evidence-based matching.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => setShowUpload(true)}
            >
              <UploadCloud size={18} /> Upload resume
            </button>
          </div>

          <div className="notice">
            <div className="notice-icon"><Sparkles size={18} /></div>
            <div>
              <strong>Resume screening workspace</strong>
              <p>
                The dashboard is ready. Candidate results will appear after
                the source resumes have been processed and validated.
              </p>
            </div>
          </div>

          <div className="stats-grid">
            {stats.map((stat) => (
              <div className="stat-card" key={stat.label}>
                <div className="stat-top">
                  <span>{stat.label}</span>
                  <div className="stat-icon"><stat.icon size={19} /></div>
                </div>
                <div className="stat-value">{stat.value}</div>
                <div className="stat-note">{stat.note}</div>
              </div>
            ))}
          </div>

          <div className="section-heading">
            <div>
              <h3>Job profiles</h3>
              <p>Choose a role to review its candidate rankings.</p>
            </div>
            <button
  className="secondary-button"
  onClick={() => setShowFilters(!showFilters)}
>
  <Filter size={16} /> Filters
</button>

{showFilters && (
  <div className="filter-panel">
    <label>
      Minimum Score: <strong>{minScore}</strong>
    </label>

    <input
      type="range"
      min="0"
      max="100"
      step="5"
      value={minScore}
      onChange={(e) => setMinScore(Number(e.target.value))}
    />

    <button
      className="secondary-button"
      onClick={() => setMinScore(0)}
    >
      Reset Filter
    </button>
  </div>
)}
          </div>

          <div className="profile-grid">
            {profiles.map((item) => (
              <button
                key={item.short}
                onClick={() => setProfile(item.short as Profile)}
                className={`profile-card ${
                  profile === item.short ? "selected" : ""
                }`}
              >
                <div className="profile-card-top">
                  <div className="profile-icon">
                    <item.icon size={21} />
                  </div>
                  {profile === item.short && (
                    <span className="selected-tag">SELECTED</span>
                  )}
                </div>
                <h4>{item.name}</h4>
                <p>{item.description}</p>
                <div className="profile-footer">
                  <span>
                    {rankingData?.roles[item.short].totalRanked ?? 0} candidates ranked
                  </span>
                  <ChevronRight size={17} />
                </div>
              </button>
            ))}
          </div>

          <div className="section-heading ranking-heading">
            <div>
              <h3>Candidate rankings</h3>
              <p>
                {profile === "LCA"
                  ? "Life Cycle Assessment candidates"
                  : "UI/UX Design candidates"}
              </p>
            </div>

            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search candidates..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          
<div className="table-container">
  <div className="table-header">
    <div>
      <strong>Ranked candidates</strong>
      <span>Evidence-based matching results</span>
    </div>
    <span className="result-count">
      {loading ? "Loading..." : `${filteredCandidates.length} results`}
    </span>
  </div>

  {loading ? (
    <div className="empty-state">
      <h4>Loading candidate rankings...</h4>
      <p>Please wait while we retrieve the results.</p>
    </div>
  ) : apiError ? (
    <div className="empty-state">
      <h4>Unable to load rankings</h4>
      <p>{apiError}</p>
    </div>
  ) : filteredCandidates.length === 0 ? (
    <div className="empty-state">
      <div className="empty-icon">
        <FileSearch size={28} />
      </div>
      <h4>No candidates found</h4>
      <p>Try a different search term.</p>
    </div>
  ) : (
    <div style={{ overflowX: "auto" }}>
      <table style={{
        width: "100%",
        borderCollapse: "collapse",
        textAlign: "left"
      }}>
        <thead>
          <tr>
            <th style={{ padding: 14 }}>Rank</th>
            <th style={{ padding: 14 }}>Candidate ID</th>
            <th style={{ padding: 14 }}>Match score</th>
            <th style={{ padding: 14 }}>Confidence</th>
            <th style={{ padding: 14 }}>Projects</th>
            <th style={{ padding: 14 }}>Experience</th>
          </tr>
        </thead>
        <tbody>
          {filteredCandidates.map((candidate) => (
            <tr
              key={candidate.candidateId}
              onClick={() => setSelectedCandidate(candidate)}
              style={{
               borderTop: "1px solid #e8eaf0",
               cursor: "pointer",
               background: selectedCandidate?.candidateId === candidate.candidateId ? "#f5f3ff" : "transparent",
              }}
            >
              
              <td style={{ padding: 14 }}>
                #{candidate.rank}
              </td>
              <td style={{ padding: 14 }}>
                <strong>{candidate.candidateId}</strong>
              </td>
              <td style={{ padding: 14 }}>
                <strong>{candidate.score}/100</strong>
              </td>
              <td style={{ padding: 14 }}>
                {candidate.confidence}%
              </td>
              <td style={{ padding: 14 }}>
                {candidate.relevantProjectCount}
              </td>
              <td style={{ padding: 14 }}>
                {candidate.experienceYears == null
                  ? "Not specified"
                  : `${candidate.experienceYears} years`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ padding: 18 }}>
        {filteredCandidates.map((candidate) => (
          <details key={`details-${candidate.candidateId}`}
            style={{
              padding: 12,
              borderBottom: "1px solid #e8eaf0"
            }}>
            <summary style={{ cursor: "pointer" }}>
              {candidate.candidateId} – Evidence and score breakdown
            </summary>

            <p style={{ marginTop: 12 }}>
              {candidate.explanation}
            </p>

            <strong>Matched skills</strong>
            <p>
              {candidate.matchedSkills.length
                ? candidate.matchedSkills.join(", ")
                : "No direct skill matches found"}
            </p>

            <strong>Relevant projects</strong>
            <ul>
              {candidate.relevantProjects.map((project, index) => (
                <li key={index}>{project}</li>
              ))}
            </ul>

            <strong>Missing information</strong>
            <p>
              {candidate.missingInformation.length
                ? candidate.missingInformation.join(", ")
                : "No missing fields reported"}
            </p>
          </details>
        ))}
      </div>
    </div>
  )}
</div>

          {selectedCandidate && (
            <section
              style={{
                marginTop: 20,
                padding: 22,
                background: "#f5f3ff",
                border: "1px solid #ddd6fe",
                borderRadius: 14,
              }}
            >
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}>
                <div>
                  <h3 style={{ margin: 0 }}>Candidate details</h3>
                  <p style={{ margin: "6px 0 0", color: "#64748b" }}>
                    Full evidence-based breakdown for {selectedCandidate.candidateId}
                  </p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => setSelectedCandidate(null)}
                >
                  Close details
                </button>
              </div>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: 12,
                margin: "18px 0",
              }}>
                <div><strong>Rank</strong><p>#{selectedCandidate.rank}</p></div>
                <div><strong>Match score</strong><p>{selectedCandidate.score}/100</p></div>
                <div><strong>Confidence</strong><p>{selectedCandidate.confidence}%</p></div>
                <div><strong>Projects</strong><p>{selectedCandidate.relevantProjectCount}</p></div>
                <div><strong>Experience</strong><p>{selectedCandidate.experienceYears == null ? "Not specified" : `${selectedCandidate.experienceYears} years`}</p></div>
              </div>

              <strong>Explanation</strong>
              <p>{selectedCandidate.explanation}</p>

              <strong>Matched skills</strong>
              <p>
                {selectedCandidate.matchedSkills.length
                  ? selectedCandidate.matchedSkills.join(", ")
                  : "No direct skill matches found"}
              </p>

              <strong>Relevant projects</strong>
              {selectedCandidate.relevantProjects.length ? (
                <ul>
                  {selectedCandidate.relevantProjects.map((project, index) => (
                    <li key={index}>{project}</li>
                  ))}
                </ul>
              ) : (
                <p>No relevant projects found.</p>
              )}

              <strong>Missing information</strong>
              <p>
                {selectedCandidate.missingInformation.length
                  ? selectedCandidate.missingInformation.join(", ")
                  : "No missing fields reported"}
              </p>
            </section>
          )}

          <footer className="footer">
            <span>TalentRank · Resume Screening Prototype</span>
            <span>Human review is required for all hiring decisions.</span>
          </footer>
        </div>
      </section>

      {showUpload && (
        <div className="modal-backdrop" onClick={() => setShowUpload(false)}>
          <div className="upload-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h3>Upload a resume</h3>
                <p>Add a new candidate to the screening workflow.</p>
              </div>
              <button onClick={() => setShowUpload(false)}>
                <X size={20} />
              </button>
            </div>

            <label className="upload-zone">
              <UploadCloud size={30} />
              <strong>
                {selectedFile ? selectedFile.name : "Choose a resume file"}
              </strong>
              <span>Supported formats: PDF and DOCX</span>
              <input
                type="file"
                accept=".docx"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] || null)
                }
              />
            </label>

           
<p className="upload-note">
  {uploadMessage ||
    "Upload a DOCX resume to extract candidate details and update rankings."}
</p>

<div className="modal-actions">
  <button
    className="secondary-button"
    onClick={() => {
      setSelectedFile(null);
      setUploadMessage("");
      setShowUpload(false);
    }}
    disabled={uploading}
  >
    Cancel
  </button>

  <button
    className="primary-button"
    disabled={!selectedFile || uploading}
    onClick={handleUpload}
  >
    {uploading ? "Processing..." : "Upload & Rank"}
  </button>
</div>

          </div>
        </div>
      )}
    </main>
  );
}
