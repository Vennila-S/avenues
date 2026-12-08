export type CareerEntry = {
  id: string;
  title: string;
  cluster: string;
  riasec: "Realistic" | "Investigative" | "Artistic" | "Social" | "Enterprising" | "Conventional";
  stream: string;
  tier: "Traditional" | "New Age" | "Future";
  demand: "high" | "growing" | "steady";
  salaryRange: string;
  summary: string;
  subjects: string[];
  entranceExams: string[];
  colleges: string[];
  skills: string[];
};

export type CollegeEntry = {
  id: string;
  name: string;
  city: string;
  state: string;
  district: string;
  type: "Central University" | "Government" | "Government Aided" | "Private" | "Institute of National Importance";
  streams: string[];
  courses: string[];
  entranceAccepted: string;
  annualFeeRange: string;
  highlights: string;
};

export type ExamEntry = {
  id: string;
  name: string;
  fullName: string;
  category: "Medical & Allied Health" | "Engineering & Technology" | "University Admissions" | "Law & Public Policy" | "Design & Media" | "Management & Hospitality";
  level: "National" | "State / Regional";
  stream: string;
  eligibility: string;
  examWindow: string;
  pattern: string;
  website: string;
};

export type ScholarshipEntry = {
  id: string;
  name: string;
  provider: string;
  category: "Merit" | "Need" | "Reservation" | "Merit+Need" | "Merit+Reservation";
  region: "Meghalaya" | "North East Region" | "All India";
  amount: string;
  eligibility: string;
  deadline: string;
  documents: string[];
};

export type SkillResourceEntry = {
  id: string;
  title: string;
  provider: string;
  category: "Vocational & NSQF" | "Digital & AI Skills" | "Healthcare & Community" | "Entrepreneurship" | "Career Guides";
  duration: string;
  mode: "In-person (Shillong)" | "Online" | "Hybrid";
  level: string;
  outcome: string;
};

