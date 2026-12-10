import { CAREER_LIBRARY, COLLEGE_LIBRARY, SKILL_RESOURCES } from "@/lib/studentCatalog";

export type AssessmentSection = "multi_dimensional" | "riasec" | "aptitude";

export type AssessmentOption = {
  label: string;
  text: string;
  trait?: string;
  weight?: number;
  correct?: boolean;
};

export type QuizQuestion = {
  id: number;
  section: AssessmentSection;
  sectionLabel: string;
  dimension: string;
  title?: string;
  prompt: string;
  options: AssessmentOption[];
};

const MD_SCENARIOS: Array<{
  title: string;
  prompt: string;
  dimension: "EI" | "SN" | "TF" | "JP" | "VARK" | "MOT";
  a: { text: string; trait: string };
  b: { text: string; trait: string };
}> = [
  { title: "The Packing List", prompt: "You're preparing for a school field trip. How do you pack?", dimension: "JP", a: { text: "I make a written checklist and verify every item twice.", trait: "J" }, b: { text: "I pack flexibly by judging how much space is left in the bag.", trait: "P" } },
  { title: "The Bus Seating", prompt: "It's time to pick your seat on the trip bus.", dimension: "EI", a: { text: "I sit near the guide and classmates to talk and ask questions.", trait: "E" }, b: { text: "I sit by the window to observe quietly and reflect.", trait: "I" } },
  { title: "The Engine Breakdown", prompt: "The bus stops due to minor engine trouble.", dimension: "TF", a: { text: "I inspect how the mechanical parts work and diagnose the issue.", trait: "T" }, b: { text: "I check on classmates and help keep everyone calm and cheerful.", trait: "F" } },
  { title: "Reading the Map", prompt: "You need to help navigate to the camp using a map.", dimension: "SN", a: { text: "I scan overall route patterns, landmarks and shortcuts.", trait: "N" }, b: { text: "I read road names and exact distances step-by-step.", trait: "S" } },
  { title: "The Snack Fund", prompt: "You are asked to manage the group snack budget.", dimension: "TF", a: { text: "I calculate exact unit costs and divide shares accurately.", trait: "T" }, b: { text: "I ask everyone what they enjoy so nobody feels left out.", trait: "F" } },
  { title: "Group Introductions", prompt: "Everyone needs to introduce themselves at the camp.", dimension: "EI", a: { text: "I enjoy standing up and speaking to the whole group.", trait: "E" }, b: { text: "I prefer sharing my introduction in a smaller pair or written note.", trait: "I" } },
  { title: "Learning a New Craft", prompt: "A mentor demonstrates a new skill workshop.", dimension: "VARK", a: { text: "I watch diagrams and visual demonstrations closely.", trait: "Visual" }, b: { text: "I jump in and learn directly by doing it with my hands.", trait: "Kinesthetic" } },
  { title: "Camp Instructions", prompt: "The organiser shares rules for a treasure hunt.", dimension: "VARK", a: { text: "I prefer hearing the instructions spoken aloud and discussing them.", trait: "Auditory" }, b: { text: "I prefer reading printed rules and taking quick notes.", trait: "Read & Write" } },
  { title: "Choosing a Project Role", prompt: "Your team starts a science exhibition model.", dimension: "MOT", a: { text: "I choose a role that solves a complex intellectual puzzle.", trait: "Intellectual Challenge" }, b: { text: "I choose a role that directly helps our school community.", trait: "Social Impact" } },
  { title: "Weekend Study Style", prompt: "You have two hours to prepare for a quiz.", dimension: "JP", a: { text: "I follow a timed checklist covering each chapter in order.", trait: "J" }, b: { text: "I explore the topics that spark curiosity first and adapt.", trait: "P" } },
  { title: "Museum Visit", prompt: "At a heritage museum, what grabs your attention first?", dimension: "SN", a: { text: "Historical facts, dates and exact craftsmanship details.", trait: "S" }, b: { text: "What life in the future or bigger cultural ideas might look like.", trait: "N" } },
  { title: "Team Disagreement", prompt: "Two teammates disagree on a presentation design.", dimension: "TF", a: { text: "Compare both options objectively against scoring criteria.", trait: "T" }, b: { text: "Listen to both feelings and combine ideas harmoniously.", trait: "F" } },
  { title: "Remembering Directions", prompt: "Someone explains how to reach a new library.", dimension: "VARK", a: { text: "I remember best if they sketch a quick route map.", trait: "Visual" }, b: { text: "I remember best if they write down the street names.", trait: "Read & Write" } },
  { title: "After School Energy", prompt: "After a busy school week, how do you recharge?", dimension: "EI", a: { text: "Meeting friends, playing sports or joining a club.", trait: "E" }, b: { text: "Reading, listening to music or working on a quiet hobby.", trait: "I" } },
  { title: "Career Priority", prompt: "What matters most in a future career?", dimension: "MOT", a: { text: "Steady income, security and a clear growth ladder.", trait: "Security & Stability" }, b: { text: "Freedom to create original work and try new ideas.", trait: "Creative Expression" } },
  { title: "Lab Experiment", prompt: "During a lab activity, you prefer to:", dimension: "VARK", a: { text: "Handle equipment and test variables practically.", trait: "Kinesthetic" }, b: { text: "Discuss observations aloud with your lab partner.", trait: "Auditory" } },
  { title: "Planning an Event", prompt: "Your class is organising a Career Day.", dimension: "JP", a: { text: "Lock down the schedule, guest list and room plan early.", trait: "J" }, b: { text: "Keep room for spontaneous student performances and booths.", trait: "P" } },
  { title: "Solving a Riddle", prompt: "When faced with an unfamiliar problem:", dimension: "SN", a: { text: "Use tried-and-tested steps that worked before.", trait: "S" }, b: { text: "Brainstorm unusual connections and fresh hypotheses.", trait: "N" } },
  { title: "Giving Feedback", prompt: "A friend asks for feedback on their essay.", dimension: "TF", a: { text: "Point out structural gaps directly so they can improve.", trait: "T" }, b: { text: "Highlight strengths warmly before suggesting gentle tweaks.", trait: "F" } },
  { title: "Preferred Assignment", prompt: "Which class assignment feels most rewarding?", dimension: "VARK", a: { text: "Designing an infographic or visual slide deck.", trait: "Visual" }, b: { text: "Writing a structured research report with references.", trait: "Read & Write" } },
  { title: "Leadership Moment", prompt: "When a group needs a decision quickly:", dimension: "MOT", a: { text: "I step up to coordinate people and influence the outcome.", trait: "Power & Influence" }, b: { text: "I prefer working independently on my own assigned piece.", trait: "Autonomy & Freedom" } },
  { title: "Classroom Participation", prompt: "In a lively class debate:", dimension: "EI", a: { text: "I speak up spontaneously to test ideas out loud.", trait: "E" }, b: { text: "I listen carefully and speak once my point is fully formed.", trait: "I" } },
  { title: "Revision Strategy", prompt: "Two days before a board exam:", dimension: "VARK", a: { text: "Record or recite key summaries aloud to hear them.", trait: "Auditory" }, b: { text: "Practise mock papers and physical diagrams repeatedly.", trait: "Kinesthetic" } },
  { title: "Deadline Pressure", prompt: "When a project deadline is moved closer:", dimension: "JP", a: { text: "Break tasks into hourly blocks and finish early.", trait: "J" }, b: { text: "Stay calm and pull together a creative sprint at the end.", trait: "P" } },
  { title: "Reading Stories", prompt: "What kind of writing do you enjoy more?", dimension: "SN", a: { text: "Clear, practical accounts rooted in real events.", trait: "S" }, b: { text: "Imaginative themes with hidden meanings and metaphors.", trait: "N" } },
  { title: "Choosing an Elective", prompt: "When picking an elective subject:", dimension: "MOT", a: { text: "Pick what opens high-paying or prestigious career paths.", trait: "Financial Reward" }, b: { text: "Pick what lets me understand people and serve society.", trait: "Social Impact" } },
  { title: "New Software Tool", prompt: "You open an unfamiliar app for the first time:", dimension: "VARK", a: { text: "Click around and experiment directly with the buttons.", trait: "Kinesthetic" }, b: { text: "Watch a short visual walkthrough first.", trait: "Visual" } },
  { title: "Making Friends", prompt: "At a district youth workshop:", dimension: "EI", a: { text: "I introduce myself to many students across schools.", trait: "E" }, b: { text: "I build a deeper conversation with one or two peers.", trait: "I" } },
  { title: "Evaluating a Plan", prompt: "Before approving a school club budget:", dimension: "TF", a: { text: "Check cost-benefit numbers and feasibility first.", trait: "T" }, b: { text: "Check how inclusive and encouraging it is for members.", trait: "F" } },
  { title: "Future Vision", prompt: "Thinking five years ahead feels best when:", dimension: "JP", a: { text: "You have a clear milestone plan mapped out.", trait: "J" }, b: { text: "You keep multiple exciting avenues open.", trait: "P" } },
];

