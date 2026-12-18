// Content for the homepage and the drift game's billboards. Source: Farhan Khan Resume, December 2026.

export const experiences = [
  {
    title: "AI Engineer Intern",
    company: "QuadReal",
    team: "AI and Investment Team",
    logo: "/logos/quadreal.svg",
    location: "Calgary → Toronto",
    period: "May 2026 — Present",
    highlights: [
      "Lead developer of JARVIS, QuadReal's internal AI agent that combines use-case intake with financial analysis (ROI, OpEx, CapEx) for the investment and finance teams. It surfaces related initiatives and cut triage time by 25%.",
      "Led development of the Restoration Obligation Agent, an AI agent on Azure that reads leases and amendments and gives business reviewers source-cited restoration obligations, cutting initial manual review time by 30%.",
      "Created a Rust coding harness that lets non-engineer \"citizen developers\" across QuadReal build with AI assistance on company-approved infrastructure.",
      "Presented RAG applications, AI agents and a document-intelligence platform to QuadReal's entire Board of Directors, showing how AI supports research and decision-making."
    ]
  },
  {
    title: "Co-Founder, Technical Lead",
    company: "GeoCore Analytics",
    team: "Mineral prospectivity startup",
    logo: "/logos/geocore.svg",
    url: "https://geocore-analytics.com",
    location: "geocore-analytics.com",
    period: "Present",
    highlights: [
      "Co-founded a mineral prospectivity startup with a partner, building a product for exploration teams.",
      "Lead the software side end to end: developing the app, its cloud infrastructure, CI/CD and QA.",
      "Build everything around the spatial ML models: the pipelines that bring together geospatial data (GeoTIFF, Shapefiles, assay CSVs) and the 2D and 3D maps that show the results."
    ]
  },
  {
    title: "Software Engineering Intern",
    company: "Inova Geophysical",
    team: "Software Engineering, Petroleum Exploration",
    logo: "/logos/inova.png",
    location: "Calgary",
    period: "May 2025 — Dec 2025",
    highlights: [
      "Created the C++/C# data pipeline for HyperQ, Inova's long-range wireless QC system for its Quantum seismic nodes.",
      "Diagnosed and fixed a deadlock in Inova's software, restoring stable operation.",
      "Rebuilt Inova's resource allocation system on Azure (.NET, React): gathered requirements from cross-functional stakeholders and defined the assignment workflow for 10,000+ entities. Shipped on schedule with zero critical defects for 50+ users.",
      "Coordinated delivery across three offices (Calgary, Houston, Edinburgh), tracking risks, dependencies and milestones in Jira and SharePoint."
    ]
  },
  {
    title: "AI/ML Research Intern",
    company: "National University of Singapore",
    logo: "/logos/nus.svg",
    location: "Singapore",
    period: "May 2024 — Jan 2025",
    highlights: [
      "Built a multimodal (text, audio, video) mental health assistant on OpenAI APIs, improving emotion detection by 20%, and deployed it as a real-time support chatbot with inference-time safeguards and logging.",
      "Led a team building a MobileNetV2 model that classifies driver behavior with 95% accuracy, deployed on AWS with a Streamlit monitoring front end."
    ]
  }
];

export const projects = [
  {
    title: "RAG-Tag",
    subtitle: "Intelligent BIM query agent",
    context: "PCL Construction",
    year: "2026",
    description:
      "An LLM router sends each question to a SQL path or to a PydanticAI graph-RAG agent with 13+ tools, which reasons over a NetworkX knowledge graph built from IFC building models, with a rule-based fallback.",
    tech: ["Python", "PydanticAI", "NetworkX", "SQLite", "LLM routing", "IFC"],
    links: [{ label: "GitHub", href: "https://github.com/469-ragtag/rag-tag" }]
  },
  {
    title: "Closed-Loop Auto-Driller",
    subtitle: "Stick-slip detection on real drilling data",
    context: "Personal project",
    year: "2026",
    description:
      "Processes 300,000+ rows of WITSML telemetry from the Equinor Volve field. A 4-state controller reduces weight-on-bit and adjusts RPM, validated against downhole measurements, with live playback in a Next.js dashboard.",
    tech: ["Python", "NumPy", "FFT", "Next.js", "WITSML"],
    links: [
      { label: "autodriller.xyz", href: "https://autodriller.xyz" },
      { label: "drillmanage.com", href: "https://drillmanage.com" }
    ]
  },
  {
    title: "Sentio",
    subtitle: "Mood-tracking app for Android",
    context: "Course project",
    year: "2025",
    description:
      "Led a team of six over three sprints. Firebase Auth and Firestore with offline sync for 100+ profiles; real-time validation cut sign-up errors by 40%.",
    tech: ["Java", "Android", "Firebase"],
    links: [{ label: "GitHub", href: "https://github.com/cmput301-w25/project-bread" }]
  }
];

export const skills = [
  ["AI & agents", "AI agents, agentic RAG, LLM routing, MCP, OpenAI APIs, Azure AI Foundry, Azure AI Search, Claude, GPT, GitHub Copilot"],
  ["Languages", "Python, TypeScript, JavaScript, Rust, C#, C++, C, Java, SQL, HTML/CSS"],
  ["Cloud & data", "Azure (SQL, App Services, Key Vault), AWS (S3, Glue, EMR, SageMaker, Lambda), GCP, Terraform, Databricks, Docker, PostgreSQL, MongoDB, SQLite"],
  ["Engineering", "React, .NET 8, REST APIs, Git, CI/CD"],
  ["Delivery", "Agile/Scrum, Waterfall, Jira, requirements gathering, risk management, stakeholder reporting, Microsoft 365, Power BI, Tableau"]
];