export const CAREER_LIBRARY: CareerEntry[] = [
  {
    id: "car-1",
    title: "Allied Health & Nursing Specialist",
    cluster: "Healthcare & Life Sciences",
    riasec: "Investigative",
    stream: "Science",
    tier: "Traditional",
    demand: "high",
    salaryRange: "₹3,60,000 – ₹9,50,000 / yr",
    summary: "Deliver clinical care, community nursing, emergency response and patient rehabilitation across hospitals and public health centres.",
    subjects: ["Biology", "Chemistry", "English"],
    entranceExams: ["NEET-UG", "NEIGRIHMS B.Sc Nursing", "CUET"],
    colleges: ["NEIGRIHMS Shillong", "College of Nursing, Shillong", "RIPANS Aizawl"],
    skills: ["Clinical observation", "Patient empathy", "First aid & triage"],
  },
  {
    id: "car-2",
    title: "Biomedical & Public Health Analyst",
    cluster: "Healthcare & Life Sciences",
    riasec: "Investigative",
    stream: "Science",
    tier: "New Age",
    demand: "high",
    salaryRange: "₹4,80,000 – ₹12,00,000 / yr",
    summary: "Analyse epidemiological data, disease surveillance indicators and diagnostic lab results for state and national health missions.",
    subjects: ["Biology", "Mathematics", "Chemistry"],
    entranceExams: ["CUET", "ICMR / University Entrance"],
    colleges: ["NEHU Shillong", "Lady Keane College", "St. Anthony's College"],
    skills: ["Biostatistics", "Lab diagnostics", "Report writing"],
  },
  {
    id: "car-3",
    title: "School Counsellor & Education Facilitator",
    cluster: "Education & Social Care",
    riasec: "Social",
    stream: "Arts",
    tier: "Traditional",
    demand: "high",
    salaryRange: "₹3,20,000 – ₹7,80,000 / yr",
    summary: "Guide students in academic planning, career transitions and socio-emotional well-being across schools and district career cells.",
    subjects: ["Psychology", "Education", "Sociology", "English"],
    entranceExams: ["CUET", "RIE CEE (NCERT)", "State B.Ed"],
    colleges: ["NEHU Shillong", "St. Mary's College", "NERIE NCERT Umiam"],
    skills: ["Active listening", "Psychometric interpretation", "Group facilitation"],
  },
  {
    id: "car-4",
    title: "UX Designer & Digital Storyteller",
    cluster: "Creative Media & Design",
    riasec: "Artistic",
    stream: "Arts",
    tier: "New Age",
    demand: "growing",
    salaryRange: "₹4,50,000 – ₹14,00,000 / yr",
    summary: "Design accessible digital products, educational interfaces and visual campaigns for public services and creative studios.",
    subjects: ["Fine Arts", "English", "Computer Applications"],
    entranceExams: ["UCEED", "NID DAT", "CUET"],
    colleges: ["IIT Guwahati (B.Des)", "NID Jorhat", "St. Anthony's Mass Media"],
    skills: ["Wireframing", "Visual hierarchy", "User research"],
  },
  {
    id: "car-5",
    title: "Eco-Tourism & Agri-Business Entrepreneur",
    cluster: "Business & Enterprise",
    riasec: "Enterprising",
    stream: "Commerce",
    tier: "New Age",
    demand: "growing",
    salaryRange: "₹4,00,000 – ₹15,00,000 / yr",
    summary: "Build community-led hospitality, organic spice/horticulture value chains and sustainable tourism enterprises in Meghalaya.",
    subjects: ["Business Studies", "Economics", "Accountancy"],
    entranceExams: ["CUET", "NCHMCT JEE", "IIE / MSME Incubation"],
    colleges: ["IIM Shillong (IPM/Mgmt)", "St. Edmund's College", "IHM Shillong"],
    skills: ["Financial planning", "Digital marketing", "Supply-chain coordination"],
  },
  {
    id: "car-6",
    title: "Renewable Energy & Civil Systems Engineer",
    cluster: "Engineering & Infrastructure",
    riasec: "Realistic",
    stream: "Science",
    tier: "Future",
    demand: "high",
    salaryRange: "₹5,20,000 – ₹16,00,000 / yr",
    summary: "Design micro-hydro grids, solar installations and climate-resilient hill infrastructure for North East communities.",
    subjects: ["Physics", "Mathematics", "Chemistry"],
    entranceExams: ["JEE Main", "NERIST NEE", "State Polytechnic"],
    colleges: ["NIT Meghalaya", "NEHU School of Technology", "Shillong Polytechnic"],
    skills: ["CAD modelling", "Solar PV sizing", "Field surveying"],
  },
  {
    id: "car-7",
    title: "M&E Data Analyst & Governance Associate",
    cluster: "Public Policy & Governance",
    riasec: "Conventional",
    stream: "Commerce",
    tier: "New Age",
    demand: "steady",
    salaryRange: "₹4,20,000 – ₹10,50,000 / yr",
    summary: "Track programme metrics, audit survey datasets and prepare evidence briefs for district and state development missions.",
    subjects: ["Economics", "Mathematics", "Statistics", "Political Science"],
    entranceExams: ["CUET", "TISS BAT", "State PSC"],
    colleges: ["Lady Keane College", "St. Edmund's College", "NEHU Shillong"],
    skills: ["Spreadsheet modelling", "Data quality auditing", "Dashboard reporting"],
  },
  {
    id: "car-8",
    title: "AI-Assisted Healthcare & Tele-Diagnostics Coordinator",
    cluster: "Healthcare & Life Sciences",
    riasec: "Investigative",
    stream: "Science",
    tier: "Future",
    demand: "growing",
    salaryRange: "₹5,50,000 – ₹13,00,000 / yr",
    summary: "Operate digital triage tools, telemedicine hubs and portable diagnostic kits connecting rural PHCs to specialist doctors.",
    subjects: ["Biology", "Computer Science", "Physics"],
    entranceExams: ["CUET", "State Paramedical & Digital Health Tracks"],
    colleges: ["NEIGRIHMS Shillong", "NIT Meghalaya", "St. Anthony's College"],
    skills: ["Tele-health workflows", "Health informatics", "Bilingual patient guidance"],
  },
];

