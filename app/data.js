export const experiences = [
  {
    title: "AI Engineer Intern",
    company: "QuadReal",
    logo: "/logos/quadreal.svg",
    location: "Calgary → Toronto",
    period: "May 2026 — Present",
    highlights: [
      "Built RAG applications and AI agents, including a document-intelligence platform on Azure AI Search with vector retrieval and Azure OpenAI embeddings. Demoed them to QuadReal's entire Board of Directors.",
      "Built tools for the Investment team that improved analyst productivity by 47%.",
      "Built a Rust harness for citizen vibecoders (non-engineer builders) across QuadReal, raising their productivity by 50%.",
      "Built a harness that takes AI use cases from idea to delivery."
    ]
  },
  {
    title: "Software Engineering Intern",
    company: "Inova Geophysical",
    logo: "/logos/inova.png",
    location: "Calgary",
    period: "May 2025 — Dec 2025",
    highlights: [
      "Developed production C#/.NET 8 services processing 500+ records a day.",
      "Designed and deployed a REST API on Azure (SQL, App Services, Key Vault) for conflict-free assignment of 10,000+ entities per batch.",
      "Built a React (TypeScript) + .NET web application used by 50+ people worldwide.",
      "Raised automated test coverage by 30% with NUnit and Moq; maintained CI/CD across dev and production."
    ]
  },
  {
    title: "AI/ML Research Intern",
    company: "National University of Singapore",
    logo: "/logos/nus.svg",
    location: "Singapore",
    period: "May 2024 — Jan 2025",
    highlights: [
      "Built a multimodal (text, audio, video) mental health assistant on OpenAI APIs, improving emotion detection by 20%.",
      "Led a team building a MobileNetV2 driver-behavior classifier that reached 95% accuracy.",
      "Deployed on AWS (S3, EMR, Lambda, SageMaker) with a Streamlit monitoring front end, cutting fleet alert response times by 30%."
    ]
  }
];

export const projects = [
  {
    title: "RAG-Tag",
    subtitle: "Natural-language queries over building models",
    context: "PCL Construction capstone",
    year: "2026",
    description:
      "Turns IFC/BIM digital-twin models into a SQLite database and a NetworkX knowledge graph. A PydanticAI router sends counting questions to SQL and spatial ones to a graph agent with 13+ tools.",
    tech: ["Python", "PydanticAI", "NetworkX", "SQLite", "IFC"],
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
  ["Languages", "Python, TypeScript, Rust, C#, C++, Java, SQL"],
  ["AI", "PydanticAI, LangChain, agentic RAG, MCP, PyTorch, TensorFlow"],
  ["Web & backend", "React, Next.js, .NET 8, Node.js, Flask, REST APIs"],
  ["Cloud", "Azure (AI Search, OpenAI, AI Foundry, SQL, App Services), AWS (S3, EMR, Lambda, SageMaker), GCP"],
  ["Data & tooling", "PostgreSQL, SQLite, MongoDB, Pandas, PySpark, Docker, Git, CI/CD"]
];
