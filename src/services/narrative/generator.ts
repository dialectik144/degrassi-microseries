import type { PrismaClient } from "@prisma/client";
import {
  STUDIO_SETTINGS,
  type AvatarConfig,
  type BeatType,
  type CameraMotion,
  type HairStyle,
  type LineEmotion,
  type LocationKey,
  type OutfitStyle,
  type RelationshipStatus,
  type SceneMood,
  type TimeOfDay,
} from "@/types/studio";

export interface CreateSeriesInput {
  title?: string;
  setting: string;
  seasonLength: number; // 5 or 10
  themes: string[];
}

interface GeneratedCharDraft {
  name: string;
  gradeOrRole: string;
  socialCircle: string;
  flaw: string;
  familyPressure: string;
  baggage: string;
  voicePitch: number;
  voiceRate: number;
  avatarConfig: AvatarConfig;
}

interface SimChar {
  id: string;
  name: string;
  firstName: string;
  gradeOrRole: string;
  flaw: string;
  familyPressure: string;
  baggage: string;
}

interface SimRel {
  id: string;
  fromCharId: string;
  toCharId: string;
  fromName: string;
  toName: string;
  status: RelationshipStatus;
  trustScore: number;
  tensionLevel: number;
  secretHolder: string | null;
}

const EPISODE_SONG_TITLES = [
  "Static on the Line",
  "Borrowed Time",
  "Paper Alibis",
  "After the Bell",
  "No Safe Harbor",
  "Fault Lines",
  "Second Hand Truth",
  "Burn the Draft",
  "Last Train East",
  "Nothing Stays Quiet",
];