export const COLLEGE_LIBRARY: CollegeEntry[] = [
  {
    id: "col-1",
    name: "North-Eastern Hill University (NEHU)",
    city: "Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Central University",
    streams: ["Science", "Arts", "Commerce", "Engineering"],
    courses: ["B.Tech (IT/ECE)", "B.A. / M.A. Psychology & Education", "M.Sc. Life Sciences", "MBA"],
    entranceAccepted: "CUET / JEE Main",
    annualFeeRange: "₹8,000 – ₹28,000",
    highlights: "Flagship Central University in Shillong with strong research, humanities and technology departments.",
  },
  {
    id: "col-2",
    name: "NEIGRIHMS (North Eastern Indira Gandhi Regional Institute of Health & Medical Sciences)",
    city: "Mawdiangdiang, Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Institute of National Importance",
    streams: ["Science"],
    courses: ["MBBS", "B.Sc. Nursing", "MD/MS", "Allied Paramedical Fellowships"],
    entranceAccepted: "NEET-UG / NEIGRIHMS Nursing Entrance",
    annualFeeRange: "₹12,000 – ₹45,000",
    highlights: "Premier medical & nursing institute in the North East with attached teaching hospital.",
  },
  {
    id: "col-3",
    name: "St. Edmund's College",
    city: "Laitumkhrah, Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Government Aided",
    streams: ["Science", "Arts", "Commerce"],
    courses: ["B.Sc. Biotechnology & CS", "B.A. Sociology & Economics", "B.Com", "BSW"],
    entranceAccepted: "CUET / Merit Screening",
    annualFeeRange: "₹18,000 – ₹36,000",
    highlights: "NAAC-accredited autonomous-grade institution known for sciences, social work and placement cell.",
  },
  {
    id: "col-4",
    name: "Lady Keane College",
    city: "Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Government Aided",
    streams: ["Science", "Arts", "Commerce"],
    courses: ["B.Sc. Botany/Zoology/CS", "B.A. Political Science & English", "B.Com"],
    entranceAccepted: "CUET / Class XII Merit",
    annualFeeRange: "₹12,000 – ₹25,000",
    highlights: "Leading women's college in Shillong supporting science, arts and NCC/NSS leadership.",
  },
  {
    id: "col-5",
    name: "St. Anthony's College",
    city: "Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Government Aided",
    streams: ["Science", "Arts", "Commerce", "Vocational"],
    courses: ["B.Sc. Media Technologies", "BCA", "B.Sc. Fishery & Biochemistry", "B.A. Mass Communication"],
    entranceAccepted: "CUET / College Admission Test",
    annualFeeRange: "₹20,000 – ₹42,000",
    highlights: "Strong media, biotechnology, computer science and vocational degree programmes.",
  },
  {
    id: "col-6",
    name: "National Institute of Technology (NIT) Meghalaya",
    city: "Sohra / Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Institute of National Importance",
    streams: ["Science"],
    courses: ["B.Tech CSE", "B.Tech ECE", "B.Tech Civil", "B.Tech Mechanical & Electrical"],
    entranceAccepted: "JEE Main (JoSAA / CSAB)",
    annualFeeRange: "₹1,25,000 (fee waivers for SC/ST/low-income)",
    highlights: "Institute of National Importance offering state quota seats for Meghalaya domiciled students.",
  },
  {
    id: "col-7",
    name: "Institute of Hotel Management (IHM) Shillong",
    city: "Mawdiangdiang, Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    type: "Government",
    streams: ["Arts", "Commerce", "Science", "Vocational"],
    courses: ["B.Sc. Hospitality & Hotel Administration", "Craftsmanship Courses in Food Production"],
    entranceAccepted: "NCHMCT JEE",
    annualFeeRange: "₹65,000 – ₹95,000",
    highlights: "Central government hospitality institute preparing youth for tourism and service leadership.",
  },
  {
    id: "col-8",
    name: "NERIE – NCERT Regional Institute of Education",
    city: "Umiam",
    state: "Meghalaya",
    district: "Ri Bhoi",
    type: "Government",
    streams: ["Arts", "Science"],
    courses: ["B.Ed", "Integrated Teacher Education", "Guidance & Counselling Diploma"],
    entranceAccepted: "NCERT CEE / CUET",
    annualFeeRange: "₹10,000 – ₹22,000",
    highlights: "Premier teacher-education and guidance institute serving all North Eastern states.",
  },
];