const RIASEC_STATEMENTS: Array<{ code: "R" | "I" | "A" | "S" | "E" | "C"; dim: string; text: string }> = [
  // R (31-36)
  { code: "R", dim: "Realistic", text: "I enjoy working with tools, instruments or mechanical equipment." },
  { code: "R", dim: "Realistic", text: "I prefer hands-on building or repairing tasks over desk paperwork." },
  { code: "R", dim: "Realistic", text: "I like outdoor fieldwork, surveying or working with physical environments." },
  { code: "R", dim: "Realistic", text: "I enjoy assembling electronic kits, models or practical prototypes." },
  { code: "R", dim: "Realistic", text: "I feel satisfied when I create something tangible with my hands." },
  { code: "R", dim: "Realistic", text: "I would enjoy learning solar installation, lab hardware or technical trades." },
  // I (37-42)
  { code: "I", dim: "Investigative", text: "I enjoy investigating how scientific or biological systems work." },
  { code: "I", dim: "Investigative", text: "I like solving complex logical puzzles and analysing data." },
  { code: "I", dim: "Investigative", text: "I enjoy conducting experiments and testing hypotheses." },
  { code: "I", dim: "Investigative", text: "I read articles or videos to understand why things happen." },
  { code: "I", dim: "Investigative", text: "I like diagnosing problems systematically before jumping to conclusions." },
  { code: "I", dim: "Investigative", text: "I would enjoy healthcare diagnostics, research or data science." },
  // A (43-48)
  { code: "A", dim: "Artistic", text: "I enjoy drawing, sketching, photography or visual design." },
  { code: "A", dim: "Artistic", text: "I like writing stories, music, scripts or creative media." },
  { code: "A", dim: "Artistic", text: "I prefer tasks where I can express original ideas freely." },
  { code: "A", dim: "Artistic", text: "I notice colours, typography, layouts and aesthetics immediately." },
  { code: "A", dim: "Artistic", text: "I enjoy performing, storytelling or producing digital content." },
  { code: "A", dim: "Artistic", text: "I would enjoy UX design, architecture, journalism or media production." },
  // S (49-54)
  { code: "S", dim: "Social", text: "I enjoy teaching, tutoring or helping classmates understand a topic." },
  { code: "S", dim: "Social", text: "People often come to me when they need someone to listen and advise." },
  { code: "S", dim: "Social", text: "I feel motivated by work that improves community health or education." },
  { code: "S", dim: "Social", text: "I enjoy volunteering in school clubs, NSS or community drives." },
  { code: "S", dim: "Social", text: "I work best when collaborating closely with others." },
  { code: "S", dim: "Social", text: "I would enjoy nursing, counselling, teaching or social work." },
  // E (55-60)
  { code: "E", dim: "Enterprising", text: "I enjoy leading team projects and motivating peers toward a goal." },
  { code: "E", dim: "Enterprising", text: "I like pitching ideas, debating or persuading people." },
  { code: "E", dim: "Enterprising", text: "I am interested in starting a small business or social enterprise." },
  { code: "E", dim: "Enterprising", text: "I enjoy organising school events, fests or fundraising campaigns." },
  { code: "E", dim: "Enterprising", text: "I feel comfortable taking initiative when a group is undecided." },
  { code: "E", dim: "Enterprising", text: "I would enjoy management, hospitality, law or entrepreneurship." },
  // C (61-66)
  { code: "C", dim: "Conventional", text: "I enjoy organising files, schedules, spreadsheets and checklists accurately." },
  { code: "C", dim: "Conventional", text: "I notice small spelling, numbering or calculation errors quickly." },
  { code: "C", dim: "Conventional", text: "I feel comfortable following clear procedures and quality standards." },
  { code: "C", dim: "Conventional", text: "I enjoy keeping track of budgets, accounts or inventory records." },
  { code: "C", dim: "Conventional", text: "I prefer structured expectations over ambiguous open-ended tasks." },
  { code: "C", dim: "Conventional", text: "I would enjoy banking, auditing, M&E data analysis or administration." },
];