const CAST_POOLS: Record<string, GeneratedCharDraft[]> = {
  "Public High School": [
    {
      name: "Nadia Okafor",
      gradeOrRole: "Grade 11 · Yearbook Photo Editor",
      socialCircle: "Darkroom / Student Press",
      flaw: "Digs into everyone else's secrets so nobody notices her own family falling apart.",
      familyPressure:
        "Her older brother just lost his apprenticeship and Nadia is quietly helping cover groceries after school.",
      baggage: "Accidentally caught the Vice Principal changing a donor kid's attendance log.",
      voicePitch: 1.08,
      voiceRate: 1.05,
      avatarConfig: {
        skinTone: "#6C412B",
        hairStyle: "BRAIDS",
        hairColor: "#141212",
        outfitStyle: "FLANNEL",
        outfitColor: "#9E3B2E",
        accentColor: "#E03E2D",
        glasses: false,
        freckles: false,
        earrings: true,
      },
    },
    {
      name: "Leo Morales",
      gradeOrRole: "Grade 11 · JV Point Guard / Transfer",
      socialCircle: "Varsity Bench / East Side",
      flaw: "Takes the blame for people he loves until he corners himself with zero options left.",
      familyPressure:
        "Lives with his aunt in a one-bedroom near Eglinton; a suspension means losing his athletic transit stipend.",
      baggage: "Knows who actually leaked the midterm chemistry key—and it's someone he's protecting.",
      voicePitch: 0.9,
      voiceRate: 1.02,
      avatarConfig: {
        skinTone: "#C58962",
        hairStyle: "SHORT_FADE",
        hairColor: "#1B1715",
        outfitStyle: "VARSITY",
        outfitColor: "#1E3A4C",
        accentColor: "#E5A93B",
        glasses: false,
        freckles: false,
        earrings: false,
      },
    },
    {
      name: "Claire Benoit",
      gradeOrRole: "Grade 12 · Valedictorian Hopeful",
      socialCircle: "Debate / Student Senate",
      flaw: "Treats vulnerability like weakness and punishes anyone who threatens her flawless transcript.",
      familyPressure:
        "Her mother is on the school board and treats Claire's class rank like a public campaign billboard.",
      baggage: "Having silent panic attacks in the nurse's hall and secretly paid for an essay outline once.",
      voicePitch: 1.17,
      voiceRate: 1.08,
      avatarConfig: {
        skinTone: "#F2D2BC",
        hairStyle: "LONG_STRAIGHT",
        hairColor: "#6B4226",
        outfitStyle: "BLAZER",
        outfitColor: "#2C303A",
        accentColor: "#E86F8A",
        glasses: false,
        freckles: true,
        earrings: true,
      },
    },
    {
      name: "Samir Haddad",
      gradeOrRole: "Grade 11 · Indie Producer / AV Crew",
      socialCircle: "Basement Studio / Tech Booth",
      flaw: "Hides behind dry jokes when hurt, then retaliates passively online.",
      familyPressure:
        "Spends evenings translating invoices for his dad's delivery van business instead of sleeping.",
      baggage: "Built the anonymous tip bot that spiraled out of control—and hasn't told his best friend.",
      voicePitch: 0.95,
      voiceRate: 1.03,
      avatarConfig: {
        skinTone: "#C89572",
        hairStyle: "CURLY_CROP",
        hairColor: "#181615",
        outfitStyle: "HOODIE",
        outfitColor: "#29463C",
        accentColor: "#3BA56D",
        glasses: true,
        freckles: false,
        earrings: false,
      },
    },
    {
      name: "Chloe MacLeod",
      gradeOrRole: "Grade 12 · Varsity Soccer Captain",
      socialCircle: "Athletics / Senior Hall",
      flaw: "Confuses loyalty with control and refuses to let old grudges die.",
      familyPressure:
        "Playing on a torn meniscus she won't report because scouts are coming next Thursday.",
      baggage: "Still furious about last summer's breakup—and holds screenshots that could blow up the senior class.",
      voicePitch: 1.03,
      voiceRate: 1.06,
      avatarConfig: {
        skinTone: "#EBC7AC",
        hairStyle: "PONYTAIL",
        hairColor: "#B77F42",
        outfitStyle: "TRACK_JACKET",
        outfitColor: "#5E2A2A",
        accentColor: "#D9822B",
        glasses: false,
        freckles: true,
        earrings: false,
      },
    },
  ],
  "Community College": [
    {
      name: "Talia Reyes",
      gradeOrRole: "Year 2 · Journalism Diploma",
      socialCircle: "Campus Paper / Night Commuters",
      flaw: "Treats every friendship like a source until people stop trusting her with the truth.",
      familyPressure:
        "Bussing 70 minutes each way while paying half her mom's rent from barista shifts.",
      baggage: "Found discrepancies in the student union emergency bursary fund.",
      voicePitch: 1.11,
      voiceRate: 1.06,
      avatarConfig: {
        skinTone: "#C78D69",
        hairStyle: "WAVY_BOB",
        hairColor: "#1F1917",
        outfitStyle: "FLANNEL",
        outfitColor: "#7F2F28",
        accentColor: "#E03E2D",
        glasses: true,
        freckles: false,
        earrings: true,
      },
    },
    {
      name: "Marcus Bell",
      gradeOrRole: "Year 2 · Audio Engineering",
      socialCircle: "Late-Night Lab / DIY Shows",
      flaw: "Promises everyone he's fine while burning through rent money to keep his studio alive.",
      familyPressure:
        "Cut off by his dad for leaving engineering university to pursue sound production.",
      baggage: "Pawned borrowed campus mic gear for 48 hours and can't get it back before inventory.",
      voicePitch: 0.87,
      voiceRate: 1.01,
      avatarConfig: {
        skinTone: "#70452C",
        hairStyle: "SHORT_FADE",
        hairColor: "#151312",
        outfitStyle: "HOODIE",
        outfitColor: "#253746",
        accentColor: "#E5A93B",
        glasses: false,
        freckles: false,
        earrings: false,
      },
    },
    {
      name: "Hannah Park",
      gradeOrRole: "Year 1 · Nursing Bridge Program",
      socialCircle: "Library 4th Floor / Honor Cohort",
      flaw: "Over-commits to proving she belongs and snaps bitterly when asked to slow down.",
      familyPressure:
        "First in her family in Canadian post-secondary; her OSAP loan renewal demands an A- average.",
      baggage: "Secretly living out of her cousin's laundry room since her roommate bailed on the lease.",
      voicePitch: 1.16,
      voiceRate: 1.07,
      avatarConfig: {
        skinTone: "#EED0B7",
        hairStyle: "LONG_STRAIGHT",
        hairColor: "#16161A",
        outfitStyle: "BLAZER",
        outfitColor: "#333842",
        accentColor: "#E86F8A",
        glasses: false,
        freckles: false,
        earrings: true,
      },
    },
    {
      name: "Owen Gallagher",
      gradeOrRole: "Year 2 · Student Union Treasurer",
      socialCircle: "Campus Politics / Intramurals",
      flaw: "Smooth-talks past ethical red lines believing he'll fix the mess later.",
      familyPressure:
        "Working 30 hours a week at a warehouse while pretending to come from suburban comfort.",
      baggage: "Signed off on a questionable catering invoice to cover a friend's tuition shortfall.",
      voicePitch: 0.93,
      voiceRate: 1.04,
      avatarConfig: {
        skinTone: "#F0D1B8",
        hairStyle: "MESSY_PART",
        hairColor: "#754C29",
        outfitStyle: "VARSITY",
        outfitColor: "#2A473D",
        accentColor: "#3BA56D",
        glasses: false,
        freckles: true,
        earrings: false,
      },
    },
    {
      name: "Zara Mansour",
      gradeOrRole: "Year 2 · Film & Media Lab Tech",
      socialCircle: "Editing Suites / Night Shift",
      flaw: "Keeps receipts on everyone as armor because she got burned at her last school.",
      familyPressure:
        "Supporting her younger twin brothers after school while juggling three freelance editing gigs.",
      baggage: "Has the keycard logs showing who walked out with the missing lab equipment.",
      voicePitch: 1.04,
      voiceRate: 1.05,
      avatarConfig: {
        skinTone: "#BA835F",
        hairStyle: "PONYTAIL",
        hairColor: "#1A1514",
        outfitStyle: "GRAPHIC_TEE",
        outfitColor: "#4D262B",
        accentColor: "#D9822B",
        glasses: false,
        freckles: false,
        earrings: true,
      },
    },
  ],
  "Performing Arts Academy": [
    {
      name: "Simone Laurent",
      gradeOrRole: "Grade 11 · Contemporary Dance Lead",
      socialCircle: "Studio B / Scholarship Track",
      flaw: "Pushes her body past injury and isolates anyone who sees her struggle.",
      familyPressure:
        "Her aunt works two hotel shifts to cover pointe shoes and conservatory fees.",
      baggage: "Hiding a hairline ankle fracture three days before the National Showcase jury.",
      voicePitch: 1.13,
      voiceRate: 1.06,
      avatarConfig: {
        skinTone: "#8D5A3C",
        hairStyle: "BRAIDS",
        hairColor: "#141212",
        outfitStyle: "TRACK_JACKET",
        outfitColor: "#7B2828",
        accentColor: "#E03E2D",
        glasses: false,
        freckles: false,
        earrings: true,
      },
    },
    {
      name: "Eliot Vance",
      gradeOrRole: "Grade 12 · Jazz Drummer / Composer",
      socialCircle: "Basement Rehearsal Rooms",
      flaw: "Sabotages his own big breaks because he's terrified of failing in front of his father.",
      familyPressure:
        "His dad is a legendary session musician who treats every B+ jury note like a disgrace.",
      baggage: "Quietly wrote the melody another senior is submitting as an original competition piece.",
      voicePitch: 0.89,
      voiceRate: 1.01,
      avatarConfig: {
        skinTone: "#E6C1A5",
        hairStyle: "MESSY_PART",
        hairColor: "#2C221E",
        outfitStyle: "HOODIE",
        outfitColor: "#233645",
        accentColor: "#E5A93B",
        glasses: false,
        freckles: false,
        earrings: false,
      },
    },
    {
      name: "Priya Subramanian",
      gradeOrRole: "Grade 11 · Dramatic Arts / Stage Manager",
      socialCircle: "Black Box Theatre / Tech Crew",
      flaw: "Controls the backstage script of everyone's life to avoid stepping into the spotlight herself.",
      familyPressure:
        "Parents gave her one year to prove conservatory leads to a real career before pulling her out.",
      baggage: "Caught the lead vocalist lip-syncing the jury tape—and hasn't decided whether to tell.",
      voicePitch: 1.15,
      voiceRate: 1.07,
      avatarConfig: {
        skinTone: "#A66E4A",
        hairStyle: "WAVY_BOB",
        hairColor: "#161313",
        outfitStyle: "BLAZER",
        outfitColor: "#2D313B",
        accentColor: "#E86F8A",
        glasses: true,
        freckles: false,
        earrings: true,
      },
    },
    {
      name: "Jules Romero",
      gradeOrRole: "Grade 11 · Vocalist / Viral Songwriter",
      socialCircle: "Chorus Hall / Social Media",
      flaw: "Chases viral validation so hard they turn private pain into public content.",
      familyPressure:
        "Their livestream tips are literally paying the utility bill at home this winter.",
      baggage: "Posted an anonymized diss clip that accidentally doxxed Eliot's rehearsal demo.",
      voicePitch: 1.05,
      voiceRate: 1.08,
      avatarConfig: {
        skinTone: "#CE9670",
        hairStyle: "CURLY_CROP",
        hairColor: "#281D18",
        outfitStyle: "GRAPHIC_TEE",
        outfitColor: "#2A4A3E",
        accentColor: "#3BA56D",
        glasses: false,
        freckles: true,
        earrings: true,
      },
    },
    {
      name: "Kieran Walsh",
      gradeOrRole: "Grade 12 · Film & Lighting Director",
      socialCircle: "Editing Bay / Upperclassmen",
      flaw: "Treats real human fallout like cinema—keeping the camera rolling ten seconds too long.",
      familyPressure:
        "Aging out of foster support next summer and banking everything on a festival grant.",
      baggage: "Has raw backstage audio from the night the conservatory showcase lineup was rigged.",
      voicePitch: 0.92,
      voiceRate: 1.03,
      avatarConfig: {
        skinTone: "#F0D1B8",
        hairStyle: "SHORT_FADE",
        hairColor: "#8C5830",
        outfitStyle: "FLANNEL",
        outfitColor: "#5E2B25",
        accentColor: "#D9822B",
        glasses: false,
        freckles: true,
        earrings: false,
      },
    },
  ],
};