export const ENTRANCE_EXAMS: ExamEntry[] = [
  {
    id: "ex-1",
    name: "CUET-UG",
    fullName: "Common University Entrance Test (Undergraduate)",
    category: "University Admissions",
    level: "National",
    stream: "All Streams",
    eligibility: "Class XII appearing or passed from a recognised board (MBOSE / CBSE / ISC)",
    examWindow: "May – June",
    pattern: "Language + Domain Subjects + General Test (MCQ, Computer-Based)",
    website: "https://cuet.nta.nic.in",
  },
  {
    id: "ex-2",
    name: "NEET-UG",
    fullName: "National Eligibility cum Entrance Test (UG)",
    category: "Medical & Allied Health",
    level: "National",
    stream: "Science (PCB)",
    eligibility: "Class XII with Physics, Chemistry, Biology/Biotech & English (min 17 years)",
    examWindow: "May",
    pattern: "Physics, Chemistry, Biology (Botany & Zoology) — 720 marks, pen-and-paper",
    website: "https://neet.nta.nic.in",
  },
  {
    id: "ex-3",
    name: "JEE Main",
    fullName: "Joint Entrance Examination (Main)",
    category: "Engineering & Technology",
    level: "National",
    stream: "Science (PCM)",
    eligibility: "Class XII with Physics, Chemistry & Mathematics",
    examWindow: "January & April",
    pattern: "Physics, Chemistry, Mathematics — 300 marks, Computer-Based",
    website: "https://jeemain.nta.nic.in",
  },
  {
    id: "ex-4",
    name: "NERIST NEE",
    fullName: "NERIST Entrance Examination (NEE-I, NEE-II, NEE-III)",
    category: "Engineering & Technology",
    level: "State / Regional",
    stream: "Science / Vocational",
    eligibility: "Class X (NEE-I Certificate), Class XII PCM/PCB (NEE-II Degree), Diploma (NEE-III)",
    examWindow: "April",
    pattern: "Physics, Chemistry, Mathematics / Biology tailored to North East seats",
    website: "https://nerist.ac.in",
  },
  {
    id: "ex-5",
    name: "CLAT",
    fullName: "Common Law Admission Test",
    category: "Law & Public Policy",
    level: "National",
    stream: "All Streams",
    eligibility: "Class XII passed/appearing with 45% (40% for SC/ST)",
    examWindow: "December",
    pattern: "English, Current Affairs, Legal Reasoning, Logical Reasoning, Quantitative Techniques",
    website: "https://consortiumofnlus.ac.in",
  },
  {
    id: "ex-6",
    name: "UCEED / NID DAT",
    fullName: "Undergraduate Common Entrance Exam for Design",
    category: "Design & Media",
    level: "National",
    stream: "All Streams",
    eligibility: "Class XII in any stream (Science, Arts, Commerce)",
    examWindow: "January",
    pattern: "Visualisation, Spatial Ability, Analytical Reasoning & Sketching",
    website: "https://uceed.iitb.ac.in",
  },
  {
    id: "ex-7",
    name: "NCHMCT JEE",
    fullName: "National Council for Hotel Management JEE",
    category: "Management & Hospitality",
    level: "National",
    stream: "All Streams",
    eligibility: "Class XII passed/appearing in any stream with English",
    examWindow: "May",
    pattern: "Numerical Ability, Reasoning, General Knowledge, English, Service Sector Aptitude",
    website: "https://nchmjee.nta.nic.in",
  },
];

