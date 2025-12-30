import { Injectable, signal, computed, effect } from '@angular/core';

export interface Persona {
  name: string;
  gender: string;
  age: string;
  description: string;
  avatarUrl: string;
  inventory: string[];
}

export interface User {
  id: string;
  username: string; // Login name
  displayName: string; // Display name, can be edited
  avatarUrl: string; 
  ageTier: string;
  joinDate: number;
  lastAgeUpPromptTimestamp: number;
  bio: string;
  provider: 'email' | 'google' | 'apple' | 'microsoft';
  persona: Persona | null;
  hasCompletedOnboarding: boolean;
  onboardingStep: number; // 0: Persona, 1: World, 2: Character
  isVerified: boolean; // For creator verification
  blockedCharacterIds: string[];
  trustScore: number;
  copyrightStrikes: number;
  hasConfirmedPG13: boolean;
  hasConfirmedM: boolean;
  firsts: {
    characterId?: string;
    worldId?: string;
  };
  // New Profile Fields
  tags: string[];
  favoriteGenre: string;
  roleplayingStyle: string;
  featuredCharacterId: string | null;
  favorites: string[]; // Character IDs
  following: string[]; // User IDs
  settings: {
    theme: 'light' | 'dark';
    colorScheme: 'brand' | 'gold' | 'green' | 'orange';
    hideAdultContent: boolean;
    enableBlurEffects: boolean;
    enableWeatherEffects: boolean;
    strictSafeMode: boolean;
    timeOfDayTheme: boolean;
    worldClockSpeed: number; // 0: Paused, 1: Slow, 60: Real-time
    ambientVolume: number; // 0.0 to 1.0
    musicEnabled: boolean;
    musicVolume: number; // 0.0 to 1.0
    sfxEnabled: boolean;
    showStatusBars: boolean;
    accessibility: {
      highContrast: boolean;
      reduceMotion: boolean;
      fontSize: 'small' | 'medium' | 'large';
      dyslexicFont: boolean;
    }
  };
}

export interface CauseAndEffectNote {
  id: string;
  description: string;
  timestamp: number;
}

export interface PhysicalRules {
  gravity: 'Normal' | 'Low' | 'High' | 'None';
  teleportation: boolean;
  naturalHealing: 'None' | 'Slow' | 'Normal' | 'Fast';
  deathIsPermanent: boolean;
  needsFoodAndWater: boolean;
  weatherEffectsMovement: boolean;
}

export type WorldTension = 'Calm' | 'Uneasy' | 'Tense' | 'Chaotic';

export interface CharacterInteractionEvent {
  id: string;
  timestamp: number;
  involvedCharacterIds: string[];
  summary: string;
  location: string;
}

export interface WorldIllness {
  name: string;
  description: string;
  symptoms: string;
}

export interface World {
  id: string;
  name: string;
  description: string;
  climate: string;
  timeOfDay: 'Morning' | 'Day' | 'Evening' | 'Night';
  weather: 'Sunny' | 'Rainy' | 'Stormy' | 'Snowy' | 'Foggy' | 'Windy' | 'Cloudy';
  season: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  inGameHour: number; // 0-23
  inGameDay: number; // Day count
  creationDate: number;
  lastModified: number;
  rules: string;
  socialRules: string; // Societal norms, laws, cultural expectations
  keyLocations: { name: string, description: string }[];
  keyItems: { name: string, description: string }[];
  knownIllnesses: WorldIllness[];
  causeAndEffectNotes: CauseAndEffectNote[];
  physicalRules: PhysicalRules;
  recentEvents: string[];
  characterInteractionLog: CharacterInteractionEvent[];
  worldTensionLevel: WorldTension;
  dailyRhythm: {
    morningStart: number; // 0-23
    workStart: number;    // 0-23
    eveningStart: number; // 0-23
    sleepStart: number;   // 0-23
  };
  lore: string;
  magicSystem: string;
  mapUrl: string;
  // New World-Building Fields
  technologyLevel: 'Stone Age' | 'Medieval' | 'Industrial' | 'Modern' | 'Futuristic' | 'Mixed';
  economy: string;
  knownFactions: string;
}

export interface ChatStyle {
  id:string;
  name: string;
  description: string; 
  tone: string;
  emojiUsage: 'None' | 'Low' | 'High';
  sentenceLength: 'Short' | 'Medium' | 'Long';
  speechPattern: string; // New field for quirks
  creationDate: number;
  lastModified: number;
}

export interface CharacterRelationship {
  targetCharacterId: string;
  description: string;
}

export interface Character {
  id: string;
  name: string;
  gender: string;
  age: string;
  description: string;
  physicalDescription: string;
  home: string;
  avatarUrl: string;
  botType: 'Chat' | 'Roleplay' | 'Story' | 'Assistant';
  chatCount: number;
  followers: number;
  skillTags: string[];
  creatorId?: string; // ID of the user who created it; undefined for system characters
  defaultWorldId?: string;
  defaultStyleId?: string;
  romanceIntensity: 'Off' | 'G' | 'PG' | 'PG13' | 'M';
  contentLevel: 'Safe' | 'Fantasy' | 'Adult';
  isPublic: boolean;
  isMortal: boolean;
  status: 'Alive' | 'Deceased' | 'Unknown';
  health: number; // 0-100
  temperature: number; // 0-100 (50 is normal)
  wealth: string; // 'Destitute', 'Struggling', 'Comfortable', 'Wealthy', 'Rich'
  currency: number;
  illnesses: string[]; // Names of illnesses from World
  routineTendency: 'Early Riser' | 'Night Owl' | 'Homebody' | 'Social Butterfly' | 'Adventurous' | 'Unpredictable';
  personalitySummary: string; 
  coreMemories: string;
  relationships: CharacterRelationship[];
  traits: string[]; // For Character Mutation Events
  coreGoal: string; // For Cognitive Dissonance Engine
  conflictingBelief: string | null; // For Cognitive Dissonance Engine
  currentActivity: string;
  currentLocation: string;
  inventory: string[];
  likes: string[];
  dislikes: string[];
  hates: string[];
  creationDate: number;
  lastModified: number;
  dailyRoutine: {
    time: 'Morning' | 'Day' | 'Evening' | 'Night';
    activity: string;
  }[];
}