function getSettingMeta(setting: string) {
  return (
    STUDIO_SETTINGS.find((s) => s.id === setting) ?? STUDIO_SETTINGS[0]
  );
}

function pickCastPool(setting: string): GeneratedCharDraft[] {
  if (CAST_POOLS[setting]) {
    return CAST_POOLS[setting];
  }
  // Charter STEM Prep or custom setting: remix grounded cast with STEM flavor
  return CAST_POOLS["Public High School"].map((c, idx) => ({
    ...c,
    gradeOrRole: [
      "Grade 11 · Robotics Lead / Press",
      "Grade 11 · Transfer Scholarship Fellow",
      "Grade 12 · AP Chemistry Captain",
      "Grade 11 · Lab Server Admin / Indie Band",
      "Grade 12 · Debate & Olympiad Chair",
    ][idx],
    socialCircle: [
      "Robotics Lab / Press",
      "Transfer Scholars",
      "Top-10 GPA Cohort",
      "Server Room / Basement Band",
      "Olympiad Seniors",
    ][idx],
  }));
}

interface ThemeBeatBlueprint {
  aPlotTitle: string;
  aPlotTemplate: (a: SimChar, b: SimChar, c: SimChar, prevFallout: string) => string;
  coldOpenLine: (a: SimChar, b: SimChar) => { speaker: string | null; text: string; cue: string };
  aScene1Lines: (a: SimChar, b: SimChar, prevFallout: string) => Array<{ who: "A" | "B"; text: string; emotion: LineEmotion; cue: string }>;
  aScene2Lines: (a: SimChar, b: SimChar, c: SimChar) => Array<{ who: "A" | "B" | "C"; text: string; emotion: LineEmotion; cue: string }>;
  cliffhangerLines: (a: SimChar, b: SimChar, c: SimChar) => Array<{ who: "A" | "B" | "C" | "SYS"; text: string; emotion: LineEmotion; cue: string }>;
  cliffhangerSummary: (a: SimChar, b: SimChar, c: SimChar) => string;
  trustDelta: number;
  targetStatus: RelationshipStatus;
}

