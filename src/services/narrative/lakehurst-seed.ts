import type { PrismaClient } from "@prisma/client";
import type { AvatarConfig, RelationshipStatus } from "@/types/studio";

interface SeedCharacterDef {
  key: string;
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

const LAKEHURST_CHARACTERS: SeedCharacterDef[] = [
  {
    key: "maya",
    name: "Maya Alvarez",
    gradeOrRole: "Grade 11 · Media Immersion Lead",
    socialCircle: "Media Lab / Student Press",
    flaw: "Records everything to feel in control and crosses privacy lines when she panics.",
    familyPressure:
      "Her mom works double ICU shifts at Humber River Hospital; Maya's Humber Media scholarship is the family's only shot at tuition.",
    baggage:
      "Still blames herself for her best friend dropping out last semester—and has unedited footage from the Lakehurst merger night.",
    voicePitch: 1.12,
    voiceRate: 1.06,
    avatarConfig: {
      skinTone: "#C68B67",
      hairStyle: "WAVY_BOB",
      hairColor: "#1E1816",
      outfitStyle: "FLANNEL",
      outfitColor: "#8C2D23",
      accentColor: "#E03E2D",
      glasses: true,
      freckles: false,
      earrings: true,
    },
  },
  {
    key: "devon",
    name: "Devon Brooks",
    gradeOrRole: "Grade 11 · Lakehurst Transfer / Point Guard",
    socialCircle: "Lakehurst Transfers / Varsity",
    flaw: "Plays charming and detached to hide panic, cutting ethical corners whenever he feels trapped.",
    familyPressure:
      "Crash-living at his older brother's basement suite after their dad's auto shop closed; one disciplinary write-up voids his district transfer.",
    baggage:
      "Forged his coach's medical clearance form after a spring concussion—and still owes $400 to an older Lakehurst kid.",
    voicePitch: 0.88,
    voiceRate: 1.02,
    avatarConfig: {
      skinTone: "#7A4B31",
      hairStyle: "SHORT_FADE",
      hairColor: "#151312",
      outfitStyle: "VARSITY",
      outfitColor: "#1F3B4D",
      accentColor: "#E5A93B",
      glasses: false,
      freckles: false,
      earrings: false,
    },
  },
  {
    key: "sasha",
    name: "Sasha Chen",
    gradeOrRole: "Grade 11 · Student Council VP",
    socialCircle: "Honor Roll / Student Council",
    flaw: "Weaponizes school rules and public optics whenever her perfectionist image feels threatened.",
    familyPressure:
      "Parents remortgaged their Scarborough townhouse for private prep tutors and expect an early McGill scholarship letter.",
    baggage:
      "Secretly buying unprescribed study pills to protect her 98% average while pulling away from Jonah out of class embarrassment.",
    voicePitch: 1.18,
    voiceRate: 1.09,
    avatarConfig: {
      skinTone: "#ECC8AC",
      hairStyle: "LONG_STRAIGHT",
      hairColor: "#17161B",
      outfitStyle: "BLAZER",
      outfitColor: "#2C303A",
      accentColor: "#E86F8A",
      glasses: false,
      freckles: false,
      earrings: true,
    },
  },
  {
    key: "jonah",
    name: "Jonah Patel",
    gradeOrRole: "Grade 11 · Indie Band Guitarist / AV Tech",
    socialCircle: "Basement Band / Yearbook AV",
    flaw: "Swallows resentment to keep the peace with people he loves until he blows up at the worst moment.",
    familyPressure:
      "Works closing shifts at his uncle's copy shop on Danforth Ave to pay for rehearsal space and his little sister's transit pass.",
    baggage:
      "Head over heels for Sasha, terrified she hides him from her parents—and accidentally left the Media Lab server unlocked.",
    voicePitch: 0.94,
    voiceRate: 1.01,
    avatarConfig: {
      skinTone: "#B67D58",
      hairStyle: "MESSY_PART",
      hairColor: "#181515",
      outfitStyle: "HOODIE",
      outfitColor: "#2C4A3E",
      accentColor: "#3BA56D",
      glasses: false,
      freckles: false,
      earrings: false,
    },
  },
  {
    key: "tessa",
    name: "Tessa Kowalski",
    gradeOrRole: "Grade 12 · Varsity Track / Lakehurst Transfer",
    socialCircle: "Lakehurst Transfers / Track",
    flaw: "Fiercely protective of her own crew to the point of scorched-earth retaliation against outsiders.",
    familyPressure:
      "Raises her 9-year-old brother four nights a week while her mom drives cross-border freight shifts.",
    baggage:
      "Covered for Devon the night Lakehurst burned—and knows the exact leverage that can ruin Maya's scholarship.",
    voicePitch: 1.02,
    voiceRate: 1.07,
    avatarConfig: {
      skinTone: "#F0D1B8",
      hairStyle: "PONYTAIL",
      hairColor: "#B37A3E",
      outfitStyle: "TRACK_JACKET",
      outfitColor: "#5C2626",
      accentColor: "#D9822B",
      glasses: false,
      freckles: true,
      earrings: false,
    },
  },
];

export async function seedLakehurstTransfer(
  prisma: PrismaClient,
  forceReset = false
) {
  const existing = await prisma.series.findFirst({
    where: { title: "Lakehurst Transfer" },
  });

  if (existing && !forceReset) {
    return existing.id;
  }

  if (existing && forceReset) {
    await prisma.series.delete({ where: { id: existing.id } });
  }

  const series = await prisma.series.create({
    data: {
      title: "Lakehurst Transfer",
      tagline:
        "When Lakehurst Secondary shuts down and merges into East End High, old debts, forged files, and private breakdowns collide in 60 seconds.",
      setting: "Public High School",
      settingDetail: "Degrassi East Composite — Merger Semester, Toronto",
      seasonLength: 3,
      themesJson: JSON.stringify([
        "Class Divide",
        "Academic Pressure",
        "Rumors & Viral Leaks",
        "Substance Pressure",
        "Loyalty & Betrayal",
      ]),
    },
  });

  const charIds: Record<string, string> = {};
  for (const c of LAKEHURST_CHARACTERS) {
    const created = await prisma.character.create({
      data: {
        seriesId: series.id,
        name: c.name,
        gradeOrRole: c.gradeOrRole,
        socialCircle: c.socialCircle,
        flaw: c.flaw,
        familyPressure: c.familyPressure,
        baggage: c.baggage,
        voicePitch: c.voicePitch,
        voiceRate: c.voiceRate,
        avatarConfigJson: JSON.stringify(c.avatarConfig),
      },
    });
    charIds[c.key] = created.id;
  }

  // Final post-Episode 3 relationship states reflect permanent serialized consequences!
  // We seed the live current relationship state AND record the exact Ep 1 -> Ep 3 deltas in ConsequenceLog.
  const relationshipsSpec: Array<{
    key: string;
    from: string;
    to: string;
    status: RelationshipStatus;
    trustScore: number;
    tensionLevel: number;
    secretHolder: string | null;
    historyNote: string;
  }> = [
    {
      key: "maya-devon",
      from: "maya",
      to: "devon",
      status: "ALLIES",
      trustScore: 25,
      tensionLevel: 76,
      secretHolder: "Maya still has the unedited footage of Devon's forged clearance form",
      historyNote:
        "Started as cautious lab partners, fractured in Ep 1 over the camera tape, then rebuilt fragile loyalty when Devon risked his transfer in Ep 3.",
    },
    {
      key: "sasha-jonah",
      from: "sasha",
      to: "jonah",
      status: "COMPLICATED",
      trustScore: -15,
      tensionLevel: 84,
      secretHolder: "Jonah now knows about Sasha's panic attacks and stolen pills",
      historyNote:
        "Dated since Grade 10. Collapsed in Ep 2 over the showcase slot and class pride, leaving a raw truce in the rain in Ep 3.",
    },
    {
      key: "tessa-maya",
      from: "tessa",
      to: "maya",
      status: "FEUDING",
      trustScore: -80,
      tensionLevel: 95,
      secretHolder: "Tessa holds a second copy of the Media Lab server dump",
      historyNote:
        "Open war after Tessa stole Maya's USB drive in Ep 1 and framed Maya's camera metadata on the auditorium screen in Ep 2.",
    },
    {
      key: "devon-tessa",
      from: "devon",
      to: "tessa",
      status: "BLACKMAIL",
      trustScore: -65,
      tensionLevel: 92,
      secretHolder: "Tessa knows why Devon really got kicked off Lakehurst's roster",
      historyNote:
        "Former Lakehurst ride-or-die allies. Shattered when Devon refused to let Maya take the fall for Tessa's projector stunt.",
    },
    {
      key: "sasha-maya",
      from: "sasha",
      to: "maya",
      status: "FEUDING",
      trustScore: -55,
      tensionLevel: 88,
      secretHolder: "Sasha thinks Maya intentionally leaked the stairwell photo",
      historyNote:
        "Former honor-roll collaborators turned bitter rivals after the #Degrassi-Leaks auditorium disaster in Ep 2.",
    },
    {
      key: "jonah-devon",
      from: "jonah",
      to: "devon",
      status: "ALLIES",
      trustScore: 55,
      tensionLevel: 38,
      secretHolder: null,
      historyNote:
        "Bonded over late-night basement band sessions in Ep 2 after Sasha tried to bump Jonah's set.",
    },
    {
      key: "tessa-sasha",
      from: "tessa",
      to: "sasha",
      status: "COMPLICATED",
      trustScore: -35,
      tensionLevel: 70,
      secretHolder: "Tessa saw Sasha buying pills behind the East Stairwell",
      historyNote:
        "Class-divide hostility from Day 1 of the Lakehurst merger; Tessa used Sasha's secret as collateral to hit Maya.",
    },
  ];

  const relIds: Record<string, string> = {};
  for (const r of relationshipsSpec) {
    const created = await prisma.relationship.create({
      data: {
        seriesId: series.id,
        fromCharId: charIds[r.from],
        toCharId: charIds[r.to],
        status: r.status,
        trustScore: r.trustScore,
        tensionLevel: r.tensionLevel,
        secretHolder: r.secretHolder,
        historyNote: r.historyNote,
      },
    });
    relIds[r.key] = created.id;
  }

  // ==================== EPISODE 1: "Nothing Left to Lose" ====================
  await prisma.episode.create({
    data: {
      seriesId: series.id,
      episodeNumber: 1,
      title: "Nothing Left to Lose",
      logline:
        "On merger week, Maya's scholarship documentary catches Devon's forged transfer papers while Sasha tries to bump Jonah's band from the showcase.",
      aPlotTitle: "Bay B Transfers & The Forged Clearance",
      aPlotSummary:
        "After Lakehurst transfers are segregated into basement lockers, Maya films a gritty merger doc and accidentally captures Devon's forged medical clearance—putting his transfer permit and her scholarship on a collision course.",
      aPlotTheme: "Class Divide",
      bPlotTitle: "The Donor Gala Bump",
      bPlotSummary:
        "Sasha pressures Jonah to surrender his band's Friday showcase slot so Student Council can impress East End donors, exposing the class crack in their relationship.",
      coldOpenHook:
        "A viral #Degrassi-Leaks post blasts every phone in the hallway: 'WHO GOT KICKED OUT OF LAKEHURST FOR A REASON?'",
      cliffhanger:
        "Devon corners Maya in the dark Media Lab—only for Tessa to step out of the doorway holding the red USB drive Maya thought was locked away.",
      nextEpisodeTease:
        "Tessa gives Maya 24 hours to kill the footage—while Sasha hides a pill bottle in the East Stairwell.",
      durationSeconds: 60,
      status: "READY",
      consequences: {
        create: [
          {
            relationshipId: relIds["maya-devon"],
            fromCharName: "Maya Alvarez",
            toCharName: "Devon Brooks",
            trustDelta: -35,
            previousStatus: "ALLIES",
            newStatus: "COMPLICATED",
            summary:
              "Devon realized Maya kept the raw clearance clip instead of deleting it on the spot.",
            carriedIntoEpisode: 2,
          },
          {
            relationshipId: relIds["tessa-maya"],
            fromCharName: "Tessa Kowalski",
            toCharName: "Maya Alvarez",
            trustDelta: -45,
            previousStatus: "COMPLICATED",
            newStatus: "FEUDING",
            summary:
              "Tessa stole Maya's backup USB drive straight off the Media Lab desk.",
            carriedIntoEpisode: 2,
          },
          {
            relationshipId: relIds["sasha-jonah"],
            fromCharName: "Sasha Chen",
            toCharName: "Jonah Patel",
            trustDelta: -25,
            previousStatus: "DATING",
            newStatus: "COMPLICATED",
            summary:
              "Jonah saw Sasha prioritize donor optics over his band's only shot on stage.",
            carriedIntoEpisode: 2,
          },
        ],
      },
      scenes: {
        create: [
          {
            sceneOrder: 1,
            beatType: "COLD_OPEN",
            locationKey: "GROUP_CHAT",
            locationTag: "#DEGRASSI-LEAKS · 8:11 AM",
            timeOfDay: "MORNING",
            cameraMotion: "ZOOM_IN",
            mood: "GROUP_CHAT_GLOW",
            stageDirection:
              "Rapid ping burst across forty hallway phones. A blurred Lakehurst transfer roster lights up the screen.",
            durationSeconds: 4.5,
            featuredCharIdsJson: JSON.stringify([charIds.devon]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: null,
                  speakerLabel: "GROUP CHAT · #DEGRASSI-LEAKS",
                  text: "Welcome Lakehurst! Quick question: whose dad paid to hide a suspension file?",
                  emotion: "SHOCKED",
                  deliveryCue: "viral notification chime echoing down lockers",
                },
              ],
            },
          },
          {
            sceneOrder: 2,
            beatType: "A_PLOT",
            locationKey: "HALLWAY",
            locationTag: "BASEMENT LOCKER BAY B · 8:14 AM",
            timeOfDay: "MORNING",
            cameraMotion: "HANDHELD_PUSH",
            mood: "FLUORESCENT_TENSE",
            stageDirection:
              "Fluorescent bulbs buzz over dented lockers. Tessa slams her metal door as Maya lowers her DSLR camera.",
            durationSeconds: 9.0,
            featuredCharIdsJson: JSON.stringify([charIds.tessa, charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.tessa,
                  speakerLabel: "Tessa Kowalski",
                  text: "Point that lens at Bay B again and I'll feed your SD card to the floor drain.",
                  emotion: "ANGRY",
                  deliveryCue: "steps right into Maya's frame",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "I'm documenting how the board dumped every Lakehurst kid downstairs. I'm on your side.",
                  emotion: "DEFENSIVE",
                  deliveryCue: "tightening grip on camera strap",
                },
              ],
            },
          },
          {
            sceneOrder: 3,
            beatType: "B_PLOT",
            locationKey: "CAFETERIA",
            locationTag: "CAFETERIA TABLE 4 · 12:08 PM",
            timeOfDay: "MIDDAY",
            cameraMotion: "PAN_RIGHT",
            mood: "WARM_AWKWARD",
            stageDirection:
              "Sasha slides a neatly tabbed Student Council clipboard over Jonah's guitar picks.",
            durationSeconds: 8.5,
            featuredCharIdsJson: JSON.stringify([charIds.sasha, charIds.jonah]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "The superintendent is bringing alumni donors Friday. We can't have garage punk blowing out the mics.",
                  emotion: "TENSE",
                  deliveryCue: "smiling tightly like a PR rep",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.jonah,
                  speakerLabel: "Jonah Patel",
                  text: "Garage punk? I worked four double shifts at my uncle's print shop to rent those amps, Sasha.",
                  emotion: "DEFENSIVE",
                  deliveryCue: "closing his notebook abruptly",
                },
              ],
            },
          },
          {
            sceneOrder: 4,
            beatType: "A_PLOT",
            locationKey: "MEDIA_LAB",
            locationTag: "MEDIA IMMERSION LAB · 2:15 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "ZOOM_IN",
            mood: "COLD_EXPOSURE",
            stageDirection:
              "Monitor glow washes over Maya's glasses as she scrubs frame-by-frame. Devon's medical clearance form freezes in sharp focus.",
            durationSeconds: 9.5,
            featuredCharIdsJson: JSON.stringify([charIds.maya, charIds.devon]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "Wait. The doctor's signature on your varsity clearance is pasted from last year's PDF.",
                  emotion: "SHOCKED",
                  deliveryCue: "whispering as Devon leans over her monitor",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "Delete that clip, Maya. If Coach flags my file, my district transfer gets revoked by Friday.",
                  emotion: "TENSE",
                  deliveryCue: "jaw clenched, hand reaching for the mouse",
                },
              ],
            },
          },
          {
            sceneOrder: 5,
            beatType: "B_PLOT",
            locationKey: "BAND_ROOM",
            locationTag: "BASEMENT BAND ROOM · 3:40 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "PAN_LEFT",
            mood: "LOCKER_SHADOW",
            stageDirection:
              "Jonah unplugs his amp in disgust. Sasha hesitates by the stairwell door, checking her phone twice.",
            durationSeconds: 8.5,
            featuredCharIdsJson: JSON.stringify([charIds.jonah, charIds.sasha]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "Just take the Saturday morning slot. Why do you always make me look difficult in front of the faculty?",
                  emotion: "ANGRY",
                  deliveryCue: "voice cracking with exhaustion",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.jonah,
                  speakerLabel: "Jonah Patel",
                  text: "You're not worried about faculty. You're embarrassed your girlfriend's boyfriend smells like ink toner.",
                  emotion: "VULNERABLE",
                  deliveryCue: "quiet, devastatingly steady",
                },
              ],
            },
          },
          {
            sceneOrder: 6,
            beatType: "CONVERGENCE",
            locationKey: "MEDIA_LAB",
            locationTag: "MEDIA IMMERSION LAB · 5:22 PM",
            timeOfDay: "GOLDEN_HOUR",
            cameraMotion: "HANDHELD_PUSH",
            mood: "FLUORESCENT_TENSE",
            stageDirection:
              "After-hours hallway lights cut off one by one. Maya exports her cut while Devon blocks the door.",
            durationSeconds: 10.0,
            featuredCharIdsJson: JSON.stringify([charIds.devon, charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "You think this is some neat little scholarship story. My brother's couch isn't even in this school zone.",
                  emotion: "VULNERABLE",
                  deliveryCue: "dropping the cool act completely",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "I blurred your name out, Devon! I wasn't going to turn you in—I just backed up the raw drive.",
                  emotion: "DEFENSIVE",
                  deliveryCue: "reaching for the desk drawer—finding it empty",
                },
              ],
            },
          },
          {
            sceneOrder: 7,
            beatType: "CLIFFHANGER",
            locationKey: "HALLWAY",
            locationTag: "MEDIA LAB DOORWAY · 5:25 PM",
            timeOfDay: "NIGHT",
            cameraMotion: "STATIC_TENSION",
            mood: "CLIFFHANGER_RED",
            stageDirection:
              "Exit sign casts red across the glass. Tessa twirls Maya's red backup USB between her fingers.",
            durationSeconds: 10.0,
            featuredCharIdsJson: JSON.stringify([charIds.tessa, charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.tessa,
                  speakerLabel: "Tessa Kowalski",
                  text: "Looking for this? Funny what else was sitting unencrypted on your scholarship folder, Maya.",
                  emotion: "SMUG",
                  deliveryCue: "cold half-smile in the red exit glow",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "Tessa, wait—my mom's hospital records are on that drive—",
                  emotion: "SHOCKED",
                  deliveryCue: "cut off as the hallway door clicks shut",
                },
              ],
            },
          },
        ],
      },
    },
  });

  // ==================== EPISODE 2: "Glass Houses" ====================
  await prisma.episode.create({
    data: {
      seriesId: series.id,
      episodeNumber: 2,
      title: "Glass Houses",
      logline:
        "Still reeling from Tessa stealing her drive, Maya catches Sasha hiding study pills—right before a rigged auditorium projector blows everyone's secrets wide open.",
      aPlotTitle: "The Blackmail Drive & Stairwell Pills",
      aPlotSummary:
        "Tessa demands Maya kill the merger doc within 24 hours. Searching for an ally, Maya accidentally films Sasha buying Adderall before AP Bio—footage that vanishes onto the school AV server.",
      aPlotTheme: "Substance Pressure",
      bPlotTitle: "Devon on Drums",
      bPlotSummary:
        "Refusing to bow to Sasha's donor gala rules, Jonah invites Devon to sit in on drums for Friday's soundcheck, turning a band rehearsal into a public breakup.",
      coldOpenHook:
        "First bell hasn't even rung—Tessa traps Maya against Locker 214, dangling the red USB drive inches from her collar.",
      cliffhanger:
        "Mid-soundcheck, the auditorium projector cuts from Jonah's band visuals to a giant #Degrassi-Leaks frame of Sasha's pill bottle—stamped with Maya's camera metadata.",
      nextEpisodeTease:
        "Principal Simpson pulls Maya out of fourth period—and Devon discovers who actually fed the file to the projector.",
      durationSeconds: 60,
      status: "READY",
      consequences: {
        create: [
          {
            relationshipId: relIds["sasha-maya"],
            fromCharName: "Sasha Chen",
            toCharName: "Maya Alvarez",
            trustDelta: -60,
            previousStatus: "ALLIES",
            newStatus: "FEUDING",
            summary:
              "Sasha saw Maya's camera watermark on the leaked auditorium photo and vowed to sink her scholarship.",
            carriedIntoEpisode: 3,
          },
          {
            relationshipId: relIds["sasha-jonah"],
            fromCharName: "Jonah Patel",
            toCharName: "Sasha Chen",
            trustDelta: -30,
            previousStatus: "COMPLICATED",
            newStatus: "EXES",
            summary:
              "Jonah ended things backstage after Sasha blamed his 'Lakehurst crowd' for ruining her life.",
            carriedIntoEpisode: 3,
          },
          {
            relationshipId: relIds["devon-tessa"],
            fromCharName: "Devon Brooks",
            toCharName: "Tessa Kowalski",
            trustDelta: -40,
            previousStatus: "FAMILY",
            newStatus: "FEUDING",
            summary:
              "Devon realized Tessa hijacked Maya's stolen drive to ignite a school-wide scandal.",
            carriedIntoEpisode: 3,
          },
        ],
      },
      scenes: {
        create: [
          {
            sceneOrder: 1,
            beatType: "COLD_OPEN",
            locationKey: "HALLWAY",
            locationTag: "SECOND FLOOR LOCKERS · 8:26 AM",
            timeOfDay: "MORNING",
            cameraMotion: "HANDHELD_PUSH",
            mood: "LOCKER_SHADOW",
            stageDirection:
              "Locker metal slams shut. Tessa pins Maya's shoulder beside the fire alarm pull.",
            durationSeconds: 4.5,
            featuredCharIdsJson: JSON.stringify([charIds.tessa, charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.tessa,
                  speakerLabel: "Tessa Kowalski",
                  text: "Kill the documentary by lunch or I forward your little sob-story essay to the whole grade.",
                  emotion: "ANGRY",
                  deliveryCue: "whispering inches from Maya's ear",
                },
              ],
            },
          },
          {
            sceneOrder: 2,
            beatType: "A_PLOT",
            locationKey: "STAIRWELL",
            locationTag: "EAST STAIRWELL LANDING · 10:42 AM",
            timeOfDay: "MORNING",
            cameraMotion: "ZOOM_IN",
            mood: "COLD_EXPOSURE",
            stageDirection:
              "Maya ducks into the concrete stairwell to breathe—and freezes as Sasha shakes two orange capsules into her palm.",
            durationSeconds: 9.5,
            featuredCharIdsJson: JSON.stringify([charIds.sasha, charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "Don't look at me like that. My parents refinanced the house for McGill—you think coffee gets a 98?",
                  emotion: "DEFENSIVE",
                  deliveryCue: "shoving the unmarked bottle into her blazer",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "Sasha, your hands are shaking. My lens cap wasn't even off—wait, why is my standby LED blinking?",
                  emotion: "SHOCKED",
                  deliveryCue: "glancing down in horror at her chest-strapped camera",
                },
              ],
            },
          },
          {
            sceneOrder: 3,
            beatType: "B_PLOT",
            locationKey: "BAND_ROOM",
            locationTag: "BASEMENT BAND ROOM · 12:35 PM",
            timeOfDay: "MIDDAY",
            cameraMotion: "PAN_RIGHT",
            mood: "WARM_AWKWARD",
            stageDirection:
              "Snare drum cracks cleanly. Devon spins a drumstick while Jonah grins over his battered Jazzmaster.",
            durationSeconds: 8.5,
            featuredCharIdsJson: JSON.stringify([charIds.jonah, charIds.devon]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.jonah,
                  speakerLabel: "Jonah Patel",
                  text: "Wait—you played drumline at Lakehurst? Screw the donor gala, we're keeping the Friday soundcheck.",
                  emotion: "SMUG",
                  deliveryCue: "turning the amp knob to seven",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "Careful, man. Your girlfriend already looks like she wants to deport half my homeroom.",
                  emotion: "AWKWARD",
                  deliveryCue: "nodding toward the glass window",
                },
              ],
            },
          },
          {
            sceneOrder: 4,
            beatType: "A_PLOT",
            locationKey: "MEDIA_LAB",
            locationTag: "MEDIA IMMERSION LAB · 1:50 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "PAN_LEFT",
            mood: "FLUORESCENT_TENSE",
            stageDirection:
              "Maya frantically clears her SD card—until she notices the auto-sync cloud queue already pushed to the shared AV booth.",
            durationSeconds: 9.0,
            featuredCharIdsJson: JSON.stringify([charIds.maya, charIds.devon]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "Jonah's AV login auto-synced my camera card to the auditorium server. And Tessa has my password from the USB.",
                  emotion: "TENSE",
                  deliveryCue: "typing furiously as the progress bar hits 100%",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "Tessa wouldn't burn Sasha just to scare you—would she?",
                  emotion: "SHOCKED",
                  deliveryCue: "suddenly realizing how far Tessa goes",
                },
              ],
            },
          },
          {
            sceneOrder: 5,
            beatType: "B_PLOT",
            locationKey: "HALLWAY",
            locationTag: "AUDITORIUM BACKSTAGE · 3:05 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "HANDHELD_PUSH",
            mood: "LOCKER_SHADOW",
            stageDirection:
              "Sasha intercepts Jonah carrying his amp backstage, eyes bloodshot from three sleepless nights.",
            durationSeconds: 9.0,
            featuredCharIdsJson: JSON.stringify([charIds.sasha, charIds.jonah]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "You put a Lakehurst transfer on stage after I begged you for one clean afternoon?",
                  emotion: "ANGRY",
                  deliveryCue: "voice razor-sharp in the wings",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.jonah,
                  speakerLabel: "Jonah Patel",
                  text: "Listen to yourself! You don't want a boyfriend, Sasha—you want an accessory who never talks back.",
                  emotion: "ANGRY",
                  deliveryCue: "dropping the guitar cable at her feet",
                },
              ],
            },
          },
          {
            sceneOrder: 6,
            beatType: "CONVERGENCE",
            locationKey: "BAND_ROOM",
            locationTag: "AUDITORIUM STAGE · 3:12 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "ZOOM_OUT",
            mood: "COLD_EXPOSURE",
            stageDirection:
              "Forty students fill the front rows for soundcheck. The overhead projector flickers violently behind Jonah's band.",
            durationSeconds: 9.5,
            featuredCharIdsJson: JSON.stringify([charIds.devon, charIds.sasha]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "Jonah, kill the breaker—Tessa's up in the lighting booth!",
                  emotion: "SHOCKED",
                  deliveryCue: "dropping his drumsticks, pointing up",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "No—turn it off! Turn the screen off right now!",
                  emotion: "VULNERABLE",
                  deliveryCue: "freezing as the whole gym raises their phones",
                },
              ],
            },
          },
          {
            sceneOrder: 7,
            beatType: "CLIFFHANGER",
            locationKey: "GROUP_CHAT",
            locationTag: "AUDITORIUM SCREEN · 3:13 PM",
            timeOfDay: "NIGHT",
            cameraMotion: "ZOOM_IN",
            mood: "CLIFFHANGER_RED",
            stageDirection:
              "Twenty feet tall behind the band: the stairwell freeze-frame of Sasha's orange capsules—stamped in the corner: CAM_MAYA_ALVAREZ.",
            durationSeconds: 10.0,
            featuredCharIdsJson: JSON.stringify([charIds.maya, charIds.sasha]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: null,
                  speakerLabel: "PROJECTOR FEED · CAM_MAYA_ALVAREZ",
                  text: "HONOR ROLL VP OR PHARMACY? — UPLOADED VIA MEDIA_LAB_04",
                  emotion: "SHOCKED",
                  deliveryCue: "camera shutters erupting across the bleachers",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "You swore your lens cap was on, Maya. I'm going to bury you.",
                  emotion: "ANGRY",
                  deliveryCue: "dead whisper as Maya stands frozen in the aisle",
                },
              ],
            },
          },
        ],
      },
    },
  });

  // ==================== EPISODE 3: "All That Remains" ====================
  await prisma.episode.create({
    data: {
      seriesId: series.id,
      episodeNumber: 3,
      title: "All That Remains",
      logline:
        "Facing expulsion over the rigged leak, Maya prepares to lose her scholarship—forcing Devon to risk his transfer papers while Jonah finds Sasha spiraling in the rain.",
      aPlotTitle: "The Suspension Hearing",
      aPlotSummary:
        "With Maya's metadata on the auditorium screen, administration moves to strip her scholarship nomination. Devon confronts Tessa over the setup and must choose between his forged Lakehurst permit or walking into the Principal's office.",
      aPlotTheme: "Loyalty & Betrayal",
      bPlotTitle: "After the Rain on Danforth",
      bPlotSummary:
        "Hours after breaking up with Sasha, Jonah spots her hyperventilating alone at the TTC bus stop—peeling back her ruthless facade to see how badly she's breaking.",
      coldOpenHook:
        "Inside the Guidance Office glass walls, Maya stares at a 5-day suspension notice while her mom's hospital shift call buzzes unanswered.",
      cliffhanger:
        "Devon steps through the Principal's doorway holding his own forged Lakehurst folder—right as Maya's phone buzzes from an unknown number: 'That wasn't Tessa's only copy.'",
      nextEpisodeTease:
        "With Devon under investigation and an anonymous second leaker still inside East End, nobody's file is safe in Episode 4.",
      durationSeconds: 60,
      status: "READY",
      consequences: {
        create: [
          {
            relationshipId: relIds["maya-devon"],
            fromCharName: "Devon Brooks",
            toCharName: "Maya Alvarez",
            trustDelta: 45,
            previousStatus: "COMPLICATED",
            newStatus: "ALLIES",
            summary:
              "Devon walked into the Principal's office with his own forged papers to clear Maya's name.",
            carriedIntoEpisode: 4,
          },
          {
            relationshipId: relIds["devon-tessa"],
            fromCharName: "Tessa Kowalski",
            toCharName: "Devon Brooks",
            trustDelta: -50,
            previousStatus: "FEUDING",
            newStatus: "BLACKMAIL",
            summary:
              "Devon burned his bridge with Tessa, who now threatens to expose what really happened at Lakehurst.",
            carriedIntoEpisode: 4,
          },
          {
            relationshipId: relIds["sasha-jonah"],
            fromCharName: "Sasha Chen",
            toCharName: "Jonah Patel",
            trustDelta: 25,
            previousStatus: "EXES",
            newStatus: "COMPLICATED",
            summary:
              "Jonah stayed with Sasha through her panic attack in the rain, opening a fragile door to honesty.",
            carriedIntoEpisode: 4,
          },
        ],
      },
      scenes: {
        create: [
          {
            sceneOrder: 1,
            beatType: "COLD_OPEN",
            locationKey: "COUNSELOR_OFFICE",
            locationTag: "GUIDANCE OFFICE · 9:05 AM",
            timeOfDay: "MORNING",
            cameraMotion: "STATIC_TENSION",
            mood: "COLD_EXPOSURE",
            stageDirection:
              "A pink disciplinary slip rests on oak veneer. Maya's phone vibrates face-up: MOM (ICU WARD).",
            durationSeconds: 4.5,
            featuredCharIdsJson: JSON.stringify([charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "If you suspend me today, Humber pulls my media grant. Please—check the booth keycard log.",
                  emotion: "VULNERABLE",
                  deliveryCue: "barely holding back tears behind her glasses",
                },
              ],
            },
          },
          {
            sceneOrder: 2,
            beatType: "A_PLOT",
            locationKey: "BLEACHERS",
            locationTag: "WEST TRACK BLEACHERS · 11:18 AM",
            timeOfDay: "MIDDAY",
            cameraMotion: "HANDHELD_PUSH",
            mood: "FLUORESCENT_TENSE",
            stageDirection:
              "Cold wind whips across empty aluminum benches. Devon blocks Tessa's path off the track.",
            durationSeconds: 9.5,
            featuredCharIdsJson: JSON.stringify([charIds.devon, charIds.tessa]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "You took Maya's drive and threw Sasha to the wolves to protect me? I never asked you for that!",
                  emotion: "ANGRY",
                  deliveryCue: "stepping two rows up the bleachers",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.tessa,
                  speakerLabel: "Tessa Kowalski",
                  text: "Wake up, Devon. East End kids always walk away clean while Lakehurst kids take the wrap.",
                  emotion: "DEFENSIVE",
                  deliveryCue: "zipping her track jacket tight",
                },
              ],
            },
          },
          {
            sceneOrder: 3,
            beatType: "B_PLOT",
            locationKey: "BUS_STOP",
            locationTag: "TTC BUS STOP · 3:48 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "PAN_LEFT",
            mood: "COLD_EXPOSURE",
            stageDirection:
              "Slanted Toronto rain batters the transit shelter glass. Jonah spots Sasha sitting alone, blazer soaked, clutching her knees.",
            durationSeconds: 9.0,
            featuredCharIdsJson: JSON.stringify([charIds.jonah, charIds.sasha]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.jonah,
                  speakerLabel: "Jonah Patel",
                  text: "Hey. You missed two 504 streetcars already. Take my hoodie before you freeze.",
                  emotion: "VULNERABLE",
                  deliveryCue: "softening his voice over the rain",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "My dad gets home at six, Jonah. Everyone in the parent chat already saw the photo. I can't breathe.",
                  emotion: "VULNERABLE",
                  deliveryCue: "mask finally shattered",
                },
              ],
            },
          },
          {
            sceneOrder: 4,
            beatType: "A_PLOT",
            locationKey: "LOCKER_ROOM",
            locationTag: "VARSITY LOCKER ROOM · 4:02 PM",
            timeOfDay: "AFTERNOON",
            cameraMotion: "ZOOM_IN",
            mood: "LOCKER_SHADOW",
            stageDirection:
              "Devon pulls a crumpled, forged clearance sheet from the lining of his duffel bag. Tessa watches from the bench.",
            durationSeconds: 9.0,
            featuredCharIdsJson: JSON.stringify([charIds.tessa, charIds.devon]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.tessa,
                  speakerLabel: "Tessa Kowalski",
                  text: "You walk into Simpson's office and you're back across town tomorrow. Don't throw yourself away for her.",
                  emotion: "TENSE",
                  deliveryCue: "warning him one last time",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "Maya blurred my name out, Tessa. You're the one who didn't care who got hit.",
                  emotion: "DEFENSIVE",
                  deliveryCue: "folding the forged sheet into his palm",
                },
              ],
            },
          },
          {
            sceneOrder: 5,
            beatType: "B_PLOT",
            locationKey: "BUS_STOP",
            locationTag: "TTC BUS STOP · 4:10 PM",
            timeOfDay: "GOLDEN_HOUR",
            cameraMotion: "STATIC_TENSION",
            mood: "WARM_AWKWARD",
            stageDirection:
              "Headlights sweep across wet pavement. Jonah sits beside Sasha under the shelter awning—not back together, just human.",
            durationSeconds: 8.5,
            featuredCharIdsJson: JSON.stringify([charIds.sasha, charIds.jonah]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.sasha,
                  speakerLabel: "Sasha Chen",
                  text: "I wasn't ashamed of your uncle's shop, Jonah. I was terrified you'd see I'm barely holding it together.",
                  emotion: "VULNERABLE",
                  deliveryCue: "staring down at her shaking hands",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.jonah,
                  speakerLabel: "Jonah Patel",
                  text: "We're not okay yet, Sasha. But you're not walking through your front door alone tonight.",
                  emotion: "TENSE",
                  deliveryCue: "steady, grounded boundary",
                },
              ],
            },
          },
          {
            sceneOrder: 6,
            beatType: "CONVERGENCE",
            locationKey: "COUNSELOR_OFFICE",
            locationTag: "PRINCIPAL'S DOORWAY · 4:19 PM",
            timeOfDay: "GOLDEN_HOUR",
            cameraMotion: "HANDHELD_PUSH",
            mood: "FLUORESCENT_TENSE",
            stageDirection:
              "Maya rises to sign the suspension form—when the oak door swings wide. Devon sets his varsity file straight on the desk.",
            durationSeconds: 9.5,
            featuredCharIdsJson: JSON.stringify([charIds.devon, charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: charIds.devon,
                  speakerLabel: "Devon Brooks",
                  text: "Maya didn't leak anything. The drive was stolen over my transfer file—and here's the original.",
                  emotion: "TENSE",
                  deliveryCue: "meeting Maya's stunned eyes",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "Devon... what did you just do?",
                  emotion: "SHOCKED",
                  deliveryCue: "breath catching as the pen drops",
                },
              ],
            },
          },
          {
            sceneOrder: 7,
            beatType: "CLIFFHANGER",
            locationKey: "GROUP_CHAT",
            locationTag: "UNKNOWN NUMBER · 4:21 PM",
            timeOfDay: "NIGHT",
            cameraMotion: "ZOOM_IN",
            mood: "CLIFFHANGER_RED",
            stageDirection:
              "Before Maya can answer, her cracked screen lights up in the dim hallway with a video attachment from an encrypted handle.",
            durationSeconds: 10.0,
            featuredCharIdsJson: JSON.stringify([charIds.maya]),
            lines: {
              create: [
                {
                  lineOrder: 1,
                  characterId: null,
                  speakerLabel: "UNKNOWN NUMBER · ENCRYPTED",
                  text: "Cute speech from Devon. Too bad Tessa wasn't the one who posted to #Degrassi-Leaks.",
                  emotion: "SHOCKED",
                  deliveryCue: "chilling double-vibrate chime",
                },
                {
                  lineOrder: 2,
                  characterId: charIds.maya,
                  speakerLabel: "Maya Alvarez",
                  text: "Wait... if Tessa didn't run the account... who was in the lab with my password?",
                  emotion: "WHISPER",
                  deliveryCue: "smash cut to black",
                },
              ],
            },
          },
        ],
      },
    },
  });

  return series.id;
}