const APTITUDE_ITEMS: Array<{ code: string; dim: string; prompt: string; options: Array<{ label: string; text: string; correct?: boolean }> }> = [
  // VA (67-71)
  { code: "VA", dim: "Verbal Ability", prompt: "Choose the closest meaning to 'replenish': 'Monsoon rains helped replenish the village pond.'", options: [{ label: "A", text: "Refill and restore", correct: true }, { label: "B", text: "Drain completely" }, { label: "C", text: "Pollute" }, { label: "D", text: "Freeze" }] },
  { code: "VA", dim: "Verbal Ability", prompt: "Choose the best meaning of 'impartial': 'The judges remained impartial while awarding prizes.'", options: [{ label: "A", text: "Biased toward friends" }, { label: "B", text: "Fair and unbiased", correct: true }, { label: "C", text: "Uncertain" }, { label: "D", text: "Impatient" }] },
  { code: "VA", dim: "Verbal Ability", prompt: "Choose the antonym (opposite) of 'abundant': 'Vegetables are abundant in winter.'", options: [{ label: "A", text: "Plentiful" }, { label: "B", text: "Fresh" }, { label: "C", text: "Scarce", correct: true }, { label: "D", text: "Local" }] },
  { code: "VA", dim: "Verbal Ability", prompt: "What is the main lesson of the proverb 'A stitch in time saves nine'?", options: [{ label: "A", text: "Fix small problems early before they grow", correct: true }, { label: "B", text: "Wait until things break completely" }, { label: "C", text: "Always sew nine stitches" }, { label: "D", text: "Avoid asking for help" }] },
  { code: "VA", dim: "Verbal Ability", prompt: "What does 'Do not count your chickens before they hatch' advise?", options: [{ label: "A", text: "Do not depend on results before they actually happen", correct: true }, { label: "B", text: "Never keep farm animals" }, { label: "C", text: "Always count twice" }, { label: "D", text: "Avoid planning ahead" }] },
  // NA (72-76)
  { code: "NA", dim: "Numerical Ability", prompt: "Find the exact value using BODMAS: (360 / 12) x 4 - 25 + 15", options: [{ label: "A", text: "100" }, { label: "B", text: "110", correct: true }, { label: "C", text: "120" }, { label: "D", text: "95" }] },
  { code: "NA", dim: "Numerical Ability", prompt: "A 320 L tank uses 3/8 for gardening and 1/4 for cleaning. How many liters remain?", options: [{ label: "A", text: "120 liters", correct: true }, { label: "B", text: "140 liters" }, { label: "C", text: "100 liters" }, { label: "D", text: "160 liters" }] },
  { code: "NA", dim: "Numerical Ability", prompt: "A dictionary marked at Rs. 400 has a 15% discount. What is the sale price?", options: [{ label: "A", text: "Rs. 360" }, { label: "B", text: "Rs. 340", correct: true }, { label: "C", text: "Rs. 325" }, { label: "D", text: "Rs. 385" }] },
  { code: "NA", dim: "Numerical Ability", prompt: "Neem and Banyan saplings are planted in ratio 5 : 3 (160 total). How many Banyan saplings?", options: [{ label: "A", text: "40" }, { label: "B", text: "60", correct: true }, { label: "C", text: "80" }, { label: "D", text: "100" }] },
  { code: "NA", dim: "Numerical Ability", prompt: "A train travels 180 km in 3 hours at constant speed. How far will it travel in 5 hours?", options: [{ label: "A", text: "240 km" }, { label: "B", text: "270 km" }, { label: "C", text: "300 km", correct: true }, { label: "D", text: "360 km" }] },
  // SA (77-81)
  { code: "SA", dim: "Spatial Ability", prompt: "An upright L-shape has an arrow pointing UP at the top. After rotating 90 deg clockwise, where does the arrow point?", options: [{ label: "A", text: "Right", correct: true }, { label: "B", text: "Left" }, { label: "C", text: "Down" }, { label: "D", text: "Up" }] },
  { code: "SA", dim: "Spatial Ability", prompt: "A flag pointing Right is placed to the left of a vertical mirror. Which way does the reflected flag point?", options: [{ label: "A", text: "Right" }, { label: "B", text: "Left", correct: true }, { label: "C", text: "Up" }, { label: "D", text: "Down" }] },
  { code: "SA", dim: "Spatial Ability", prompt: "When a cube net (1 top; 5-2-6 middle; 3-4 bottom, where 3 is under 2 and 4 under 6) is folded, which face is opposite face 2?", options: [{ label: "A", text: "Face 1" }, { label: "B", text: "Face 4" }, { label: "C", text: "Opposite side face (outer wrap)", correct: true }, { label: "D", text: "Face 5" }] },
  { code: "SA", dim: "Spatial Ability", prompt: "A square paper is folded in half twice (into quarters) and 1 hole is punched. How many holes appear when unfolded?", options: [{ label: "A", text: "2 holes" }, { label: "B", text: "4 symmetrical holes", correct: true }, { label: "C", text: "6 holes" }, { label: "D", text: "8 holes" }] },
  { code: "SA", dim: "Spatial Ability", prompt: "Joining a 4x4 cm square with two right triangles (height 4 cm, base 3 cm) on opposite vertical sides forms which shape?", options: [{ label: "A", text: "A symmetric hexagon / wide trapezoid", correct: true }, { label: "B", text: "A circle" }, { label: "C", text: "A 3D cone" }, { label: "D", text: "A single triangle" }] },
  // CA (82-86)
  { code: "CA", dim: "Closure Ability", prompt: "Complete the 7-letter word (Clue: Gathering ripe crops): H _ R V _ S _", options: [{ label: "A", text: "A, E, T (HARVEST)", correct: true }, { label: "B", text: "E, A, T" }, { label: "C", text: "O, E, S" }, { label: "D", text: "A, I, T" }] },
  { code: "CA", dim: "Closure Ability", prompt: "Complete the 11-letter instrument word (measures temperature): _ H E R M _ M E T _ R", options: [{ label: "A", text: "T, O, E (THERMOMETER)", correct: true }, { label: "B", text: "C, O, E" }, { label: "C", text: "T, A, E" }, { label: "D", text: "P, O, A" }] },
  { code: "CA", dim: "Closure Ability", prompt: "Identify the 9-letter word (Clue: Learning and understanding): K N _ W L _ D G _", options: [{ label: "A", text: "O, E, E (KNOWLEDGE)", correct: true }, { label: "B", text: "A, E, E" }, { label: "C", text: "O, A, E" }, { label: "D", text: "E, E, O" }] },
  { code: "CA", dim: "Closure Ability", prompt: "Restore the repeating stencil: A1B | C2D | [?1] | G4H | [?2]", options: [{ label: "A", text: "E3F and I5J", correct: true }, { label: "B", text: "D3E and H5I" }, { label: "C", text: "E3G and I5K" }, { label: "D", text: "F3E and J5I" }] },
  { code: "CA", dim: "Closure Ability", prompt: "On a 7-segment display showing '8', if ONLY the top-right and bottom-left vertical bars turn OFF, which digit appears?", options: [{ label: "A", text: "2" }, { label: "B", text: "3" }, { label: "C", text: "5", correct: true }, { label: "D", text: "9" }] },
  // CL (87-91)
  { code: "CL", dim: "Clerical Ability", prompt: "Compare Master Code [ IND-400086-MH/8B ] and choose the exact match:", options: [{ label: "A", text: "IND-400086-MH/8B", correct: true }, { label: "B", text: "IND-400068-MH/8B" }, { label: "C", text: "IND-400086-HM/8B" }, { label: "D", text: "IND-400086-MH/B8" }] },
  { code: "CL", dim: "Clerical Ability", prompt: "How many pairs are identical? (1) 80491 vs 80491 (2) 31974 vs 31794 (3) 55028 vs 55028 (4) 90613 vs 90618", options: [{ label: "A", text: "1 pair" }, { label: "B", text: "2 pairs", correct: true }, { label: "C", text: "3 pairs" }, { label: "D", text: "4 pairs" }] },
  { code: "CL", dim: "Clerical Ability", prompt: "Choose the exact copy of [ Ref: SC-08-7429 | Shelf: B14 | Copies: 26 ]:", options: [{ label: "A", text: "Ref: SC-08-7429 | Shelf: B14 | Copies: 26", correct: true }, { label: "B", text: "Ref: SC-80-7429 | Shelf: B14 | Copies: 26" }, { label: "C", text: "Ref: SC-08-7429 | Shelf: B41 | Copies: 26" }, { label: "D", text: "Ref: SC-08-7429 | Shelf: B14 | Copies: 28" }] },
  { code: "CL", dim: "Clerical Ability", prompt: "Arrange PINs in ascending order: P:560091, Q:560019, R:560109, S:560089", options: [{ label: "A", text: "Q, S, P, R", correct: true }, { label: "B", text: "Q, P, S, R" }, { label: "C", text: "S, Q, P, R" }, { label: "D", text: "P, Q, S, R" }] },
  { code: "CL", dim: "Clerical Ability", prompt: "In [ 4 7 2 9 7 5 7 8 1 7 0 7 3 7 6 4 ], how many times is 7 immediately followed by an EVEN digit (0,2,4,6,8)?", options: [{ label: "A", text: "3 times" }, { label: "B", text: "4 times", correct: true }, { label: "C", text: "5 times" }, { label: "D", text: "2 times" }] },
  // MA (92-96)
  { code: "MA", dim: "Mechanical Ability", prompt: "To lift a heavy stone with a crowbar using the least effort, where should the fulcrum be placed?", options: [{ label: "A", text: "As close to the heavy stone as possible", correct: true }, { label: "B", text: "At the worker's hands" }, { label: "C", text: "Exactly in the middle" }, { label: "D", text: "Behind the worker" }] },
  { code: "MA", dim: "Mechanical Ability", prompt: "Gear A (20 teeth) meshes with Gear B (10 teeth). When Gear A makes 1 full turn clockwise, how does Gear B turn?", options: [{ label: "A", text: "2 full turns counter-clockwise", correct: true }, { label: "B", text: "2 full turns clockwise" }, { label: "C", text: "Half turn counter-clockwise" }, { label: "D", text: "1 full turn clockwise" }] },
  { code: "MA", dim: "Mechanical Ability", prompt: "Which truck is least likely to tip over on a curve?", options: [{ label: "A", text: "Truck A (heavy iron plates flat on the floor)", correct: true }, { label: "B", text: "Truck B (crates halfway up)" }, { label: "C", text: "Truck C (tall sacks above roof)" }, { label: "D", text: "Truck D (boxes stacked on one wall)" }] },
  { code: "MA", dim: "Mechanical Ability", prompt: "Why does holding a tight metal jar lid under warm water make it easier to open?", options: [{ label: "A", text: "Metal expands slightly more than glass when warmed", correct: true }, { label: "B", text: "Glass melts slightly" }, { label: "C", text: "Water freezes the threads" }, { label: "D", text: "Air pressure disappears" }] },
  { code: "MA", dim: "Mechanical Ability", prompt: "Why is drawing water from a well easier with a fixed wheel-pulley than dragging rope over stone?", options: [{ label: "A", text: "The wheel greatly reduces friction and lets you pull downward", correct: true }, { label: "B", text: "It reduces the weight of water to zero" }, { label: "C", text: "It doubles gravity" }, { label: "D", text: "It makes the bucket smaller" }] },
  // RA (97-101)
  { code: "RA", dim: "Reasoning Ability", prompt: "Find the next number in the sequence: 4, 9, 16, 25, 36, 49, ?", options: [{ label: "A", text: "56" }, { label: "B", text: "64", correct: true }, { label: "C", text: "72" }, { label: "D", text: "81" }] },
  { code: "RA", dim: "Reasoning Ability", prompt: "Find the next letter in the alphabetical series: B, E, H, K, N, ?", options: [{ label: "A", text: "P" }, { label: "B", text: "Q", correct: true }, { label: "C", text: "R" }, { label: "D", text: "O" }] },
  { code: "RA", dim: "Reasoning Ability", prompt: "(1) All mangoes in Basket X are ripe. (2) All ripe mangoes in the shop are sweet. What MUST be true?", options: [{ label: "A", text: "All mangoes in Basket X are sweet", correct: true }, { label: "B", text: "All sweet mangoes are in Basket X" }, { label: "C", text: "No mangoes are ripe" }, { label: "D", text: "Some mangoes in Basket X are sour" }] },
  { code: "RA", dim: "Reasoning Ability", prompt: "Bela is taller than Arjun but shorter than Dev. Charu is shorter than Arjun. Esha is taller than Dev. Who is tallest?", options: [{ label: "A", text: "Dev" }, { label: "B", text: "Esha", correct: true }, { label: "C", text: "Bela" }, { label: "D", text: "Arjun" }] },
  { code: "RA", dim: "Reasoning Ability", prompt: "Three pairs follow the same rule. Which is the odd one out? (2, 4), (3, 9), (4, 16), (5, 20)", options: [{ label: "A", text: "(2, 4)" }, { label: "B", text: "(3, 9)" }, { label: "C", text: "(4, 16)" }, { label: "D", text: "(5, 20)", correct: true }] },
  // PM (102-106)
  { code: "PM", dim: "Psychomotor Ability", prompt: "Key [ +=2 | #=5 | *=7 | @=4 | %=9 | &=1 ]. Encode: # @ * + % &", options: [{ label: "A", text: "5 4 7 2 9 1", correct: true }, { label: "B", text: "5 7 4 2 9 1" }, { label: "C", text: "4 5 7 2 9 1" }, { label: "D", text: "5 4 7 9 2 1" }] },
  { code: "PM", dim: "Psychomotor Ability", prompt: "Using [ +=2 | #=5 | *=7 | @=4 | %=9 | &=1 ], which symbols match 9 1 4 7 2 5?", options: [{ label: "A", text: "% & @ * + #", correct: true }, { label: "B", text: "% @ & * + #" }, { label: "C", text: "& % @ * + #" }, { label: "D", text: "% & * @ + #" }] },
  { code: "PM", dim: "Psychomotor Ability", prompt: "Keypad Cols A,B,C,D and Rows 1,2,3,4. Start at B2: 1 Down -> 2 Right -> 2 Up -> 1 Left. Where do you land?", options: [{ label: "A", text: "C1", correct: true }, { label: "B", text: "D2" }, { label: "C", text: "B1" }, { label: "D", text: "C2" }] },
  { code: "PM", dim: "Psychomotor Ability", prompt: "Track L (Small): Blue->Bin 1, Red->Bin 2. Track R (Large): Blue->Bin 3, Red->Bin 4. Drop Large Red then Small Blue:", options: [{ label: "A", text: "Bin 4 then Bin 1", correct: true }, { label: "B", text: "Bin 3 then Bin 2" }, { label: "C", text: "Bin 2 then Bin 4" }, { label: "D", text: "Bin 1 then Bin 3" }] },
  { code: "PM", dim: "Psychomotor Ability", prompt: "Cross out every M immediately AFTER a vowel (A,E,I,O,U) in: T A M P E M K M I M R O M S M U M", options: [{ label: "A", text: "4 Ms" }, { label: "B", text: "5 Ms", correct: true }, { label: "C", text: "6 Ms" }, { label: "D", text: "3 Ms" }] },
];