function getThemeBlueprint(theme: string, epIndex: number): ThemeBeatBlueprint {
  const normalized = theme.toLowerCase();

  if (normalized.includes("academic") || normalized.includes("substance")) {
    return {
      aPlotTitle: epIndex % 2 === 0 ? "The Midterm Margin" : "Borrowed Focus",
      aPlotTemplate: (a, b, c, prev) =>
        `${prev ? prev + " " : ""}${a.firstName} catches ${b.firstName} cutting corners before midterms—just as ${c.firstName} threatens to turn the evidence over to administration.`,
      coldOpenLine: (_a, b) => ({
        speaker: null,
        text: `ALERT: Grade portal audit flagged an anomaly on ${b.firstName}'s midterm upload.`,
        cue: "harsh phone buzz echoing across a dead-silent hallway",
      }),
      aScene1Lines: (a, b, prev) => [
        {
          who: "A",
          text: prev
            ? `After last week, I swore I'd stay out of your mess—so why did your login just pop up on the exam server?`
            : `Your hands haven't stopped shaking since second period. Tell me you didn't buy pills off a senior again.`,
          emotion: "TENSE",
          cue: "blocking the stairwell door with one shoulder",
        },
        {
          who: "B",
          text: `You have no idea what happens at my house if my average drops two points. Keep your voice down.`,
          emotion: "DEFENSIVE",
          cue: "glancing anxiously down the corridor",
        },
      ],
      aScene2Lines: (a, b, c) => [
        {
          who: "C",
          text: `Funny how the rules suddenly get flexible when it's your friend on the chopping block, ${a.firstName}.`,
          emotion: "SMUG",
          cue: "tapping a printed attendance sheet against the desk",
        },
        {
          who: "B",
          text: `Leave ${a.firstName} out of this. If you want to report me, do it to my face—not behind a burner account.`,
          emotion: "ANGRY",
          cue: "stepping directly between them",
        },
      ],
      cliffhangerLines: (a, _b, c) => [
        {
          who: "C",
          text: `Too late. Dean's office already asked who had the master password—and I didn't give them my name.`,
          emotion: "SMUG",
          cue: "cold whisper as the warning bell rings",
        },
        {
          who: "A",
          text: `Wait—you put my student ID on the audit log?!`,
          emotion: "SHOCKED",
          cue: "freezing as the hallway doors swing open",
        },
      ],
      cliffhangerSummary: (a, _b, c) =>
        `${c.firstName} quietly pinned the lab audit trail onto ${a.firstName}'s login right before the bell.`,
      trustDelta: -35,
      targetStatus: "FEUDING",
    };
  }

  if (normalized.includes("rumor") || normalized.includes("viral") || normalized.includes("secret")) {
    return {
      aPlotTitle: epIndex % 2 === 0 ? "Screenshots Don't Delete" : "Unlisted Clip",
      aPlotTemplate: (a, b, c, prev) =>
        `${prev ? prev + " " : ""}An anonymous post exposes ${a.firstName}'s family secret right before lunch, convincing ${a.firstName} that ${b.firstName} traded it to ${c.firstName}.`,
      coldOpenLine: (a) => ({
        speaker: null,
        text: `NEW POST (142 views in 2m): Ask ${a.firstName} why their scholarship address doesn't match the district map.`,
        cue: "dozens of screens lighting up simultaneously",
      }),
      aScene1Lines: (a, b, prev) => [
        {
          who: "A",
          text: prev
            ? `First you burn me last episode, and now my family's lease is on the whole grade's feed?`
            : `Only two people knew my real address, ${b.firstName}—my mom and you.`,
          emotion: "ANGRY",
          cue: "shoving a cracked phone screen inches from their face",
        },
        {
          who: "B",
          text: `I swear I didn't send it! Someone cloned my cloud backup from the Media Lab last night!`,
          emotion: "VULNERABLE",
          cue: "voice cracking as students stare from the lockers",
        },
      ],
      aScene2Lines: (a, _b, c) => [
        {
          who: "C",
          text: `Careful who you accuse, ${a.firstName}. You're not the only one around here with something to lose.`,
          emotion: "TENSE",
          cue: "lowering their hood in the dim stairwell",
        },
        {
          who: "A",
          text: `Then tell me why your username was the first one to reshare the link forty seconds before it went public.`,
          emotion: "DEFENSIVE",
          cue: "holding up the timestamp screenshot",
        },
      ],
      cliffhangerLines: (a, b) => [
        {
          who: "SYS",
          text: `ENCRYPTED DM: Delete your counter-post in 10 minutes or Part 2 goes to the Principal's inbox.`,
          emotion: "SHOCKED",
          cue: "sharp double-buzz in total silence",
        },
        {
          who: "B",
          text: `${a.firstName}... look at the reflection in that video thumbnail. That's my locker.`,
          emotion: "WHISPER",
          cue: "smash cut to black",
        },
      ],
      cliffhangerSummary: (a, b) =>
        `A second encrypted threat hits ${a.firstName}'s phone—with ${b.firstName}'s locker clearly visible in the leak reflection.`,
      trustDelta: -40,
      targetStatus: "BLACKMAIL",
    };
  }

  // Default: Class Divide / Loyalty & Betrayal / Mental Health / Identity
  return {
    aPlotTitle: epIndex % 2 === 0 ? "Wrong Side of the Hall" : "Cost of Covering",
    aPlotTemplate: (a, b, c, prev) =>
      `${prev ? prev + " " : ""}When budget cuts and favoritism threaten ${a.firstName}'s spot, ${b.firstName} must decide whether to stay loyal or cut a quiet deal with ${c.firstName}.`,
    coldOpenLine: (a, b) => ({
      speaker: a.name,
      text: `You signed off on cutting our program—without even looking me in the eye, ${b.firstName}?`,
      cue: "slamming a crumpled notice onto the table",
    }),
    aScene1Lines: (a, b, prev) => [
      {
        who: "A",
        text: prev
          ? `I kept my mouth shut after what happened last time—and this is how you repay it?`
          : `Everybody acts like we're on a level playing field until the transfer kids ask for the same budget.`,
        emotion: "ANGRY",
        cue: "refusing to blink under the fluorescent glare",
      },
      {
        who: "B",
        text: `If I hadn't made that deal, they were shutting the whole room down by Friday. Somebody had to be realistic.`,
        emotion: "DEFENSIVE",
        cue: "rubbing the back of their neck, exhausted",
      },
    ],
    aScene2Lines: (a, b, c) => [
      {
        who: "C",
        text: `Don't waste your breath on ${b.firstName}. Come with me—I have the actual paperwork they buried.`,
        emotion: "TENSE",
        cue: "pulling a folded folder from their backpack",
      },
      {
        who: "A",
        text: `Wait... if we hand this in, ${b.firstName} loses their scholarship too. Why are you giving me this?`,
        emotion: "SHOCKED",
        cue: "hesitating with both hands on the file",
      },
    ],
    cliffhangerLines: (a, b) => [
      {
        who: "B",
        text: `Go ahead, ${a.firstName}. Walk it into the office. Let's see who's still standing Monday morning.`,
        emotion: "VULNERABLE",
        cue: "hurt flashing underneath the bravado",
      },
      {
        who: "A",
        text: `You really think I wanted it to come down to you or me?`,
        emotion: "WHISPER",
        cue: "door clicks open behind them—cut to black",
      },
    ],
    cliffhangerSummary: (a, b) =>
      `${a.firstName} stands outside the office holding proof that could save their future—by ending ${b.firstName}'s.`,
    trustDelta: epIndex % 3 === 2 ? 30 : -30,
    targetStatus: epIndex % 3 === 2 ? "COMPLICATED" : "FEUDING",
  };
}

