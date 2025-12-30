import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, Persona, World, Character, PhysicalRules } from '../../services/store.service';
import { AiService } from '../../services/ai.service';
import { SoundService } from '../../services/sound.service';

const defaultPhysicalRules: PhysicalRules = {
  gravity: 'Normal', teleportation: false, naturalHealing: 'Normal',
  deathIsPermanent: true, needsFoodAndWater: true, weatherEffectsMovement: false,
};

@Component({
  selector: 'app-onboarding',
  imports: [CommonModule, FormsModule, NgOptimizedImage],
  templateUrl: './onboarding.component.html',
})
export class OnboardingComponent {
  store = inject(StoreService);
  ai = inject(AiService);
  sound = inject(SoundService);
  
  onboardingStep = this.store.user()!.onboardingStep;
  copyrightViolationWarning = signal<{ violation: string; strikes: number; } | null>(null);
  romanceConfirmation = signal<{ level: 'PG13' | 'M', onConfirm: () => void, onCancel: () => void } | null>(null);

  // Step 0: Persona
  editablePersona: Persona = { name: '', gender: '', age: '', description: '', avatarUrl: 'https://api.dicebear.com/8.x/bottts-neutral/svg?seed=persona', inventory: [] };
  isGeneratingPersonaAvatar = signal(false);

  // Step 1: World
  newWorld: Omit<World, 'id'|'causeAndEffectNotes'|'timeOfDay'|'weather'|'season'|'keyLocations'|'keyItems'|'creationDate'|'lastModified'|'inGameHour'|'inGameDay'|'recentEvents'|'worldTensionLevel'|'characterInteractionLog'> = { name: '', description: '', climate: 'Temperate', rules: '', socialRules: '', technologyLevel: 'Medieval', economy: '', knownFactions: '', physicalRules: { ...defaultPhysicalRules }, knownIllnesses: [], dailyRhythm: { morningStart: 6, workStart: 9, eveningStart: 18, sleepStart: 22 }, lore: '', magicSystem: 'None', mapUrl: '' };
  private onboardingWorldId: string | null = null;
  
  // Step 2: Character
  newChar: Omit<Character, 'id' | 'chatCount' | 'followers' | 'creatorId' | 'creationDate' | 'lastModified'> = { name: '', gender: '', avatarUrl: 'https://api.dicebear.com/8.x/bottts-neutral/svg', age: '20', description: '', physicalDescription: '', home: '', botType: 'Roleplay', isPublic: false, isMortal: true, status: 'Alive', health: 100, temperature: 50, wealth: 'Comfortable', currency: 100, illnesses: [], skillTags: [], defaultStyleId: '', romanceIntensity: 'Off', contentLevel: 'Safe', routineTendency: 'Unpredictable', personalitySummary: '', coreMemories: '', relationships: [], traits: [], coreGoal: 'To find my place in the world.', conflictingBelief: null, inventory: [], likes: [], dislikes: [], hates: [], currentActivity: 'Idle', currentLocation: 'Unknown', dailyRoutine: [] };
  isGeneratingCharAvatar = signal(false);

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
  
  constructor() {
    const user = this.store.user();
    if(user?.persona) {
      this.editablePersona = {...user.persona};
    }
  }

  handleAvatarUpload(event: Event, type: 'persona' | 'char') {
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
        if (type === 'persona') this.editablePersona.avatarUrl = url;
        else if (type === 'char') this.newChar.avatarUrl = url;
    };
    r.readAsDataURL(f);
  }

  async generatePersonaAvatar() { 
    if (!this.editablePersona.description.trim()) return; 
    this.isGeneratingPersonaAvatar.set(true); 
    const descAnalysis = await this.ai.analyzeTextForCopyright(this.editablePersona.description);
    if (descAnalysis.isViolation) {
      this.store.logCopyrightStrike();
      this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
      this.isGeneratingPersonaAvatar.set(false);
      return;
    }
    const prompt = `A digital painting portrait of a character described as: ${this.editablePersona.description}. High quality, fantasy art style.`; 
    try { 
      const imageUrl = await this.ai.generateImage(prompt, '1:1'); 
      if (imageUrl) this.editablePersona.avatarUrl = imageUrl; 
    } catch (error) { console.error('Persona avatar generation failed', error); 
    } finally { this.isGeneratingPersonaAvatar.set(false); } 
  }

  async savePersona() { 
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
  }

  async saveWorld() {
    this.sound.playTapSound();
    if (!this.newWorld.name.trim() || !this.newWorld.description.trim()) return;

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

    const newWorld = this.store.createWorld({ ...this.newWorld, timeOfDay: 'Morning', weather: 'Sunny', season: 'Spring', keyLocations: [], keyItems: [] });
    this.onboardingWorldId = newWorld.id;
  }

  async generateCharacterAvatar() { 
    if (!this.newChar.description.trim()) return; 
    this.isGeneratingCharAvatar.set(true); 
    const descAnalysis = await this.ai.analyzeTextForCopyright(this.newChar.description);
    if (descAnalysis.isViolation) {
      this.store.logCopyrightStrike();
      this.copyrightViolationWarning.set({ violation: descAnalysis.violation, strikes: (this.store.user()?.copyrightStrikes ?? 0) + 1 });
      this.isGeneratingCharAvatar.set(false);
      return;
    }
    const prompt = `A digital painting portrait of a character described as: ${this.newChar.description}. High quality, fantasy art style.`; 
    try { 
      const imageUrl = await this.ai.generateImage(prompt, '1:1'); 
      if (imageUrl) this.newChar.avatarUrl = imageUrl; 
    } catch (error) { console.error('Character avatar generation failed', error); 
    } finally { this.isGeneratingCharAvatar.set(false); } 
  }
  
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

  async saveCharacter() {
    this.sound.playTapSound();
    if (!this.newChar.name.trim() || !this.newChar.description.trim()) return;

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

    const defaultStyleId = this.store.styles()[0]?.id || '';
    const worldId = this.store.user()?.firsts.worldId || this.onboardingWorldId || '';
    this.store.createCharacter({...this.newChar, defaultWorldId: worldId, defaultStyleId});
    this.store.completeOnboarding();
  }
}
