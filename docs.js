const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageBreak, LevelFormat, SimpleField,
  ExternalHyperlink
} = require('docx');
const fs = require('fs');

// ─── COLOR PALETTE (dark analytics theme) ────────────────────────────────────
const C = {
  purple:      "7C3AED",
  purpleLight: "EDE9FE",
  purpleMid:   "6D28D9",
  purpleDark:  "4C1D95",
  cyan:        "06B6D4",
  cyanLight:   "CFFAFE",
  amber:       "F59E0B",
  amberLight:  "FEF3C7",
  green:       "10B981",
  greenLight:  "D1FAE5",
  red:         "EF4444",
  redLight:    "FEE2E2",
  white:       "FFFFFF",
  black:       "0F0F0F",
  gray:        "374151",
  lightGray:   "F9FAFB",
  midGray:     "D1D5DB",
  darkGray:    "6B7280",
  surface:     "1E1B4B",
  coverBg:     "0F0A2E",
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const b  = (color = C.midGray) => ({ style: BorderStyle.SINGLE, size: 1, color });
const bs = (color = C.midGray) => ({ top: b(color), bottom: b(color), left: b(color), right: b(color) });
const nb = () => ({ style: BorderStyle.NONE, size: 0, color: C.white });
const nbs = () => ({ top: nb(), bottom: nb(), left: nb(), right: nb() });

const h1 = t => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 400, after: 200 },
  children: [new TextRun({ text: t, bold: true, size: 38, color: C.purple, font: "Arial" })]
});
const h2 = t => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 320, after: 160 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.purple, space: 4 } },
  children: [new TextRun({ text: t, bold: true, size: 28, color: C.black, font: "Arial" })]
});
const h3 = t => new Paragraph({
  heading: HeadingLevel.HEADING_3,
  spacing: { before: 240, after: 120 },
  children: [new TextRun({ text: t, bold: true, size: 24, color: C.purple, font: "Arial" })]
});
const h4 = t => new Paragraph({
  spacing: { before: 200, after: 100 },
  children: [new TextRun({ text: t, bold: true, size: 22, color: C.cyan, font: "Arial" })]
});
const para = (t, opts = {}) => new Paragraph({
  spacing: { before: 80, after: 120 },
  children: [new TextRun({ text: t, size: 22, color: C.gray, font: "Arial", ...opts })]
});
const bullet = (t, level = 0) => new Paragraph({
  numbering: { reference: "bullets", level },
  spacing: { before: 60, after: 60 },
  children: [new TextRun({ text: t, size: 22, color: C.gray, font: "Arial" })]
});
const numbered = (t, level = 0) => new Paragraph({
  numbering: { reference: "numbers", level },
  spacing: { before: 60, after: 60 },
  children: [new TextRun({ text: t, size: 22, color: C.gray, font: "Arial" })]
});
const divider = () => new Paragraph({
  spacing: { before: 200, after: 200 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: C.midGray, space: 1 } },
  children: []
});
const space = (before = 100, after = 100) => new Paragraph({ spacing: { before, after }, children: [] });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });
const milestone = t => new Paragraph({
  spacing: { before: 160, after: 160 },
  shading: { fill: C.purpleLight, type: ShadingType.CLEAR },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: C.purple, space: 8 } },
  indent: { left: 200 },
  children: [new TextRun({ text: `Milestone: ${t}`, bold: true, size: 22, color: C.purpleMid, font: "Arial" })]
});

const sectionBadge = (t, color = C.purple) => new Paragraph({
  spacing: { before: 300, after: 100 },
  children: [new TextRun({ text: `  ${t}  `, bold: true, size: 20, color: C.white, font: "Arial",
    shading: { type: ShadingType.CLEAR, fill: color } })]
});

const codeBlock = lines => new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [9360],
  rows: [new TableRow({ children: [new TableCell({
    borders: bs("1F2937"),
    width: { size: 9360, type: WidthType.DXA },
    shading: { fill: "111827", type: ShadingType.CLEAR },
    margins: { top: 140, bottom: 140, left: 220, right: 220 },
    children: lines.map(line => new Paragraph({
      spacing: { before: 24, after: 24 },
      children: [new TextRun({ text: line, size: 18, color: "E2E8F0", font: "Courier New" })]
    }))
  })]})],
});

const makeTable = (headers, rows, colWidths) => {
  const total = colWidths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h, i) => new TableCell({
          borders: bs(C.purple),
          width: { size: colWidths[i], type: WidthType.DXA },
          shading: { fill: C.purple, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20, color: C.white, font: "Arial" })] })]
        }))
      }),
      ...rows.map((row, ri) => new TableRow({
        children: row.map((cell, ci) => new TableCell({
          borders: bs(C.midGray),
          width: { size: colWidths[ci], type: WidthType.DXA },
          shading: { fill: ri % 2 === 0 ? C.white : C.lightGray, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20, color: C.gray, font: "Arial" })] })]
        }))
      }))
    ]
  });
};

const infoBox = (label, value) => new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: [2200, 7160],
  rows: [new TableRow({ children: [
    new TableCell({
      borders: bs(C.purpleLight),
      width: { size: 2200, type: WidthType.DXA },
      shading: { fill: C.purpleLight, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 20, color: C.purple, font: "Arial" })] })]
    }),
    new TableCell({
      borders: bs(C.purpleLight),
      width: { size: 7160, type: WidthType.DXA },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text: value, size: 20, color: C.gray, font: "Arial" })] })]
    }),
  ]})]
});

// ─── COVER ───────────────────────────────────────────────────────────────────
const buildCover = () => ({
  properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 0, right: 0, bottom: 0, left: 0 } } },
  children: [
    new Table({
      width: { size: 12240, type: WidthType.DXA },
      columnWidths: [12240],
      rows: [
        // hero band
        new TableRow({ height: { value: 10200, rule: "exact" }, children: [new TableCell({
          borders: nbs(), width: { size: 12240, type: WidthType.DXA },
          shading: { fill: C.coverBg, type: ShadingType.CLEAR },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 1440, bottom: 720, left: 1440, right: 1440 },
          children: [
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 300 }, children: [new TextRun({ text: "⚡", size: 120 })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 160 }, children: [new TextRun({ text: "DevPulse", bold: true, size: 80, color: C.white, font: "Arial" })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 120 }, children: [new TextRun({ text: "Your Developer Life Dashboard", size: 30, color: "A78BFA", font: "Arial" })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 300, after: 80 }, children: [new TextRun({ text: "─────────────────────────────────", size: 22, color: "4C1D95", font: "Arial" })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 80 }, children: [new TextRun({ text: "PRD  |  TRD  |  App Flow  |  UI/UX Brief  |  Schema  |  Implementation Plan", size: 22, color: "7C3AED", font: "Arial" })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 500, after: 0 }, children: [new TextRun({ text: "Version 1.0  —  2025", size: 22, color: "6D28D9", font: "Arial" })] }),
          ]
        })]},
        // integrations strip
        new TableRow({ height: { value: 1600, rule: "exact" }, children: [new TableCell({
          borders: nbs(), width: { size: 12240, type: WidthType.DXA },
          shading: { fill: "1E1B4B", type: ShadingType.CLEAR },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 200, bottom: 200, left: 1440, right: 1440 },
          children: [new Table({
            width: { size: 9360, type: WidthType.DXA },
            columnWidths: [2340, 2340, 2340, 2340],
            rows: [new TableRow({ children: ["GitHub", "WakaTime", "LeetCode", "Flutter"].map(t => new TableCell({
              borders: nbs(), width: { size: 2340, type: WidthType.DXA },
              margins: { top: 60, bottom: 60, left: 60, right: 60 },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: t, size: 22, color: "A78BFA", font: "Arial", bold: true })] })]
            }))})]
          })]
        })]},
        // contents
        new TableRow({ height: { value: 4040, rule: "exact" }, children: [new TableCell({
          borders: nbs(), width: { size: 12240, type: WidthType.DXA },
          shading: { fill: C.white, type: ShadingType.CLEAR },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 720, bottom: 720, left: 1440, right: 1440 },
          children: [
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 200 }, children: [new TextRun({ text: "Document Contents", bold: true, size: 26, color: C.purple, font: "Arial" })] }),
            new Table({
              width: { size: 9360, type: WidthType.DXA },
              columnWidths: [4680, 4680],
              rows: [
                ["01 — Product Requirements (PRD)", "04 — UI/UX Design Brief"],
                ["02 — Technical Requirements (TRD)", "05 — Data Schema"],
                ["03 — App Flow & Screens", "06 — Implementation Plan"],
              ].map(row => new TableRow({ children: row.map(cell => new TableCell({
                borders: { top: nb(), bottom: b(C.midGray), left: nb(), right: nb() },
                width: { size: 4680, type: WidthType.DXA },
                margins: { top: 120, bottom: 120, left: 80, right: 80 },
                children: [new Paragraph({ children: [new TextRun({ text: cell, size: 22, color: C.gray, font: "Arial" })] })]
              }))}))
            })
          ]
        })]}
      ]
    })
  ]
});