function buildBPlot(
  d: SimChar,
  e: SimChar,
  epNumber: number
): {
  title: string;
  summary: string;
  scene1: Array<{ who: "D" | "E"; text: string; emotion: LineEmotion; cue: string }>;
  scene2: Array<{ who: "D" | "E"; text: string; emotion: LineEmotion; cue: string }>;
} {
  const variants = [
    {
      title: "The Showcase Slot",
      summary: `${d.firstName} tries to keep their indie set on Friday's showcase while ${e.firstName} secretly auditions for a rival group.`,
      scene1: [
        {
          who: "D" as const,
          text: `Tell me I'm imagining things, ${e.firstName}—or did you just carry your gear out of our rehearsal room?`,
          emotion: "AWKWARD" as LineEmotion,
          cue: "forcing a half-laugh that falls completely flat",
        },
        {
          who: "E" as const,
          text: `They actually have a paid weekend gig, ${d.firstName}. Some of us can't afford to play for exposure.`,
          emotion: "DEFENSIVE" as LineEmotion,
          cue: "adjusting strap, avoiding eye contact",
        },
      ],
      scene2: [
        {
          who: "E" as const,
          text: `Look, I didn't tell you because I knew you'd look at me exactly like that.`,
          emotion: "VULNERABLE" as LineEmotion,
          cue: "pausing by the exit doors",
        },
        {
          who: "D" as const,
          text: `I'm not mad you need the money. I'm mad you thought I wouldn't understand.`,
          emotion: "TENSE" as LineEmotion,
          cue: "quiet honesty cutting through the pride",
        },
      ],
    },
    {
      title: "Left on Read",
      summary: `After an awkward hallway brush-off, ${d.firstName} confronts ${e.firstName} about pretending they aren't close in front of the honor-roll crowd.`,
      scene1: [
        {
          who: "D" as const,
          text: `You walked right past me in the cafeteria like we didn't stay up talking till 2 AM.`,
          emotion: "AWKWARD" as LineEmotion,
          cue: "leaning against the lockers, trying to sound casual",
        },
        {
          who: "E" as const,
          text: `My whole table was staring, okay? If rumors start this week, I'm dead.`,
          emotion: "TENSE" as LineEmotion,
          cue: "checking over their shoulder nervously",
        },
      ],
      scene2: [
        {
          who: "D" as const,
          text: `I'm not going to be your after-hours secret, ${e.firstName}. Either sit with me at lunch or don't text me tonight.`,
          emotion: "DEFENSIVE" as LineEmotion,
          cue: "setting a boundary for the first time",
        },
        {
          who: "E" as const,
          text: `Wait—don't walk away yet. I'm terrible at this, not embarrassed by you.`,
          emotion: "VULNERABLE" as LineEmotion,
          cue: "reaching out a beat too late",
        },
      ],
    },
    {
      title: "The Shift Trade",
      summary: `${d.firstName} covers ${e.firstName}'s closing shift so they can make practice, only to get blindsided by a surprise curfew check.`,
      scene1: [
        {
          who: "E" as const,
          text: `I owe you my life for taking Tuesday night—seriously, Coach was about to bench me.`,
          emotion: "AWKWARD" as LineEmotion,
          cue: "sliding over a lukewarm coffee",
        },
        {
          who: "D" as const,
          text: `Cool, then next time answer your phone when my manager asks why the register is twenty short.`,
          emotion: "TENSE" as LineEmotion,
          cue: "lowering voice as people pass by",
        },
      ],
      scene2: [
        {
          who: "E" as const,
          text: `I didn't touch that register, ${d.firstName}. Put it on my tab, I'll pay it out of Friday's check.`,
          emotion: "ANGRY" as LineEmotion,
          cue: "stung by the accusation",
        },
        {
          who: "D" as const,
          text: `I know you didn't. I'm just drowning right now and taking it out on you.`,
          emotion: "VULNERABLE" as LineEmotion,
          cue: "exhaling, shoulders dropping",
        },
      ],
    },
  ];
  return variants[(epNumber - 1) % variants.length];
}