export const ASSESSMENT_QUESTIONS: QuizQuestion[] = [
  // Q1-30: Multi-dimensional
  ...MD_SCENARIOS.map((item, idx) => ({
    id: idx + 1,
    section: "multi_dimensional" as const,
    sectionLabel: "Part 1 · Personality, Learning Style & Motivation (Q1–30)",
    dimension: item.dimension,
    title: item.title,
    prompt: item.prompt,
    options: [
      { label: "A", text: item.a.text, trait: item.a.trait, weight: 2 },
      { label: "B", text: item.b.text, trait: item.b.trait, weight: 2 },
    ],
  })),
  // Q31-66: RIASEC (36 questions)
  ...RIASEC_STATEMENTS.map((item, idx) => ({
    id: 31 + idx,
    section: "riasec" as const,
    sectionLabel: "Part 2 · Career Interest Profiler / RIASEC (Q31–66)",
    dimension: item.dim,
    prompt: item.text,
    options: [
      { label: "5", text: "Strongly Agree", trait: item.dim, weight: 5 },
      { label: "4", text: "Agree", trait: item.dim, weight: 4 },
      { label: "3", text: "Neutral", trait: item.dim, weight: 3 },
      { label: "2", text: "Disagree", trait: item.dim, weight: 2 },
      { label: "1", text: "Strongly Disagree", trait: item.dim, weight: 1 },
    ],
  })),
  // Q67-106: Aptitude (40 questions)
  ...APTITUDE_ITEMS.map((item, idx) => ({
    id: 67 + idx,
    section: "aptitude" as const,
    sectionLabel: "Part 3 · Aptitude Abilities / DBDA-R (Q67–106)",
    dimension: item.dim,
    prompt: item.prompt,
    options: item.options.map((opt) => ({
      label: opt.label,
      text: opt.text,
      trait: item.code,
      correct: Boolean(opt.correct),
    })),
  })),
];

