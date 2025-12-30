import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store.service';
import { SoundService } from '../../services/sound.service';
import { AiService } from '../../services/ai.service';

@Component({
  selector: 'app-age-gate',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-midnight p-4 animate-fade-in relative overflow-hidden">
      <!-- Background decoration -->
      <div class="absolute top-[-20%] left-[20%] w-[50%] h-[50%] bg-brand-500/10 rounded-full blur-[120px]"></div>
      
      <div class="max-w-md w-full bg-surface p-8 rounded-2xl shadow-2xl border border-white/10 relative z-10">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-orange-400 mb-2">Roleplay-Verse AI</h1>
          <p class="text-slate-400">Strict Age Verification Required</p>
        </div>

        @if (step() === 1) {
          <div class="space-y-6">
            <h2 class="text-xl font-semibold text-white">Select Your Age Tier</h2>
            <div class="grid grid-cols-2 gap-3">
              @for (tier of tiers; track tier) {
                <button 
                  (click)="selectTier(tier)"
                  [class.ring-2]="selectedTier() === tier"
                  class="p-4 rounded-xl bg-midnight hover:bg-slate-900 text-white font-medium transition-all ring-brand-500 border border-slate-700">
                  {{ tier }}
                </button>
              }
            </div>
          </div>
        } @else if (step() === 2) {
          <div class="space-y-6 animate-slide-up">
            <div>
              <h2 class="text-xl font-semibold text-white">Justification</h2>
              <p class="text-sm text-slate-400 mt-1">
                To ensure safety, please write a coherent sentence (min. 10 words) explaining why you selected the {{ selectedTier() }} tier.
              </p>
            </div>
            
            <textarea 
              [ngModel]="justification()"
              (ngModelChange)="justification.set($event)"
              class="w-full h-32 bg-midnight rounded-xl p-4 text-white border border-slate-700 focus:border-brand-500 focus:outline-none resize-none"
              placeholder="I am verifying that..."></textarea>
            
            <div class="space-y-1">
              <div class="w-full bg-midnight rounded-full h-2.5 border border-slate-700">
                <div [style.width.%]="wordCountValidity().percentage" [class]="wordCountValidity().color" class="h-2 rounded-full transition-all"></div>
              </div>
              <p class="text-xs text-right" [class]="wordCountValidity().isSufficient ? 'text-green-400' : 'text-slate-400'">
                {{ wordCountValidity().text }}
              </p>
            </div>

            @if (error()) {
              <p class="text-red-400 text-sm font-semibold text-center py-2 bg-red-500/10 rounded-lg">{{ error() }}</p>
            }

            <div class="flex gap-3">
              <button (click)="goBack()" class="flex-1 py-3 px-6 rounded-xl bg-slate-800 text-white font-medium">Back</button>
              <button (click)="submit()" [disabled]="!wordCountValidity().isSufficient || isVerifying()" class="flex-1 py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold transition-all shadow-lg shadow-brand-500/30 disabled:opacity-50 disabled:cursor-not-allowed">
                @if (isVerifying()) {
                  <span class="flex items-center justify-center gap-2">
                    <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Verifying...
                  </span>
                } @else {
                  <span>Verify</span>
                }
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgeGateComponent {
  store = inject(StoreService);
  sound = inject(SoundService);
  ai = inject(AiService);

  step = signal(1);
  selectedTier = signal('');
  justification = signal('');
  error = signal('');
  isVerifying = signal(false);
  
  tiers = ['13+', '14+', '15+', '16+', '17+', '18+', '19+', '20+'];

  wordCountValidity = computed(() => {
    const text = this.justification();
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const minWordCount = 10;
    const percentage = Math.min((wordCount / minWordCount) * 100, 100);

    if (wordCount < minWordCount) {
      const text = `${wordCount} / ${minWordCount} words`;
      const color = wordCount < (minWordCount / 2) ? 'bg-red-500' : 'bg-orange-500';
      return { percentage, color, text, isSufficient: false };
    }
    
    return { percentage: 100, color: 'bg-green-500', text: `${wordCount} / ${minWordCount} words`, isSufficient: true };
  });

  selectTier(tier: string) {
    this.sound.playTapSound();
    this.selectedTier.set(tier);
    this.step.set(2);
  }
  
  goBack() {
    this.sound.playTapSound();
    this.step.set(1);
    this.error.set('');
  }

  async submit() {
    this.sound.playTapSound();
    this.error.set('');

    const text = this.justification();
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const minWordCount = 10;

    if (wordCount < minWordCount) {
      this.error.set(`Please write at least ${minWordCount} words.`);
      return;
    }
    
    this.isVerifying.set(true);

    try {
      const result = await this.ai.validateJustification(text, this.selectedTier());
      if (result.isValid) {
        this.store.verifyAge(this.selectedTier());
        // Automatically log in as a guest user after verification
        this.store.login('Guest User');
      } else {
        this.error.set(result.reason || "The justification provided was not valid.");
      }
    } catch (e) {
      this.error.set("Validation service is unavailable. Please try again.");
    } finally {
      this.isVerifying.set(false);
    }
  }
}
