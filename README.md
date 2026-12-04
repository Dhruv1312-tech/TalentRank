# TalentRank – Resume Screening & Candidate Ranking System

TalentRank is a resume screening and candidate ranking platform built with Next.js. It helps recruiters process resumes, identify relevant skills and experience, and rank candidates for specific job profiles.

The application currently supports two job profiles:
- **Life Cycle Assessment (LCA)**
- **UI/UX Design**

## Features

- **Resume Upload:** Upload DOCX resumes through the dashboard.
- **Resume Text Extraction:** Extract resume content using Mammoth.
- **Candidate Classification:** Identify relevant skills, projects, education, and experience.
- **Automated Candidate Ranking:** Calculate role-specific candidate scores using weighted criteria.
- **Profile-Based Rankings:** View separate rankings for LCA and UI/UX candidates.
- **Search Candidates:** Search candidates using their IDs and extracted information.
- **Score Filtering:** Filter candidates using a minimum score slider.
- **Candidate Evidence:** Review matched skills, relevant projects, and available candidate information.
- **Dashboard Statistics:** View total resumes, successfully processed resumes, extraction failures, and role-wise candidate counts.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend and API routes |
| React | User interface |
| TypeScript | Application development |
| Tailwind CSS | Styling |
| Node.js | Backend execution |
| Mammoth | DOCX text extraction |
| Lucide React | Icons |

## Project Structure

```text
talentrank/
├── resumes/                       # Source DOCX resumes
├── scripts/
│   ├── process-resumes.cjs        # Resume extraction and processing
│   └── rank-candidates.cjs        # Candidate scoring and ranking
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── rankings/          # Rankings API
│   │   │   └── resumes/           # Resume upload API
│   │   ├── page.tsx               # Main dashboard
│   │   └── globals.css            # Application styling
│   └── data/
│       ├── candidates.json        # Extracted candidate data
│       └── rankings.json          # Generated ranking data
├── package.json
└── README.md
```

## Getting Started

### 1. Prerequisites

Install the following:
- Node.js
- npm

### 2. Clone the Repository

```bash
git clone <your-repository-url>
cd talentrank
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Process Resumes

Place the source DOCX resumes inside the `resumes/` directory.

Run:

```bash
node scripts/process-resumes.cjs
```

This extracts resume information and generates:

```text
src/data/candidates.json
```

### 5. Generate Candidate Rankings

Run:

```bash
node scripts/rank-candidates.cjs
```

This generates role-specific rankings in:

```text
src/data/rankings.json
```

### 6. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Candidate Ranking

TalentRank evaluates candidates using weighted criteria:

| Evaluation Criteria | Maximum Score |
|---|---:|
| Relevant Skills | 40 |
| Relevant Projects | 25 |
| Education | 15 |
| Explicit Experience | 15 |
| Resume Completeness | 5 |
| **Total** | **100** |

Candidates are ranked separately for each job profile based on their calculated scores and extracted evidence.

## API Endpoints

### GET `/api/rankings`

Returns the generated candidate rankings and processing statistics.

### POST `/api/resumes`

Accepts a DOCX resume using multipart form data with the field name `file`.

The application saves the uploaded resume, processes the available resumes, regenerates rankings, and returns the updated results.

## Supported File Format

- DOCX (`.docx`)
- Maximum upload size: 10 MB

PDF uploads are not currently supported.

## Important Notes

- Candidate rankings depend on the information extracted from the uploaded resumes.
- Missing or unclear resume information may affect candidate scores.
- The ranking score is an automated screening aid and should not be treated as a final hiring decision.
- Generated JSON files are used by the application to display candidate information and rankings.

## Future Improvements

- PDF resume support.
- More configurable job profiles.
- Advanced candidate filtering.
- Improved resume parsing and skill extraction.
- Additional ranking and analytics features.

## License

This project was developed as a resume screening and candidate ranking application.
