import { Component, inject, computed, signal, ChangeDetectionStrategy, output, effect } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, Character, AppState, World } from '../../services/store.service';
import { SoundService } from '../../services/sound.service';
import { View, ProfileView } from '../../types';
import { AiService } from '../../services/ai.service';

const TAG_CATEGORIES: { [key: string]: string[] } = {
  'Identity': ['Roleplayer', 'Creator', 'Storyteller', 'AI Enthusiast'],
  'Status': ['Verified Creator', 'Community Helper', 'New User'],
  'Vibes': ['Cool', 'Chill', 'Cozy', 'Serious', 'Wholesome', 'Aesthetic', 'Chaotic Good', 'Cottagecore'],
  'Funny': ['Funny', 'Meme Lord', 'Pun Master', 'Class Clown', 'Certified Goober', 'Bad Joke Connoisseur'],
  'Silly': ['Silly', 'Goofy', 'Chaos Gremlin', '360 no-scope', 'Takes the L', 'Powered by caffeine', 'Probably a raccoon', 'Is a potato'],
  'Interests': ['Fantasy', 'Sci-Fi', 'Anime', 'Gaming', 'Art', 'Writing', 'Music'],
  'Boring': ['Lurker', 'Just here', 'NPC Energy', 'Likes spreadsheets', 'Professional Sleeper'],
  'Out of Context': ['Knows Victoria\'s Secret', 'Has seen things', 'Speaks in riddles', 'Collector of shiny rocks', 'Time Traveler'],
  'Emotes': ['OWO', 'UwU', 'UnU', 'lol', ':3', '^_^', 'T_T'],
  'Warning': ['Botted Account', 'Copycat Account'] // System-only, not user-selectable
};

const AGE_TIERS_INFO: { [key: string]: { description: string, unlocks: string } } = {
  '13+': { description: "General access. Content is G/PG rated.", unlocks: "Basic chat and character creation." },
  '16+': { description: "Expanded themes.", unlocks: "Ability to create/view content with PG-13 romance intensity." },
  '18+': { description: "Full creative access.", unlocks: "Ability to create/view 'Adult' level content and 'M' romance intensity." },
};

