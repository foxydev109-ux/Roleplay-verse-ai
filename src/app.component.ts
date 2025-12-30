import { Component, inject, computed, signal, effect, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { StoreService, World, Persona, Character, ChatStyle, PhysicalRules, Universe, CharacterRelationship, Game, Scenario, Message, Idea, AppState, Tutorial } from './services/store.service';
import { SoundService } from './services/sound.service';
import { AiService, CoherenceResult, IdeaAnalysisResult } from './services/ai.service';
import { AgeGateComponent } from './components/age-gate/age-gate.component';
import { AuthComponent } from './components/auth/auth.component';
import { ChatComponent } from './components/chat/chat.component';
import { ProfileComponent } from './components/profile/profile.component';
import { OnboardingComponent } from './components/onboarding/onboarding.component';
import { FormsModule } from '@angular/forms';
import { View, AdventureView, IdeaLabView, CharacterSortMode } from './types';
import { SafetyCenterComponent } from './components/safety-center/safety-center.component';

const defaultPhysicalRules: PhysicalRules = {
  gravity: 'Normal', teleportation: false, naturalHealing: 'Normal',
  deathIsPermanent: true, needsFoodAndWater: true, weatherEffectsMovement: false,
};

@Component({
  selector: 'app-root',
  imports: [CommonModule, AgeGateComponent, AuthComponent, ChatComponent, ProfileComponent, OnboardingComponent, FormsModule, NgOptimizedImage, SafetyCenterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  host: { 
    '(document:click)': 'initAudio()', 
    '(document:keydown)': 'initAudio()'
  },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent implements OnInit, OnDestroy {
  store = inject(StoreService);
  sound = inject(SoundService);
  ai = inject(AiService);

  view = signal<View>('home');
  adventureView = signal<AdventureView>('scenarios');
  ideaLabView = signal<IdeaLabView>('wishlist');
  private worldTickInterval: any;
  private lastTickTimestamp = Date.now();
  private currentAmbiance = '';
  showAgeUpPrompt = signal<string | null>(null);
  copyrightViolationWarning = signal<{ violation: string; strikes: number; } | null>(null);
  romanceConfirmation = signal<{ level: 'PG13' | 'M', onConfirm: () => void, onCancel: () => void } | null>(null);
  isSaving = signal(false);
  
  newChar: Omit<Character, 'id' | 'chatCount' | 'followers' | 'creatorId' | 'creationDate' | 'lastModified'> = { name: '', gender: '', avatarUrl: 'https://api.dicebear.com/8.x/bottts-neutral/svg', age: '20', description: '', physicalDescription: '', home: '', botType: 'Roleplay', isPublic: false, isMortal: true, status: 'Alive', health: 100, temperature: 50, wealth: 'Comfortable', currency: 100, illnesses: [], skillTags: [], defaultStyleId: '', romanceIntensity: 'Off', contentLevel: 'Safe', routineTendency: 'Unpredictable', personalitySummary: '', coreMemories: '', relationships: [], traits: [], coreGoal: 'To find my place in the world.', conflictingBelief: null, inventory: [], likes: [], dislikes: [], hates: [], currentActivity: 'Idle', currentLocation: 'Unknown', dailyRoutine: [] };
  isCharCreatorAdvanced = signal(false);
  newWorld: Omit<World, 'id'|'causeAndEffectNotes'|'timeOfDay'|'weather'|'season'|'keyLocations'|'keyItems'|'creationDate'|'lastModified'|'inGameHour'|'inGameDay'|'recentEvents'|'worldTensionLevel'|'characterInteractionLog'> = { name: '', description: '', climate: '', rules: '', socialRules: '', technologyLevel: 'Medieval', economy: '', knownFactions: '', physicalRules: { ...defaultPhysicalRules }, knownIllnesses: [], dailyRhythm: { morningStart: 6, workStart: 9, eveningStart: 18, sleepStart: 22 }, lore: '', magicSystem: '', mapUrl: '' };
  newUniverse: Omit<Universe, 'id' | 'creationDate' | 'lastModified' | 'version'> = { name: '', description: '', worldIds: [], overarchingTheme: '', fundamentalLaws: '', imageUrl: '', keyFigures: '' };
  newStyle: Omit<ChatStyle, 'id' | 'creationDate' | 'lastModified'> = { name: '', description: '', tone: '', speechPattern: '', sentenceLength: 'Medium', emojiUsage: 'Low' };
  newGame: Omit<Game, 'id' | 'creatorId' | 'creationDate' | 'lastModified'> = { name: '', description: '', genre: 'RPG', worldId: '', objective: '', rules: '', difficulty: 'Normal', imageUrl: '', winConditions: '', lossConditions: '' };
  newScenario: Omit<Scenario, 'id' | 'creationDate' | 'lastModified'> = { title: '', description: '', characterId: '', startingMessage: '' };
  newCharSkillTags = '';
  newCharInventory = '';
  newCharLikes = '';
  newCharDislikes = '';
  newCharHates = '';
  newRelationship = { targetCharacterId: '', description: '' };
  isGeneratingCharAvatar = signal(false);
  isGeneratingWorldMap = signal(false);
  isGeneratingDetails = signal<string | null>(null);
  newRoutine = { time: 'Morning' as const, activity: '' };
  
  editablePersona: Persona = { name: '', gender: '', age: '', description: '', avatarUrl: 'https://api.dicebear.com/8.x/bottts-neutral/svg?seed=persona', inventory: [] };
  isGeneratingPersonaAvatar = signal(false);
  
  isCheckingCoherence = signal<string | null>(null);
  lastCheckedUniverseId = signal<string | null>(null);
  coherenceCheckResult = signal<CoherenceResult | null>(null);
  coherenceCheckError = signal<string | null>(null);

  geniusQueryText: string = '';
  geniusResponse = signal<string>('');
  isThinkingGenius = signal(false);
  geniusError = signal<string | null>(null);
  
  newIdeaText = signal('');
  isSubmittingIdea = signal(false);
  ideaSubmissionResult = signal<IdeaAnalysisResult | null>(null);
  
  selectedTutorial = signal<Tutorial | null>(null);
  isReadingTutorial = signal(false);

  imageStudioPrompt = signal('');
  generatedImageUrl = signal<string | null>(null);
  isGeneratingImage = signal(false);
  imageAspectRatio = signal<'1:1' | '16:9' | '9:16'>('1:1');

  // Home screen state
  characterSearchQuery = signal('');
  characterSortMode = signal<CharacterSortMode>('Top');
  isSortDropdownOpen = signal(false);
  selectedExploreTags = signal<string[]>([]);

  // AI Quick Start
  isAiAssistModalOpen = signal<'character' | 'world' | 'style' | null>(null);
  aiAssistPrompt = signal('');
  isGeneratingQuickStart = signal(false);
  quickStartResult = signal<any>(null);
  quickStartError = signal<string | null>(null);

  // Copyright Strike Consequences
  isGeniusDisabled = computed(() => (this.store.user()?.copyrightStrikes ?? 0) >= 2);
  isImageStudioDisabled = computed(() => (this.store.user()?.copyrightStrikes ?? 0) >= 2);
  isCreationDisabled = computed(() => (this.store.user()?.copyrightStrikes ?? 0) >= 3);
  
  allExploreTags = computed(() => {
    const allTags = this.store.characters().flatMap(c => c.skillTags);
    return [...new Set(allTags)].sort();
  });

  livingWorldFeed = computed(() => {
    const worlds = this.store.worlds();
    const worldEvents = worlds.flatMap(w => 
      (w.recentEvents || []).map(eventText => ({
        id: crypto.randomUUID(),
        type: 'world' as const,
        text: eventText,
        timestamp: w.lastModified, // Approximation
        worldName: w.name,
      }))
    );
    const interactionEvents = worlds.flatMap(w => 
      (w.characterInteractionLog || []).map(log => ({
        id: log.id,
        type: 'character' as const,
        text: log.summary,
        timestamp: log.timestamp,
        worldName: w.name
      }))
    );
    return [...worldEvents, ...interactionEvents].sort((a, b) => b.timestamp - a.timestamp).slice(0, 20);
  });

  timeOfDayClass = computed(() => {
    if (!this.store.user()?.settings.timeOfDayTheme) return 'theme-day';
    const activeSession = this.store.activeSession();
    if (activeSession) {
      const world = this.store.worlds().find(w => w.id === activeSession.worldId);
      if (world) {
        switch (world.timeOfDay) {
          case 'Morning': return 'theme-day';
          case 'Day': return 'theme-day';
          case 'Evening': return 'theme-evening';
          case 'Night': return 'theme-night';
        }
      }
    }
    const hour = new Date().getHours();
    if (hour > 20 || hour < 6) return 'theme-night';
    if (hour > 17) return 'theme-evening';
    return 'theme-day';
  });

  myCharacters = computed(() => this.store.characters().filter(c => c.creatorId === this.store.user()?.id && c.id !== 'gm-01'));

  charactersToDisplay = computed(() => {
    const user = this.store.user();
    let chars = this.store.characters().filter(c => c.id !== 'gm-01');

    // Initial filtering based on user settings and public status
    if (user) {
      chars = chars.filter(c => c.isPublic || c.creatorId === user.id);
      if (user.settings.strictSafeMode) { chars = chars.filter(c => c.contentLevel === 'Safe'); }
      if (user.settings.hideAdultContent) { chars = chars.filter(c => c.contentLevel !== 'Adult'); }
    } else {
      chars = chars.filter(c => c.isPublic);
    }
    
    // Search Query Filter
    const query = this.characterSearchQuery().toLowerCase();
    if (query) {
      chars = chars.filter(c => c.name.toLowerCase().includes(query) || c.description.toLowerCase().includes(query));
    }

    // Explore Tags Filter
    const selectedTags = this.selectedExploreTags();
    if (selectedTags.length > 0) {
      chars = chars.filter(c => selectedTags.every(tag => c.skillTags.includes(tag)));
    }

    // Sort Mode Filter & Sort
    const sortMode = this.characterSortMode();
    const sessions = this.store.sessions();
    switch(sortMode) {
      case 'Top':
        chars = chars.sort((a, b) => b.followers - a.followers);
        break;
      case 'Trending':
        chars = chars.sort((a, b) => b.chatCount - a.chatCount);
        break;
      case 'New':
        chars = chars.sort((a, b) => b.creationDate - a.creationDate);
        break;
      case 'Last Messaged':
        if (user) {
          const recentSessionOrder = sessions
            .sort((a, b) => b.lastInteraction - a.lastInteraction)
            .map(s => s.characterId);
          chars = chars.sort((a, b) => {
            const indexA = recentSessionOrder.indexOf(a.id);
            const indexB = recentSessionOrder.indexOf(b.id);
            if (indexA === -1 && indexB === -1) return 0;
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            return indexA - indexB;
          });
        }
        break;
      case 'Created By Me':
        if (user) {
          chars = chars.filter(c => c.creatorId === user.id);
        } else {
          chars = [];
        }
        break;
      case 'Favorites':
        if (user) {
          chars = chars.filter(c => user.favorites.includes(c.id));
        } else {
          chars = [];
        }
        break;
      case 'Following':
        if (user) {
          const creatorsIFollow = user.following;
          chars = chars.filter(c => c.creatorId && creatorsIFollow.includes(c.creatorId));
        } else {
          chars = [];
        }
        break;
      case 'Blocked':
         if (user) {
          chars = this.store.characters().filter(c => user.blockedCharacterIds.includes(c.id));
        } else {
          chars = [];
        }
        break;
    }
    
    // For modes that are user-specific, we shouldn't show public characters they aren't related to
    if (user && ['Created By Me', 'Favorites', 'Following', 'Blocked', 'Last Messaged'].includes(sortMode)) {
      return chars;
    }

    // For other modes, we still need to filter out blocked characters for logged-in users
    if (user) {
      chars = chars.filter(c => !user.blockedCharacterIds.includes(c.id));
    }

    return chars;
  });

  recentSessions = computed(() => this.store.sessions().sort((a, b) => b.lastInteraction - a.lastInteraction));
  otherCharacters = computed(() => this.store.characters().filter(c => c.id !== 'gm-01' && !this.newChar.relationships.find(r => r.targetCharacterId === c.id)));
  isAdultTier = computed(() => { const ageTier = this.store.user()?.ageTier || '0'; const age = parseInt(ageTier.replace('+', ''), 10); return age >= 18; });
  canSetPG13Romance = computed(() => { const ageTier = this.store.user()?.ageTier || '0'; const age = parseInt(ageTier.replace('+', ''), 10); return age >= 16; });
  availableRomanceIntensities = computed(() => {
    const userAge = parseInt(this.store.user()?.ageTier.replace('+', '') || '0', 10);
    const options: Character['romanceIntensity'][] = ['Off', 'G', 'PG'];
    if (userAge >= 16) {
      options.push('PG13');
    }
    if (userAge >= 18) {
      options.push('M');
    }
    return options;
  });
  approvedIdeas = computed(() => this.store.ideas().filter(i => i.status === 'approved').sort((a,b) => b.upvotes - a.upvotes));
  myIdeas = computed(() => this.store.ideas().filter(i => i.submitterId === this.store.user()?.id).sort((a,b) => b.timestamp - a.timestamp));
  academyCategories = computed(() => {
    const tutorials = this.store.tutorials();
    const categories: { [key: string]: Tutorial[] } = {};
    for (const tut of tutorials) {
      if (!categories[tut.category]) {
        categories[tut.category] = [];
      }
      categories[tut.category].push(tut);
    }
    return Object.entries(categories).map(([name, tutorials]) => ({ name, tutorials }));
  });

  activeWorldWeather = computed(() => {
    const session = this.store.activeSession();
    if (!session) return null;
    const world = this.store.worlds().find(w => w.id === session.worldId);
    return world?.weather || null;
  });

  constructor() {
    // Global Theme Management Effect
    effect(() => {
      const user = this.store.user();
      if (!user) {
        document.body.className = 'dark theme-brand'; // Default when logged out
        return;
      }
      const settings = user.settings;
      const accessibility = settings.accessibility;

      const classes = [
        settings.theme,
        `theme-${settings.colorScheme}`
      ];

      if (settings.theme === 'dark' && settings.timeOfDayTheme) {
        classes.push(this.timeOfDayClass());
      }

      if (accessibility.highContrast) classes.push('high-contrast');
      if (accessibility.reduceMotion) classes.push('reduced-motion');
      if (accessibility.dyslexicFont) classes.push('font-dyslexic');
      if (accessibility.fontSize === 'small') classes.push('font-size-small');
      if (accessibility.fontSize === 'large') classes.push('font-size-large');

      document.body.className = classes.filter(Boolean).join(' ');
    });

    effect(() => { 
      const user = this.store.user(); 
      if (user) {
        if (!this.worldTickInterval) {
          // Defer heavy work to allow UI to render first, fixing login freeze on slow devices.
          setTimeout(() => this.runOfflineSimulation(), 100);
          this.startWorldTick();
        }
        this.checkForAgeUp();
      } else if (!user && this.worldTickInterval) {
        this.stopWorldTick();
      }
      
      const session = this.store.activeSession();
      if(session) {
        const world = this.getWorld(session.worldId);
        this.updateAmbiance(world?.weather || 'Sunny', world?.timeOfDay || 'Day');
      } else {
        this.updateAmbiance('none', 'none');
      }
    });
    
    // New User Tag Management Effect
    effect(() => {
      const user = this.store.user();
      if (!user) return;

      const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
      const isStillNew = (Date.now() - user.joinDate) < ONE_WEEK_MS;
      const hasTag = user.tags.includes('New User');

      if (isStillNew && !hasTag) {
        this.store.updateUser({ tags: [...user.tags, 'New User'] });
      } else if (!isStillNew && hasTag) {
        this.store.updateUser({ tags: user.tags.filter(t => t !== 'New User') });
      }
    });

    effect(() => {
        // Stop reading if the tutorial modal is closed
        if (!this.selectedTutorial()) {
            this.stopReading();
        }
    });

    this.newChar.defaultStyleId = this.store.styles()[0]?.id || '';
  }
  
  ngOnInit() {
    this.handleIncomingShareLink();
  }

  private checkForAgeUp() {
    const user = this.store.user();
    if (!user || !user.lastAgeUpPromptTimestamp) return;

    const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    if (now - user.lastAgeUpPromptTimestamp < ONE_YEAR_MS) return;

    const currentTierNum = parseInt(user.ageTier.replace('+', ''), 10);
    if (currentTierNum >= 20) return; 

    const nextTier = `${currentTierNum + 1}+`;
    this.showAgeUpPrompt.set(nextTier);
  }
  
  confirmAgeUp(newTier: string) {
    this.store.updateUserAgeTier(newTier);
    this.showAgeUpPrompt.set(null);
    this.sound.playSendSound();
  }

  declineAgeUp() {
    this.store.snoozeAgeUpPrompt();
    this.showAgeUpPrompt.set(null);
    this.sound.playTapSound();
  }
  
  private handleIncomingShareLink() {
    const hash = window.location.hash;
    if (hash && hash.startsWith('#/character/')) {
      const charId = hash.substring('#/character/'.length);
      const char = this.getChar(charId);
      if (char) {
        // Use a timeout to ensure the user is logged in and ready
        setTimeout(() => {
          if (this.store.user()) {
            this.startChat(char);
            // Clear the hash to prevent re-triggering
            window.location.hash = '';
          }
        }, 1000);
      }
    }
  }

  private updateAmbiance(weather: World['weather'] | 'none', time: World['timeOfDay'] | 'none') {
    let soundProfile = 'none';
    let soundUrl = '';

    // Weather takes precedence
    if (weather === 'Rainy') {
        soundProfile = 'rain';
        soundUrl = 'https://cdn.pixabay.com/audio/2022/08/18/audio_3465492d0b.mp3';
    } else if (weather === 'Stormy') {
        soundProfile = 'storm';
        soundUrl = 'https://cdn.pixabay.com/audio/2022/05/23/audio_b58c895963.mp3';
    } else if (weather === 'Snowy') {
        soundProfile = 'snow';
        soundUrl = 'https://cdn.pixabay.com/audio/2023/10/21/audio_a716c96a78.mp3';
    } else if (weather === 'Windy') {
        soundProfile = 'wind';
        soundUrl = 'https://cdn.pixabay.com/audio/2022/02/07/audio_25424362d2.mp3';
    } else if (weather !== 'none') {
        // If weather is clear, check time of day
        if (time === 'Morning' || time === 'Day') {
            soundProfile = 'day';
            soundUrl = 'https://cdn.pixabay.com/audio/2022/05/22/audio_515a134d3b.mp3'; // Forest birds
        } else if (time === 'Evening' || time === 'Night') {
            soundProfile = 'night';
            soundUrl = 'https://cdn.pixabay.com/audio/2022/08/04/audio_346a722616.mp3'; // Crickets
        }
    }

    if (soundProfile === this.currentAmbiance) return;
    this.currentAmbiance = soundProfile;
    
    this.sound.stopAmbiance();
    if (soundProfile !== 'none' && soundUrl) {
        this.sound.playAmbiance(soundUrl);
    }
  }

  private runOfflineSimulation() {
    const elapsed = Date.now() - this.store.lastClosedTimestamp();
    // Only run if app was closed, not just backgrounded.
    if (elapsed > 20000) { // More than 20 seconds.
      console.log(`App was closed for ${Math.round(elapsed / 1000)}s. Running catch-up simulation.`);
      const worldsChanged = this.store.advanceTimeInWorlds(elapsed);
      this.updateCharacterActivities();
      this.applyEnvironmentalEffects();
      this.triggerRandomEvents(worldsChanged);
    }
    this.lastTickTimestamp = Date.now();
  }

  private startWorldTick() {
    if (this.worldTickInterval) return;
    this.worldTickInterval = setInterval(() => {
      if (document.hidden) return; // Don't run simulation if tab is not active
      const elapsed = Date.now() - this.lastTickTimestamp;
      this.lastTickTimestamp = Date.now();
      
      const worldsChanged = this.store.advanceTimeInWorlds(elapsed);
      this.updateCharacterActivities();
      this.applyEnvironmentalEffects();
      if (worldsChanged.length > 0) {
        this.triggerRandomEvents(worldsChanged);
      }
    }, 10000); // Update every 10 seconds
  }

  private stopWorldTick() { if (this.worldTickInterval) { clearInterval(this.worldTickInterval); this.worldTickInterval = null; } }
  
  private applyEnvironmentalEffects() {
    const activeCharId = this.store.activeSession()?.characterId;
    const charactersToUpdate = this.store.characters().filter(c => c.isMortal && c.status === 'Alive' && c.id !== activeCharId);
    
    for (const char of charactersToUpdate) {
      const world = this.store.worlds().find(w => w.id === char.defaultWorldId);
      if (!world || !world.physicalRules.weatherEffectsMovement) continue;

      let tempChange = 0;
      if (world.weather === 'Snowy') tempChange = -2;
      else if (world.weather === 'Rainy' || world.weather === 'Windy') tempChange = -1;
      else if (world.weather === 'Sunny' && world.season === 'Summer') tempChange = 1;
      else {
        if (char.temperature < 48) tempChange = 1;
        else if (char.temperature > 52) tempChange = -1;
      }

      if (tempChange !== 0) {
        this.store.updateCharacterTemperature(char.id, tempChange);
        const updatedChar = this.store.characters().find(c => c.id === char.id)!;
        if (updatedChar.temperature <= 10 || updatedChar.temperature >= 90) {
          const newHealth = Math.max(0, updatedChar.health - 1);
          this.store.updateCharacterHealth(char.id, newHealth);
          if (newHealth === 0) {
            this.store.updateCharacterStatus(char.id, 'Deceased');
            const cause = updatedChar.temperature <= 10 ? 'succumbed to the cold' : 'succumbed to the heat';
            this.store.addCauseAndEffectNote(world.id, `${char.name} has ${cause} while idle.`);
          }
        }
      }
    }
  }

  private updateCharacterActivities() {
    const characters = this.store.characters();
    const worlds = this.store.worlds();
    if (worlds.length === 0 || characters.length === 0) return;

    const updates = characters
      .filter(char => char.id !== 'gm-01')
      .map(char => {
        const world = worlds.find(w => w.id === char.defaultWorldId) || worlds[0];
        const activity = this._getDeterministicActivity(char, world);
        // Return a new object only if the activity has changed
        if (char.currentActivity !== activity) {
          return {
            characterId: char.id,
            activity: activity,
            location: 'Unknown',
          };
        }
        return null; // Return null if no update is needed
      })
      .filter((update): update is { characterId: string; activity: string; location: string; } => update !== null);

    if (updates.length > 0) {
      this.store.batchUpdateCharacterActivities(updates);
    }
  }

  private async triggerRandomEvents(worldsChanged: { worldId: string, daysPassed: number }[]) {
      for (const change of worldsChanged) {
        const world = this.getWorld(change.worldId);
        if (world) {
          // World event
          if (Math.random() < 0.25) { 
            console.log(`Generating event for world: ${world.name}`);
            const event = await this.ai.generateWorldEvent(world);
            this.store.addWorldEvent(world.id, event);
          }
          // Character interaction
          const worldCharacters = this.store.characters().filter(c => c.defaultWorldId === world.id && c.id !== 'gm-01' && c.status === 'Alive');
          if (worldCharacters.length >= 2 && Math.random() < 0.40) { // 40% chance
            console.log(`Generating character interaction for world: ${world.name}`);
            const interaction = await this.ai.generateCharacterInteraction(world, worldCharacters);
            if (interaction) {
              this.store.addCharacterInteractionEvent(world.id, interaction);
            }
          }
        }
      }
  }

  private _getDeterministicActivity(character: Character, world: World): string {
    if (character.status === 'Deceased') return 'At rest.';
    const { routineTendency } = character;
    const { timeOfDay, weather } = world;
    if (weather === 'Stormy') return 'Taking shelter from the storm';
    switch (routineTendency) {
      case 'Early Riser': return timeOfDay === 'Morning' ? 'Enjoying the sunrise' : timeOfDay === 'Night' ? 'Sleeping' : 'Going about their day';
      case 'Night Owl': return timeOfDay === 'Morning' ? 'Sleeping in' : timeOfDay === 'Night' ? 'Wandering in the dark' : 'Resting for the night ahead';
      case 'Homebody': return weather === 'Rainy' ? 'Reading by the fire' : 'Tending to their home';
      case 'Social Butterfly': return timeOfDay === 'Evening' ? 'Socializing at the tavern' : 'Looking for someone to talk to';
      case 'Adventurous': return timeOfDay === 'Morning' ? 'Preparing for an expedition' : weather === 'Sunny' ? 'Exploring the nearby wilds' : 'Planning their next journey';
      default: const activities = ['Daydreaming', 'Observing their surroundings', 'Lost in thought', 'Taking a stroll']; return activities[Math.floor(Math.random() * activities.length)];
    }
  }

  ngOnDestroy() { this.stopWorldTick(); this.stopReading(); }
  initAudio() { this.sound.resume(); }
  navigateTo(v: View) { this.sound.playTapSound(); if (v === 'persona' && this.view() !== 'persona') this.loadEditablePersona(); this.view.set(v); }
  logout() { this.sound.playTapSound(); this.store.logout(); }
  bottomNavBtnClass(v: string) { return `p-3 rounded-full transition-colors ${this.view() === v ? 'text-brand-400' : 'text-slate-500 hover:text-white'}`; }
  getChar(id: string) { return this.store.characters().find(c => c.id === id); }
  getCharacterName(id: string): string { return this.getChar(id)?.name ?? 'Someone'; }
  getWorld(id: string) { return this.store.worlds().find(w => w.id === id); }
  openSession(id: string) { this.sound.playTapSound(); this.store.activeSessionId.set(id); }
  
  startChat(char: Character) { 
    if (char.status === 'Deceased') return;
    this.sound.playTapSound(); 
    let worldId = char.defaultWorldId;
    if (this.store.worlds().length === 0) {
        const tempWorld = this.store.createWorld({ name: 'Quiet Room', description: 'A simple, quiet room.', climate: 'Temperate', rules: '', socialRules: '', keyLocations:[], keyItems:[], knownIllnesses: [], physicalRules: { ...defaultPhysicalRules }, technologyLevel: 'Modern', economy: 'N/A', knownFactions: 'None', dailyRhythm: { morningStart: 6, workStart: 9, eveningStart: 18, sleepStart: 22 }, lore: '', magicSystem: '', mapUrl: '' });
        worldId = tempWorld.id;
    } else if (!worldId) { worldId = this.store.worlds()[0].id; }
    const styleId = char.defaultStyleId || this.store.styles()[0]?.id;
    if (worldId && styleId) { this.store.startSession(char.id, worldId, styleId); } 
    else { console.error("Could not start chat: missing world or style ID."); }
  }

  async shareCharacter(event: MouseEvent, char: Character) {
    event.stopPropagation();
    this.sound.playTapSound();
    const shareUrl = `${window.location.origin}${window.location.pathname}#/character/${char.id}`;
    const shareData = {
      title: `Chat with ${char.name} on Roleplay-Verse AI`,
      text: `I created a character named ${char.name}. Come chat with them!`,
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.error('Share failed:', err);
      await navigator.clipboard.writeText(shareUrl);
      alert('Link copied to clipboard!');
    }
  }

  startGame(game: Game) { this.sound.playTapSound(); const gmId = 'gm-01'; const styleId = 's1'; this.store.startSession(gmId, game.worldId, styleId, game.id); }
  startScenario(scenario: Scenario) { this.sound.playTapSound(); const char = this.getChar(scenario.characterId); if (!char) { alert("Error: Character for this scenario not found."); return; } const worldId = char.defaultWorldId || this.store.worlds()[0]?.id; const styleId = char.defaultStyleId || this.store.styles()[0]?.id; if (worldId && styleId) { const initialMessage: Message = { id: crypto.randomUUID(), role: 'model', text: scenario.startingMessage, timestamp: Date.now(), reactions: [] }; this.store.startSession(char.id, worldId, styleId, null, [initialMessage]); } else { console.error("Could not start scenario: missing world or style ID for character."); } }
  
  async saveGame() { 
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound(); 
      if (!this.newGame.name || !this.newGame.worldId) return; 
      
      const nameAnalysis = await this.ai.analyzeTextForCopyright(this.newGame.name);
      if (nameAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: nameAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.newGame.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      
      this.store.createGame(this.newGame); 
      this.newGame = { name: '', description: '', genre: 'RPG', worldId: '', objective: '', rules: '', difficulty: 'Normal', imageUrl: '', winConditions: '', lossConditions: '' }; 
      this.navigateTo('profile');
    } finally {
      this.isSaving.set(false);
    }
  }

  async saveScenario() { 
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound(); 
      if (!this.newScenario.title || !this.newScenario.characterId || !this.newScenario.startingMessage) return; 
      
      const titleAnalysis = await this.ai.analyzeTextForCopyright(this.newScenario.title);
      if (titleAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: titleAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.newScenario.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      
      this.store.createScenario(this.newScenario); 
      this.newScenario = { title: '', description: '', characterId: '', startingMessage: '' };
      this.navigateTo('profile');
    } finally {
      this.isSaving.set(false);
    }
  }
  
  toggleExploreTag(tag: string) { this.selectedExploreTags.update(currentTags => { const index = currentTags.indexOf(tag); if (index > -1) { return currentTags.filter(t => t !== tag); } else { return [...currentTags, tag]; } }); }
  setSortMode(mode: CharacterSortMode) { this.characterSortMode.set(mode); this.isSortDropdownOpen.set(false); this.sound.playTapSound(); }

  formatStat(num: number): string { if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M'; if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K'; return num.toString(); }
  
  async handleAvatarUpload(event: Event, type: 'char' | 'persona') { 
    const f = (event.target as HTMLInputElement).files?.[0]; 
    if (!f) return; 

    const r = new FileReader(); 
    r.onload = async (e) => { 
        const url = e.target?.result as string; 
        const [header, base64Data] = url.split(',');
        const mimeType = header.match(/:(.*?);/)?.[1];
        if (base64Data && mimeType) {
            const analysis = await this.ai.analyzeImageForCopyright(base64Data, mimeType);
            if (analysis.isViolation) {
                this.store.logCopyrightStrike();
                this.copyrightViolationWarning.set({ violation: `Image containing ${analysis.violation}`, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
                (event.target as HTMLInputElement).value = '';
                return;
            }
        }
        if (type === 'char') this.newChar.avatarUrl = url; 
        if (type === 'persona') this.editablePersona.avatarUrl = url; 
    }; 
    r.readAsDataURL(f); 
  }

  async generateCharacterAvatar() { if (!this.newChar.description.trim()) return; this.isGeneratingCharAvatar.set(true); const descAnalysis = await this.ai.analyzeTextForCopyright(this.newChar.description); if (descAnalysis.isViolation) { this.store.logCopyrightStrike(); this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 }); this.isGeneratingCharAvatar.set(false); return; } const prompt = `A digital painting portrait of a character described as: ${this.newChar.description}. High quality, fantasy art style.`; try { const imageUrl = await this.ai.generateImage(prompt, '1:1'); if (imageUrl) { this.newChar.avatarUrl = imageUrl; } } catch (error) { console.error('Character avatar generation failed', error); } finally { this.isGeneratingCharAvatar.set(false); } }

  handleRomanceChange(event: Event) {
    const selectElement = event.target as HTMLSelectElement;
    const newLevel = selectElement.value as Character['romanceIntensity'];
    const oldLevel = this.newChar.romanceIntensity;
    const user = this.store.user();

    if (!user) return;

    const showConfirmation = (level: 'PG13' | 'M') => {
      this.romanceConfirmation.set({
        level: level,
        onConfirm: () => {
          this.newChar.romanceIntensity = newLevel;
          this.store.confirmRomanceLevel(level);
          this.romanceConfirmation.set(null);
          this.sound.playSendSound();
        },
        onCancel: () => {
          // Revert both model and view if cancelled
          this.newChar.romanceIntensity = oldLevel;
          selectElement.value = oldLevel;
          this.romanceConfirmation.set(null);
          this.sound.playTapSound();
        }
      });
    };

    if (newLevel === 'PG13' && !user.hasConfirmedPG13) {
      showConfirmation('PG13');
    } else if (newLevel === 'M' && !user.hasConfirmedM) {
      showConfirmation('M');
    } else {
      this.newChar.romanceIntensity = newLevel;
    }
  }

  async saveChar() { 
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound(); 
      if (!this.newChar.name || !this.newChar.description) return; 

      const nameAnalysis = await this.ai.analyzeTextForCopyright(this.newChar.name);
      if (nameAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: nameAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.newChar.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      
      // Safety checks
      if (this.newChar.contentLevel === 'Adult' && !this.isAdultTier()) { this.newChar.contentLevel = 'Safe'; } 
      if (this.newChar.romanceIntensity === 'M' && !this.isAdultTier()) {
        this.newChar.romanceIntensity = this.canSetPG13Romance() ? 'PG13' : 'PG';
      }
      if (this.newChar.romanceIntensity === 'PG13' && !this.canSetPG13Romance()) {
        this.newChar.romanceIntensity = 'PG';
      }

      this.newChar.skillTags = this.newCharSkillTags.split(',').map(tag => tag.trim()).filter(Boolean); 
      this.newChar.inventory = this.newCharInventory.split('\n').map(i => i.trim()).filter(Boolean);
      this.newChar.likes = this.newCharLikes.split(',').map(i => i.trim()).filter(Boolean);
      this.newChar.dislikes = this.newCharDislikes.split(',').map(i => i.trim()).filter(Boolean);
      this.newChar.hates = this.newCharHates.split(',').map(i => i.trim()).filter(Boolean);
      this.store.createCharacter(this.newChar); 
      this.newChar = { name: '', gender: '', avatarUrl: 'https://api.dicebear.com/8.x/bottts-neutral/svg', age: '20', description: '', physicalDescription: '', home: '', botType: 'Roleplay', isPublic: false, isMortal: true, status: 'Alive', health: 100, temperature: 50, wealth: 'Comfortable', currency: 100, illnesses: [], skillTags: [], defaultStyleId: this.store.styles()[0]?.id || '', romanceIntensity: 'Off', contentLevel: 'Safe', routineTendency: 'Unpredictable', personalitySummary: '', coreMemories: '', relationships: [], traits: [], coreGoal: 'To find my place in the world.', conflictingBelief: null, inventory: [], likes:[], dislikes: [], hates: [], currentActivity: 'Idle', currentLocation: 'Unknown', dailyRoutine: [] }; 
      this.newCharSkillTags = ''; 
      this.newCharInventory = '';
      this.newCharLikes = '';
      this.newCharDislikes = '';
      this.newCharHates = '';
      this.isCharCreatorAdvanced.set(false);
      this.navigateTo('profile'); 
    } finally {
      this.isSaving.set(false);
    }
  }
  
  deleteCharacter(id: string) {
    if (confirm('Are you sure you want to permanently delete this character and all associated chats? This cannot be undone.')) {
      this.store.deleteCharacter(id);
    }
  }

  addNewRelationship() {
    if (this.newRelationship.targetCharacterId && this.newRelationship.description) {
      this.newChar.relationships.push({ ...this.newRelationship });
      this.newRelationship = { targetCharacterId: '', description: '' };
    }
  }

  removeRelationship(index: number) {
    this.newChar.relationships.splice(index, 1);
  }

  addRoutine() { if (this.newRoutine.activity.trim()) { this.newChar.dailyRoutine.push({ ...this.newRoutine }); this.newRoutine.activity = ''; } }
  removeRoutine(index: number) { this.newChar.dailyRoutine.splice(index, 1); }

  async generateWorldMap() {
    if (!this.newWorld.description.trim() && !this.newWorld.name.trim()) return;
    this.isGeneratingWorldMap.set(true);
    const prompt = `A fantasy world map, inspired by the name "${this.newWorld.name}" and the description: "${this.newWorld.description}". Top-down cartography style, detailed, epic fantasy, vibrant colors, no text labels.`;
    try {
        const imageUrl = await this.ai.generateImage(prompt, '16:9');
        if (imageUrl) {
          this.newWorld.mapUrl = imageUrl;
        }
    } catch (error) {
        console.error('World map generation failed', error);
    } finally {
        this.isGeneratingWorldMap.set(false);
    }
  }

  async saveWorld() {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound();
      if (!this.newWorld.name) return;

      const nameAnalysis = await this.ai.analyzeTextForCopyright(this.newWorld.name);
      if (nameAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: nameAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.newWorld.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }

      this.store.createWorld({
        ...this.newWorld,
        keyLocations: [],
        keyItems: []
      });
      this.newWorld = { name: '', description: '', climate: '', rules: '', socialRules: '', technologyLevel: 'Medieval', economy: '', knownFactions: '', physicalRules: { ...defaultPhysicalRules }, knownIllnesses: [], dailyRhythm: { morningStart: 6, workStart: 9, eveningStart: 18, sleepStart: 22 }, lore: '', magicSystem: '', mapUrl: '' };
      this.navigateTo('worlds');
    } finally {
      this.isSaving.set(false);
    }
  }
  
  deleteWorld(id: string) {
    if (confirm('Are you sure you want to permanently delete this world? This may affect characters who have it as their home.')) {
      this.store.deleteWorld(id);
    }
  }
  
  async saveStyle() { 
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound(); 
      if (!this.newStyle.name) return;
      const nameAnalysis = await this.ai.analyzeTextForCopyright(this.newStyle.name);
      if (nameAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: nameAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.newStyle.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      this.store.createStyle(this.newStyle); 
      this.newStyle = { name: '', description: '', tone: '', speechPattern: '', sentenceLength: 'Medium', emojiUsage: 'Low' }; 
      this.navigateTo('styles');
    } finally {
      this.isSaving.set(false);
    }
  }

  deleteStyle(id: string) {
    if (confirm('Are you sure you want to delete this style? Characters using it will revert to the default style.')) {
      this.store.deleteStyle(id);
    }
  }

  toggleWorldSelection(worldId: string) { const index = this.newUniverse.worldIds.indexOf(worldId); if (index > -1) { this.newUniverse.worldIds.splice(index, 1); } else { this.newUniverse.worldIds.push(worldId); } }
  
  async saveUniverse() { 
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound(); 
      if (!this.newUniverse.name || this.newUniverse.worldIds.length === 0) return; 
      
      const nameAnalysis = await this.ai.analyzeTextForCopyright(this.newUniverse.name);
      if (nameAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: nameAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.newUniverse.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }

      this.store.createUniverse(this.newUniverse); 
      this.newUniverse = { name: '', description: '', worldIds: [], overarchingTheme: '', fundamentalLaws: '', imageUrl: '', keyFigures: '' }; 
      this.navigateTo('universes');
    } finally {
      this.isSaving.set(false);
    }
  }

  deleteUniverse(id: string) {
    if (confirm('Are you sure you want to delete this universe? The worlds within it will not be deleted.')) {
      this.store.deleteUniverse(id);
    }
  }
  
  async checkCoherence(universe: Universe) { this.sound.playTapSound(); this.isCheckingCoherence.set(universe.id); this.lastCheckedUniverseId.set(universe.id); this.coherenceCheckResult.set(null); this.coherenceCheckError.set(null); try { const worlds = universe.worldIds.map(id => this.getWorld(id)).filter(w => w) as World[]; if (worlds.length < 2) { this.coherenceCheckResult.set({ title: 'Not Applicable', makesSense: true, reasoning: 'Coherence analysis requires at least two worlds.' }); return; } const result = await this.ai.checkUniverseCoherence(worlds); this.coherenceCheckResult.set(result); } catch (error) { console.error('Coherence Check Failed', error); this.coherenceCheckError.set('The AI analysis failed. Please try again.'); } finally { this.isCheckingCoherence.set(null); } }
  async askGenius() { this.sound.playTapSound(); if (!this.geniusQueryText.trim()) return; this.isThinkingGenius.set(true); this.geniusResponse.set(''); this.geniusError.set(null); try { const result = await this.ai.geniusQuery(this.geniusQueryText); this.geniusResponse.set(result); } catch(error) { console.error('Genius Query Failed', error); this.geniusError.set('The Genius query failed. Please try again.'); } finally { this.isThinkingGenius.set(false); } }
  
  async submitIdea() { const text = this.newIdeaText().trim(); const userId = this.store.user()?.id; if (!text || !userId) return; this.isSubmittingIdea.set(true); this.ideaSubmissionResult.set(null); try { const result = await this.ai.analyzeIdeaSubmission(text); this.ideaSubmissionResult.set(result); const idea: Omit<Idea, 'id'|'upvotes'|'timestamp'> = { text, submitterId: userId, status: result.approval ? 'approved' : 'denied', reasoning: result.reasoning }; this.store.addIdea(idea); if (result.approval) { this.store.updateUserTrustScore(5); } else if (result.isViolation) { this.store.updateUserTrustScore(-25); } this.newIdeaText.set(''); } catch(e) { console.error("Idea submission failed", e); } finally { this.isSubmittingIdea.set(false); } }
  upvoteIdea(ideaId: string) { this.store.upvoteIdea(ideaId); this.sound.playSendSound(); }
  
  async generateImageFromStudio() {
    const prompt = this.imageStudioPrompt().trim();
    if (!prompt) return;
    this.isGeneratingImage.set(true);
    this.generatedImageUrl.set(null);

    const analysis = await this.ai.analyzeTextForCopyright(prompt);
    if (analysis.isViolation) {
      this.store.logCopyrightStrike();
      this.copyrightViolationWarning.set({ violation: analysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
      this.isGeneratingImage.set(false);
      return;
    }

    try {
      const imageUrl = await this.ai.generateImage(prompt, this.imageAspectRatio());
      if (imageUrl) {
        this.generatedImageUrl.set(imageUrl);
      }
    } catch (error) {
      console.error('Image Studio generation failed', error);
    } finally {
      this.isGeneratingImage.set(false);
    }
  }

  // AI Quick Start Methods
  openAiAssist(type: 'character' | 'world' | 'style') {
    this.isAiAssistModalOpen.set(type);
    this.aiAssistPrompt.set('');
    this.quickStartResult.set(null);
    this.quickStartError.set(null);
  }

  async generateQuickStart() {
    const type = this.isAiAssistModalOpen();
    const prompt = this.aiAssistPrompt().trim();
    if (!type || !prompt) return;

    this.isGeneratingQuickStart.set(true);
    this.quickStartError.set(null);
    this.quickStartResult.set(null);
    try {
      let result;
      if (type === 'character') {
        result = await this.ai.generateCharacterQuickStart(prompt);
      } else if (type === 'world') {
        result = await this.ai.generateWorldQuickStart(prompt);
      } else if (type === 'style') {
        result = await this.ai.generateStyleFromPrompt(prompt);
      }
      this.quickStartResult.set(result);
    } catch (error) {
      this.quickStartError.set((error as Error).message);
    } finally {
      this.isGeneratingQuickStart.set(false);
    }
  }

  applyQuickStart() {
    const type = this.isAiAssistModalOpen();
    const result = this.quickStartResult();
    if (!type || !result) return;

    if (type === 'character') {
      this.newChar = { ...this.newChar, ...result };
      this.newCharLikes = (result.likes || []).join(', ');
      this.newCharDislikes = (result.dislikes || []).join(', ');
    } else if (type === 'world') {
      this.newWorld = { ...this.newWorld, ...result };
    } else if (type === 'style') {
      this.newStyle = { ...this.newStyle, ...result };
    }
    this.isAiAssistModalOpen.set(null);
  }
  
  async generateAiDetails(type: 'world' | 'game' | 'scenario') {
    this.isGeneratingDetails.set(type);
    try {
        if (type === 'world') {
            const details = await this.ai.generateWorldDetails(this.newWorld);
            this.newWorld = { ...this.newWorld, ...details };
        } else if (type === 'game') {
            const details = await this.ai.generateGameDetails(this.newGame);
            this.newGame = { ...this.newGame, ...details };
        } else if (type === 'scenario') {
            const message = await this.ai.generateScenarioStart(this.newScenario);
            this.newScenario.startingMessage = message;
        }
    } catch (e) { console.error(`Failed to generate AI details for ${type}`, e); 
    } finally { this.isGeneratingDetails.set(null); }
  }

  deleteSession(id: string) { if (confirm('Are you sure you want to permanently delete this chat history?')) { this.store.deleteSession(id); } }
  loadEditablePersona() { const user = this.store.user(); this.editablePersona = user?.persona ? { ...user.persona } : { name: '', gender: '', age: '', description: '', avatarUrl: 'https://api.dicebear.com/8.x/bottts-neutral/svg?seed=persona', inventory: [] }; }
  async generatePersonaAvatar() { if (!this.editablePersona.description.trim()) return; this.isGeneratingPersonaAvatar.set(true); const descAnalysis = await this.ai.analyzeTextForCopyright(this.editablePersona.description); if (descAnalysis.isViolation) { this.store.logCopyrightStrike(); this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 }); this.isGeneratingPersonaAvatar.set(false); return; } const prompt = `A digital painting portrait of a character described as: ${this.editablePersona.description}. High quality, fantasy art style.`; try { const imageUrl = await this.ai.generateImage(prompt, '1:1'); if (imageUrl) { this.editablePersona.avatarUrl = imageUrl; } } catch (error) { console.error('Persona avatar generation failed', error); } finally { this.isGeneratingPersonaAvatar.set(false); } }
  
  async savePersona() {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      this.sound.playTapSound(); 
      if (!this.editablePersona.name.trim() || !this.editablePersona.description.trim()) return;
      const nameAnalysis = await this.ai.analyzeTextForCopyright(this.editablePersona.name);
      if (nameAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: nameAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      const descAnalysis = await this.ai.analyzeTextForCopyright(this.editablePersona.description);
      if (descAnalysis.isViolation) {
        this.store.logCopyrightStrike();
        this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
        return;
      }
      this.store.updatePersona(this.editablePersona);
      this.navigateTo('profile');
    } finally {
      this.isSaving.set(false);
    }
  }

  readTutorialAloud(content: string) {
    if (!('speechSynthesis' in window)) {
        alert('Your browser does not support text-to-speech.');
        return;
    }
    if (this.isReadingTutorial()) {
        this.stopReading();
        return;
    }
    this.sound.playTapSound();
    // Clean up markdown for better speech flow
    const cleanContent = content.replace(/\*\*/g, '').replace(/[\*\-`_#]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanContent);
    utterance.onstart = () => this.isReadingTutorial.set(true);
    utterance.onend = () => this.isReadingTutorial.set(false);
    utterance.onerror = () => this.isReadingTutorial.set(false);
    window.speechSynthesis.speak(utterance);
  }

  stopReading() {
      if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
      }
      this.isReadingTutorial.set(false); // Ensure state is reset
  }

  getBotTypeClass(botType: Character['botType']) { 
    switch (botType) { 
      case 'Roleplay': return 'bg-purple-500/30 text-purple-200'; 
      case 'Chat': return 'bg-blue-500/30 text-blue-200'; 
      case 'Story': return 'bg-amber-500/30 text-amber-200'; 
      case 'Assistant': return 'bg-gray-500/30 text-gray-200'; 
      default: return 'bg-gray-500/30 text-gray-200'; 
    } 
  }

  getContentLevelClass(contentLevel: Character['contentLevel']) { 
    switch (contentLevel) { 
      case 'Safe': return 'bg-green-500/30 text-green-200';
      case 'Fantasy': return 'bg-sky-500/30 text-sky-200';
      case 'Adult': return 'bg-rose-500/30 text-rose-200';
      default: return 'bg-gray-500/30 text-gray-200';
    }
  }
}