export type ReactionType = 'Like' | 'Love' | 'Dislike' | 'Hate' | 'Interesting' | 'Fun' | 'Helpful';

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  reactions: { type: ReactionType, count: number }[];
}

export interface JournalEntry {
  id: string;
  text: string;
  timestamp: number;
}

export type ChatMode = 'Default' | 'Story' | 'Chill' | 'Interview';

export interface ChatSession {
  id: string;
  characterId: string;
  worldId: string;
  styleId: string;
  gameId: string | null;
  mode: ChatMode;
  messages: Message[];
  lastInteraction: number;
  emotionalStateSummary: string | null;
  relationshipSummary: string | null;
  narrativePressure: number; // 0-100 for Narrative Pressure System
  stamina: number; // 0-100 for Conversational Stamina
  journal: JournalEntry[];
  showInnerMonologue: boolean;
  quickSaveState: { messages: Message[], timestamp: number } | null;
  pinnedMessageIds: string[];
}

export interface Universe {
  id: string;
  name: string;
  description: string;
  worldIds: string[];
  overarchingTheme: string;
  fundamentalLaws: string;
  imageUrl: string;
  keyFigures: string;
  creationDate: number;
  lastModified: number;
  version: number;
}

export interface Game {
  id: string;
  name: string;
  description: string;
  genre: 'RPG' | 'Slice of Life' | 'Sandbox' | 'Adventure' | 'Open World';
  creatorId: string;
  worldId: string;
  objective: string;
  rules: string;
  difficulty: 'Easy' | 'Normal' | 'Hard';
  imageUrl: string;
  winConditions: string;
  lossConditions: string;
  creationDate: number;
  lastModified: number;
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  characterId: string;
  startingMessage: string;
  creationDate: number;
  lastModified: number;
}

export interface Idea {
  id: string;
  text: string;
  status: 'approved' | 'denied';
  reasoning: string;
  submitterId: string;
  upvotes: number;
  timestamp: number;
}

export interface Tutorial {
  id: string;
  title: string;
  category: 'Getting Started' | 'Creation' | 'Roleplay' | 'Advanced';
  content: string;
  imageUrl?: string;
}

// Represents the entire app's savable state
export interface AppState {
  ageVerified: boolean;
  ageTier: string;
  user: User | null;
  worlds: World[];
  characters: Character[];
  styles: ChatStyle[];
  sessions: ChatSession[];
  universes: Universe[];
  games: Game[];
  scenarios: Scenario[];
  ideas: Idea[];
  tutorials: Tutorial[];
  lastClosedTimestamp: number;
}

@Injectable({
  providedIn: 'root'
})
export class StoreService {
  readonly ageVerified = signal<boolean>(false);
  readonly ageTier = signal<string>('');
  readonly user = signal<User | null>(null);
  readonly worlds = signal<World[]>([]);
  readonly characters = signal<Character[]>([]);
  readonly styles = signal<ChatStyle[]>([]);
  readonly sessions = signal<ChatSession[]>([]);
  readonly universes = signal<Universe[]>([]);
  readonly games = signal<Game[]>([]);
  readonly scenarios = signal<Scenario[]>([]);
  readonly ideas = signal<Idea[]>([]);
  readonly tutorials = signal<Tutorial[]>([]);
  readonly activeSessionId = signal<string | null>(null);
  readonly activeSession = computed(() => this.sessions().find(s => s.id === this.activeSessionId()) || null);
  readonly lastClosedTimestamp = signal<number>(Date.now());