function buildEpisodeScenes(
  epNumber: number,
  settingLocations: LocationKey[],
  theme: string,
  cast: SimChar[],
  prevFallout: string
) {
  const a = cast[(epNumber - 1) % cast.length];
  const b = cast[epNumber % cast.length];
  const c = cast[(epNumber + 1) % cast.length];
  const d = cast[(epNumber + 2) % cast.length];
  const e = cast[(epNumber + 3) % cast.length];

  const blueprint = getThemeBlueprint(theme, epNumber);
  const bPlot = buildBPlot(d, e, epNumber);

  const loc = (idx: number): LocationKey =>
    settingLocations[idx % settingLocations.length] ?? "HALLWAY";

  const coldOpen = blueprint.coldOpenLine(a, b);
  const aLines1 = blueprint.aScene1Lines(a, b, prevFallout);
  const aLines2 = blueprint.aScene2Lines(a, b, c);
  const cliffLines = blueprint.cliffhangerLines(a, b, c);

  const resolveChar = (code: "A" | "B" | "C" | "D" | "E" | "SYS") => {
    if (code === "A") return a;
    if (code === "B") return b;
    if (code === "C") return c;
    if (code === "D") return d;
    if (code === "E") return e;
    return null;
  };

  const scenes: Array<{
    sceneOrder: number;
    beatType: BeatType;
    locationKey: LocationKey;
    locationTag: string;
    timeOfDay: TimeOfDay;
    cameraMotion: CameraMotion;
    mood: SceneMood;
    stageDirection: string;
    durationSeconds: number;
    featuredCharIds: string[];
    lines: Array<{
      lineOrder: number;
      characterId: string | null;
      speakerLabel: string;
      text: string;
      emotion: LineEmotion;
      deliveryCue: string;
    }>;
  }> = [
    {
      sceneOrder: 1,
      beatType: "COLD_OPEN",
      locationKey: coldOpen.speaker ? loc(0) : "GROUP_CHAT",
      locationTag: coldOpen.speaker
        ? `MAIN HALLWAY · 8:12 AM`
        : `#CAMPUS-FEED · 8:12 AM`,
      timeOfDay: "MORNING",
      cameraMotion: "ZOOM_IN",
      mood: coldOpen.speaker ? "FLUORESCENT_TENSE" : "GROUP_CHAT_GLOW",
      stageDirection: `Episode ${epNumber} cold open: silence breaks before first bell as the stakes hit immediately.`,
      durationSeconds: 4.5,
      featuredCharIds: [a.id],
      lines: [
        {
          lineOrder: 1,
          characterId: coldOpen.speaker ? a.id : null,
          speakerLabel: coldOpen.speaker ?? "GROUP CHAT · CAMPUS FEED",
          text: coldOpen.text,
          emotion: "SHOCKED",
          deliveryCue: coldOpen.cue,
        },
      ],
    },
    {
      sceneOrder: 2,
      beatType: "A_PLOT",
      locationKey: loc(1),
      locationTag: `EAST CORRIDOR · 9:40 AM`,
      timeOfDay: "MORNING",
      cameraMotion: "HANDHELD_PUSH",
      mood: "FLUORESCENT_TENSE",
      stageDirection: `${a.firstName} corners ${b.firstName} between classes. Old tension from earlier events hangs heavy in the air.`,
      durationSeconds: 9.5,
      featuredCharIds: [a.id, b.id],
      lines: aLines1.map((l, i) => {
        const ch = resolveChar(l.who);
        return {
          lineOrder: i + 1,
          characterId: ch?.id ?? null,
          speakerLabel: ch?.name ?? "NARRATOR",
          text: l.text,
          emotion: l.emotion,
          deliveryCue: l.cue,
        };
      }),
    },
    {
      sceneOrder: 3,
      beatType: "B_PLOT",
      locationKey: "CAFETERIA",
      locationTag: `COMMONS / CAFETERIA · 12:15 PM`,
      timeOfDay: "MIDDAY",
      cameraMotion: "PAN_RIGHT",
      mood: "WARM_AWKWARD",
      stageDirection: `Lunch crowd buzzes in the background as ${d.firstName} and ${e.firstName} navigate awkward social fallout.`,
      durationSeconds: 8.5,
      featuredCharIds: [d.id, e.id],
      lines: bPlot.scene1.map((l, i) => {
        const ch = resolveChar(l.who);
        return {
          lineOrder: i + 1,
          characterId: ch?.id ?? null,
          speakerLabel: ch?.name ?? "NARRATOR",
          text: l.text,
          emotion: l.emotion,
          deliveryCue: l.cue,
        };
      }),
    },
    {
      sceneOrder: 4,
      beatType: "A_PLOT",
      locationKey: loc(2),
      locationTag: `MEDIA LAB / STAIRWELL · 2:10 PM`,
      timeOfDay: "AFTERNOON",
      cameraMotion: "ZOOM_IN",
      mood: "COLD_EXPOSURE",
      stageDirection: `${c.firstName} enters with leverage that changes the balance of power between ${a.firstName} and ${b.firstName}.`,
      durationSeconds: 9.5,
      featuredCharIds: [c.id, a.id],
      lines: aLines2.map((l, i) => {
        const ch = resolveChar(l.who);
        return {
          lineOrder: i + 1,
          characterId: ch?.id ?? null,
          speakerLabel: ch?.name ?? "NARRATOR",
          text: l.text,
          emotion: l.emotion,
          deliveryCue: l.cue,
        };
      }),
    },
    {
      sceneOrder: 5,
      beatType: "B_PLOT",
      locationKey: "BAND_ROOM",
      locationTag: `REHEARSAL ROOM · 3:35 PM`,
      timeOfDay: "AFTERNOON",
      cameraMotion: "PAN_LEFT",
      mood: "LOCKER_SHADOW",
      stageDirection: `After-school quiet settles in. ${d.firstName} and ${e.firstName} drop the defenses for a brutally honest exchange.`,
      durationSeconds: 8.5,
      featuredCharIds: [e.id, d.id],
      lines: bPlot.scene2.map((l, i) => {
        const ch = resolveChar(l.who);
        return {
          lineOrder: i + 1,
          characterId: ch?.id ?? null,
          speakerLabel: ch?.name ?? "NARRATOR",
          text: l.text,
          emotion: l.emotion,
          deliveryCue: l.cue,
        };
      }),
    },
    {
      sceneOrder: 6,
      beatType: "CONVERGENCE",
      locationKey: loc(3),
      locationTag: `WEST EXIT DOORWAY · 4:50 PM`,
      timeOfDay: "GOLDEN_HOUR",
      cameraMotion: "HANDHELD_PUSH",
      mood: "FLUORESCENT_TENSE",
      stageDirection: `A-Plot and B-Plot collide as the hallway empties out and ${a.firstName} realizes ${c.firstName} already made a move.`,
      durationSeconds: 9.5,
      featuredCharIds: [a.id, b.id],
      lines: [
        {
          lineOrder: 1,
          characterId: b.id,
          speakerLabel: b.name,
          text: `Look at me, ${a.firstName}. Whatever ${c.firstName} showed you—we don't walk back from this once the door opens.`,
          emotion: "TENSE",
          deliveryCue: "holding the doorframe steady",
        },
        {
          lineOrder: 2,
          characterId: a.id,
          speakerLabel: a.name,
          text: `You made that choice the second you lied to me. I'm done protecting people who leave me holding the bag.`,
          emotion: "VULNERABLE",
          deliveryCue: "voice steady despite the sting",
        },
      ],
    },
    {
      sceneOrder: 7,
      beatType: "CLIFFHANGER",
      locationKey: "STAIRWELL",
      locationTag: `LOCKED STAIRWELL · 5:02 PM`,
      timeOfDay: "NIGHT",
      cameraMotion: "STATIC_TENSION",
      mood: "CLIFFHANGER_RED",
      stageDirection: `Red exit light washes the frame. The consequence locks in permanently—nothing resets in Episode ${epNumber + 1}.`,
      durationSeconds: 10.0,
      featuredCharIds: [a.id, c.id],
      lines: cliffLines.map((l, i) => {
        const ch = resolveChar(l.who);
        return {
          lineOrder: i + 1,
          characterId: ch?.id ?? null,
          speakerLabel: ch?.name ?? "ENCRYPTED ALERT",
          text: l.text,
          emotion: l.emotion,
          deliveryCue: l.cue,
        };
      }),
    },
  ];

  const title =
    EPISODE_SONG_TITLES[(epNumber - 1) % EPISODE_SONG_TITLES.length];

  return {
    title,
    aPlotTitle: blueprint.aPlotTitle,
    aPlotSummary: blueprint.aPlotTemplate(a, b, c, prevFallout),
    aPlotTheme: theme,
    bPlotTitle: bPlot.title,
    bPlotSummary: bPlot.summary,
    coldOpenHook: coldOpen.text,
    cliffhanger: blueprint.cliffhangerSummary(a, b, c),
    nextEpisodeTease: `Episode ${epNumber + 1}: ${a.firstName} and ${b.firstName} face the permanent fallout while ${d.firstName} uncovers what ${c.firstName} is really hiding.`,
    logline: `${a.firstName} and ${b.firstName} collide over ${theme.toLowerCase()}, while ${d.firstName} and ${e.firstName} deal with ${bPlot.title.toLowerCase()}.`,
    primaryPair: { from: a, to: b, witness: c },
    trustDelta: blueprint.trustDelta,
    targetStatus: blueprint.targetStatus,
    scenes,
  };
}

