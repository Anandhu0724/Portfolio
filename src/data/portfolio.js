// Central editable portfolio dataset for Anandhu's World & Classic View.
// Real data gathered from Anandhu Krishnan's GitHub (Anandhu0724), Medium (@ananthuk012),
// live portfolio (anandhu0724.vercel.app), and Linktree. Unprovided items are clearly marked as placeholders.

const WA_COUNTRY = "91";
const WA_PART_A = "99944";
const WA_PART_B = "20724";
export const DEFAULT_WA_MESSAGE =
  "Hi Anandhu, I explored your world and would like to talk!";

/**
 * Builds the WhatsApp deep link dynamically without exposing the phone number in visible UI text.
 */
export function getWhatsAppUrl(message = DEFAULT_WA_MESSAGE) {
  const number = `${WA_COUNTRY}${WA_PART_A}${WA_PART_B}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export const PROFILE = {
  name: "Anandhu Krishnan",
  alias: "@the_frenziedsage",
  handle: "Anandhu0724",
  headline: "B.Tech CSE Student · Full-Stack Builder · Community Leader",
  kicker: "Turning ideas into useful web tools · Hardware & Linux Tinkerer",
  college: "Mar Baselios Christian College of Engineering and Technology (MBCCET)",
  university: "APJ Abdul Kalam Technological University (KTU)",
  location: "Peermade / Kuttikkanam, Idukki, Kerala, India",
  coordinates: "9.6894° N, 76.9902° E",
  availability: "Open to Internships, Open-Source & Web Collaborations",
  bio:
    "Third-year B.Tech Computer Science and Engineering student at MBCCET, Peermade, Kerala. " +
    "I build full-stack web apps, UI/UX interfaces, bare-metal embedded prototypes (STM32/Arduino), " +
    "and lead campus tech & service communities across Kerala (FOSS, NSS, IIC, EDC, and µLearn).",
  story: [
    "My curiosity started under the hood—tuning Windows builds, flashing a Ventoy USB stick, and reinstalling nearly 50 operating systems (from Ghost Spectre and ReviOS to Linux Mint, Lubuntu, Arch Linux, and Garuda) until crashes stopped feeling like crises.",
    "At MBCCET, communities like NSS Unit 180, FOSS Club, IIC, EDC, and µLearn turned textbooks into real-world impact—from building the Elam Sahayi cardamom rover for Idukki farmers to leading a 7-day residential camp renovating Anganwadis in Peermade.",
    "I design in Figma and Canva, ship fast full-stack apps with Next.js, React, TypeScript, Supabase, and Vercel, and write about tech and systems on Medium."
  ],
  hobbies: [
    "Linux Distro Hopping (~50 OS installs)",
    "DSLR Photography (Canon EOS 1300D)",
    "Comparative Mythology & Folk Narratives",
    "Anime Storytelling & Horror Cinema"
  ],
  funFacts: [
    "Reinstalled nearly 50 operating systems on his laptop using a Ventoy USB drive—starting after his friend Ashvel Ipe showed him how to install an OS from scratch.",
    "Earned 12,445+ Karma Points on µLearn and led the Comics Interest Group & MBC:80 collective at MBCCET.",
    "Registered 92+ blood donors through MBCCET Rudhirasena and NSS Unit 180 awareness drives.",
    "Hails from Idukki, Kerala—which inspired Elam Sahayi, an AI-vision & IoT cardamom harvesting rover for hilly plantations.",
    "Shoots event photography and media on a Canon EOS 1300D (EF-S 18-55mm) alongside coding!"
  ]
};

export const CONTACT = {
  email: "ananthuk012@gmail.com",
  github: "https://github.com/Anandhu0724",
  githubHandle: "Anandhu0724",
  linkedin: "https://www.linkedin.com/in/Anandhu0724",
  medium: "https://medium.com/@ananthuk012",
  behance: "https://www.behance.net/ananthukrishnan18",
  x: "https://x.com/ananthuk012",
  linktree: "https://linktr.ee/anandhu0724",
  mulearn: "https://app.mulearn.org/profile/anandhukrishnan-2",
  microsoftLearn: "https://learn.microsoft.com/en-us/users/anandhu0724/",
  // Placeholder: replace with actual PDF path when hosted
  resumeUrl: "#resume-placeholder",
  resumeLabel: "Resume PDF (Placeholder — attach file in assets/resume.pdf)"
};

export const TECH_STACK = [
  {
    id: "js-ts",
    name: "JavaScript & TypeScript",
    category: "Languages",
    level: "Core",
    fact: "Powers nearly all of Anandhu's interactive web apps, games, and Next.js portals."
  },
  {
    id: "react-next",
    name: "React & Next.js",
    category: "Frontend / Full-Stack",
    level: "Core",
    fact: "Used across SpotSafe, Snehakoodu 3D, RUN FREE Marathon, and Pillar Architect."
  },
  {
    id: "html-css",
    name: "HTML5 & CSS3 / Tailwind",
    category: "Web UI",
    level: "Core",
    fact: "From brutalist editorial portfolios to 3D glassmorphic portals and this 16-bit RPG!"
  },
  {
    id: "supabase-pg",
    name: "Supabase & PostgreSQL / Neon",
    category: "Backend & Data",
    level: "Core",
    fact: "Drives crowdsourced geospatial reporting in SpotSafe and serverless Postgres workflows."
  },
  {
    id: "python-ai",
    name: "Python, Streamlit & AI",
    category: "AI & Scripting",
    level: "Proficient",
    fact: "Used for YawnSense OpenCV tracking, Data Mining classifiers, and Gemini/Groq LLM tools."
  },
  {
    id: "c-embedded",
    name: "C, Java & STM32 / Arduino",
    category: "Systems & IoT",
    level: "Proficient",
    fact: "Bare-metal STM32F4 water-tank hysteresis controller, LoRa links, and Elam Sahayi robotics."
  },
  {
    id: "linux",
    name: "Linux (Arch / Garuda / Mint)",
    category: "OS & DevOps",
    level: "Enthusiast",
    fact: "Tested ~50 OS setups! Daily-drove Garuda & Arch Linux while mastering GRUB & partitions."
  },
  {
    id: "git-vercel",
    name: "Git, GitHub CLI & Vercel",
    category: "Shipping",
    level: "Core",
    fact: "42+ public repositories on GitHub with continuous deployments on Vercel and Netlify."
  },
  {
    id: "figma-canva",
    name: "Figma & Canva",
    category: "Design",
    level: "Core",
    fact: "UI/UX wireframing, Behance visual case studies, and posters for campus tech fests."
  }
];

export const PROJECTS = [
  {
    id: "automata",
    name: "AutomatA",
    tagline: "Connected Vehicle Health Monitoring & Emergency Breakdown Dispatch",
    category: "Full-Stack / 3D / IoT",
    year: "2026",
    stack: ["Three.js / 3D Viewer", "Next.js", "Telemetry", "Emergency Dispatch"],
    description:
      "Connected vehicle health monitoring platform featuring an interactive 3D vehicle viewer, live diagnostics telemetry, and automated emergency breakdown dispatch workflows.",
    highlight: "Real-time diagnostics + 3D interactive inspection",
    liveUrl: "https://example.com/automata-live-placeholder",
    repoUrl: "https://github.com/Anandhu0724/automata-placeholder",
    isPlaceholderLinks: true
  },
  {
    id: "spotsafe",
    name: "SpotSafe (MBCCET PACE)",
    tagline: "Kerala Road Safety & Accident Black-Spot Mapping",
    category: "Civic Tech / Geo",
    year: "2026",
    stack: ["Leaflet", "OpenStreetMap", "Supabase", "HTML5/Next.js"],
    description:
      "Crowdsourced road-safety and accident black-spot mapping platform for Kerala, enabling citizens to report hazardous road zones directly to volunteers and authorities.",
    highlight: "Live geospatial reporting with Supabase + OSM",
    liveUrl: "https://v0-mbccetpace.vercel.app",
    repoUrl: "https://github.com/Anandhu0724/SpotSafe",
    isPlaceholderLinks: false
  },
  {
    id: "lokantar",
    name: "Lokantar",
    tagline: "Cultural Heritage & Rural Tourism Exchange Platform (YIP 9.0)",
    category: "YIP 9.0 / Product",
    year: "2026",
    stack: ["Next.js", "Community Platform", "Cultural Mapping", "UI/UX"],
    description:
      "Cultural heritage and tourism exchange platform conceived for YIP 9.0, connecting rural artisans, storytellers, and regional traditions with curious travelers and learners.",
    highlight: "Living heritage exchange rather than static archives",
    liveUrl: "https://example.com/lokantar-live-placeholder",
    repoUrl: "https://github.com/Anandhu0724/lokantar-placeholder",
    isPlaceholderLinks: true
  },
  {
    id: "snehakoodu",
    name: "Project Snehakoodu",
    tagline: "3D Glassmorphic Community Donation Drive Portal",
    category: "NSS / Social Impact",
    year: "2026",
    stack: ["Next.js", "TypeScript", "3D Glassmorphic UI", "Vercel"],
    description:
      "A 3D glassmorphic community donation drive portal built for collecting and coordinating clothes, books, stationery, and toys for families in need.",
    highlight: "Deployed live at snehakoodu-3d.vercel.app",
    liveUrl: "https://snehakoodu-3d.vercel.app",
    repoUrl: "https://github.com/Anandhu0724/snehakoodu",
    isPlaceholderLinks: false
  },
  {
    id: "elam-sahayi",
    name: "Elam Sahayi (ThiriBot)",
    tagline: "AI-Vision Cardamom Harvesting & Plantation Monitoring Rover",
    category: "AI / Robotics / YIP 8.0",
    year: "2025–2026",
    stack: ["Edge Computer Vision", "Embedded C", "IoT Sensors", "Mechatronics"],
    description:
      "AI-vision cardamom harvesting and plantation monitoring rover concept for Idukki's hilly estates—reducing pesticide exposure, leech bites, and skilled labor bottlenecks.",
    highlight: "Selected under KSUM IEDC INNOVISA Startup Handholding Program",
    liveUrl: "https://example.com/elam-sahayi-placeholder",
    repoUrl: "https://github.com/Anandhu0724",
    isPlaceholderLinks: true
  },
  {
    id: "rudhirasena-treetag",
    name: "MBCCET Rudhirasena & TreeTag (Oru Thai)",
    tagline: "Campus Blood Donor Directory & Scroll-Storytelling Sapling Tracker",
    category: "NSS Unit 180 / Web",
    year: "2026",
    stack: ["HTML/CSS", "JavaScript", "Scroll Storytelling", "Vercel"],
    description:
      "Dual NSS civic tools: Rudhirasena ('Save a Life, Be a Hero') blood donor registry & awareness story (92+ donors registered), plus Oru Thai / TreeTag Malayalam sapling tracker.",
    highlight: "92+ blood donors registered · Live NRPF sapling tracker",
    liveUrl: "https://nrpf-mbccet.vercel.app",
    repoUrl: "https://github.com/Anandhu0724/nrpf-mbccet",
    isPlaceholderLinks: false
  },
  {
    id: "runfree",
    name: "RUN FREE Marathon 2027",
    tagline: "5 km Anti-Substance-Abuse Marathon Registration Portal",
    category: "Community Event / Web",
    year: "2026–2027",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel"],
    description:
      "Official registration portal for the 5 km anti-substance-abuse run from Kuttikkanam Town to MBCCET (scheduled January 12, 2027) under NSS Unit 180.",
    highlight: "Live participant onboarding portal",
    liveUrl: "https://runfree2027.vercel.app",
    repoUrl: "https://github.com/Anandhu0724/RUNFREE-Marathon",
    isPlaceholderLinks: false
  },
  {
    id: "chrono-shift",
    name: "CHRONO-SHIFT (Team VajraM)",
    tagline: "NASA Space Apps Relativistic Time Dilation & Exoplanet Explorer",
    category: "NASA Space Apps",
    year: "2025",
    stack: ["React", "TypeScript", "Physics Sim", "Space Visualization"],
    description:
      "Built for NASA Space Apps Challenge to compute relativistic time dilation near high-mass celestial bodies and explore habitable worlds interactively.",
    highlight: "Led Team VajraM at AJCE",
    liveUrl: "https://nasa-kindergarden.vercel.app",
    repoUrl: "https://github.com/Anandhu0724/Team-VajraM",
    isPlaceholderLinks: false
  }
];

export const FALLBACK_GITHUB_REPOS = [
  {
    name: "Anandhu-Portfolio",
    description: "Anandhu Krishnan's Editorial Brutalist Portfolio V1",
    language: "HTML",
    html_url: "https://github.com/Anandhu0724/Anandhu-Portfolio",
    homepage: "https://anandhu0724.vercel.app",
    stargazers_count: 1
  },
  {
    name: "snehakoodu",
    description: "3D glassmorphic community donation drive portal",
    language: "TypeScript",
    html_url: "https://github.com/Anandhu0724/snehakoodu",
    homepage: "https://snehakoodu-3d.vercel.app",
    stargazers_count: 0
  },
  {
    name: "SpotSafe",
    description: "Kerala road safety and accident black-spot mapping with Leaflet & Supabase",
    language: "HTML",
    html_url: "https://github.com/Anandhu0724/SpotSafe",
    homepage: "https://v0-mbccetpace.vercel.app",
    stargazers_count: 0
  },
  {
    name: "RUNFREE-Marathon",
    description: "Registration portal for 5 km anti-substance-abuse run Kuttikkanam–MBCCET",
    language: "TypeScript",
    html_url: "https://github.com/Anandhu0724/RUNFREE-Marathon",
    homepage: "https://runfree2027.vercel.app",
    stargazers_count: 0
  },
  {
    name: "grigori-sars",
    description: "Team Grigori entry for NASA International Space Apps Challenge 2026",
    language: "TypeScript",
    html_url: "https://github.com/Anandhu0724/grigori-sars",
    homepage: "https://grigori-sars.vercel.app",
    stargazers_count: 0
  },
  {
    name: "nasa-kindergarden",
    description: "Team Kinder Garden entry for NASA International Space Apps Challenge 2026",
    language: "TypeScript",
    html_url: "https://github.com/Anandhu0724/nasa-kindergarden",
    homepage: "https://nasa-kindergarden.vercel.app",
    stargazers_count: 0
  },
  {
    name: "nrpf-mbccet",
    description: "Oru Thai / TreeTag Malayalam sapling planting & tracking guide",
    language: "CSS",
    html_url: "https://github.com/Anandhu0724/nrpf-mbccet",
    homepage: "https://nrpf-mbccet.vercel.app",
    stargazers_count: 0
  },
  {
    name: "FUTURE_PE_3",
    description: "Pillar Architect — AI SEO content cluster generator powered by Gemini",
    language: "TypeScript",
    html_url: "https://github.com/Anandhu0724/FUTURE_PE_3",
    homepage: "https://pillararchitect.vercel.app",
    stargazers_count: 0
  },
  {
    name: "Windows-Edition-TOM-the-CAT",
    description: "Useless Project 3.0 @ MBCCET by Team Kalamadamzz (Ashvel Ipe & Anandhu)",
    language: "JavaScript",
    html_url: "https://github.com/Anandhu0724/Windows-Edition-TOM-the-CAT",
    homepage: "https://windows-blush-tau.vercel.app",
    stargazers_count: 0
  },
  {
    name: "Team-VajraM",
    description: "CHRONO-SHIFT relativistic time dilation & habitable planet simulator",
    language: "TypeScript",
    html_url: "https://github.com/Anandhu0724/Team-VajraM",
    homepage: "",
    stargazers_count: 0
  }
];

export const BADGES = [
  {
    id: "open-source",
    name: "Open-Source Badge",
    subtitle: "Lead & Media Coordinator · FOSS Club MBCCET",
    color: "#22c55e",
    icon: "penguin",
    role: "FOSS Club MBCCET Lead / Execom & Media Coordinator",
    details: [
      "Promotes open-source culture, Git/GitHub workflows, and Linux adoption on campus.",
      "Co-hosted FOSS Club orientations, µLearn GitHub enablement tasks, and ~50 OS explorations.",
      "42+ public GitHub repositories spanning civic tech, AI tools, and campus portals."
    ]
  },
  {
    id: "service",
    name: "Service Badge",
    subtitle: "Volunteer Secretary · NSS Unit 180, MBCCET",
    color: "#ef4444",
    icon: "heart",
    role: "Volunteer Secretary, NSS Unit No. 180 (Jul 2026 – Present)",
    details: [
      "Led the 7-day Saptadina Sahvasa Residential Camp (Aug 2026) at THSS Peerumade renovating Anganwadis.",
      "Coordinated Raksha / Rudhirasena blood donation drives registering 92+ campus donors.",
      "Organized RUN FREE anti-substance-abuse campaign & Yuva Aapda Mitra disaster management service."
    ]
  },
  {
    id: "innovation",
    name: "Innovation Badge",
    subtitle: "IIC Student Convener · EDC Lead · KSUM IEDC NEST",
    color: "#f59e0b",
    icon: "bulb",
    role: "IIC Student Convener, Innovation Ambassador, EDC / Helios IEDC & KSUM IEDC NEST",
    details: [
      "IIC Student Convener & Innovation Ambassador at MBCCET mobilizing 450+ students across startup sprints.",
      "EDC (Helios IEDC) Lead & Idukki District IEDC NEST Team Member supporting student founders.",
      "Selected for KSUM IEDC INNOVISA Startup Handholding Program with Elam Sahayi; µLearn 12,445 Karma Points."
    ]
  },
  {
    id: "hackathon",
    name: "Hackathon Badge",
    subtitle: "NASA Space Apps · Hack Till Dawn · DECENDA CTF · uQuest",
    color: "#6366f1",
    icon: "bolt",
    role: "Builder, Co-Organizer & Finalist across National & Campus Hackathons",
    details: [
      "NASA International Space Apps Challenge (2025 Team VajraM & 2026 Team Grigori / Team Kinder Garden).",
      "Co-organizer of Hack Till Dawn, DECENDA CTF, and Campus Smart India Hackathon edition.",
      "Top winner/finalist at µQuest 7-Day Entrepreneurship Sprint & KSUM INNOVISA selectee."
    ]
  }
];

export const HACKATHON_LOGS = [
  {
    code: "NASA-2026",
    title: "NASA International Space Apps Challenge (2025 & 2026)",
    role: "Team Lead & Builder (Team VajraM / Team Grigori / Team Kinder Garden)",
    summary:
      "Built CHRONO-SHIFT (relativistic time dilation & habitable planet finder) in 2025, followed by Team Grigori and Team Kinder Garden web deployments in 2026."
  },
  {
    code: "HTD-ORG",
    title: "Hack Till Dawn",
    role: "Co-Organizer & Technical Coordinator",
    summary:
      "Co-organized overnight campus hackathon sprints, mentoring student teams from raw ideation to working 24-hour prototypes."
  },
  {
    code: "DECENDA",
    title: "DECENDA CTF",
    role: "Co-Organizer",
    summary:
      "Helped orchestrate DECENDA Capture The Flag cybersecurity competition, fostering hands-on security, Linux, and problem-solving skills."
  },
  {
    code: "UQUEST",
    title: "µQuest Entrepreneurship Sprint",
    role: "Top Winner / Finalist",
    summary:
      "Completed a rigorous 7-day IEDC-sponsored startup sprint, pitching and validating an enterprise solution under mentor review."
  },
  {
    code: "INNOVISA",
    title: "KSUM IEDC INNOVISA & YIP 8.0 / 9.0",
    role: "Selectee (Elam Sahayi & Lokantar)",
    summary:
      "Selected under Kerala Startup Mission's INNOVISA Startup Handholding Program for Elam Sahayi, alongside YIP 9.0 concept Lokantar."
  }
];

// 5 placeholder entries for Friends' Village — replace with your real friends/mentors!
export const FRIENDS = [
  {
    id: "friend-1",
    name: "[Friend 1 — Replace Me]",
    role: "[Placeholder Role, e.g. Hackathon Teammate]",
    houseLabel: "Cottage #1",
    howTheyHelped:
      "[Placeholder: Describe how this friend or mentor helped you with code, OS installs, or campus projects.]",
    dialogue: [
      "Hey {player}! I'm [Friend 1 — Replace Me].",
      "Anandhu and I survived late-night debugging and hackathon sprints together. (Replace my entry in src/data/portfolio.js!)"
    ],
    roofColor: "#e11d48",
    shirtColor: "#3b82f6"
  },
  {
    id: "friend-2",
    name: "[Friend 2 — Replace Me]",
    role: "[Placeholder Role, e.g. Design & Media Partner]",
    houseLabel: "Cottage #2",
    howTheyHelped:
      "[Placeholder: Add how they collaborated on posters, UI concepts, or NSS / FOSS events.]",
    dialogue: [
      "Welcome to Friends' Village, {player}!",
      "I helped Anandhu polish designs and campus campaigns. Edit my story anytime in src/data/portfolio.js!"
    ],
    roofColor: "#7c3aed",
    shirtColor: "#10b981"
  },
  {
    id: "friend-3",
    name: "[Friend 3 — Replace Me]",
    role: "[Placeholder Role, e.g. NSS / Community Co-Lead]",
    houseLabel: "Cottage #3",
    howTheyHelped:
      "[Placeholder: Share a memory from NSS camps, blood donation drives, or RUN FREE Marathon.]",
    dialogue: [
      "Good to see you, {player}! We ran community drives and camps side by side.",
      "Update this placeholder in portfolio.js with a real teammate's name and story!"
    ],
    roofColor: "#d97706",
    shirtColor: "#ef4444"
  },
  {
    id: "friend-4",
    name: "[Friend 4 — Replace Me]",
    role: "[Placeholder Role, e.g. Faculty / Club Mentor]",
    houseLabel: "Cottage #4",
    howTheyHelped:
      "[Placeholder: Add a mentor who guided IIC, IEDC, or YIP innovations.]",
    dialogue: [
      "Hello {player}! Mentorship turns wild student ideas into real startups and civic tools.",
      "Replace this mentor card in src/data/portfolio.js whenever you're ready!"
    ],
    roofColor: "#0284c7",
    shirtColor: "#f59e0b"
  },
  {
    id: "friend-5",
    name: "[Friend 5 — Replace Me]",
    role: "[Placeholder Role, e.g. Late-Night Study / Linux Buddy]",
    houseLabel: "Cottage #5",
    howTheyHelped:
      "[Placeholder: Add a friend who shared coffee, coursework, or Arch Linux troubleshooting.]",
    dialogue: [
      "Yo {player}! Have you seen the Linux NPC by the lake? Nearly 50 OS installs!",
      "Swap my placeholder details in src/data/portfolio.js with your real friend's name."
    ],
    roofColor: "#059669",
    shirtColor: "#8b5cf6"
  }
];

export const TIMELINE_CAPSULE = [
  {
    period: "Pre-College & 2024",
    title: "Under-the-Hood Tinkerer & Entering MBCCET",
    detail:
      "Started B.Tech CSE at MBCCET, Peermade; joined FOSS Club Execom and began exploring custom Windows builds, Linux, and UI/UX."
  },
  {
    period: "2025",
    title: "NASA Space Apps, YIP 8.0 & ~50 OS Installs",
    detail:
      "Led Team VajraM (CHRONO-SHIFT) at NASA Space Apps (AJCE), prototyped Elam Sahayi for YIP 8.0, won µQuest sprint top finalist, and published on Medium."
  },
  {
    period: "Early–Mid 2026",
    title: "IIC Convener, Internships & Civic Web Apps",
    detail:
      "Became IIC Student Convener & Innovation Ambassador, interned as Prompt Engineer (Future Interns) and Web Designer (Cognevance), shipped SpotSafe & Snehakoodu."
  },
  {
    period: "Late 2026 – 2027",
    title: "NSS Volunteer Secretary & Hackathon Leadership",
    detail:
      "Led the 7-day Saptadina Sahvasa NSS Camp at THSS Peerumade, co-organized Hack Till Dawn & DECENDA CTF, launched RUN FREE Marathon 2027, and built this RPG World!"
  }
];

export const COLLECTIBLES = [
  {
    id: "orb-js",
    name: "Pixel Script Scroll",
    skill: "JavaScript / ES6",
    zone: "Start Village",
    fact: "Zero dependencies! This entire RPG engine—chunks, audio synth, and pixel art—runs in pure ES6 modules."
  },
  {
    id: "orb-linux",
    name: "Ventoy USB Stick",
    skill: "Linux (Arch / Garuda)",
    zone: "Lake Shore",
    fact: "Anandhu's legendary 10-ISO Ventoy drive powered nearly 50 OS reinstalls, GRUB rescues, and 2 a.m. experiments."
  },
  {
    id: "orb-supabase",
    name: "Geospatial Pin",
    skill: "Supabase & PostgreSQL",
    zone: "Tech Lab District",
    fact: "SpotSafe uses Supabase + Leaflet + OpenStreetMap to crowdsource Kerala accident black-spots in real time."
  },
  {
    id: "orb-stm32",
    name: "Microcontroller Chip",
    skill: "C & Bare-Metal STM32",
    zone: "Forest Path",
    fact: "Before full-stack React, Anandhu wrote bare-metal STM32F4 hysteresis pump controllers and IoT sensor loops."
  },
  {
    id: "orb-figma",
    name: "Vector Pen",
    skill: "Figma & Canva UI/UX",
    zone: "Mountain Trail",
    fact: "Every building, poster, and UI layout starts with strong typography and visual storytelling from Figma & Behance."
  },
  {
    id: "orb-nss",
    name: "Red Ribbon Badge",
    skill: "Community & NSS 180",
    zone: "Friends' Village",
    fact: "92+ blood donors registered via Rudhirasena and an entire Anganwadi renovated during the 7-day NSS camp!"
  },
  {
    id: "orb-ctf",
    name: "Root Terminal Key",
    skill: "CTF & Hackathon Sprint",
    zone: "Hackathon Ridge",
    fact: "Co-organized Hack Till Dawn and DECENDA CTF while shipping projects at NASA Space Apps & YIP."
  },
  {
    id: "orb-dslr",
    name: "18-55mm Lens Cap",
    skill: "Media & Photography",
    zone: "Forest Clearing",
    fact: "FOSS Media Coordinator & Magnum Media Lead shooting campus stories on a Canon EOS 1300D DSLR."
  },
  {
    id: "orb-medium",
    name: "Storyteller's Quill",
    skill: "Technical Writing",
    zone: "Start Village Woods",
    fact: "Writes candid engineering reflections on Medium (@ananthuk012) on SEO, OS hopping, and community."
  },
  {
    id: "orb-ai",
    name: "Prompt Matrix Core",
    skill: "Prompt & AI Systems",
    zone: "Tech Lab Courtyard",
    fact: "Engineered Gemini & Groq workflows in Pillar Architect, Adukiya Notes, and Future Interns."
  }
];

export const HIDDEN_TREASURES = [
  "Secret Fact #1: Anandhu loves comparative mythology, anime storytelling, and horror cinema—the inspiration behind 'Demonic Tic-Tac-Toe'!",
  "Secret Fact #2: His alias '@the_frenziedsage' reflects his habit of diving deep into systems at 2 a.m. until everything clicks.",
  "Secret Fact #3: From Kuttikkanam's misty hills in Idukki, he's building civic tools for Kerala—like SpotSafe, Elam Sahayi, and Snehakoodu.",
  "Underwater Message: 'Version-control your own growth—each semester, each project, each bug fixed is a new commit.' — Anandhu Krishnan"
];