@Component({
  selector: 'app-profile',
  imports: [CommonModule, FormsModule, NgOptimizedImage],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent {
  store = inject(StoreService);
  sound = inject(SoundService);
  ai = inject(AiService);

  navigateTo = output<View>();
  
  public profileView = signal<ProfileView>('creations');
  public isEditingProfile = signal(false);
  public selectedTags = signal<string[]>([]);
  public isEditingAgeTier = signal(false);
  public shareAppButtonText = signal('Share App URL');
  copyrightViolationWarning = signal<{ violation: string; strikes: number; } | null>(null);


  public readonly tagCategories = TAG_CATEGORIES;
  public readonly userSelectableTagCategories = Object.keys(TAG_CATEGORIES).filter(cat => !['Warning', 'Status'].includes(cat));
  public readonly ageTiersInfo = AGE_TIERS_INFO;

  editableUser = { displayName: '', bio: '', avatarUrl: '', favoriteGenre: '', roleplayingStyle: '', featuredCharacterId: null as string | null };
  dataManagementError = signal<string | null>(null);

  constructor() {
    this.loadEditableUser();

    effect(() => {
      const user = this.store.user();
      if (!user) return;

      const hasVerifiedTag = user.tags.includes('Verified Creator');

      if (user.isVerified && !hasVerifiedTag) {
        const newTags = [...user.tags, 'Verified Creator'];
        this.store.updateUser({ tags: newTags });
      } else if (!user.isVerified && hasVerifiedTag) {
        const newTags = user.tags.filter(t => t !== 'Verified Creator');
        this.store.updateUser({ tags: newTags });
      }
    });
  }

  myCharacters = computed(() => { const userId = this.store.user()?.id; if (!userId) return []; return this.store.characters().filter(c => c.creatorId === userId && c.id !== 'gm-01'); });
  creatorStats = computed(() => this.myCharacters().reduce((acc, char) => { acc.chats += char.chatCount; acc.followers += char.followers; return acc; }, { chats: 0, followers: 0 }));
  featuredCharacter = computed(() => this.store.characters().find(c => c.id === this.store.user()?.featuredCharacterId));
  blockedCharacters = computed(() => { const user = this.store.user(); if (!user) return []; return user.blockedCharacterIds.map(id => this.store.characters().find(c => c.id === id)).filter((c): c is Character => !!c); });
  availableAgeTiers = computed(() => {
    const user = this.store.user();
    if (!user) return [];
    const currentTierNum = parseInt(user.ageTier.replace('+', ''), 10);
    return Object.keys(this.ageTiersInfo).filter(tier => {
      const tierNum = parseInt(tier.replace('+', ''), 10);
      return tierNum > currentTierNum;
    });
  });

  firstCharacter = computed(() => {
    const firstId = this.store.user()?.firsts.characterId;
    if (!firstId) return null;
    return this.store.characters().find(c => c.id === firstId);
  });
  firstWorld = computed(() => {
    const firstId = this.store.user()?.firsts.worldId;
    if (!firstId) return null;
    return this.store.worlds().find(w => w.id === firstId);
  });

  isStatusTag(tag: string): boolean {
    return ['Verified Creator', 'Community Helper', 'New User'].includes(tag);
  }
  isWarningTag(tag: string): boolean {
      return ['Botted Account', 'Copycat Account'].includes(tag);
  }
  isEmoteTag(tag: string): boolean {
      return ['OWO', 'UwU', 'UnU', 'lol', ':3', '^_^', 'T_T'].includes(tag);
  }

  loadEditableUser() { 
    const user = this.store.user(); 
    if (user) {
      this.editableUser = { 
        displayName: user.displayName, 
        bio: user.bio, 
        avatarUrl: user.avatarUrl, 
        favoriteGenre: user.favoriteGenre, 
        roleplayingStyle: user.roleplayingStyle, 
        featuredCharacterId: user.featuredCharacterId 
      };
      this.selectedTags.set(user.tags || []);
    }
  }

  toggleTag(tag: string) {
    this.selectedTags.update(currentTags => {
      const index = currentTags.indexOf(tag);
      if (index > -1) {
        return currentTags.filter(t => t !== tag);
      } else {
        return [...currentTags, tag];
      }
    });
  }

  saveProfile() { 
    this.sound.playTapSound(); 
    this.store.updateUser({ ...this.editableUser, tags: this.selectedTags() }); 
    this.isEditingProfile.set(false); 
  }
  
  deleteCharacter(id: string) {
    if (confirm('Are you sure you want to permanently delete this character and all associated chats? This cannot be undone.')) {
      this.store.deleteCharacter(id);
    }
  }

  updateAgeTier(newTier: string) {
    this.store.updateUserAgeTier(newTier);
    this.isEditingAgeTier.set(false);
    this.sound.playSendSound();
  }

  updateUserSetting(key: 'theme' | 'colorScheme' | 'hideAdultContent' | 'enableBlurEffects' | 'strictSafeMode' | 'timeOfDayTheme' | 'worldClockSpeed' | 'ambientVolume' | 'musicEnabled' | 'musicVolume' | 'sfxEnabled' | 'showStatusBars', value: any) { 
    this.store.updateUserSetting(key, typeof value === 'boolean' ? value : Number.isFinite(value) ? Number(value) : value); 
  }

  updateUserAccessibilitySetting(key: 'highContrast' | 'reduceMotion' | 'fontSize' | 'dyslexicFont', value: any) { 
    this.store.updateUserAccessibilitySetting(key, value); 
  }

  requestVerification() { 
    this.sound.playTapSound(); 
    alert('Verification request sent! For this demo, your account has been instantly verified.'); 
    this.store.verifyCurrentUser(); 
  }

  unblockCharacter(id: string) { this.store.unblockCharacter(id); }
  
  deleteSession(id: string) { 
    if (confirm('Are you sure you want to permanently delete this chat history?')) { 
      this.store.deleteSession(id); 
    } 
  }

  formatStat(num: number): string { 
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M'; 
    if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K'; 
    return num.toString(); 
  }
  
  handleAvatarUpload(event: Event) {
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
        this.editableUser.avatarUrl = url;
    };
    r.readAsDataURL(f);
  }

  shareApp() {
    const appUrl = window.location.origin + window.location.pathname;
    navigator.clipboard.writeText(appUrl).then(() => {
      this.sound.playSendSound();
      this.shareAppButtonText.set('Copied!');
      setTimeout(() => this.shareAppButtonText.set('Share App URL'), 2000);
    }).catch(err => {
      console.error('Failed to copy URL: ', err);
      alert('Could not copy URL. Please copy it from your browser address bar.');
    });
  }

  exportState() {
    try {
      const state = this.store.getCurrentState();
      const stateString = JSON.stringify(state, null, 2);
      const blob = new Blob([stateString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `roleplay-verse-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.dataManagementError.set(null);
    } catch (e) { this.dataManagementError.set('Failed to export data.'); console.error(e); }
  }
  
  importState(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const stateString = e.target?.result as string;
        const newState = JSON.parse(stateString) as AppState;
        if (newState && newState.characters !== undefined && newState.user !== undefined) {
          this.store.setState(newState);
          this.dataManagementError.set(null);
           alert('Data imported successfully!');
        } else {
          throw new Error('Invalid save file format.');
        }
      } catch (err) { this.dataManagementError.set('Failed to import data. The file may be corrupt or in the wrong format.'); console.error(err); }
    };
    reader.readAsText(file);
  }
}
