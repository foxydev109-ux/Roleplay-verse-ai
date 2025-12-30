import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store.service';
import { SoundService } from '../../services/sound.service';

@Component({
  selector: 'app-auth',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-midnight p-4 animate-fade-in relative overflow-hidden">
      <!-- Background decoration -->
      <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-500/20 rounded-full blur-[100px] animate-pulse"></div>
      <div class="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-500/10 rounded-full blur-[100px]"></div>
      <div class="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-green-500/10 rounded-full blur-[80px]"></div>

      <div class="max-w-sm w-full bg-surface/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/10 text-center relative z-10">
        
        <!-- Header -->
        <div class="mb-8">
           <div class="w-16 h-16 bg-gradient-to-br from-brand-500 to-orange-500 rounded-2xl mx-auto mb-6 flex items-center justify-center text-3xl shadow-lg shadow-brand-500/20">
             <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white">
                <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" />
                <path d="M12 12a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" />
                <path d="M12 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z" />
                <path d="M12 12a5 5 0 1 1 10 0 5 5 0 0 1-10 0z" />
             </svg>
           </div>
           <h2 class="text-2xl font-bold text-white mb-2">Welcome Back</h2>
           <p class="text-slate-400 text-sm">Sign in to resume your stories</p>
        </div>

        @if (isProcessing()) {
          <div class="py-12 flex flex-col items-center justify-center animate-fade-in">
             <div class="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4"></div>
             <p class="text-slate-300 font-medium">Connecting to {{ activeProvider() }}...</p>
             <p class="text-xs text-slate-500 mt-2">Verifying credentials securely</p>
          </div>
        } @else {
          <div class="space-y-4 animate-slide-up">
            <!-- Email/Pass Form -->
            <div class="space-y-3">
              <input 
                type="text" 
                [(ngModel)]="username" 
                placeholder="Username or Email"
                class="w-full p-3.5 rounded-xl bg-midnight border border-slate-700 text-white focus:border-brand-500 transition-all outline-none placeholder:text-slate-500">
              
              <input 
                type="password" 
                placeholder="Password"
                class="w-full p-3.5 rounded-xl bg-midnight border border-slate-700 text-white focus:border-brand-500 transition-all outline-none placeholder:text-slate-500">

              <button 
                (click)="loginEmail()"
                [disabled]="!username"
                class="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 active:scale-95 text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-500/20">
                Sign In with Email
              </button>
            </div>

            <div class="relative py-4">
               <div class="absolute inset-0 flex items-center"><div class="w-full border-t border-slate-700"></div></div>
               <div class="relative flex justify-center"><span class="bg-surface px-4 text-xs text-slate-500 uppercase tracking-widest">Or continue with</span></div>
            </div>

            <!-- Social Providers -->
            <div class="grid grid-cols-3 gap-3">
              <!-- Google -->
              <button 
                (click)="loginWith('Google')"
                class="h-12 rounded-xl bg-white hover:bg-gray-50 text-slate-900 flex items-center justify-center transition-all hover:scale-105 active:scale-95 group relative overflow-hidden">
                <div class="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <svg class="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              </button>

              <!-- Apple -->
              <button 
                (click)="loginWith('Apple')"
                class="h-12 rounded-xl bg-white hover:bg-gray-50 text-black flex items-center justify-center transition-all hover:scale-105 active:scale-95 group">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.74s2.57-.99 4.31-.69c.87.13 2.19.69 3.03 1.96-3.7 1.83-3.1 6.84.46 8.35-.67 1.72-1.57 2.53-2.88 2.61zm-3.14-13c.67-1.16 2.09-1.94 2.09-1.94-.44 2.07-2.73 2.91-2.73 2.91-.78-2.18 1.49-2.74.64-.97z"/>
                </svg>
              </button>

              <!-- Microsoft -->
              <button 
                (click)="loginWith('Microsoft')"
                class="h-12 rounded-xl bg-[#2F2F2F] hover:bg-[#3F3F3F] text-white flex items-center justify-center transition-all hover:scale-105 active:scale-95 group border border-white/10">
                <svg class="w-5 h-5" viewBox="0 0 23 23">
                  <path fill="#f25022" d="M1 1h10v10H1z"/>
                  <path fill="#00a4ef" d="M1 12h10v10H1z"/>
                  <path fill="#7fba00" d="M12 1h10v10H12z"/>
                  <path fill="#ffb900" d="M12 12h10v10H12z"/>
                </svg>
              </button>
            </div>
            
            <p class="text-[10px] text-slate-500 pt-4">
              By continuing, you agree to our Terms of Service.
              <br>Age verification previously completed.
            </p>
          </div>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthComponent {
  store = inject(StoreService);
  sound = inject(SoundService);
  
  username = '';
  isProcessing = signal(false);
  activeProvider = signal('');

  loginEmail() {
    this.sound.playTapSound();
    if(this.username) {
      this.isProcessing.set(true);
      this.activeProvider.set('Email');
      setTimeout(() => {
        this.store.login(this.username, 'email');
      }, 800);
    }
  }

  loginWith(provider: 'Google' | 'Apple' | 'Microsoft') {
    this.sound.playTapSound();
    this.isProcessing.set(true);
    this.activeProvider.set(provider);

    const delay = 1500 + Math.random() * 1000;

    setTimeout(() => {
      let mockName = '';
      let mockProvider: any = '';

      if (provider === 'Google') {
        mockName = 'Google User';
        mockProvider = 'google';
      } else if (provider === 'Apple') {
        mockName = 'Apple User';
        mockProvider = 'apple';
      } else {
        mockName = 'Microsoft User';
        mockProvider = 'microsoft';
      }

      this.store.login(mockName, mockProvider);
    }, delay);
  }
}