export async function createGeneratedSeries(
  prisma: PrismaClient,
  input: CreateSeriesInput
) {
  const settingMeta = getSettingMeta(input.setting);
  const themes =
    input.themes.length > 0
      ? input.themes
      : ["Academic Pressure", "Class Divide", "Loyalty & Betrayal"];
  const seasonLength = input.seasonLength === 10 ? 10 : 5;

  const defaultTitleBySetting: Record<string, string> = {
    "Public High School": "East End Merger",
    "Community College": "Night Bus 504",
    "Performing Arts Academy": "Curtain Call East",
    "Charter STEM Prep": "Curve Breakers",
  };

  const title =
    input.title?.trim() ||
    defaultTitleBySetting[settingMeta.id] ||
    "NextGen East";

  const series = await prisma.series.create({
    data: {
      title,
      tagline: `${seasonLength}-episode serialized 60s micro-drama set at ${settingMeta.detail}, exploring ${themes.slice(0, 3).join(", ")}.`,
      setting: settingMeta.id,
      settingDetail: settingMeta.detail,
      seasonLength,
      themesJson: JSON.stringify(themes),
    },
  });

  // 1. Create 5 grounded ensemble cast members
  const castDrafts = pickCastPool(settingMeta.id);
  const simCast: SimChar[] = [];

  for (const draft of castDrafts) {
    const row = await prisma.character.create({
      data: {
        seriesId: series.id,
        name: draft.name,
        gradeOrRole: draft.gradeOrRole,
        socialCircle: draft.socialCircle,
        flaw: draft.flaw,
        familyPressure: draft.familyPressure,
        baggage: draft.baggage,
        voicePitch: draft.voicePitch,
        voiceRate: draft.voiceRate,
        avatarConfigJson: JSON.stringify(draft.avatarConfig),
      },
    });
    simCast.push({
      id: row.id,
      name: row.name,
      firstName: row.name.split(" ")[0],
      gradeOrRole: row.gradeOrRole,
      flaw: row.flaw,
      familyPressure: row.familyPressure,
      baggage: row.baggage,
    });
  }

  // 2. Create interconnected Relationship Web (7 edges across the 5 cast members)
  const initialEdges: Array<{
    fromIdx: number;
    toIdx: number;
    status: RelationshipStatus;
    trustScore: number;
    tensionLevel: number;
    secretHolder: string | null;
    historyNote: string;
  }> = [
    {
      fromIdx: 0,
      toIdx: 1,
      status: "ALLIES",
      trustScore: 45,
      tensionLevel: 52,
      secretHolder: `${simCast[0].firstName} knows about ${simCast[1].firstName}'s secret pressure at home`,
      historyNote: `Shared late shifts and lab space since September—loyal until stakes turn personal.`,
    },
    {
      fromIdx: 1,
      toIdx: 2,
      status: "COMPLICATED",
      trustScore: -15,
      tensionLevel: 74,
      secretHolder: `${simCast[2].firstName} holds leverage over ${simCast[1].firstName}'s academic file`,
      historyNote: `Class friction disguised as polite competition.`,
    },
    {
      fromIdx: 2,
      toIdx: 3,
      status: "DATING",
      trustScore: 35,
      tensionLevel: 65,
      secretHolder: `${simCast[3].firstName} hasn't told ${simCast[2].firstName} about the anonymous tip bot`,
      historyNote: `Together since winter break, strained by very different worlds after school.`,
    },
    {
      fromIdx: 3,
      toIdx: 4,
      status: "EXES",
      trustScore: -20,
      tensionLevel: 68,
      secretHolder: null,
      historyNote: `Messy breakup last summer; still forced to share the same hallways and friend group.`,
    },
    {
      fromIdx: 4,
      toIdx: 0,
      status: "FEUDING",
      trustScore: -40,
      tensionLevel: 82,
      secretHolder: `${simCast[4].firstName} suspects ${simCast[0].firstName} is digging into their past`,
      historyNote: `Territorial clash over leadership and who gets to tell the school's story.`,
    },
    {
      fromIdx: 0,
      toIdx: 3,
      status: "SECRET_CRUSH",
      trustScore: 60,
      tensionLevel: 44,
      secretHolder: `${simCast[0].firstName} never admitted feelings before ${simCast[3].firstName} started dating ${simCast[2].firstName}`,
      historyNote: `Late-night study partners who finish each other's sentences.`,
    },
    {
      fromIdx: 1,
      toIdx: 4,
      status: "FAMILY",
      trustScore: 50,
      tensionLevel: 48,
      secretHolder: `${simCast[4].firstName} covered for ${simCast[1].firstName} last semester`,
      historyNote: `Grew up three blocks apart; fiercely protective until their loyalties split.`,
    },
  ];

  const simRels: SimRel[] = [];
  for (const edge of initialEdges) {
    const from = simCast[edge.fromIdx];
    const to = simCast[edge.toIdx];
    const created = await prisma.relationship.create({
      data: {
        seriesId: series.id,
        fromCharId: from.id,
        toCharId: to.id,
        status: edge.status,
        trustScore: edge.trustScore,
        tensionLevel: edge.tensionLevel,
        secretHolder: edge.secretHolder,
        historyNote: edge.historyNote,
      },
    });
    simRels.push({
      id: created.id,
      fromCharId: from.id,
      toCharId: to.id,
      fromName: from.name,
      toName: to.name,
      status: edge.status,
      trustScore: edge.trustScore,
      tensionLevel: edge.tensionLevel,
      secretHolder: edge.secretHolder,
    });
  }

  // 3. Stateful Serialized Season Generator (Ep 1 -> seasonLength)
  await generateSerializedEpisodes(
    prisma,
    series.id,
    settingMeta.locations,
    themes,
    simCast,
    simRels,
    1,
    seasonLength
  );

  return series.id;
}

export async function generateSerializedEpisodes(
  prisma: PrismaClient,
  seriesId: string,
  settingLocations: LocationKey[],
  themes: string[],
  simCast: SimChar[],
  simRels: SimRel[],
  startEpisodeNumber: number,
  count: number
) {
  let prevFallout = "";

  for (let i = 0; i < count; i++) {
    const epNumber = startEpisodeNumber + i;
    const theme = themes[(epNumber - 1) % themes.length] ?? "Loyalty & Betrayal";
    const built = buildEpisodeScenes(
      epNumber,
      settingLocations,
      theme,
      simCast,
      prevFallout
    );

    // Find matching relationship to permanently mutate!
    let rel = simRels.find(
      (r) =>
        (r.fromCharId === built.primaryPair.from.id &&
          r.toCharId === built.primaryPair.to.id) ||
        (r.fromCharId === built.primaryPair.to.id &&
          r.toCharId === built.primaryPair.from.id)
    );
    if (!rel && simRels.length > 0) {
      rel = simRels[(epNumber - 1) % simRels.length];
    }

    const consequencesToCreate = [];
    if (rel) {
      const previousStatus = rel.status;
      const nextTrust = Math.max(
        -100,
        Math.min(100, rel.trustScore + built.trustDelta)
      );
      const nextTension = Math.min(100, rel.tensionLevel + 12);
      const nextStatus = built.targetStatus;

      // Permanently update SQLite relationship state (Degrassi rule: nothing resets!)
      await prisma.relationship.update({
        where: { id: rel.id },
        data: {
          trustScore: nextTrust,
          tensionLevel: nextTension,
          status: nextStatus,
        },
      });

      rel.trustScore = nextTrust;
      rel.tensionLevel = nextTension;
      rel.status = nextStatus;

      consequencesToCreate.push({
        relationshipId: rel.id,
        fromCharName: rel.fromName,
        toCharName: rel.toName,
        trustDelta: built.trustDelta,
        previousStatus,
        newStatus: nextStatus,
        summary: built.cliffhanger,
        carriedIntoEpisode: epNumber + 1,
      });
    }

    await prisma.episode.create({
      data: {
        seriesId,
        episodeNumber: epNumber,
        title: built.title,
        logline: built.logline,
        aPlotTitle: built.aPlotTitle,
        aPlotSummary: built.aPlotSummary,
        aPlotTheme: built.aPlotTheme,
        bPlotTitle: built.bPlotTitle,
        bPlotSummary: built.bPlotSummary,
        coldOpenHook: built.coldOpenHook,
        cliffhanger: built.cliffhanger,
        nextEpisodeTease: built.nextEpisodeTease,
        durationSeconds: 60,
        status: "READY",
        consequences: {
          create: consequencesToCreate,
        },
        scenes: {
          create: built.scenes.map((scene) => ({
            sceneOrder: scene.sceneOrder,
            beatType: scene.beatType,
            locationKey: scene.locationKey,
            locationTag: scene.locationTag,
            timeOfDay: scene.timeOfDay,
            cameraMotion: scene.cameraMotion,
            mood: scene.mood,
            stageDirection: scene.stageDirection,
            durationSeconds: scene.durationSeconds,
            featuredCharIdsJson: JSON.stringify(scene.featuredCharIds),
            lines: {
              create: scene.lines.map((line) => ({
                lineOrder: line.lineOrder,
                characterId: line.characterId,
                speakerLabel: line.speakerLabel,
                text: line.text,
                emotion: line.emotion,
                deliveryCue: line.deliveryCue,
              })),
            },
          })),
        },
      },
    });

    prevFallout = `Still dealing with Ep ${epNumber}'s fallout (${built.cliffhanger})`;
  }
}