export function scoreAssessmentAnswers(
  answers: Record<number, number>,
  questions: QuizQuestion[] = ASSESSMENT_QUESTIONS,
) {
  const counts: Record<string, number> = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  const varkCounts: Record<string, number> = { Visual: 0, Auditory: 0, "Read & Write": 0, Kinesthetic: 0 };
  const motCounts: Record<string, number> = {};
  const riasecRaw: Record<string, number> = {
    Realistic: 0,
    Investigative: 0,
    Artistic: 0,
    Social: 0,
    Enterprising: 0,
    Conventional: 0,
  };
  const aptCorrect: Record<string, number> = { VA: 0, NA: 0, SA: 0, CA: 0, CL: 0, MA: 0, RA: 0, PM: 0 };

  questions.forEach((q) => {
    const optIdx = answers[q.id] ?? 0;
    const chosen = q.options[optIdx] || q.options[0];
    if (q.section === "multi_dimensional" && chosen?.trait) {
      if (["E", "I", "S", "N", "T", "F", "J", "P"].includes(chosen.trait)) {
        counts[chosen.trait] += chosen.weight || 1;
      } else if (chosen.trait in varkCounts) {
        varkCounts[chosen.trait] += chosen.weight || 1;
      } else {
        motCounts[chosen.trait] = (motCounts[chosen.trait] || 0) + (chosen.weight || 1);
      }
    } else if (q.section === "riasec") {
      riasecRaw[q.dimension] = (riasecRaw[q.dimension] || 0) + (chosen?.weight || 3);
    } else if (q.section === "aptitude" && chosen?.correct) {
      const code = chosen.trait || "VA";
      aptCorrect[code] = (aptCorrect[code] || 0) + 1;
    }
  });

  const mbti_type =
    (counts.E >= counts.I ? "E" : "I") +
    (counts.S >= counts.N ? "S" : "N") +
    (counts.T >= counts.F ? "T" : "F") +
    (counts.J >= counts.P ? "J" : "P");

  const learning_style =
    Object.entries(varkCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Visual";
  const motivation_top =
    Object.entries(motCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Social Impact";

  const riasec_scores: Record<string, number> = {};
  Object.entries(riasecRaw).forEach(([k, val]) => {
    riasec_scores[k] = Math.round((val / 30) * 100);
  });

  const sortedInterests = Object.entries(riasec_scores).sort((a, b) => b[1] - a[1]);
  const interest_primary = sortedInterests[0][0];
  const interest_secondary = sortedInterests[1][0];
  const interest_tertiary = sortedInterests[2][0];

  const pct5 = (n: number) => Math.max(40, Math.round((n / 5) * 100));
  const verbal = pct5(aptCorrect.VA);
  const numerical = pct5(aptCorrect.NA);
  const spatial = pct5(aptCorrect.SA);
  const reasoning = pct5(aptCorrect.RA);

  const aptEntries = [
    ["verbal", verbal],
    ["numerical", numerical],
    ["spatial", spatial],
    ["reasoning", reasoning],
    ["clerical", pct5(aptCorrect.CL)],
    ["mechanical", pct5(aptCorrect.MA)],
  ] as const;
  const aptitude_top = [...aptEntries].sort((a, b) => b[1] - a[1])[0][0];

  const totalAptScore = Math.round(
    (Object.values(aptCorrect).reduce((acc, v) => acc + v, 0) / 40) * 100,
  );
  const interestStrength = Math.round((sortedInterests[0][1] + sortedInterests[1][1]) / 2);
  const score = Math.min(98, Math.max(58, Math.round(totalAptScore * 0.45 + interestStrength * 0.55)));
  const band = score >= 82 ? "advanced" : score >= 68 ? "proficient" : "emerging";

  const cluster_rankings = [
    { name: "Healthcare & Life Sciences", score: Math.round(riasec_scores.Investigative * 0.65 + riasec_scores.Social * 0.35) },
    { name: "Education & Social Care", score: Math.round(riasec_scores.Social * 0.7 + riasec_scores.Artistic * 0.3) },
    { name: "Engineering & Renewable Systems", score: Math.round(riasec_scores.Realistic * 0.55 + riasec_scores.Investigative * 0.45) },
    { name: "Creative Media & Design", score: Math.round(riasec_scores.Artistic * 0.7 + riasec_scores.Enterprising * 0.3) },
    { name: "Business & Eco-Enterprise", score: Math.round(riasec_scores.Enterprising * 0.65 + riasec_scores.Conventional * 0.35) },
  ].sort((a, b) => b.score - a.score);

  return {
    title: "Comprehensive Psychometric & Career Assessment (106 Questions)",
    score,
    band,
    mbti_type,
    interest_primary,
    interest_secondary,
    interest_tertiary,
    riasec_scores,
    aptitude_top,
    verbal,
    numerical,
    spatial,
    reasoning,
    motivation_top,
    learning_style,
    cluster_rankings,
    summary: `Completed all 106 questions: MBTI ${mbti_type}, primary ${interest_primary} & secondary ${interest_secondary} interests, ${aptitude_top} aptitude strength, ${motivation_top} drive, and ${learning_style} learning style.`,
  };
}

export async function downloadStudentAssessmentPdf(
  student: any,
  assessment: any,
  guidance?: any,
  options: { returnBlob?: boolean; lang?: string } = {},
) {
  const { reportPdfLabels, reportPdfFileSlug, normalizeReportLang } = await import("@/lib/reportLanguages");
  const lang = normalizeReportLang(options.lang || student?.preferred_language);
  const labels = reportPdfLabels(lang);
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  let y = 18;

  const ensureSpace = (needed = 16) => {
    if (y + needed > 275) {
      pdf.addPage();
      y = 18;
    }
  };

  pdf.setFillColor(30, 58, 95);
  pdf.rect(0, 0, pageWidth, 30, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(15);
  pdf.text(labels.title, 14, 14);
  pdf.setFontSize(9);
  pdf.text(labels.programme, 14, 22);

  y = 40;
  pdf.setTextColor(30, 30, 30);
  pdf.setFontSize(10);
  pdf.text(labels.languageNote, 14, y);
  y += 7;
  pdf.setFontSize(11);
  pdf.text(`Student: ${student?.full_name || "Student"} (${student?.student_ref || "EKH-2026"})`, 14, y);
  y += 6;
  pdf.setFontSize(9.5);
  pdf.setTextColor(80, 80, 80);
  pdf.text(`Institution: ${student?.school || "—"} | Class: ${student?.grade || "—"} | District: ${student?.district || "East Khasi Hills"}`, 14, y);
  y += 5;
  pdf.text(`Verification Status: ${student?.registration_status === "verified" ? "Verified (Programme Base)" : "Submitted (Registration Base)"} | Assessment Date: ${assessment?.completed_on || assessment?.taken_date || "—"}`, 14, y);

  y += 10;
  pdf.setFillColor(248, 244, 238);
  pdf.roundedRect(14, y, pageWidth - 28, 24, 2, 2, "F");
  pdf.setTextColor(217, 102, 15);
  pdf.setFontSize(10);
  pdf.text(labels.snapshot, 18, y + 7);
  pdf.setTextColor(30, 30, 30);
  pdf.setFontSize(10.5);
  pdf.text(
    `Attempt #${assessment?.attempt_number || 1}   |   Personality (MBTI): ${assessment?.mbti_type || "INFJ"}   |   Learning Style: ${assessment?.learning_style || "Visual"}`,
    18,
    y + 14,
  );
  pdf.setFontSize(9.5);
  pdf.text(
    `Top Interests (RIASEC): ${assessment?.interest_primary || "Investigative"} · ${assessment?.interest_secondary || "Social"}   |   Top Aptitude: ${assessment?.aptitude_top || "reasoning"}`,
    18,
    y + 20,
  );

  y += 32;
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("1. Psychometric Scores & Interest Profile", 14, y);
  y += 6;

  const riasec = assessment?.riasec_scores || {
    Investigative: 86,
    Social: 82,
    Artistic: 70,
    Realistic: 64,
    Enterprising: 62,
    Conventional: 58,
  };
  Object.entries(riasec).forEach(([trait, val]) => {
    ensureSpace(8);
    pdf.setTextColor(40, 40, 40);
    pdf.setFontSize(9.5);
    pdf.text(trait, 16, y + 3.5);
    pdf.setFillColor(235, 235, 235);
    pdf.rect(52, y, 110, 4, "F");
    pdf.setFillColor(217, 102, 15);
    pdf.rect(52, y, Math.min(110, (Number(val) / 100) * 110), 4, "F");
    pdf.text(`${val}%`, 168, y + 3.5);
    y += 7;
  });

  y += 4;
  ensureSpace(24);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("2. Interpretation, Strengths & Preferences", 14, y);
  y += 6;
  pdf.setTextColor(50, 50, 50);
  pdf.setFontSize(9.5);
  const interp = pdf.splitTextToSize(
    assessment?.summary ||
      "Your profile highlights curiosity, structured analytical reasoning and a strong drive for people-centred problem solving. Use these insights with your counsellor to align subjects, colleges and skill programmes.",
    pageWidth - 28,
  );
  pdf.text(interp, 14, y);
  y += interp.length * 5 + 4;

  ensureSpace(34);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("3. Recommended Career Pathways & Opportunities", 14, y);
  y += 6;
  const matchedCareers = CAREER_LIBRARY.filter(
    (c) => c.riasec === assessment?.interest_primary || c.riasec === assessment?.interest_secondary,
  ).slice(0, 4);
  matchedCareers.forEach((career) => {
    ensureSpace(14);
    pdf.setTextColor(30, 30, 30);
    pdf.setFontSize(10);
    pdf.text(`• ${career.title} (${career.cluster} · ${career.tier})`, 16, y);
    y += 4.5;
    pdf.setTextColor(90, 90, 90);
    pdf.setFontSize(8.8);
    pdf.text(`  Subjects: ${career.subjects.join(", ")} | Exams: ${career.entranceExams.join(", ")} | ${career.salaryRange}`, 16, y);
    y += 6;
  });

  ensureSpace(30);
  y += 2;
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("4. Suggested Institutions & Vocational Skill Programmes", 14, y);
  y += 6;
  pdf.setTextColor(40, 40, 40);
  pdf.setFontSize(9.5);
  const collegesText = (guidance?.recommended_institutions || COLLEGE_LIBRARY.slice(0, 3).map((c) => c.name)).join(" · ");
  pdf.text(pdf.splitTextToSize(`Suggested Institutions: ${collegesText}`, pageWidth - 28), 14, y);
  y += 10;
  const skillsText = (guidance?.vocational_options || SKILL_RESOURCES.slice(0, 2).map((s) => `${s.title} (${s.duration})`)).join(" · ");
  pdf.text(pdf.splitTextToSize(`Vocational & Skill Opportunities: ${skillsText}`, pageWidth - 28), 14, y);
  y += 12;

  ensureSpace(30);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("5. Recommended Next Steps & Action Plan", 14, y);
  y += 6;
  pdf.setTextColor(40, 40, 40);
  pdf.setFontSize(9.5);
  const steps = guidance?.action_steps || [
    { step: "Review top 2 career pathways and subject prerequisites", timeline: "Next 1 week" },
    { step: "Shortlist regional & national institutions and check scholarship eligibility", timeline: "Next 1 month" },
    { step: "Discuss your report in a 1-on-1 session with your assigned career counsellor", timeline: "Next session" },
  ];
  steps.forEach((item: any, idx: number) => {
    ensureSpace(8);
    pdf.text(`${idx + 1}. ${item.step} (${item.timeline || "Planned"})`, 16, y);
    y += 6;
  });

  pdf.setFontSize(8);
  pdf.setTextColor(120, 120, 120);
  pdf.text("Generated by Avenues EKH-IYEP Demo Platform · connect@groupavenues.com", 14, 287);

  const filename = reportPdfFileSlug(student?.full_name || student?.student_ref || "avenues", lang);
  if (options.returnBlob) {
    return { filename, blob: pdf.output("blob") as Blob };
  }
  pdf.save(filename);
  return filename;
}

/** Deterministic demo answers when the assessment record has none stored. */
export function resolveAssessmentAnswers(student: any, assessment?: any): Record<number, number> {
  if (assessment?.answers && typeof assessment.answers === "object") {
    const mapped: Record<number, number> = {};
    Object.entries(assessment.answers).forEach(([key, value]) => {
      const id = Number(key);
      const idx = Number(value);
      if (Number.isFinite(id) && Number.isFinite(idx)) mapped[id] = idx;
    });
    if (Object.keys(mapped).length) return mapped;
  }

  const seed = String(student?.student_ref || student?.id || "avenues")
    .split("")
    .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const answers: Record<number, number> = {};
  ASSESSMENT_QUESTIONS.forEach((question, index) => {
    answers[question.id] = (seed + index * 3) % Math.max(1, question.options.length);
  });
  return answers;
}

export function assessmentAnswerRows(student: any, assessment?: any) {
  const answers = resolveAssessmentAnswers(student, assessment);
  return ASSESSMENT_QUESTIONS.map((question) => {
    const idx = answers[question.id];
    const option = question.options[idx];
    return {
      q: question.id,
      section: question.sectionLabel,
      dimension: question.dimension,
      question: question.title ? `${question.title}: ${question.prompt}` : question.prompt,
      selected_label: option?.label || "—",
      selected_answer: option ? `${option.label}. ${option.text}` : "Not answered",
      option_index: Number.isFinite(idx) ? idx : "",
    };
  });
}

/** PDF of all assessment questions with the student's selected answers. */
export async function downloadStudentAnswersPdf(
  student: any,
  assessment?: any,
  options: { returnBlob?: boolean } = {},
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const margin = 14;
  const usable = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed = 18) => {
    if (y + needed > 280) {
      pdf.addPage();
      y = 16;
    }
  };

  pdf.setFillColor(30, 58, 95);
  pdf.rect(0, 0, pageWidth, 28, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(14);
  pdf.text("AVENUES · Selected answers with questions", margin, 12);
  pdf.setFontSize(9);
  pdf.text("106-question psychometric assessment · counsellor export", margin, 20);

  y = 36;
  pdf.setTextColor(30, 30, 30);
  pdf.setFontSize(11);
  pdf.text(`${student?.full_name || "Student"} · ${student?.student_ref || "—"}`, margin, y);
  y += 5;
  pdf.setFontSize(9);
  pdf.setTextColor(90, 90, 90);
  pdf.text(
    `${student?.school || "—"} · ${student?.grade || "—"} · ${student?.district || "—"}`,
    margin,
    y,
  );
  y += 5;
  pdf.text(
    `Assessment: ${assessment?.completed_on || assessment?.taken_date || student?.assessment_completed_on || "—"} · Attempt #${assessment?.attempt_number || 1}`,
    margin,
    y,
  );
  y += 8;

  const rows = assessmentAnswerRows(student, assessment);
  let currentSection = "";

  rows.forEach((row) => {
    if (row.section !== currentSection) {
      currentSection = row.section;
      ensureSpace(14);
      pdf.setFillColor(246, 243, 237);
      pdf.rect(margin, y - 4, usable, 7, "F");
      pdf.setTextColor(30, 58, 95);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "bold");
      pdf.text(currentSection, margin + 1, y);
      pdf.setFont("helvetica", "normal");
      y += 8;
    }

    const questionLines = pdf.splitTextToSize(`Q${row.q}. ${row.question}`, usable);
    const answerLines = pdf.splitTextToSize(`Selected: ${row.selected_answer}`, usable - 4);
    ensureSpace(questionLines.length * 4 + answerLines.length * 4 + 8);

    pdf.setTextColor(30, 30, 30);
    pdf.setFontSize(8.5);
    pdf.text(questionLines, margin, y);
    y += questionLines.length * 4 + 1;

    pdf.setTextColor(217, 102, 15);
    pdf.setFontSize(8);
    pdf.text(answerLines, margin + 2, y);
    y += answerLines.length * 3.8 + 4;
  });

  pdf.setFontSize(8);
  pdf.setTextColor(120, 120, 120);
  pdf.text("Generated by Avenues EKH-IYEP · selected answers export", margin, 287);

  const filename = `${student?.student_ref || "avenues"}-answers-with-questions.pdf`;
  if (options.returnBlob) {
    return { filename, blob: pdf.output("blob") as Blob };
  }
  pdf.save(filename);
  return filename;
}

export async function downloadSessionReportPdf(
  student: any,
  item: any,
  kind: "individual" | "group",
  guidance?: any,
  options: { returnBlob?: boolean } = {},
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  let y = 18;

  const ensureSpace = (needed = 16) => {
    if (y + needed > 275) {
      pdf.addPage();
      y = 18;
    }
  };

  pdf.setFillColor(30, 58, 95);
  pdf.rect(0, 0, pageWidth, 30, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(16);
  pdf.text(
    kind === "group"
      ? "AVENUES · GROUP COUNSELLING SESSION REPORT"
      : "AVENUES · 1-ON-1 COUNSELLING SESSION REPORT",
    14,
    14,
  );
  pdf.setFontSize(9.5);
  pdf.text("East Khasi Hills Integrated Youth Empowerment Programme (EKH-IYEP)", 14, 22);

  y = 40;
  pdf.setTextColor(30, 30, 30);
  pdf.setFontSize(11);
  pdf.text(`Student: ${student?.full_name || "Student"} (${student?.student_ref || "EKH-2026"})`, 14, y);
  y += 6;
  pdf.setFontSize(9.5);
  pdf.setTextColor(80, 80, 80);
  pdf.text(`Institution: ${student?.school || "—"} | Class: ${student?.grade || "—"} | District: ${student?.district || "East Khasi Hills"}`, 14, y);
  y += 6;

  const sessionRef = kind === "group" ? item.group_ref : item.session_ref || item.id;
  const sessionDate = kind === "group" ? `${item.completed_on || item.scheduled_date} · ${item.start_time || ""}` : String(item.scheduled_for || "").slice(0, 10);
  const title = kind === "group" ? item.name : item.focus;
  pdf.text(
    `Session Ref: ${sessionRef} | Date: ${sessionDate} | Counsellor: ${item.counsellor_name || "Career Counsellor"}`,
    14,
    y,
  );
  y += 5;
  const individualAttendance = item.attendance || item.student_attendance || "";
  pdf.text(
    kind === "group"
      ? `Venue: ${item.venue || "—"} | Profile Theme: ${item.profile_theme || "—"} | Attendance: ${item.myAttendance || "present"}`
      : `Mode: ${item.mode === "video" || item.mode === "online" ? "Online" : "In person"} | Status: ${item.status || "completed"}${individualAttendance ? ` | Attendance: ${individualAttendance}` : ""}`,
    14,
    y,
  );

  y += 9;
  pdf.setFillColor(248, 244, 238);
  pdf.roundedRect(14, y, pageWidth - 28, 16, 2, 2, "F");
  pdf.setTextColor(217, 102, 15);
  pdf.setFontSize(9.5);
  pdf.text("SESSION FOCUS", 18, y + 6);
  pdf.setTextColor(30, 30, 30);
  pdf.setFontSize(10.5);
  pdf.text(pdf.splitTextToSize(title || "Career guidance session", pageWidth - 36), 18, y + 12);

  y += 24;
  ensureSpace(24);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("1. What Was Discussed", 14, y);
  y += 6;
  pdf.setTextColor(45, 45, 45);
  pdf.setFontSize(9.5);
  const summaryText =
    kind === "group"
      ? item.common_discussion || item.objective || "Group career exploration and stream review."
      : item.permitted_summary || "Permitted summary of 1-on-1 career guidance discussion.";
  const summaryLines = pdf.splitTextToSize(summaryText, pageWidth - 28);
  pdf.text(summaryLines, 14, y);
  y += summaryLines.length * 5 + 3;

  const points: string[] = Array.isArray(item.discussion_points)
    ? item.discussion_points.map((pt: any) => String(pt || "").trim()).filter(Boolean)
    : String(item.discussion_points || "")
        .split(/\r?\n|[;•]+/)
        .map((s) => s.trim())
        .filter(Boolean);
  points.forEach((pt) => {
    ensureSpace(8);
    const wrapped = pdf.splitTextToSize(`• ${pt}`, pageWidth - 32);
    pdf.text(wrapped, 16, y);
    y += wrapped.length * 4.8 + 1;
  });

  if (kind === "individual" && item.student_reflection) {
    ensureSpace(14);
    y += 2;
    pdf.setTextColor(80, 80, 80);
    const reflection = pdf.splitTextToSize(`Student reflection: ${item.student_reflection}`, pageWidth - 32);
    pdf.text(reflection, 16, y);
    y += reflection.length * 4.8 + 1;
  }

  if (kind === "group" && (item.myParticipationNotes || item.myQuestionsRaised)) {
    ensureSpace(14);
    y += 2;
    pdf.setTextColor(80, 80, 80);
    if (item.myParticipationNotes) {
      const pLines = pdf.splitTextToSize(`Student participation: ${item.myParticipationNotes}`, pageWidth - 32);
      pdf.text(pLines, 16, y);
      y += pLines.length * 4.8 + 1;
    }
    if (item.myQuestionsRaised) {
      const qLines = pdf.splitTextToSize(`Questions raised: ${item.myQuestionsRaised}`, pageWidth - 32);
      pdf.text(qLines, 16, y);
      y += qLines.length * 4.8 + 1;
    }
  }

  y += 4;
  ensureSpace(20);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("2. Counsellor Recommendations", 14, y);
  y += 6;
  pdf.setTextColor(45, 45, 45);
  pdf.setFontSize(9.5);
  const recLines = pdf.splitTextToSize(
    item.recommendations || guidance?.summary || "Align subjects and college shortlist with your assessment profile.",
    pageWidth - 28,
  );
  pdf.text(recLines, 14, y);
  y += recLines.length * 5 + 4;

  ensureSpace(24);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("3. Next Steps for the Student", 14, y);
  y += 6;
  pdf.setTextColor(45, 45, 45);
  pdf.setFontSize(9.5);
  const normalizeNextSteps = (raw: unknown) => {
    if (Array.isArray(raw) && raw.length) {
      return raw.map((st: any) =>
        typeof st === "string"
          ? { task: st, timeline: "Planned", done: false }
          : { task: st.task || st.step || String(st), timeline: st.timeline || "Planned", done: Boolean(st.done) },
      );
    }
    if (typeof raw === "string" && raw.trim()) {
      return raw
        .split(/\r?\n|[;•]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((task) => ({ task, timeline: "2–4 weeks", done: false }));
    }
    return null;
  };
  const nextSteps =
    normalizeNextSteps(kind === "group" ? item.next_steps_list || item.next_steps : item.next_steps) ||
    guidance?.action_steps?.map((s: any) => ({ task: s.step, timeline: s.timeline, done: s.done })) ||
    [{ task: "Review career shortlist and discuss with parents before follow-up", timeline: "Next 2 weeks", done: false }];
  nextSteps.forEach((st: any, idx: number) => {
    ensureSpace(8);
    const prefix = st.done ? "[Done]" : "[To Do]";
    const line = pdf.splitTextToSize(`${idx + 1}. ${prefix} ${st.task} (${st.timeline || "Planned"})`, pageWidth - 32);
    pdf.text(line, 16, y);
    y += line.length * 4.8 + 1.5;
  });

  const roadmap =
    item.career_roadmap?.length
      ? item.career_roadmap
      : [
          { phase: "Phase 1 · Explore (Now – 2 weeks)", focus: "Profile clarity & career discovery", steps: ["Review assessment report", "Shortlist 2 priority careers"] },
          { phase: "Phase 2 · Prepare (1 – 3 months)", focus: "Subject & skill alignment", steps: ["Confirm stream/subject prerequisites", "Complete 1 NSQF or digital skill course"] },
          { phase: "Phase 3 · Achieve (3 – 12 months)", focus: "College & scholarship applications", steps: ["Apply for CUET / entrance tests", "Submit state & central scholarship forms"] },
        ];

  y += 4;
  ensureSpace(30);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text("4. Student Career Roadmap", 14, y);
  y += 6;
  roadmap.forEach((phase: any) => {
    ensureSpace(16);
    pdf.setTextColor(217, 102, 15);
    pdf.setFontSize(10);
    pdf.text(`${phase.phase} — ${phase.focus}`, 16, y);
    y += 5;
    pdf.setTextColor(50, 50, 50);
    pdf.setFontSize(9);
    (phase.steps || []).forEach((st: string) => {
      ensureSpace(6);
      pdf.text(`   • ${st}`, 18, y);
      y += 4.5;
    });
    y += 2;
  });

  pdf.setFontSize(8);
  pdf.setTextColor(120, 120, 120);
  pdf.text("Permitted student copy only — confidential counsellor notes are excluded · Avenues EKH-IYEP", 14, 287);

  const filename = `${student?.student_ref || "avenues"}-${sessionRef || kind}-session-report.pdf`;
  if (options.returnBlob) {
    return { filename, blob: pdf.output("blob") as Blob };
  }
  pdf.save(filename);
  return filename;
}

export async function downloadCompletePortfolioPdf(
  student: any,
  assessments: any[],
  sessions: any[],
  groups: any[],
  guidance?: any,
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  let y = 18;

  const ensureSpace = (needed = 16) => {
    if (y + needed > 275) {
      pdf.addPage();
      y = 18;
    }
  };

  pdf.setFillColor(30, 58, 95);
  pdf.rect(0, 0, pageWidth, 30, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(16);
  pdf.text("AVENUES · COMPLETE STUDENT REPORT PORTFOLIO", 14, 14);
  pdf.setFontSize(9.5);
  pdf.text(`${student?.full_name || "Student"} (${student?.student_ref || ""}) · ${student?.school || ""}`, 14, 22);

  y = 40;
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text(`1. Psychometric Assessments (${assessments.length})`, 14, y);
  y += 6;
  pdf.setTextColor(45, 45, 45);
  pdf.setFontSize(9.5);
  assessments.forEach((a, idx) => {
    ensureSpace(14);
    pdf.text(`${idx + 1}. Attempt #${a.attempt_number || 1} (${a.completed_on || a.taken_date}) · MBTI: ${a.mbti_type} · Top: ${a.interest_primary}, ${a.interest_secondary}`, 16, y);
    y += 5;
    const lines = pdf.splitTextToSize(a.summary || "", pageWidth - 32);
    pdf.text(lines, 18, y);
    y += lines.length * 4.5 + 3;
  });

  y += 4;
  ensureSpace(20);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text(`2. 1-on-1 Counselling History (${sessions.length})`, 14, y);
  y += 6;
  pdf.setTextColor(45, 45, 45);
  pdf.setFontSize(9.5);
  sessions.forEach((s, idx) => {
    ensureSpace(18);
    pdf.text(`${idx + 1}. [${s.session_ref || s.id}] ${String(s.scheduled_for || "").slice(0, 10)} · ${s.focus} (${s.status})`, 16, y);
    y += 5;
    if (s.permitted_summary) {
      const lines = pdf.splitTextToSize(`Discussed: ${s.permitted_summary}`, pageWidth - 32);
      pdf.text(lines, 18, y);
      y += lines.length * 4.5 + 1;
    }
    if (s.recommendations) {
      const rLines = pdf.splitTextToSize(`Recommendations: ${s.recommendations}`, pageWidth - 32);
      pdf.text(rLines, 18, y);
      y += rLines.length * 4.5 + 2;
    }
  });

  y += 4;
  ensureSpace(20);
  pdf.setTextColor(30, 58, 95);
  pdf.setFontSize(12);
  pdf.text(`3. Group Counselling History (${groups.length})`, 14, y);
  y += 6;
  pdf.setTextColor(45, 45, 45);
  pdf.setFontSize(9.5);
  groups.forEach((g, idx) => {
    ensureSpace(16);
    pdf.text(`${idx + 1}. [${g.group_ref}] ${g.name} · ${g.scheduled_date} · Attendance: ${g.myAttendance || g.status}`, 16, y);
    y += 5;
    if (g.common_discussion || g.objective) {
      const lines = pdf.splitTextToSize(`Discussed: ${g.common_discussion || g.objective}`, pageWidth - 32);
      pdf.text(lines, 18, y);
      y += lines.length * 4.5 + 2;
    }
  });

  if (guidance) {
    y += 4;
    ensureSpace(20);
    pdf.setTextColor(30, 58, 95);
    pdf.setFontSize(12);
    pdf.text("4. Career Action Plan & Next Steps", 14, y);
    y += 6;
    pdf.setTextColor(45, 45, 45);
    pdf.setFontSize(9.5);
    (guidance.action_steps || []).forEach((st: any, idx: number) => {
      ensureSpace(7);
      pdf.text(`${idx + 1}. ${st.step} (${st.timeline})`, 16, y);
      y += 5;
    });
  }

  pdf.save(`${student?.student_ref || "avenues"}-complete-portfolio.pdf`);
}