// ─── CONTENT ─────────────────────────────────────────────────────────────────
const buildContent = () => ({
  properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1260, bottom: 1440, left: 1260 } } },
  headers: {
    default: new Header({ children: [new Table({
      width: { size: 9720, type: WidthType.DXA }, columnWidths: [6000, 3720],
      rows: [new TableRow({ children: [
        new TableCell({ borders: { top: nb(), left: nb(), right: nb(), bottom: b(C.purple) }, width: { size: 6000, type: WidthType.DXA }, margins: { bottom: 80 },
          children: [new Paragraph({ children: [new TextRun({ text: "DevPulse — Product & Technical Documentation", bold: true, size: 18, color: C.purple, font: "Arial" })] })] }),
        new TableCell({ borders: { top: nb(), left: nb(), right: nb(), bottom: b(C.purple) }, width: { size: 3720, type: WidthType.DXA }, margins: { bottom: 80 },
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "v1.0  |  2025", size: 18, color: C.darkGray, font: "Arial" })] })] }),
      ]})]
    })] })
  },
  footers: {
    default: new Footer({ children: [new Table({
      width: { size: 9720, type: WidthType.DXA }, columnWidths: [6000, 3720],
      rows: [new TableRow({ children: [
        new TableCell({ borders: { top: b(C.midGray), bottom: nb(), left: nb(), right: nb() }, width: { size: 6000, type: WidthType.DXA }, margins: { top: 80 },
          children: [new Paragraph({ children: [new TextRun({ text: "Confidential — DevPulse Project", size: 18, color: C.darkGray, font: "Arial" })] })] }),
        new TableCell({ borders: { top: b(C.midGray), bottom: nb(), left: nb(), right: nb() }, width: { size: 3720, type: WidthType.DXA }, margins: { top: 80 },
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Page ", size: 18, color: C.darkGray, font: "Arial" }), new SimpleField("PAGE")] })] }),
      ]})]
    })] })
  },
  children: [

    // ═══════════════════════════════════════════════════════
    // SECTION 01 — PRD
    // ═══════════════════════════════════════════════════════
    sectionBadge("SECTION 01"),
    h1("Product Requirements Document (PRD)"),
    divider(),

    h2("1.1  Product Overview"),
    para("DevPulse is a developer activity dashboard that aggregates data from GitHub, WakaTime, and LeetCode into a single, gamified interface. It surfaces contribution graphs, coding time breakdowns, problem-solving streaks, achievement badges, productivity scores, and weekly digests — giving developers a cinematic view of their own growth over time."),
    para("It ships as a Next.js web app and a Flutter mobile app, both consuming a shared FastAPI backend."),
    space(),
    infoBox("Product Name", "DevPulse"),
    space(60,60),
    infoBox("Tagline", "Your code. Your stats. Your story."),
    space(60,60),
    infoBox("Version", "1.0 (MVP)"),
    space(60,60),
    infoBox("Platforms", "Web (Next.js 14)  |  Mobile (Flutter — iOS & Android)"),
    space(60,60),
    infoBox("Integrations", "GitHub API  |  WakaTime API  |  LeetCode GraphQL API"),
    space(60,60),
    infoBox("Auth", "GitHub OAuth 2.0 (primary login) + WakaTime OAuth + LeetCode username"),
    space(),

    h2("1.2  Problem Statement"),
    para("Developers are terrible at recognizing their own progress. Contributions are scattered across three platforms with no unified view. GitHub shows activity but not time. WakaTime shows time but not outcomes. LeetCode shows problems but not growth trajectory. No existing tool combines all three into a narrative that motivates continued effort."),
    space(60),
    para("DevPulse is the dashboard that makes a developer's daily grind feel like a story worth telling."),
    space(),

    h2("1.3  Target Users"),
    makeTable(
      ["Persona", "Description", "Primary Need"],
      [
        ["Active Developer", "Commits daily, side projects + job", "See all activity in one place, track streaks"],
        ["Job Seeker", "Building portfolio, grinding LeetCode", "Visual proof of consistency for interviews"],
        ["CS Student", "Learning, first contributions, LeetCode grind", "Motivation, gamification, streak protection"],
        ["Freelancer", "Multiple clients, varied tech", "WakaTime breakdowns by project and language"],
        ["Engineering Manager", "Wants to see team health (Phase 2)", "Aggregate productivity metrics"],
      ],
      [2200, 3600, 3560]
    ),
    space(),

    h2("1.4  Goals & Success Metrics"),
    makeTable(
      ["Metric", "Month 3 Target", "Month 6 Target"],
      [
        ["Registered Users", "2,000", "10,000"],
        ["DAU / MAU Ratio", "> 30%", "> 40%"],
        ["Avg. Session Duration", "> 3 min", "> 5 min"],
        ["Connected Integrations / User", "> 1.8", "> 2.2"],
        ["Weekly Digest Email Open Rate", "> 45%", "> 50%"],
        ["App Store Rating", "> 4.2", "> 4.5"],
        ["API Uptime", "99.5%", "99.9%"],
      ],
      [3500, 2800, 3060]
    ),
    space(),

    h2("1.5  Features — MVP Scope"),
    h3("Authentication & Onboarding"),
    bullet("GitHub OAuth 2.0 login — primary identity"),
    bullet("WakaTime OAuth connection (optional, adds coding time data)"),
    bullet("LeetCode username connection (optional, no OAuth — public API)"),
    bullet("Onboarding wizard: connect integrations, set goals, choose dashboard theme"),
    space(60),
    h3("Dashboard — Overview"),
    bullet("Developer Score: composite 0–1000 score calculated from all three sources"),
    bullet("Activity heatmap: GitHub-style contribution graph, 52-week view"),
    bullet("Streak tracker: current streak, longest streak, last active date"),
    bullet("Today at a glance: commits today, coding minutes today, problems solved today"),
    bullet("Weekly comparison: this week vs last week across all metrics"),
    space(60),
    h3("GitHub Section"),
    bullet("Total commits, PRs merged, issues closed (all-time + this month)"),
    bullet("Top repositories by commit count"),
    bullet("Language breakdown donut chart"),
    bullet("PR review activity (given + received)"),
    bullet("Most active day of week + hour of day heatmap"),
    space(60),
    h3("WakaTime Section"),
    bullet("Total coding time (all-time, this week, today)"),
    bullet("Time by language bar chart"),
    bullet("Time by project bar chart"),
    bullet("Time by editor breakdown"),
    bullet("Daily coding time line chart (last 30 days)"),
    bullet("Peak coding hour indicator"),
    space(60),
    h3("LeetCode Section"),
    bullet("Problems solved: Easy / Medium / Hard counts with color rings"),
    bullet("Acceptance rate"),
    bullet("Submission calendar (activity heatmap)"),
    bullet("Recent submissions list with status (Accepted / Wrong Answer / TLE)"),
    bullet("Ranking + percentile badge"),
    bullet("Top languages used in submissions"),
    space(60),
    h3("Gamification"),
    bullet("Achievement badges (see full list in Section 1.6)"),
    bullet("Level system: Intern → Junior → Mid → Senior → Staff → Principal → Legend"),
    bullet("XP points: earned per commit, coding hour, problem solved"),
    bullet("Streak freeze mechanic: earn streak freezes as rewards, use them on missed days"),
    bullet("Weekly challenges: e.g. 'Solve 5 Medium problems this week', 'Hit 20 coding hours'"),
    bullet("Shareable profile card: PNG card with stats, score, level, badges"),
    space(60),
    h3("Weekly Digest"),
    bullet("Email digest every Monday: summary of last week's stats vs previous week"),
    bullet("Personalized insight: 'Your best day was Thursday. You coded 4.2 hrs on Python.'"),
    bullet("Streak status + upcoming badge progress"),
    space(60),
    h3("Phase 2 Features (Out of Scope for v1.0)"),
    bullet("Team dashboards for engineering managers"),
    bullet("GitHub organization stats"),
    bullet("Codeforces / HackerRank integration"),
    bullet("Public profile page (shareable URL)"),
    bullet("Dark / light / custom theme builder"),
    bullet("Spotify integration (what music you coded to)"),
    space(),

    h2("1.6  Achievement Badge System"),
    makeTable(
      ["Badge", "Trigger Condition", "XP Reward"],
      [
        ["First Blood", "First commit ever tracked", "50 XP"],
        ["On Fire", "7-day GitHub commit streak", "100 XP"],
        ["Unstoppable", "30-day commit streak", "500 XP"],
        ["Century", "100 problems solved on LeetCode", "300 XP"],
        ["Hard Mode", "10 Hard LeetCode problems solved", "400 XP"],
        ["Night Owl", "50% of coding hours after midnight", "150 XP"],
        ["Early Bird", "50% of coding hours before 7am", "150 XP"],
        ["Polyglot", "Active in 5+ programming languages", "200 XP"],
        ["Marathon", "10+ coding hours in a single day", "250 XP"],
        ["Open Source Hero", "5+ PRs merged in a single month", "200 XP"],
        ["Grinder", "500 total LeetCode submissions", "350 XP"],
        ["Full Stack", "All 3 integrations connected", "100 XP"],
        ["Legend", "Reach 10,000 XP total", "1000 XP"],
      ],
      [2800, 4200, 2360]
    ),
    space(),

    h2("1.7  Level System"),
    makeTable(
      ["Level", "Title", "XP Required"],
      [
        ["1", "Intern", "0 XP"],
        ["2", "Junior Developer", "500 XP"],
        ["3", "Mid Developer", "1,500 XP"],
        ["4", "Senior Developer", "3,500 XP"],
        ["5", "Staff Engineer", "7,000 XP"],
        ["6", "Principal Engineer", "13,000 XP"],
        ["7", "Legend", "20,000 XP"],
      ],
      [1200, 4200, 4160]
    ),

    pageBreak(),

    // ═══════════════════════════════════════════════════════
    // SECTION 02 — TRD
    // ═══════════════════════════════════════════════════════
    sectionBadge("SECTION 02"),
    h1("Technical Requirements Document (TRD)"),
    divider(),

    h2("2.1  System Architecture"),
    codeBlock([
      "┌────────────────────────────────────────────────────────────┐",
      "│                  DEVPULSE ARCHITECTURE                     │",
      "├────────────────────────────────────────────────────────────┤",
      "│                                                            │",
      "│   GitHub API      WakaTime API      LeetCode GraphQL      │",
      "│       │                │                   │              │",
      "│       └────────────────┴───────────────────┘              │",
      "│                        │                                  │",
      "│              ┌─────────▼──────────┐                       │",
      "│              │  Celery Workers     │  ← sync every hour   │",
      "│              │  (data ingestion)   │                       │",
      "│              └─────────┬──────────┘                       │",
      "│                        │                                  │",
      "│         ┌──────────────┼──────────────┐                   │",
      "│         ▼              ▼              ▼                   │",
      "│     PostgreSQL       Redis          S3/R2                 │",
      "│   (user data,      (cache,        (badge images,          │",
      "│    stats, XP)       sessions)      profile cards)         │",
      "│         │              │                                  │",
      "│         └──────────────┘                                  │",
      "│                  │                                        │",
      "│        ┌─────────▼──────────────────┐                    │",
      "│        │       FastAPI Backend       │                    │",
      "│        │   REST /api/v1/*            │                    │",
      "│        └──────────┬─────────────────┘                    │",
      "│                   │                                       │",
      "│         ┌─────────┴──────────┐                           │",
      "│         ▼                    ▼                           │",
      "│    Next.js Web          Flutter Mobile                   │",
      "│    (Vercel)             iOS + Android                    │",
      "└────────────────────────────────────────────────────────────┘",
    ]),
    space(),

    h2("2.2  Technology Stack"),
    h3("Backend"),
    makeTable(
      ["Component", "Technology", "Justification"],
      [
        ["API Framework", "FastAPI (Python 3.11)", "Async, OpenAPI auto-docs, OAuth2 support built-in"],
        ["Database", "PostgreSQL 15 (asyncpg)", "Relational for user/XP/badges; structured stats queries"],
        ["ORM", "SQLAlchemy 2.0 (async) + Alembic", "Type-safe async queries, migrations"],
        ["Cache / Sessions", "Redis 7", "Session tokens, API response cache, rate limiting"],
        ["Task Queue", "Celery 5 + Redis broker", "Hourly data sync per user from all 3 APIs"],
        ["Auth", "GitHub OAuth 2.0 + JWT (python-jose)", "GitHub is primary identity provider"],
        ["GitHub Client", "PyGithub + httpx", "GitHub REST + GraphQL calls"],
        ["WakaTime Client", "httpx", "WakaTime REST API v1"],
        ["LeetCode Client", "httpx + GraphQL queries", "LeetCode public GraphQL endpoint"],
        ["Email", "Resend API", "Weekly digest emails"],
        ["File Storage", "Cloudflare R2 (S3-compatible)", "Profile card images, badge assets"],
        ["Rate Limiting", "slowapi", "Per-user API rate limits"],
        ["Containerization", "None — run natively", "Simpler local dev on Windows"],
      ],
      [2200, 2800, 4360]
    ),
    space(60),
    h3("Web Frontend"),
    makeTable(
      ["Component", "Technology", "Justification"],
      [
        ["Framework", "Next.js 14 (App Router)", "SSR for dashboard SEO, RSC for data fetching"],
        ["Language", "TypeScript (strict)", "Type-safe API contracts"],
        ["Styling", "Tailwind CSS + shadcn/ui", "Dark theme, chart components, rapid UI"],
        ["Charts", "Recharts + D3.js", "Contribution heatmap (D3), bar/line/donut (Recharts)"],
        ["State", "Zustand + React Query", "Global user state + server data cache"],
        ["Auth", "NextAuth.js", "GitHub OAuth flow on web"],
        ["Animations", "Framer Motion", "Score counter animations, badge unlocks, page transitions"],
        ["Email Preview", "React Email", "Weekly digest template development"],
        ["Deployment", "Vercel", "Zero-config Next.js"],
      ],
      [2200, 2800, 4360]
    ),
    space(60),
    h3("Mobile (Flutter)"),
    makeTable(
      ["Component", "Technology", "Justification"],
      [
        ["Framework", "Flutter 3.x (Dart 3)", "Single codebase iOS + Android"],
        ["State", "Riverpod 2", "Compile-safe, async providers"],
        ["HTTP", "Dio", "Interceptors for JWT injection + retry"],
        ["Local Cache", "Hive", "Offline stats cache"],
        ["Charts", "fl_chart", "Native Flutter charts (line, bar, pie, heatmap)"],
        ["Animations", "Lottie + flutter_animate", "Badge unlock animations, score counter"],
        ["Auth", "flutter_web_auth_2", "OAuth browser-based GitHub login on mobile"],
        ["Push Notifications", "firebase_messaging", "Streak reminders, badge unlocks, weekly digest"],
        ["Share Card", "screenshot + share_plus", "Capture and share profile card as image"],
      ],
      [2200, 2800, 4360]
    ),
    space(),

    h2("2.3  External API Details"),
    h3("GitHub API"),
    bullet("Auth: OAuth 2.0 token (scope: read:user, repo, read:org)"),
    bullet("Endpoints used: /user, /users/{username}/events, /repos/{owner}/{repo}, GraphQL contributionsCollection"),
    bullet("Rate limit: 5,000 requests/hour per token — synced hourly via Celery"),
    bullet("GraphQL used for: contribution calendar, PR review stats"),
    space(60),
    h3("WakaTime API"),
    bullet("Auth: OAuth 2.0 (scope: read_logged_time, read_stats)"),
    bullet("Endpoints: /users/current/stats/{range}, /users/current/summaries, /users/current/all_time_since_today"),
    bullet("Sync: daily summary data synced every 6 hours"),
    space(60),
    h3("LeetCode GraphQL API"),
    bullet("No OAuth — public GraphQL endpoint: https://leetcode.com/graphql"),
    bullet("User provides username; we query public profile data"),
    bullet("Queries: userPublicProfile, userSolvedProblemsInfo, recentAcSubmissions, userContestRanking"),
    bullet("Rate limit: informal, ~60 req/min — we sync once per hour max per user"),
    space(),

    h2("2.4  API Endpoints (FastAPI)"),
    makeTable(
      ["Method", "Endpoint", "Description"],
      [
        ["POST", "/auth/github/callback", "GitHub OAuth callback, issue JWT"],
        ["POST", "/auth/wakatime/connect", "Connect WakaTime OAuth token"],
        ["POST", "/auth/leetcode/connect", "Save LeetCode username, verify profile exists"],
        ["DELETE", "/auth/{provider}/disconnect", "Disconnect an integration"],
        ["GET", "/me", "Current user profile + connected integrations"],
        ["GET", "/dashboard/overview", "Developer Score, streak, today at a glance"],
        ["GET", "/dashboard/github", "All GitHub stats for current user"],
        ["GET", "/dashboard/wakatime", "All WakaTime stats for current user"],
        ["GET", "/dashboard/leetcode", "All LeetCode stats for current user"],
        ["GET", "/dashboard/heatmap", "52-week contribution heatmap data"],
        ["GET", "/gamification/badges", "All badges (earned + locked) with progress"],
        ["GET", "/gamification/xp", "XP history + level info"],
        ["GET", "/gamification/challenges", "Current week challenges + progress"],
        ["POST", "/gamification/streak-freeze", "Use a streak freeze for today"],
        ["GET", "/digest/preview", "Preview this week digest content"],
        ["POST", "/sync/trigger", "Manually trigger a sync for current user"],
        ["GET", "/sync/status", "Last sync time per integration"],
      ],
      [1000, 3200, 5160]
    ),
    space(),

    h2("2.5  Developer Score Formula"),
    codeBlock([
      "Developer Score (0 – 1000) =",
      "  (github_score * 0.40) +",
      "  (wakatime_score * 0.35) +",
      "  (leetcode_score * 0.25)",
      "",
      "github_score (0–400):",
      "  commits_30d     → normalized 0–120  (120 = 60+ commits)",
      "  prs_merged_30d  → normalized 0–100  (100 = 20+ PRs)",
      "  streak_days     → normalized 0–100  (100 = 30+ day streak)",
      "  language_variety → normalized 0–80  (80 = 5+ languages)",
      "",
      "wakatime_score (0–350):",
      "  hours_7d        → normalized 0–200  (200 = 40+ hours)",
      "  consistency     → normalized 0–150  (150 = coded all 7 days)",
      "",
      "leetcode_score (0–250):",
      "  problems_solved → normalized 0–100  (100 = 200+ problems)",
      "  hard_solved     → normalized 0–100  (100 = 50+ hard)",
      "  acceptance_rate → normalized 0–50   (50 = 70%+ acceptance)",
      "",
      "Score is recalculated on every sync.",
      "Unconnected integrations contribute 0 to their section.",
    ]),
    space(),

    h2("2.6  Non-Functional Requirements"),
    makeTable(
      ["Requirement", "Target", "Approach"],
      [
        ["Dashboard load time", "< 1.5s", "Redis cache on all stat endpoints (TTL: until next sync)"],
        ["Data freshness", "< 1 hour", "Celery beat syncs each user's integrations hourly"],
        ["Concurrent users", "500+", "FastAPI async + multiple uvicorn workers"],
        ["Mobile offline mode", "Last synced data", "Hive cache on Flutter, stale-while-revalidate"],
        ["API uptime", "99.5%", "Railway auto-restart + health endpoint"],
        ["Auth token security", "Short-lived JWT", "15-min access token + 7-day refresh token in httpOnly cookie"],
        ["Profile card generation", "< 3s", "Server-side Pillow image generation, cached to R2"],
        ["LeetCode scrape safety", "No ban risk", "Max 1 sync/hour/user, randomized delay, polite headers"],
      ],
      [2600, 2000, 4760]
    ),
    space(),

    h2("2.7  Folder Structure"),
    codeBlock([
      "devpulse/",
      "├── backend/",
      "│   ├── app/",
      "│   │   ├── main.py",
      "│   │   ├── api/v1/",
      "│   │   │   ├── auth.py",
      "│   │   │   ├── dashboard.py",
      "│   │   │   ├── gamification.py",
      "│   │   │   ├── digest.py",
      "│   │   │   └── sync.py",
      "│   │   ├── integrations/",
      "│   │   │   ├── github_client.py",
      "│   │   │   ├── wakatime_client.py",
      "│   │   │   └── leetcode_client.py",
      "│   │   ├── workers/",
      "│   │   │   ├── celery_app.py",
      "│   │   │   ├── sync_github.py",
      "│   │   │   ├── sync_wakatime.py",
      "│   │   │   ├── sync_leetcode.py",
      "│   │   │   └── digest_task.py",
      "│   │   ├── models/          ← SQLAlchemy ORM models",
      "│   │   │   ├── user.py",
      "│   │   │   ├── stats.py",
      "│   │   │   ├── badges.py",
      "│   │   │   └── xp.py",
      "│   │   ├── schemas/         ← Pydantic v2 request/response",
      "│   │   ├── services/",
      "│   │   │   ├── score_engine.py",
      "│   │   │   ├── badge_engine.py",
      "│   │   │   ├── xp_engine.py",
      "│   │   │   └── card_generator.py",
      "│   │   └── core/",
      "│   │       ├── config.py",
      "│   │       ├── database.py",
      "│   │       ├── redis.py",
      "│   │       └── auth.py",
      "│   ├── alembic/             ← DB migrations",
      "│   └── requirements.txt",
      "│",
      "├── web/                     ← Next.js 14",
      "│   ├── app/",
      "│   │   ├── page.tsx         ← Landing / login",
      "│   │   ├── dashboard/",
      "│   │   │   ├── page.tsx     ← Overview",
      "│   │   │   ├── github/page.tsx",
      "│   │   │   ├── wakatime/page.tsx",
      "│   │   │   └── leetcode/page.tsx",
      "│   │   ├── badges/page.tsx",
      "│   │   └── settings/page.tsx",
      "│   ├── components/",
      "│   │   ├── charts/          ← Recharts + D3 wrappers",
      "│   │   ├── gamification/    ← BadgeCard, XPBar, LevelBadge",
      "│   │   ├── stats/           ← StatCard, HeatmapGrid, StreakCounter",
      "│   │   └── layout/",
      "│   └── lib/api.ts",
      "│",
      "└── mobile/                  ← Flutter",
      "    ├── lib/",
      "    │   ├── main.dart",
      "    │   ├── features/",
      "    │   │   ├── dashboard/",
      "    │   │   ├── github/",
      "    │   │   ├── wakatime/",
      "    │   │   ├── leetcode/",
      "    │   │   ├── badges/",
      "    │   │   └── settings/",
      "    │   ├── services/",
      "    │   │   └── api_service.dart",
      "    │   └── core/",
      "    │       ├── theme/app_theme.dart",
      "    │       └── providers/",
      "    └── pubspec.yaml",
    ]),

    pageBreak(),

    // ═══════════════════════════════════════════════════════
    // SECTION 03 — APP FLOW
    // ═══════════════════════════════════════════════════════
    sectionBadge("SECTION 03"),
    h1("App Flow"),
    divider(),

    h2("3.1  Onboarding Flow"),
    numbered("Landing page — hero with animated score counter, 'Connect GitHub' CTA"),
    numbered("GitHub OAuth redirect → user authorizes → callback → JWT issued → stored in httpOnly cookie"),
    numbered("Onboarding Step 1: 'Connect WakaTime' (Connect button or Skip)"),
    numbered("Onboarding Step 2: 'Connect LeetCode' (enter username, verified live or Skip)"),
    numbered("Onboarding Step 3: Set weekly goals — coding hours target, problems target"),
    numbered("First sync triggered in background (Celery task queued)"),
    numbered("Dashboard loads with skeleton loaders while sync runs"),
    numbered("First badge unlocked: 'Full Stack' (if all 3 connected) or 'First Blood' (on first commit detected)"),
    numbered("Animated badge unlock modal appears — XP counter animates up"),
    space(),

    h2("3.2  Main Dashboard Flow (Returning User)"),
    numbered("Open app → JWT validated → Dashboard Overview loads from Redis cache"),
    numbered("Developer Score animates up from 0 to actual score (Framer Motion / flutter_animate)"),
    numbered("Streak counter shown — red warning if streak at risk today"),
    numbered("'Today at a Glance' cards: commits today, coding mins today, problems today"),
    numbered("User scrolls: heatmap → weekly comparison → recent activity"),
    numbered("Bottom nav (mobile) / sidebar (web): navigate to GitHub / WakaTime / LeetCode / Badges"),
    numbered("Badges page: earned badges glowing, locked badges grayed out with progress bars"),
    numbered("Weekly challenge card: progress bar toward current challenge completion"),
    space(),

    h2("3.3  Streak System Flow"),
    numbered("Every day at 00:00 UTC, Celery task checks all users"),
    numbered("If user has at least 1 commit/coding minute/problem today → streak incremented"),
    numbered("If user missed today AND has a streak freeze available → freeze auto-applied, streak preserved, freeze count decremented"),
    numbered("If user missed today AND no freeze → streak broken, reset to 0"),
    numbered("Push notification sent: 'Your streak is at risk! You have X hours left.'"),
    numbered("User earns streak freezes by completing weekly challenges"),
    space(),

    h2("3.4  Screen Map"),
    makeTable(
      ["Screen", "Route (Web)", "Description", "Platform"],
      [
        ["Landing", "/", "Hero, features, login CTA", "Web"],
        ["Onboarding", "/onboarding", "3-step integration wizard", "Web + Mobile"],
        ["Dashboard Overview", "/dashboard", "Score, streak, today, heatmap", "Web + Mobile"],
        ["GitHub Stats", "/dashboard/github", "Commits, PRs, languages, heatmap", "Web + Mobile"],
        ["WakaTime Stats", "/dashboard/wakatime", "Coding time, languages, projects", "Web + Mobile"],
        ["LeetCode Stats", "/dashboard/leetcode", "Problems, submissions, ranking", "Web + Mobile"],
        ["Badges", "/badges", "All badges, XP history, level bar", "Web + Mobile"],
        ["Challenges", "/challenges", "Weekly challenges + progress", "Web + Mobile"],
        ["Settings", "/settings", "Integrations, goals, notifications, account", "Web + Mobile"],
        ["Profile Card", "/card", "Shareable PNG preview + download", "Web + Mobile"],
      ],
      [2000, 2200, 3400, 1760]
    ),
    space(),

    h2("3.5  Navigation Structure"),
    codeBlock([
      "Web (Sidebar):",
      "  Overview  |  GitHub  |  WakaTime  |  LeetCode  |  Badges  |  Challenges  |  Settings",
      "",
      "Mobile (Bottom Nav):",
      "  [Overview]  [Stats]  [Badges]  [Settings]",
      "  Stats tab expands to: GitHub / WakaTime / LeetCode sub-tabs",
      "",
      "Mobile Top Bar:",
      "  DevPulse Logo  |  Level Badge  |  [Streak 🔥 N]  |  [Notifications 🔔]",
      "",
      "Badge Unlock Modal (overlay, any screen):",
      "  Lottie animation → badge image → name + description → XP gained → dismiss",
    ]),

    pageBreak(),

    // ═══════════════════════════════════════════════════════
    // SECTION 04 — UI/UX DESIGN BRIEF
    // ═══════════════════════════════════════════════════════
    sectionBadge("SECTION 04"),
    h1("UI/UX Design Brief"),
    divider(),

    h2("4.1  Design Philosophy"),
    para("DevPulse lives in the dark. It is a developer tool built for developers — the aesthetic is unapologetically dark, dense with data, and cinematic. Think Vercel's dashboard crossed with a gaming HUD. Every number should feel like it has weight. Animations should make data feel alive, not decorative. The gamification layer should feel earned, not childish."),
    space(60),
    para("Three principles: Data density without chaos. Dark is the default, not the alternative. Every interaction should feel instantaneous."),
    space(),

    h2("4.2  Color Palette"),
    makeTable(
      ["Token", "Hex", "Usage"],
      [
        ["Background", "#0F0A2E", "App background, deepest dark"],
        ["Surface", "#1E1B4B", "Cards, panels, sidebars"],
        ["Surface Elevated", "#2D2A63", "Hover states, active cards, modals"],
        ["Border", "#3B3980", "Card borders, dividers"],
        ["Primary Purple", "#7C3AED", "CTAs, active states, progress bars"],
        ["Purple Light", "#A78BFA", "Secondary text on dark, chart accents"],
        ["Cyan Accent", "#06B6D4", "WakaTime section color, links"],
        ["Amber Accent", "#F59E0B", "Streak indicator, LeetCode medium color"],
        ["Green Accent", "#10B981", "Positive delta, LeetCode easy, GitHub green"],
        ["Red Accent", "#EF4444", "Streak at risk, LeetCode hard, errors"],
        ["Text Primary", "#F1F5F9", "Headlines, numbers"],
        ["Text Secondary", "#94A3B8", "Labels, captions, timestamps"],
        ["XP Gold", "#FBBF24", "XP numbers, level badge"],
      ],
      [2400, 1600, 5360]
    ),
    space(),

    h2("4.3  Typography"),
    makeTable(
      ["Use Case", "Font", "Size / Weight"],
      [
        ["Developer Score number", "JetBrains Mono", "72px Bold — the hero number"],
        ["Section headings", "Inter", "24px SemiBold"],
        ["Stat numbers (commits, hours)", "JetBrains Mono", "32px Bold, purple or cyan"],
        ["Card labels", "Inter", "13px Medium, text-secondary"],
        ["Body / descriptions", "Inter", "14px Regular"],
        ["Badge names", "Inter", "16px SemiBold"],
        ["Code snippets / filenames", "JetBrains Mono", "13px Regular"],
        ["Navigation labels", "Inter", "13px Medium"],
      ],
      [3000, 2500, 4060]
    ),
    para("JetBrains Mono for all numbers and code-adjacent content — it reads as 'developer native'. Inter for everything else."),
    space(),

    h2("4.4  Component Design Specs"),
    h3("Developer Score Card (Hero)"),
    bullet("Full-width card, Surface background, subtle purple border glow"),
    bullet("Large centered score number in JetBrains Mono 72px — animates from 0 on load"),
    bullet("'Developer Score' label below in text-secondary"),
    bullet("Three contribution rings below: GitHub (purple) / WakaTime (cyan) / LeetCode (amber)"),
    bullet("Each ring shows that integration's sub-score and % contribution to total"),
    bullet("Level badge top-right: colored pill with level title (e.g. 'Senior Developer')"),
    space(60),
    h3("Streak Counter"),
    bullet("Flame icon + streak number in amber, large font"),
    bullet("'X day streak' label below"),
    bullet("If streak at risk today: pulsing red border on card, warning text"),
    bullet("Streak freeze count shown as small ice cube icons below"),
    space(60),
    h3("Contribution Heatmap"),
    bullet("52-column x 7-row grid — identical to GitHub contribution graph"),
    bullet("Color scale: 0 commits = Surface, 1–3 = purple-200, 4–8 = purple-400, 9–14 = purple-600, 15+ = purple-800"),
    bullet("Hover tooltip: 'N contributions on [date]'"),
    bullet("Month labels on top axis, day labels on left axis"),
    bullet("D3.js on web, custom CustomPainter on Flutter"),
    space(60),
    h3("Stat Card"),
    bullet("Surface background, rounded 12px, subtle border"),
    bullet("Large metric number in JetBrains Mono, colored by integration"),
    bullet("Label below, delta vs last week below label"),
    bullet("Delta: green arrow up or red arrow down with percentage"),
    space(60),
    h3("Badge Card"),
    bullet("Square card, 120x120px"),
    bullet("Earned: full color, subtle glow matching badge color, shimmer animation on hover"),
    bullet("Locked: grayscale, 40% opacity, lock icon overlay"),
    bullet("Progress bar below locked badges showing % completion"),
    bullet("Tap/click: expands to modal with full description and unlock condition"),
    space(60),
    h3("XP Progress Bar"),
    bullet("Full-width bar showing progress from current level to next"),
    bullet("Purple gradient fill, animated on XP gain"),
    bullet("'X XP to [next level]' label on right"),
    bullet("Level titles shown at start and end of bar"),
    space(),

    h2("4.5  Animations"),
    makeTable(
      ["Animation", "Trigger", "Implementation"],
      [
        ["Score counter", "Dashboard load", "Framer Motion / flutter_animate — count from 0 to score over 1.5s with ease-out"],
        ["Badge unlock", "New badge awarded", "Lottie JSON animation — sparkle burst, badge drops in, XP counter increments"],
        ["XP bar fill", "After badge or sync", "Animated width transition over 800ms"],
        ["Streak flame pulse", "Streak at risk", "CSS/Flutter pulse keyframe animation on flame icon"],
        ["Level up", "Level threshold crossed", "Full-screen overlay, confetti (canvas-confetti / confetti_flutter), level title reveal"],
        ["Card hover", "Mouse enter", "Scale 1.02, border glow intensifies, 150ms ease"],
        ["Number delta", "Stat changes after sync", "Number morphs with framer-motion layout animation"],
      ],
      [2400, 2400, 4560]
    ),
    space(),

    h2("4.6  Dark Theme Implementation"),
    bullet("Web: Tailwind CSS — `dark` class on html element always active (no light mode in v1.0)"),
    bullet("Flutter: ThemeData with brightness: Brightness.dark, custom color scheme using palette above"),
    bullet("All backgrounds use CSS/Flutter variables — theme switch ready for Phase 2"),
    bullet("Charts use dark-appropriate color palette — no white backgrounds in chart areas"),

    pageBreak(),

    // ═══════════════════════════════════════════════════════
    // SECTION 05 — DATA SCHEMA
    // ═══════════════════════════════════════════════════════
    sectionBadge("SECTION 05"),
    h1("Data Schema"),
    divider(),

    h2("5.1  PostgreSQL Tables"),
    h3("users"),
    codeBlock([
      "id                UUID PRIMARY KEY DEFAULT gen_random_uuid()",
      "github_id         BIGINT UNIQUE NOT NULL",
      "github_username   VARCHAR(100) NOT NULL",
      "github_token      TEXT NOT NULL           -- encrypted AES-256",
      "github_token_exp  TIMESTAMP",
      "wakatime_token    TEXT                    -- encrypted, nullable",
      "wakatime_refresh  TEXT                    -- encrypted, nullable",
      "leetcode_username VARCHAR(100)            -- nullable",
      "email             VARCHAR(255)",
      "avatar_url        TEXT",
      "display_name      VARCHAR(200)",
      "level             INT DEFAULT 1",
      "total_xp          INT DEFAULT 0",
      "streak_current    INT DEFAULT 0",
      "streak_longest    INT DEFAULT 0",
      "streak_last_date  DATE",
      "streak_freezes    INT DEFAULT 0",
      "developer_score   INT DEFAULT 0",
      "weekly_goal_hours INT DEFAULT 20",
      "weekly_goal_problems INT DEFAULT 10",
      "notify_streak_risk  BOOLEAN DEFAULT TRUE",
      "notify_badge_unlock BOOLEAN DEFAULT TRUE",
      "notify_weekly_digest BOOLEAN DEFAULT TRUE",
      "created_at        TIMESTAMP DEFAULT now()",
      "last_synced_at    TIMESTAMP",
    ]),
    space(60),
    h3("github_stats"),
    codeBlock([
      "id                  UUID PRIMARY KEY",
      "user_id             UUID REFERENCES users(id)",
      "synced_at           TIMESTAMP",
      "-- lifetime",
      "total_commits       INT",
      "total_prs_merged    INT",
      "total_issues_closed INT",
      "total_stars_earned  INT",
      "top_languages       JSONB    -- [{language: 'Python', percent: 45.2}, ...]",
      "-- last 30 days",
      "commits_30d         INT",
      "prs_merged_30d      INT",
      "reviews_given_30d   INT",
      "active_repos_30d    INT",
      "-- behavioral",
      "most_active_day     VARCHAR(10)   -- 'Monday'",
      "most_active_hour    INT           -- 0-23",
      "contribution_data   JSONB         -- [{date: '2025-01-01', count: 4}, ...]",
    ]),
    space(60),
    h3("wakatime_stats"),
    codeBlock([
      "id                  UUID PRIMARY KEY",
      "user_id             UUID REFERENCES users(id)",
      "synced_at           TIMESTAMP",
      "total_seconds       BIGINT        -- all-time coding seconds",
      "today_seconds       INT",
      "week_seconds        INT",
      "languages           JSONB         -- [{name: 'TypeScript', percent: 38.1}, ...]",
      "projects            JSONB         -- [{name: 'devpulse', hours: 12.4}, ...]",
      "editors             JSONB         -- [{name: 'VS Code', percent: 95.0}, ...]",
      "daily_breakdown     JSONB         -- [{date: '2025-01-01', seconds: 14400}, ...]",
      "best_day_seconds    INT",
      "best_day_date       DATE",
    ]),
    space(60),
    h3("leetcode_stats"),
    codeBlock([
      "id                  UUID PRIMARY KEY",
      "user_id             UUID REFERENCES users(id)",
      "synced_at           TIMESTAMP",
      "total_solved        INT",
      "easy_solved         INT",
      "medium_solved       INT",
      "hard_solved         INT",
      "acceptance_rate     FLOAT",
      "total_submissions   INT",
      "ranking             INT",
      "ranking_percentile  FLOAT",
      "top_languages       JSONB         -- [{lang: 'Python', problems: 120}, ...]",
      "recent_submissions  JSONB         -- [{title, status, timestamp, lang}, ...]",
      "activity_calendar   JSONB         -- [{timestamp, submissionCount}, ...]",
      "contest_rating      FLOAT",
    ]),
    space(60),
    h3("badges"),
    codeBlock([
      "id              UUID PRIMARY KEY",
      "slug            VARCHAR(50) UNIQUE NOT NULL  -- 'on-fire', 'century', etc.",
      "name            VARCHAR(100) NOT NULL",
      "description     TEXT",
      "xp_reward       INT NOT NULL",
      "icon_url        TEXT                          -- stored in R2",
      "color           VARCHAR(7)                    -- hex color for glow",
      "category        VARCHAR(50)                   -- 'streak', 'github', 'wakatime', 'leetcode', 'special'",
    ]),
    space(60),
    h3("user_badges"),
    codeBlock([
      "id          UUID PRIMARY KEY",
      "user_id     UUID REFERENCES users(id)",
      "badge_id    UUID REFERENCES badges(id)",
      "earned_at   TIMESTAMP DEFAULT now()",
      "UNIQUE(user_id, badge_id)",
    ]),
    space(60),
    h3("xp_events"),
    codeBlock([
      "id          UUID PRIMARY KEY",
      "user_id     UUID REFERENCES users(id)",
      "source      VARCHAR(50)   -- 'badge', 'streak', 'challenge', 'commit', 'problem'",
      "amount      INT",
      "description TEXT",
      "created_at  TIMESTAMP DEFAULT now()",
    ]),
    space(60),
    h3("challenges"),
    codeBlock([
      "id              UUID PRIMARY KEY",
      "week_start      DATE NOT NULL              -- Monday of challenge week",
      "title           VARCHAR(200)",
      "description     TEXT",
      "target_metric   VARCHAR(50)               -- 'commits', 'coding_hours', 'problems_solved'",
      "target_value    INT",
      "xp_reward       INT",
      "freeze_reward   INT DEFAULT 1",
    ]),
    space(60),
    h3("user_challenges"),
    codeBlock([
      "id              UUID PRIMARY KEY",
      "user_id         UUID REFERENCES users(id)",
      "challenge_id    UUID REFERENCES challenges(id)",
      "current_value   INT DEFAULT 0",
      "completed       BOOLEAN DEFAULT FALSE",
      "completed_at    TIMESTAMP",
    ]),
    space(),

    h2("5.2  Redis Key Patterns"),
    makeTable(
      ["Key", "TTL", "Content"],
      [
        ["dashboard:overview:{user_id}", "Until next sync", "Overview response JSON"],
        ["dashboard:github:{user_id}", "Until next sync", "GitHub stats response"],
        ["dashboard:wakatime:{user_id}", "Until next sync", "WakaTime stats response"],
        ["dashboard:leetcode:{user_id}", "Until next sync", "LeetCode stats response"],
        ["session:{token}", "7 days", "User ID + session metadata"],
        ["sync:lock:{user_id}", "5 min", "Prevents concurrent syncs for same user"],
        ["rate:api:{user_id}", "1 min", "Request count for rate limiting"],
      ],
      [3400, 1600, 4360]
    ),

    pageBreak(),

    // ═══════════════════════════════════════════════════════
    // SECTION 06 — IMPLEMENTATION PLAN
    // ═══════════════════════════════════════════════════════
    sectionBadge("SECTION 06"),
    h1("Implementation Plan"),
    divider(),

    h2("6.1  Overview"),
    makeTable(
      ["Phase", "Focus", "Duration", "Deliverable"],
      [
        ["Phase 1", "Backend + Auth + GitHub", "Week 1–2", "Login with GitHub, GitHub stats syncing, /dashboard/github live"],
        ["Phase 2", "WakaTime + LeetCode + Score", "Week 3", "All 3 integrations, Developer Score calculated"],
        ["Phase 3", "Gamification Engine", "Week 4", "XP, badges, levels, challenges, streak system"],
        ["Phase 4", "Web Frontend", "Week 5–6", "Full Next.js dashboard, dark theme, all charts"],
        ["Phase 5", "Flutter Mobile", "Week 7–8", "Flutter app, all screens, animations, push notifications"],
        ["Phase 6", "Polish + Deploy", "Week 9", "Weekly digest, profile card, production deploy, app stores"],
      ],
      [1200, 2600, 1400, 4160]
    ),
    space(),

    h2("6.2  Phase 1 — Backend + Auth + GitHub (Week 1–2)"),
    h3("Week 1"),
    numbered("Project setup: monorepo, Python venv, requirements.txt"),
    numbered("PostgreSQL setup locally, Alembic migrations for users + github_stats tables"),
    numbered("FastAPI skeleton: main.py, config.py (pydantic-settings), database.py (asyncpg)"),
    numbered("GitHub OAuth flow: /auth/github → redirect → /auth/github/callback → issue JWT"),
    numbered("JWT middleware: FastAPI dependency for authenticated routes"),
    numbered("GET /me endpoint: return current user profile"),
    numbered("GitHub client (github_client.py): fetch user profile, repos, contribution calendar via GraphQL"),
    numbered("Celery setup: celery_app.py, sync_github.py task"),
    space(60),
    h3("Week 2"),
    numbered("GitHub sync task: commits_30d, prs_merged, language breakdown, heatmap data, behavioral stats"),
    numbered("Upsert github_stats row after each sync"),
    numbered("Celery beat: schedule hourly sync per active user"),
    numbered("GET /dashboard/github endpoint: return stats from DB (or trigger sync if never synced)"),
    numbered("GET /dashboard/heatmap endpoint"),
    numbered("GET /sync/status + POST /sync/trigger"),
    numbered("Redis caching on dashboard endpoints"),
    space(60),
    milestone("GitHub login works. Stats sync every hour. /dashboard/github returns real data."),
    space(),

    h2("6.3  Phase 2 — WakaTime + LeetCode + Score Engine (Week 3)"),
    numbered("POST /auth/wakatime/connect: OAuth token exchange, encrypt + store"),
    numbered("WakaTime client: fetch /stats/last_30_days, /summaries, /all_time_since_today"),
    numbered("WakaTime sync task + Celery beat (every 6 hours)"),
    numbered("GET /dashboard/wakatime endpoint"),
    numbered("POST /auth/leetcode/connect: validate username against LeetCode GraphQL"),
    numbered("LeetCode client: GraphQL queries for profile, solved counts, submissions, ranking"),
    numbered("LeetCode sync task + Celery beat (every hour, max 1 req/user)"),
    numbered("GET /dashboard/leetcode endpoint"),
    numbered("Score engine (score_engine.py): implement formula from Section 2.5"),
    numbered("Score recalculated after every sync, stored in users.developer_score"),
    numbered("GET /dashboard/overview: composite overview with score, streak, today at a glance"),
    space(60),
    milestone("All 3 integrations live. Developer Score calculated. Overview endpoint complete."),
    space(),

    h2("6.4  Phase 3 — Gamification Engine (Week 4)"),
    numbered("Seed badges table with all 13 badges from Section 1.6"),
    numbered("Badge engine (badge_engine.py): check all badge conditions after each sync, award new badges"),
    numbered("XP engine (xp_engine.py): award XP for badge unlock, streak continuation, challenge completion"),
    numbered("Level calculation: derive level from total_xp using thresholds in Section 1.7"),
    numbered("user_badges, xp_events tables + migrations"),
    numbered("GET /gamification/badges: all badges with earned status + progress for locked"),
    numbered("GET /gamification/xp: XP history + current level + progress to next"),
    numbered("Streak check Celery task: daily at 00:00 UTC — increment, freeze, or break streak"),
    numbered("Streak freeze auto-apply logic"),
    numbered("Challenges: seed weekly challenges, user_challenges table, progress tracking"),
    numbered("GET /gamification/challenges + progress update after sync"),
    numbered("POST /gamification/streak-freeze endpoint"),
    space(60),
    milestone("Badges awarded on sync. XP accumulates. Streak system fully functional. Challenges tracking."),
    space(),

    h2("6.5  Phase 4 — Web Frontend (Week 5–6)"),
    h3("Week 5"),
    numbered("Next.js 14 project: TypeScript, Tailwind, shadcn/ui, dark theme config"),
    numbered("Install: Recharts, D3.js, Framer Motion, Zustand, React Query, NextAuth.js"),
    numbered("Fonts: JetBrains Mono + Inter via next/font"),
    numbered("Auth: NextAuth GitHub provider → JWT → store in Zustand"),
    numbered("Typed API client (lib/api.ts)"),
    numbered("Layout: sidebar navigation, top bar with streak counter and level badge"),
    numbered("Dashboard Overview page: score card (with animation), streak card, today cards, heatmap"),
    numbered("D3 contribution heatmap component"),
    space(60),
    h3("Week 6"),
    numbered("GitHub stats page: language donut (Recharts), commit bar chart, PR stats, active hours heatmap"),
    numbered("WakaTime stats page: coding time line chart, language/project bar charts, peak hour indicator"),
    numbered("LeetCode stats page: problem rings (Easy/Medium/Hard), submission table, ranking badge"),
    numbered("Badges page: badge grid, XP progress bar, level display"),
    numbered("Challenges page: challenge cards with progress bars"),
    numbered("Settings page: manage integrations, goals, notification prefs"),
    numbered("Badge unlock modal: Lottie animation + XP counter"),
    numbered("Level up overlay: confetti + level title reveal"),
    numbered("Deploy to Vercel"),
    space(60),
    milestone("Full web dashboard live on Vercel. All charts rendering real data. Gamification animations working."),
    space(),

    h2("6.6  Phase 5 — Flutter Mobile (Week 7–8)"),
    h3("Week 7"),
    numbered("Flutter project init: flutter create devpulse_mobile"),
    numbered("pubspec.yaml: dio, riverpod, hive, fl_chart, lottie, flutter_animate, flutter_web_auth_2, firebase_messaging, screenshot, share_plus"),
    numbered("AppTheme: dark theme with full color palette, JetBrains Mono + Inter fonts"),
    numbered("Auth flow: flutter_web_auth_2 for GitHub OAuth → JWT stored in Hive securely"),
    numbered("API service (Dio): JWT interceptor, retry logic, base URL from env"),
    numbered("Bottom nav + routing"),
    numbered("Dashboard Overview screen: animated score, streak, today cards"),
    numbered("fl_chart heatmap (CustomPainter grid)"),
    numbered("Riverpod providers for all dashboard data"),
    space(60),
    h3("Week 8"),
    numbered("GitHub screen: language pie, commits bar chart, PR stats"),
    numbered("WakaTime screen: coding hours line chart, language bars"),
    numbered("LeetCode screen: problem rings (CustomPainter arcs), submission list"),
    numbered("Badges screen: badge grid with earned glow, locked grayscale, progress bars"),
    numbered("Challenges screen"),
    numbered("Settings screen: manage integrations, goals, notification toggles"),
    numbered("Badge unlock modal: Lottie animation + flutter_animate XP counter"),
    numbered("FCM push notifications: streak reminder + badge unlock alerts"),
    numbered("Hive offline cache: store last sync data, stale-while-revalidate"),
    numbered("Profile card: screenshot widget to capture card, share_plus to share image"),
    numbered("Test on iOS Simulator + Android Emulator"),
    space(60),
    milestone("Flutter app running on both platforms. Full feature parity with web. Push notifications working."),
    space(),

    h2("6.7  Phase 6 — Polish & Deploy (Week 9)"),
    numbered("Weekly digest: Resend API integration, React Email template, Monday 8am UTC Celery task"),
    numbered("Profile card generator: Pillow server-side PNG generation, cached to Cloudflare R2"),
    numbered("GET /card endpoint: return profile card image URL"),
    numbered("Production PostgreSQL: Railway Postgres or Supabase"),
    numbered("Production Redis: Railway Redis or Upstash"),
    numbered("Deploy FastAPI + Celery to Railway"),
    numbered("Configure custom domain: api.devpulse.app"),
    numbered("Sentry integration on backend + frontend"),
    numbered("Load test: 200 concurrent users on /dashboard/overview"),
    numbered("Lighthouse audit: score > 85 on web"),
    numbered("Flutter release APK + IPA builds"),
    numbered("Play Store + App Store submissions"),
    numbered("Final README with setup guide for all 3 apps"),
    space(60),
    milestone("DevPulse v1.0 live on web + both app stores. Weekly digest sending. Profile cards shareable."),
    space(),

    h2("6.8  Timeline Summary"),
    makeTable(
      ["Week", "Focus", "Key Output"],
      [
        ["Week 1", "Backend skeleton + GitHub OAuth", "Login works, GitHub client fetches real data"],
        ["Week 2", "GitHub sync + API endpoints", "/dashboard/github returns live data, hourly sync running"],
        ["Week 3", "WakaTime + LeetCode + Score", "All 3 integrations syncing, Developer Score calculated"],
        ["Week 4", "Gamification engine", "Badges awarded, XP accumulates, streaks track, challenges live"],
        ["Week 5", "Web — core dashboard", "Overview, heatmap, GitHub page on Next.js"],
        ["Week 6", "Web — complete + deploy", "All pages live on Vercel, animations working"],
        ["Week 7", "Flutter — core", "Auth, overview, heatmap, GitHub/WakaTime screens"],
        ["Week 8", "Flutter — complete", "LeetCode, badges, push notifications, offline cache"],
        ["Week 9", "Deploy + digest + card", "Production live, app stores submitted, digest sending"],
      ],
      [900, 2700, 5760]
    ),
    space(),

    h2("6.9  Third-Party Services & Cost"),
    makeTable(
      ["Service", "Purpose", "Cost (MVP)"],
      [
        ["Railway (Backend)", "FastAPI + Celery + PostgreSQL + Redis", "$10–25/month"],
        ["Vercel", "Next.js web hosting", "Free (Hobby)"],
        ["Cloudflare R2", "Profile card image storage", "Free up to 10GB"],
        ["Resend", "Weekly digest emails", "Free up to 3,000/month"],
        ["Firebase (FCM)", "Push notifications", "Free"],
        ["Sentry", "Error monitoring", "Free tier"],
        ["Apple Developer", "iOS app publishing", "$99/year"],
        ["Google Play", "Android app publishing", "$25 one-time"],
        ["GitHub OAuth App", "Auth provider", "Free"],
        ["WakaTime API", "Coding time data", "Free (public API)"],
      ],
      [2600, 3200, 3560]
    ),
    space(),

    h2("6.10  Risk Register"),
    makeTable(
      ["Risk", "Likelihood", "Impact", "Mitigation"],
      [
        ["LeetCode blocks scraping / changes GraphQL schema", "Medium", "High", "Abstract into leetcode_client.py — fix one file. Monitor schema changes. Fallback: cache last known data."],
        ["GitHub OAuth token expiry causes sync failures", "Low", "Medium", "Refresh token logic in sync task. Notify user to reconnect if token invalid."],
        ["WakaTime API changes rate limits", "Low", "Medium", "Reduce sync frequency to every 12 hours. Cache aggressively."],
        ["User never connects all 3 integrations", "High", "Low", "Score formula handles 0-contribution from missing integrations. Prompt to connect in onboarding."],
        ["Badge engine false-positives on first sync", "Medium", "Low", "Check badge conditions only against verified, fully-synced data. Add 'is_first_sync' flag."],
      ],
      [2400, 1200, 1200, 4560]
    ),
    space(),

    divider(),
    space(200),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 }, children: [new TextRun({ text: "DevPulse — End of Document", bold: true, size: 22, color: C.purple, font: "Arial" })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Version 1.0  |  2025  |  All rights reserved", size: 18, color: C.darkGray, font: "Arial" })] }),
  ]
});

// ─── BUILD ───────────────────────────────────────────────────────────────────
const doc = new Document({
  numbering: {
    config: [
      { reference: "bullets", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } },
      ]},
      { reference: "numbers", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      ]},
    ]
  },
  sections: [buildCover(), buildContent()]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("/mnt/user-data/outputs/DevPulse_Complete_Documentation.docx", buf);
  console.log("Done.");
});