export async function appendNextEpisodeForSeries(
  prisma: PrismaClient,
  seriesId: string
) {
  const series = await prisma.series.findUnique({
    where: { id: seriesId },
    include: {
      characters: true,
      relationships: { include: { fromChar: true, toChar: true } },
      episodes: { orderBy: { episodeNumber: "asc" } },
    },
  });

  if (!series || series.characters.length < 2) {
    throw new Error("Series needs at least 2 characters to generate an episode.");
  }

  const settingMeta = getSettingMeta(series.setting);
  let themes: string[] = [];
  try {
    themes = JSON.parse(series.themesJson);
  } catch {
    themes = ["Loyalty & Betrayal"];
  }

  const simCast: SimChar[] = series.characters.map((c) => ({
    id: c.id,
    name: c.name,
    firstName: c.name.split(" ")[0],
    gradeOrRole: c.gradeOrRole,
    flaw: c.flaw,
    familyPressure: c.familyPressure,
    baggage: c.baggage,
  }));

  const simRels: SimRel[] = series.relationships.map((r) => ({
    id: r.id,
    fromCharId: r.fromCharId,
    toCharId: r.toCharId,
    fromName: r.fromChar.name,
    toName: r.toChar.name,
    status: r.status as RelationshipStatus,
    trustScore: r.trustScore,
    tensionLevel: r.tensionLevel,
    secretHolder: r.secretHolder,
  }));

  const nextEpNumber =
    series.episodes.length > 0
      ? series.episodes[series.episodes.length - 1].episodeNumber + 1
      : 1;

  await generateSerializedEpisodes(
    prisma,
    series.id,
    settingMeta.locations,
    themes.length > 0 ? themes : ["Loyalty & Betrayal"],
    simCast,
    simRels,
    nextEpNumber,
    1
  );

  await prisma.series.update({
    where: { id: series.id },
    data: { seasonLength: Math.max(series.seasonLength, nextEpNumber) },
  });

  return nextEpNumber;
}

export async function regenerateSeasonForSeries(
  prisma: PrismaClient,
  seriesId: string,
  episodeCount = 5
) {
  const series = await prisma.series.findUnique({
    where: { id: seriesId },
    include: {
      characters: true,
      relationships: { include: { fromChar: true, toChar: true } },
    },
  });

  if (!series || series.characters.length < 2) {
    throw new Error("Series needs at least 2 characters to generate a season.");
  }

  // Delete existing episodes and generate fresh serialized arc
  await prisma.episode.deleteMany({ where: { seriesId } });

  const settingMeta = getSettingMeta(series.setting);
  let themes: string[] = [];
  try {
    themes = JSON.parse(series.themesJson);
  } catch {
    themes = ["Loyalty & Betrayal"];
  }

  const simCast: SimChar[] = series.characters.map((c) => ({
    id: c.id,
    name: c.name,
    firstName: c.name.split(" ")[0],
    gradeOrRole: c.gradeOrRole,
    flaw: c.flaw,
    familyPressure: c.familyPressure,
    baggage: c.baggage,
  }));

  const simRels: SimRel[] = series.relationships.map((r) => ({
    id: r.id,
    fromCharId: r.fromCharId,
    toCharId: r.toCharId,
    fromName: r.fromChar.name,
    toName: r.toChar.name,
    status: r.status as RelationshipStatus,
    trustScore: r.trustScore,
    tensionLevel: r.tensionLevel,
    secretHolder: r.secretHolder,
  }));

  await generateSerializedEpisodes(
    prisma,
    series.id,
    settingMeta.locations,
    themes.length > 0 ? themes : ["Loyalty & Betrayal"],
    simCast,
    simRels,
    1,
    episodeCount
  );

  await prisma.series.update({
    where: { id: series.id },
    data: { seasonLength: episodeCount },
  });
}

export const AVATAR_PRESET_PALETTES = {
  skinTones: ["#F2D2BC", "#ECC8AC", "#D8A47F", "#C68B67", "#A66E4A", "#7A4B31", "#593522"],
  hairColors: ["#151312", "#2C221E", "#6B4226", "#B37A3E", "#8B2F2F", "#38414C"],
  outfitColors: ["#1F3B4D", "#8C2D23", "#2C303A", "#2C4A3E", "#5C2626", "#3E362E"],
  accentColors: ["#E03E2D", "#E5A93B", "#3BA56D", "#E86F8A", "#4E9CD3", "#D9822B"],
  hairStyles: [
    "SHORT_FADE",
    "WAVY_BOB",
    "LONG_STRAIGHT",
    "CURLY_CROP",
    "PONYTAIL",
    "MESSY_PART",
    "BRAIDS",
  ] as HairStyle[],
  outfitStyles: [
    "VARSITY",
    "HOODIE",
    "BLAZER",
    "FLANNEL",
    "TRACK_JACKET",
    "GRAPHIC_TEE",
  ] as OutfitStyle[],
};