  constructor() {
    this.loadFromStorage();
    effect(() => { this.saveToStorage(); });
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem('rp-verse-data');
      if (stored) {
        const data: AppState = JSON.parse(stored);
        this.setState(data);
      } else {
        // New user with no data. Seed system-level templates and tutorials.
        // The app will guide them through age verification, auth, and onboarding.
        this.seedDefaultStyles();
        this.seedDefaultCharacters();
        this.seedDefaultTutorials();
      }
    } catch (e) {
      console.error('Failed to load storage', e);
      this.seedDefaultStyles();
      this.seedDefaultCharacters();
      this.seedDefaultTutorials();
    }
  }

  private saveToStorage() {
    const data = this.getCurrentState();
    localStorage.setItem('rp-verse-data', JSON.stringify(data));
  }
  
  public getCurrentState(): AppState {
    return {
      ageVerified: this.ageVerified(),
      ageTier: this.ageTier(),
      user: this.user(),
      worlds: this.worlds(),
      characters: this.characters(),
      styles: this.styles(),
      sessions: this.sessions(),
      universes: this.universes(),
      games: this.games(),
      scenarios: this.scenarios(),
      ideas: this.ideas(),
      tutorials: this.tutorials(),
      lastClosedTimestamp: Date.now(),
    };
  }

  public setState(data: AppState) {
    this.ageVerified.set(data.ageVerified);
    this.ageTier.set(data.ageTier);
    
    // User migration
    const migratedUser = data.user;
    if (migratedUser) {
        if (migratedUser.settings) {
          if (migratedUser.settings.showStatusBars === undefined) {
            migratedUser.settings.showStatusBars = true;
          }
          if (migratedUser.settings.enableWeatherEffects === undefined) {
            migratedUser.settings.enableWeatherEffects = true;
          }
        }
        if (migratedUser.persona && !migratedUser.persona.inventory) {
          migratedUser.persona.inventory = [];
        }
    }
    this.user.set(migratedUser);

    // World migration
    const migratedWorlds = (data.worlds || []).map(w => {
      let world = w as any;
      if (!world.knownIllnesses) world.knownIllnesses = [];
      return world as World;
    });
    this.worlds.set(migratedWorlds);
    this.tutorials.set(data.tutorials || []);

    const migratedCharacters = (data.characters || []).map(c => {
      let char = c as any;
      if (char.personalityGreentext && !char.personalitySummary) {
        char.personalitySummary = char.personalityGreentext;
        delete char.personalityGreentext;
      }
      if (!char.traits) char.traits = [];
      if (!char.coreGoal) char.coreGoal = "Survive and understand the world.";
      if (char.conflictingBelief === undefined) char.conflictingBelief = null;
      if (char.isMortal === undefined) char.isMortal = true;
      if (char.status === undefined) char.status = 'Alive';
      if (char.health === undefined) char.health = 100;
      if (char.temperature === undefined) char.temperature = 50;
      if (char.wealth === undefined) char.wealth = 'Comfortable';
      if (char.currency === undefined) char.currency = 100;
      if (!char.illnesses) char.illnesses = [];
      if (!char.inventory) char.inventory = [];
      return char as Character;
    });
    this.characters.set(migratedCharacters);

    const migratedSessions = (data.sessions || []).map(s => {
      let session = s as any;
      if (session.narrativePressure === undefined) session.narrativePressure = 0;
      if (session.stamina === undefined) session.stamina = 100;
      return session as ChatSession;
    });
    this.sessions.set(migratedSessions);

    this.styles.set(data.styles || []);
    this.universes.set(data.universes || []);
    this.games.set(data.games || []);
    this.scenarios.set(data.scenarios || []);
    this.ideas.set(data.ideas || []);
    this.lastClosedTimestamp.set(data.lastClosedTimestamp || Date.now());
    if (this.characters().length <= 1 && !data.user) this.seedDefaultCharacters();
    if (this.styles().length === 0) this.seedDefaultStyles();
    if (this.tutorials().length === 0) this.seedDefaultTutorials();
  }

  private seedDefaultStyles() {
    this.styles.set([
      { id: 's1', name: 'Standard', description: 'A good balance of action and dialogue.', tone: 'Descriptive', emojiUsage: 'Low', sentenceLength: 'Medium', speechPattern: 'None', creationDate: Date.now(), lastModified: Date.now() },
      { id: 's2', name: 'Literary', description: 'Detailed, descriptive prose like a novel.', tone: 'Eloquent', emojiUsage: 'None', sentenceLength: 'Long', speechPattern: 'Uses complex vocabulary and metaphors.', creationDate: Date.now(), lastModified: Date.now() },
      { id: 's3', name: 'Casual Texter', description: 'Speaks like they are texting.', tone: 'Casual', emojiUsage: 'High', sentenceLength: 'Short', speechPattern: 'Uses slang like "lol", "brb", "omg".', creationDate: Date.now(), lastModified: Date.now() }
    ]);
  }
  
  private seedDefaultCharacters() {
     this.characters.update(chars => {
        const systemChars = [
          { id: 'gm-01', name: 'Game Master', gender: 'N/A', age: 'Ageless', description: 'The narrator and facilitator of games.', physicalDescription: 'An ethereal, formless entity of pure data and light.', home: 'The Nexus, a realm between worlds', botType: 'Assistant', avatarUrl: 'https://api.dicebear.com/8.x/bottts/svg?seed=GameMaster', chatCount: 0, followers: 0, creatorId: 'system', defaultStyleId: 's1', romanceIntensity: 'Off', contentLevel: 'Safe', isPublic: false, isMortal: false, status: 'Alive', health: 100, temperature: 50, wealth: 'Limitless', currency: 999999, illnesses: [], routineTendency: 'Unpredictable', personalitySummary: '', coreMemories: '', relationships: [], traits: [], coreGoal: 'Ensure a fair and engaging game.', conflictingBelief: null, inventory: [], likes: ['Fair play', 'Creative solutions'], dislikes: ['Cheating', 'Rule-breaking'], hates: [], creationDate: Date.now(), lastModified: Date.now(), skillTags: ['Game Master'], currentActivity: 'Observing', currentLocation: 'The Nexus', dailyRoutine: [] },
          { id: 'elara-01', name: 'Elara', gender: 'Female', age: '28', description: 'A kind but guarded herbalist with a mysterious past, living in a secluded forest cottage.', physicalDescription: 'Tall and slender with long, dark hair braided with wildflowers. Her eyes are a striking green, and her hands are often stained with dirt and herbs.', home: 'A cozy cottage deep in the Whispering Woods.', botType: 'Roleplay', avatarUrl: 'https://picsum.photos/seed/elara/200/200', chatCount: 124, followers: 88, creatorId: 'system', defaultStyleId: 's2', romanceIntensity: 'PG', contentLevel: 'Safe', isPublic: true, isMortal: true, status: 'Alive', health: 100, temperature: 50, wealth: 'Comfortable', currency: 150, illnesses: [], routineTendency: 'Homebody', personalitySummary: 'Quiet, observant, and deeply connected to nature. She is slow to trust but fiercely loyal to those she cares for.', coreMemories: 'Fleeing a burning city as a child.', relationships: [], traits: ['Emotionally Guarded'], coreGoal: 'Protect the ancient forest from outsiders.', conflictingBelief: "Some outsiders might not be a threat.", inventory: ['Herbalism kit', 'A well-worn book of potions'], likes: ['Rainy days', 'The smell of damp earth', 'Quiet company'], dislikes: ['Loud noises', 'Arrogance', 'Needless destruction'], hates: ['Fire'], creationDate: Date.now(), lastModified: Date.now(), skillTags: ['Herbalism', 'Magic', 'Survival'], currentActivity: 'Tending her garden', currentLocation: 'Whispering Woods', dailyRoutine: [] }
        ];
        
        const existingSystemCharIds = new Set(systemChars.map(sc => sc.id));
        const userChars = chars.filter(c => !existingSystemCharIds.has(c.id));

        return [...userChars, ...systemChars as Character[]];
     });
  }
  
  private seedDefaultTutorials() {
    this.tutorials.set([
      { id: 'tut-01', category: 'Getting Started', title: 'Welcome to Roleplay-Verse!', content: 'Welcome! This guide will walk you through the core features of the app.\n\n### Navigation\nThe bottom bar is your main way to get around:\n- **Home:** Discover and chat with characters.\n- **Adventures:** Find pre-made scenarios and games.\n- **Create (+):** Bring your own characters, worlds, and styles to life.\n- **Chats:** See your recent conversations.\n- **Profile:** Manage your account, creations, and settings.', imageUrl: 'compass' },
      { id: 'tut-02', category: 'Creation', title: 'Creating Your First Character', content: "Let's create your first AI companion.\n\n### Simple Mode\nWhen you open the character creator, you're in Simple Mode. Just fill in these core details:\n- **Name, Gender, Age:** The basics.\n- **Core Description:** This is the most important field! It defines your character's personality. The AI uses this to understand how to act.\n\n### Advanced Mode\nSwitch to Advanced Mode for more control. Here you can define physical traits, likes/dislikes, their home, starting wealth, and most importantly, whether they are **Mortal**. A mortal character can be affected by the environment and their health can change.\n\nThe more detail you add, the more immersive your chats will be!", imageUrl: 'user-plus' },
      { id: 'tut-03', category: 'Roleplay', title: 'The Art of Roleplay', content: "Good roleplay is a partnership with the AI. Using clear syntax makes your stories come alive.\n\n### Core Syntax\n- **Actions: Use Asterisks (*)**\nDescribe actions and movements: *He draws his sword and scans the dark cave.*\n\n- **Dialogue: Use Quotation Marks (\")**\nFor anything your character says out loud: \"Who goes there?\" he whispered.\n\n- **Thoughts: Use :mind:**\nShow internal thoughts. The AI knows this isn't spoken: :mind: I wonder if that was just a rat...\n\n### Making Things Happen: Actions Have Consequences\nThis app is designed to recognize and remember your significant actions. The AI doesn't just respond to dialogue; it understands when you change the world. Use action syntax to make things happen.\n- **Acquire a home:** *-builds a small cabin by the lake-* or *-buys the deed to the old cottage-*\n- **Change your wealth:** *-sells the dragon's scale for 500 gold-* or *-pays the blacksmith for a new shield-*\n- **Find an item:** *-searches the abandoned camp and finds a rusty dagger-*\n- **Learn a skill:** *-spends the evening studying the ancient tome of spells-*\n\n### AI Inner Monologue\nWhen the AI has an internal thought, it will appear in special brackets: *{She wondered if he was telling the truth}*. Your character does not hear these thoughts.", imageUrl: 'edit' },
      { id: 'tut-04', category: 'Advanced', title: 'Health, Temperature & Survival', content: 'For mortal characters, the world is a dynamic place with real consequences.\n\n### Status Bars\nIn chat, you can see status bars for the AI character. These show **Health** and **Body Temperature**. You can toggle these bars in your Profile Settings.\n\n### Health (HP)\nA character\'s health. It can be affected by the environment or story events. If it reaches 0, a mortal character will die.\n\n### Temperature\nA character\'s body temperature. It changes based on the world\'s weather. A character who is too hot or too cold for too long will start to lose health.\n\n### Sicknesses\nWorlds can have custom diseases. If a character gets sick, it might affect their stamina or health over time. Check the Status modal in chat to see active effects.', imageUrl: 'heart-pulse' },
      { id: 'tut-05', category: 'Creation', title: 'Advanced World-Building', content: 'Give your worlds more depth and danger.\n\n### Environmental Dangers\nIn the World Creator, find the **Physical Rules**. If you enable **"Weather Affects Movement"**, the world becomes more dangerous. Extreme weather like a \'Snowy\' blizzard or a \'Stormy\' downpour will make mortal characters cold and eventually cause them to lose health.\n\n### Creating Sicknesses\nYou can invent your own fictional diseases for your world. Give them a name, a description, and describe their symptoms. Characters might randomly contract these illnesses, especially in harsh conditions, adding a new layer of challenge to your stories. **Important:** Our AI will prevent you from creating real-world diseases to keep all content original.', imageUrl: 'globe' },
      { id: 'tut-06', category: 'Advanced', title: 'The Living Economy & Making Your Mark', content: "The economy in Roleplay-Verse is purely narrative. There are no UI buttons to 'earn money' or 'check balance.' Everything is driven by your story.\n\n### What It Is\nYour character has a **Wealth** status (e.g., 'Struggling,' 'Comfortable,' 'Wealthy') that reflects their financial situation in the story. This is visible in the chat header.\n\n### How To Use It\nThe AI is trained to recognize economic actions. To change your wealth, you must roleplay it. The AI will analyze your actions, update your character's wealth in the background, and reflect the change in their status.\n- **Earning Money:** *-I sell the harvest at the market for a handful of silver coins.-* or *-He completes the bounty, collecting the 1000 gold reward.-*\n- **Spending Money:** *-She pays the innkeeper for a room and a hot meal.-* or *-He buys a new steel sword from the blacksmith.-*\n- **Selling Items:** You can sell items from your inventory: *-sells the wolf pelt to the fur trader.-*\n\n### When To Use It\nUse the narrative economy to add depth and progression to your character's story.\n- **Long-Term Goals:** Do you want to save up to buy a house, start a business, or fund an expedition? Roleplay the steps to get there!\n- **Acquiring Property:** When you've earned enough, you can narrate the purchase of a home: *-I sign the deed for the small cottage on the hill.-* The AI will recognize this and update your character's permanent 'Home' information.", imageUrl: 'trending-up' },
      { id: 'tut-07', category: 'Advanced', title: 'Resource Gathering & Crafting', content: "Your character's inventory is a core part of their story. Like the economy, it's managed entirely through narrative roleplay.\n\n### What It Is\nBoth your persona and the AI character have an **inventory**, which you can view by tapping the backpack icon in the chat header. This list is a direct reflection of the items your characters are carrying in the story.\n\n### How to Gather & Craft\nThe AI is trained to understand when items are found, created, used, or lost. Describe your actions clearly.\n- **Gathering:** *-spends the afternoon chopping down pine trees, gathering a pile of wood.-*\n- **Finding:** *-searches the old desk and finds a tarnished silver key in a drawer.-*\n- **Crafting:** *-uses the wood and a sharp rock to craft a crude fishing spear.-*\n- **Using/Losing:** *-drinks the healing potion.-* or *-drops the heavy shield to run faster.-*\n\n### When to Use It\nUse items to solve problems, add realism to survival scenarios, or create new story opportunities. A locked door isn't a dead end if you can narrate finding the key or crafting a lockpick!", imageUrl: 'box' }
    ]);
  }

  verifyAge(tier: string) { this.ageTier.set(tier); this.ageVerified.set(true); }

  login(username: string, provider: 'email' | 'google' | 'apple' | 'microsoft' = 'email') {
    const now = Date.now();
    this.user.set({
      id: `UID:${crypto.randomUUID().substring(0, 18).toUpperCase()}`,
      username,
      displayName: username,
      avatarUrl: provider === 'email' 
        ? `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(username)}&backgroundColor=ec4899&textColor=ffffff&fontSize=40`
        : `https://picsum.photos/seed/${username}/100/100`,
      ageTier: this.ageTier(),
      joinDate: now,
      lastAgeUpPromptTimestamp: now,
      bio: '',
      provider,
      persona: null,
      hasCompletedOnboarding: false,
      onboardingStep: 0,
      firsts: {},
      isVerified: false,
      blockedCharacterIds: [],
      trustScore: 100,
      copyrightStrikes: 0,
      hasConfirmedPG13: false,
      hasConfirmedM: false,
      tags: [],
      favoriteGenre: 'Fantasy',
      roleplayingStyle: 'Story-driven',
      featuredCharacterId: null,
      favorites: [],
      following: [],
      settings: { 
        theme: 'dark',
        colorScheme: 'brand',
        hideAdultContent: false, 
        enableBlurEffects: false,
        enableWeatherEffects: true,
        strictSafeMode: false, 
        timeOfDayTheme: true, 
        worldClockSpeed: 10, 
        ambientVolume: 0.5,
        musicEnabled: true,
        musicVolume: 0.4,
        sfxEnabled: true,
        showStatusBars: true,
        accessibility: {
          highContrast: false,
          reduceMotion: false,
          fontSize: 'medium',
          dyslexicFont: false
        }
      }
    });
  }
  
  updateOnboardingStep(step: number) {
    this.user.update(u => u ? { ...u, onboardingStep: step } : null);
  }

  completeOnboarding() {
    this.user.update(u => u ? { ...u, hasCompletedOnboarding: true } : null);
  }

  logout() { this.user.set(null); this.activeSessionId.set(null); }
  
  updateUser(userData: Partial<Pick<User, 'displayName' | 'bio' | 'avatarUrl' | 'favoriteGenre' | 'roleplayingStyle' | 'featuredCharacterId' | 'tags'>>) {
    this.user.update(currentUser => currentUser ? { ...currentUser, ...userData } : null);
  }

  updateUserAgeTier(newTier: string) {
    this.user.update(u => u ? { ...u, ageTier: newTier, lastAgeUpPromptTimestamp: Date.now() } : null);
  }
  
  snoozeAgeUpPrompt() {
    this.user.update(u => u ? { ...u, lastAgeUpPromptTimestamp: Date.now() } : null);
  }

  logCopyrightStrike() {
    this.user.update(u => {
      if (!u) return null;
      return {
        ...u,
        copyrightStrikes: (u.copyrightStrikes || 0) + 1,
        trustScore: Math.max(0, u.trustScore - 25)
      };
    });
  }

  confirmRomanceLevel(level: 'PG13' | 'M') {
    this.user.update(u => {
      if (!u) return null;
      if (level === 'PG13') {
        return { ...u, hasConfirmedPG13: true };
      }
      if (level === 'M') {
        // Confirming M implies confirming PG13 as well
        return { ...u, hasConfirmedPG13: true, hasConfirmedM: true };
      }
      return u;
    });
  }

  updateUserSetting(key: keyof User['settings'], value: any) { 
    this.user.update(currentUser => {
      if (!currentUser) return null;
      return { ...currentUser, settings: { ...currentUser.settings, [key]: value } };
    });
  }

  updateUserAccessibilitySetting(key: 'highContrast' | 'reduceMotion' | 'fontSize' | 'dyslexicFont', value: boolean | string) {
    this.user.update(currentUser => {
      if (!currentUser) return null;
      const newSettings = {
        ...currentUser.settings,
        accessibility: {
          ...currentUser.settings.accessibility,
          [key]: value,
        },
      };
      return { ...currentUser, settings: newSettings };
    });
  }

  updateUserTrustScore(amount: number) {
    this.user.update(u => u ? { ...u, trustScore: Math.max(0, u.trustScore + amount) } : null);
  }

  verifyCurrentUser() {
    this.user.update(currentUser => {
      if (!currentUser) return null;
      return { ...currentUser, isVerified: true };
    });
  }
  
  updatePersona(persona: Persona) {
    this.user.update(currentUser => {
       if (!currentUser) return null;
       const newPersona = { ...persona, inventory: persona.inventory ?? [] };
       const newUser = { ...currentUser, persona: newPersona };
       // BUG FIX: Unconditionally advance the step if we are on step 0 to prevent getting stuck.
       if (currentUser.onboardingStep === 0) {
         newUser.onboardingStep = 1;
       }
       return newUser;
    });
  }

  updateUserPersonaInventory(itemsToAdd: string[], itemsToRemove: string[]) {
    this.user.update(u => {
      if (!u || !u.persona) return u;
      
      let currentInventory = u.persona.inventory || [];
      // Remove items
      itemsToRemove.forEach(itemToRemove => {
        const index = currentInventory.lastIndexOf(itemToRemove);
        if (index > -1) {
          currentInventory.splice(index, 1);
        }
      });
      // Add items
      currentInventory = [...currentInventory, ...itemsToAdd];

      return { ...u, persona: { ...u.persona, inventory: currentInventory } };
    });
  }

  createWorld(world: Omit<World, 'id' | 'causeAndEffectNotes' | 'lastModified' | 'inGameHour' | 'inGameDay' | 'recentEvents' | 'creationDate' | 'worldTensionLevel' | 'characterInteractionLog'>) { 
    const now = Date.now();
    const newWorld: World = { ...world, id: crypto.randomUUID(), knownIllnesses: world.knownIllnesses ?? [], dailyRhythm: world.dailyRhythm ?? { morningStart: 6, workStart: 9, eveningStart: 18, sleepStart: 22 }, causeAndEffectNotes: [], recentEvents: [], characterInteractionLog: [], creationDate: now, lastModified: now, inGameHour: 8, inGameDay: 1, keyLocations: world.keyLocations ?? [], keyItems: world.keyItems ?? [], worldTensionLevel: 'Calm' };
    this.worlds.update(w => [...w, newWorld]); 
    this.user.update(u => {
      if (!u) return u;
      const updatedUser = { ...u };
      // Set the first world ID if it's not already set.
      if (!u.firsts.worldId) {
        updatedUser.firsts = { ...u.firsts, worldId: newWorld.id };
      }
      // BUG FIX: Unconditionally advance the step if we are on step 1 to prevent getting stuck.
      if (u.onboardingStep === 1) {
        updatedUser.onboardingStep = 2;
      }
      return updatedUser;
    });
    return newWorld;
  }
  
  deleteWorld(worldId: string) {
    this.worlds.update(worlds => worlds.filter(w => w.id !== worldId));
    // Unlink from any universes
    this.universes.update(universes => universes.map(u => ({
      ...u,
      worldIds: u.worldIds.filter(id => id !== worldId)
    })));
    // Reset characters that were in this world
    this.characters.update(characters => characters.map(c => 
      c.defaultWorldId === worldId ? { ...c, defaultWorldId: undefined } : c
    ));
  }

  addWorldEvent(worldId: string, event: string) {
    this.worlds.update(worlds => worlds.map(w => 
      w.id === worldId ? { ...w, recentEvents: [event, ...w.recentEvents].slice(0, 5), lastModified: Date.now() } : w
    ));
  }
  
  addCharacterInteractionEvent(worldId: string, interaction: { involvedCharacterIds: string[]; summary: string; location: string; }) {
    this.worlds.update(worlds =>
      worlds.map(w =>
        w.id === worldId
          ? {
              ...w,
              characterInteractionLog: [
                { id: crypto.randomUUID(), timestamp: Date.now(), ...interaction },
                ...w.characterInteractionLog
              ].slice(0, 15),
              lastModified: Date.now()
            }
          : w
      )
    );
  }

  addCauseAndEffectNote(worldId: string, description: string) {
    this.worlds.update(worlds =>
      worlds.map(w =>
        w.id === worldId
          ? {
              ...w,
              causeAndEffectNotes: [
                { id: crypto.randomUUID(), description, timestamp: Date.now() },
                ...w.causeAndEffectNotes
              ].slice(0, 10),
              lastModified: Date.now()
            }
          : w
      )
    );
  }
  
  advanceTimeInWorlds(elapsedRealMilliseconds: number): { worldId: string, daysPassed: number }[] {
    const clockSpeed = this.user()?.settings.worldClockSpeed;
    if (!clockSpeed || clockSpeed === 0) return [];

    const inGameMinutesPerRealMinute = clockSpeed;
    const inGameHoursPassed = (elapsedRealMilliseconds / 60000) * inGameMinutesPerRealMinute;
    
    let worldsWithDayChange: { worldId: string, daysPassed: number }[] = [];
    const now = Date.now();

    this.worlds.update(worlds => {
        return worlds.map(world => {
            let totalHours = (world.inGameDay - 1) * 24 + world.inGameHour + inGameHoursPassed;
            
            const newInGameDay = Math.floor(totalHours / 24) + 1;
            const newInGameHour = Math.floor(totalHours % 24);
            const daysPassed = newInGameDay - world.inGameDay;
            if (daysPassed > 0) {
              worldsWithDayChange.push({ worldId: world.id, daysPassed });
            }

            let newTimeOfDay: World['timeOfDay'] = 'Day';
            if (newInGameHour >= 5 && newInGameHour < 12) newTimeOfDay = 'Morning';
            else if (newInGameHour >= 12 && newInGameHour < 18) newTimeOfDay = 'Day';
            else if (newInGameHour >= 18 && newInGameHour < 22) newTimeOfDay = 'Evening';
            else newTimeOfDay = 'Night';

            let newWeather = world.weather;
            let newSeason = world.season;
            let newTension = world.worldTensionLevel;

            if (daysPassed > 0) {
                const weatherOptions: World['weather'][] = ['Sunny', 'Rainy', 'Foggy', 'Stormy', 'Windy', 'Cloudy'];
                if (newSeason === 'Winter') weatherOptions.push('Snowy'); 
                else if (newWeather === 'Snowy') newWeather = 'Rainy'; 
                newWeather = weatherOptions[Math.floor(Math.random() * weatherOptions.length)];

                if (Math.floor(newInGameDay / 90) > Math.floor(world.inGameDay / 90)) { // ~3 months
                     const seasons: World['season'][] = ['Spring', 'Summer', 'Autumn', 'Winter'];
                     const currentSeasonIndex = seasons.indexOf(world.season);
                     newSeason = seasons[(currentSeasonIndex + 1) % 4];
                }
                
                // World Recovery logic
                if (world.worldTensionLevel === 'Chaotic') newTension = 'Tense';
                else if (world.worldTensionLevel === 'Tense') newTension = 'Uneasy';
                else if (world.worldTensionLevel === 'Uneasy') newTension = 'Calm';
            }

            return {
                ...world,
                inGameHour: newInGameHour,
                inGameDay: newInGameDay,
                timeOfDay: newTimeOfDay,
                weather: newWeather,
                season: newSeason,
                worldTensionLevel: newTension,
                lastModified: now
            };
        });
    });
    return worldsWithDayChange;
  }
  
  updateWorldTension(worldId: string, tension: WorldTension) {
    this.worlds.update(worlds => worlds.map(w => (w.id === worldId ? { ...w, worldTensionLevel: tension, lastModified: Date.now() } : w)));
  }

  updateWorldWeather(worldId: string, weather: World['weather']) {
    this.worlds.update(worlds => worlds.map(w => (w.id === worldId ? { ...w, weather: weather, lastModified: Date.now() } : w)));
  }

  updateSessionEmotionalState(sessionId: string, summary: string) { this.sessions.update(sessions => sessions.map(s => s.id === sessionId ? { ...s, emotionalStateSummary: summary } : s)); }
  updateSessionRelationshipSummary(sessionId: string, summary: string) { this.sessions.update(sessions => sessions.map(s => s.id === sessionId ? { ...s, relationshipSummary: summary } : s)); }

  createCharacter(char: Omit<Character, 'id' | 'chatCount' | 'followers' | 'creatorId' | 'creationDate' | 'lastModified'>) { 
    const now = Date.now(); 
    const newChar: Character = { ...char, id: crypto.randomUUID(), chatCount: 0, followers: 0, creationDate: now, lastModified: now, dailyRoutine: char.dailyRoutine ?? [], traits: [], conflictingBelief: null, creatorId: this.user()?.id, temperature: 50, illnesses: [] };
    this.characters.update(c => [...c, newChar]);
    this.user.update(u => {
      if (!u || u.firsts.characterId) return u;
      return { ...u, firsts: { ...u.firsts, characterId: newChar.id } };
    });
  }
  
  deleteCharacter(characterId: string) {
    this.characters.update(chars => chars.filter(c => c.id !== characterId));
    // Also delete any sessions with this character
    this.sessions.update(sessions => sessions.filter(s => s.characterId !== characterId));
  }

  updateCharacter(charId: string, charData: Partial<Character>) { this.characters.update(chars => chars.map(c => c.id === charId ? { ...c, ...charData, lastModified: Date.now() } : c)); }
  
  updateCharacterHome(characterId: string, newHome: string) {
    this.characters.update(chars =>
      chars.map(c => (c.id === characterId ? { ...c, home: newHome, lastModified: Date.now() } : c))
    );
  }
  
  updateCharacterStatus(characterId: string, status: Character['status']) {
    this.characters.update(chars =>
      chars.map(c =>
        c.id === characterId
          ? { ...c, status, health: status === 'Deceased' ? 0 : c.health, lastModified: Date.now() }
          : c
      )
    );
  }
  
  updateCharacterHealth(characterId: string, newHealth: number) {
    this.characters.update(chars =>
      chars.map(c =>
        c.id === characterId
          ? { ...c, health: newHealth, lastModified: Date.now() }
          : c
      )
    );
  }
  
  updateCharacterTemperature(characterId: string, change: number) {
    this.characters.update(chars =>
      chars.map(c => {
        if (c.id === characterId) {
          const newTemp = Math.max(0, Math.min(100, c.temperature + change));
          return { ...c, temperature: newTemp, lastModified: Date.now() };
        }
        return c;
      })
    );
  }

  updateCharacterCurrency(characterId: string, change: number) {
    this.characters.update(chars =>
      chars.map(c => {
        if (c.id === characterId) {
          const newCurrency = (c.currency || 0) + change;
          let newWealth = c.wealth;
          if (newCurrency < 10) newWealth = 'Destitute';
          else if (newCurrency < 100) newWealth = 'Struggling';
          else if (newCurrency < 1000) newWealth = 'Comfortable';
          else if (newCurrency < 10000) newWealth = 'Wealthy';
          else newWealth = 'Rich';
          
          return { ...c, currency: newCurrency, wealth: newWealth, lastModified: Date.now() };
        }
        return c;
      })
    );
  }

  updateCharacterInventory(characterId: string, itemsToAdd: string[], itemsToRemove: string[]) {
    this.characters.update(chars =>
      chars.map(c => {
        if (c.id === characterId) {
          let currentInventory = c.inventory || [];
          // Remove items
          itemsToRemove.forEach(itemToRemove => {
            const index = currentInventory.lastIndexOf(itemToRemove);
            if (index > -1) {
              currentInventory.splice(index, 1);
            }
          });
          // Add items
          currentInventory = [...currentInventory, ...itemsToAdd];

          return { ...c, inventory: currentInventory, lastModified: Date.now() };
        }
        return c;
      })
    );
  }

  addCharacterTrait(characterId: string, trait: string) {
    this.characters.update(chars => 
      chars.map(c => 
        (c.id === characterId && !c.traits.includes(trait)) 
          ? { ...c, traits: [...c.traits, trait], lastModified: Date.now() } 
          : c
      )
    );
  }

  updateCharacterGoals(characterId: string, newGoal: string, newBelief: string | null) {
      this.characters.update(chars =>
        chars.map(c =>
          c.id === characterId
            ? { ...c, coreGoal: newGoal, conflictingBelief: newBelief, lastModified: Date.now() }
            : c
        )
      );
  }

  updateSessionStamina(sessionId: string, change: number) {
      this.sessions.update(sessions => 
        sessions.map(s => {
          if (s.id === sessionId) {
            const newStamina = Math.max(0, Math.min(100, s.stamina + change));
            return { ...s, stamina: newStamina };
          }
          return s;
        })
      );
  }

  removeCharacterTrait(characterId: string, trait: string) {
      this.characters.update(chars =>
        chars.map(c =>
          c.id === characterId
            ? { ...c, traits: c.traits.filter(t => t !== trait), lastModified: Date.now() }
            : c
        )
      );
  }

  updateSessionNarrativePressure(sessionId: string, pressure: number) {
      const newPressure = Math.max(0, Math.min(100, pressure)); // Clamp between 0 and 100
      this.sessions.update(sessions => 
        sessions.map(s => 
          s.id === sessionId ? { ...s, narrativePressure: newPressure } : s
        )
      );
  }

  batchUpdateCharacterActivities(updates: { characterId: string; activity: string; location: string; }[]) {
    if (updates.length === 0) return;
    this.characters.update(chars => {
      const updatesMap = new Map(updates.map(u => [u.characterId, { activity: u.activity, location: u.location }]));
      return chars.map(c => {
        const update = updatesMap.get(c.id);
        return update ? { ...c, currentActivity: update.activity, currentLocation: update.location } : c;
      });
    });
  }

  updateCharacterVisibility(characterId: string, isPublic: boolean) { this.characters.update(chars => chars.map(c => c.id === characterId ? { ...c, isPublic, lastModified: Date.now() } : c )); }

  createStyle(style: Omit<ChatStyle, 'id' | 'creationDate' | 'lastModified'>) { const now = Date.now(); this.styles.update(s => [...s, { ...style, id: crypto.randomUUID(), creationDate: now, lastModified: now }]); }
  deleteStyle(styleId: string) { 
    if (this.styles().length <= 1) {
      alert("You cannot delete the last style.");
      return;
    }
    this.styles.update(s => s.filter(style => style.id !== styleId));
    // Reset characters that were using this style to the first available style
    const fallbackStyleId = this.styles()[0]?.id;
    if (fallbackStyleId) {
      this.characters.update(chars => chars.map(c => c.defaultStyleId === styleId ? {...c, defaultStyleId: fallbackStyleId} : c));
    }
  }

  createUniverse(universe: Omit<Universe, 'id' | 'creationDate' | 'lastModified' | 'version'>) { const now = Date.now(); this.universes.update(u => [...u, { ...universe, id: crypto.randomUUID(), creationDate: now, lastModified: now, version: 1 }]); }
  deleteUniverse(universeId: string) { this.universes.update(u => u.filter(universe => universe.id !== universeId)); }

  createGame(game: Omit<Game, 'id' | 'creatorId' | 'creationDate' | 'lastModified'>) { const now = Date.now(); this.games.update(g => [...g, { ...game, id: crypto.randomUUID(), creatorId: this.user()!.id, creationDate: now, lastModified: now }]); }
  createScenario(scenario: Omit<Scenario, 'id' | 'creationDate' | 'lastModified'>) { const now = Date.now(); this.scenarios.update(s => [...s, { ...scenario, id: crypto.randomUUID(), creationDate: now, lastModified: now }]); }

  addIdea(idea: Omit<Idea, 'id'|'upvotes'|'timestamp'>) { const now = Date.now(); this.ideas.update(i => [...i, { ...idea, id: crypto.randomUUID(), upvotes: 0, timestamp: now}]); }
  upvoteIdea(ideaId: string) { this.ideas.update(ideas => ideas.map(i => i.id === ideaId ? { ...i, upvotes: i.upvotes + 1 } : i)); }

  startSession(characterId: string, worldId: string, styleId: string, gameId: string | null = null, initialMessages: Message[] = []) {
    const existing = this.sessions().find(s => s.characterId === characterId);
    if (existing) {
      this.activeSessionId.set(existing.id);
      return;
    }
    const newSession: ChatSession = { id: crypto.randomUUID(), characterId, worldId, styleId, gameId, messages: initialMessages, lastInteraction: Date.now(), mode: 'Default', emotionalStateSummary: null, relationshipSummary: null, narrativePressure: 0, stamina: 100, journal: [], showInnerMonologue: true, quickSaveState: null, pinnedMessageIds: [] };
    this.sessions.update(s => [...s, newSession]);
    this.activeSessionId.set(newSession.id);
  }

  deleteSession(id: string) {
    this.sessions.update(s => s.filter(session => session.id !== id));
  }

  resetSession(id: string) {
    this.sessions.update(sessions => sessions.map(s => s.id === id ? { ...s, messages: [], lastInteraction: Date.now(), emotionalStateSummary: null, relationshipSummary: null, narrativePressure: 0, stamina: 100 } : s));
  }

  blockCharacter(id: string) {
    this.user.update(u => {
      if (!u || u.blockedCharacterIds.includes(id)) return u;
      return { ...u, blockedCharacterIds: [...u.blockedCharacterIds, id] };
    });
  }

  unblockCharacter(id: string) {
    this.user.update(u => {
      if (!u) return u;
      return { ...u, blockedCharacterIds: u.blockedCharacterIds.filter(bId => bId !== id) };
    });
  }
  
  updateSessionMode(id: string, mode: ChatMode) {
    this.sessions.update(sessions => sessions.map(s => s.id === id ? { ...s, mode } : s));
  }

  toggleInnerMonologue(id: string, show: boolean) {
    this.sessions.update(sessions => sessions.map(s => s.id === id ? { ...s, showInnerMonologue: show } : s));
  }
  
  quickSaveSession(id: string) {
    this.sessions.update(sessions => sessions.map(s => s.id === id ? { ...s, quickSaveState: { messages: s.messages, timestamp: Date.now() } } : s));
  }

  quickLoadSession(id: string) {
    this.sessions.update(sessions => sessions.map(s => {
      if (s.id === id && s.quickSaveState) {
        return { ...s, messages: s.quickSaveState.messages, lastInteraction: Date.now() };
      }
      return s;
    }));
  }

  addMessage(sessionId: string, role: 'user' | 'model', text: string) {
    const newMessage: Message = { id: crypto.randomUUID(), role, text, timestamp: Date.now(), reactions: [] };
    this.sessions.update(sessions => sessions.map(s => s.id === sessionId ? { ...s, messages: [...s.messages, newMessage], lastInteraction: Date.now() } : s));
  }
  
  addReaction(sessionId: string, messageId: string, reactionType: ReactionType) {
    this.sessions.update(sessions => sessions.map(s => {
      if (s.id !== sessionId) return s;
      const newMessages = s.messages.map(m => {
        if (m.id !== messageId) return m;
        const existingReaction = m.reactions.find(r => r.type === reactionType);
        if (existingReaction) {
          const newReactions = m.reactions.map(r => r.type === reactionType ? { ...r, count: r.count + 1 } : r);
          return { ...m, reactions: newReactions };
        } else {
          return { ...m, reactions: [...m.reactions, { type: reactionType, count: 1 }] };
        }
      });
      return { ...s, messages: newMessages };
    }));
  }

  addJournalEntry(sessionId: string, text: string) {
    const newEntry: JournalEntry = { id: crypto.randomUUID(), text, timestamp: Date.now() };
    this.sessions.update(sessions => sessions.map(s => s.id === sessionId ? { ...s, journal: [newEntry, ...s.journal] } : s));
  }
  
  updateJournalEntry(sessionId: string, entryId: string, newText: string) {
    this.sessions.update(sessions => sessions.map(s => s.id === sessionId ? { ...s, journal: s.journal.map(e => e.id === entryId ? { ...e, text: newText } : e) } : s));
  }
  
  deleteJournalEntry(sessionId: string, entryId: string) {
    this.sessions.update(sessions => sessions.map(s => s.id === sessionId ? { ...s, journal: s.journal.filter(e => e.id !== entryId) } : s));
  }
}