export const SCHOLARSHIPS_LIST: ScholarshipEntry[] = [
  {
    id: "sch-1",
    name: "Post-Matric Scholarship for ST Students (Meghalaya)",
    provider: "Directorate of Higher & Technical Education, Meghalaya",
    category: "Reservation",
    region: "Meghalaya",
    amount: "Full Tuition + ₹3,800 – ₹12,000 / yr maintenance",
    eligibility: "Meghalaya ST students in Class XI, XII, UG, PG or Diploma with family income ≤ ₹2.5L/yr",
    deadline: "October – November",
    documents: ["ST Certificate", "Income Certificate", "Bonafide Student Certificate", "Aadhaar-linked Bank Account"],
  },
  {
    id: "sch-2",
    name: "Ishan Uday Special Scholarship Scheme for NER",
    provider: "University Grants Commission (UGC) via NSP",
    category: "Merit+Need",
    region: "North East Region",
    amount: "₹8,000 / month (General Degree) · ₹10,000 / month (Technical/Medical)",
    eligibility: "Domicile of North Eastern states passing Class XII and enrolling in UGC-recognised UG degree; family income ≤ ₹4.5L/yr",
    deadline: "October",
    documents: ["Domicile Certificate", "Class XII Marksheet", "Income Certificate", "Institution Verification"],
  },
  {
    id: "sch-3",
    name: "Meghalaya State Merit & Border Area Scholarship",
    provider: "Government of Meghalaya",
    category: "Merit",
    region: "Meghalaya",
    amount: "₹5,000 – ₹15,000 / yr",
    eligibility: "Top-scoring MBOSE Class X & XII students and students from notified border blocks",
    deadline: "September – November",
    documents: ["MBOSE Marksheet", "Institution Recommendation", "Bank Passbook"],
  },
  {
    id: "sch-4",
    name: "Central Sector Scheme of Scholarship (CSSS)",
    provider: "Ministry of Education, Govt. of India",
    category: "Merit+Need",
    region: "All India",
    amount: "₹12,000 / yr (UG) · ₹20,000 / yr (PG)",
    eligibility: "Above 80th percentile in Class XII Board Exam; family income ≤ ₹4.5L/yr",
    deadline: "October",
    documents: ["Class XII Marksheet", "Income Certificate", "NSP Registration"],
  },
  {
    id: "sch-5",
    name: "AICTE Pragati Scholarship for Girls",
    provider: "AICTE (All India Council for Technical Education)",
    category: "Merit+Reservation",
    region: "All India",
    amount: "₹50,000 / yr",
    eligibility: "Girl students admitted to 1st year AICTE-approved Degree or Diploma engineering/technical course",
    deadline: "November",
    documents: ["Admission Receipt", "Class X/XII Marksheets", "Income Certificate"],
  },
];

export const SKILL_RESOURCES: SkillResourceEntry[] = [
  {
    id: "res-1",
    title: "General Duty Assistant (Healthcare) — NSQF Level 4",
    provider: "Meghalaya State Skill Development Society (MSSDS)",
    category: "Healthcare & Community",
    duration: "3 months (360 hours)",
    mode: "In-person (Shillong)",
    level: "Class X+ · Free under PMKVY/MSSDS",
    outcome: "Hospital & PHC clinical support placement readiness",
  },
  {
    id: "res-2",
    title: "Digital Productivity, Data Sheets & Career Portfolio",
    provider: "Avenues Youth Career Lab",
    category: "Digital & AI Skills",
    duration: "4 weeks",
    mode: "Hybrid",
    level: "Classes IX–XII & College",
    outcome: "Practical spreadsheets, resume design and safe online research",
  },
  {
    id: "res-3",
    title: "Solar PV Technician & Micro-Grid Maintenance",
    provider: "Shillong Polytechnic & Skill Hub",
    category: "Vocational & NSQF",
    duration: "12 weeks",
    mode: "In-person (Shillong)",
    level: "Class X / XII",
    outcome: "Certification for rural solar installation and maintenance",
  },
  {
    id: "res-4",
    title: "Hill Eco-Tourism & Homestay Entrepreneurship",
    provider: "Meghalaya Institute of Entrepreneurship (MIE)",
    category: "Entrepreneurship",
    duration: "6 weeks",
    mode: "Hybrid",
    level: "Classes XI–XII & College",
    outcome: "Hospitality standards, bookkeeping and digital booking setup",
  },
  {
    id: "res-5",
    title: "How to Choose Subjects After Class X (Meghalaya Guide)",
    provider: "Avenues Counselling Cell",
    category: "Career Guides",
    duration: "Self-paced guide",
    mode: "Online",
    level: "Classes IX–X",
    outcome: "Compare MBOSE streams against career clusters & entrance exams",
  },
];
