import { Component, inject, signal, ElementRef, ViewChild, effect, OnDestroy, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService, ChatSession, JournalEntry, ChatMode, ReactionType, Message } from '../../services/store.service';
import { AiService } from '../../services/ai.service';
import { SoundService } from '../../services/sound.service';

interface ParsedMessagePart {
  type: 'dialogue' | 'monologue';
  text: string;
}
interface ParsedMessage extends Message {
  parts: ParsedMessagePart[];
}

@Component({
  selector: 'app-chat',
  imports: [CommonModule, FormsModule, NgOptimizedImage],
  templateUrl: './chat.component.html',
  host: { '(document:click)': 'onDocumentClick($event)' },
  styles: [`
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
    @keyframes bounce { 0%, 100% { transform: translateY(0); animation-timing-function: cubic-bezier(0.8, 0, 1, 1); } 50% { transform: translateY(-25%); animation-timing-function: cubic-bezier(0, 0, 0.2, 1); } }
    @keyframes slideInLeft { 0% { transform: translateX(100%); } 100% { transform: translateX(0); } }
    .animate-slide-in-left { animation: slideInLeft 0.3s ease-out; }
    .reaction-btn { @apply p-1 rounded-full text-lg transition-transform hover:scale-125; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChatComponent implements OnDestroy {
  store = inject(StoreService);
  ai = inject(AiService);
  sound = inject(SoundService);
  private elementRef = inject(ElementRef);
  
  @ViewChild('scrollContainer') scrollContainer!: ElementRef;
  
  activeSession = this.store.activeSession;
  character = computed(() => this.store.characters().find(c => c.id === this.activeSession()?.characterId));
  world = computed(() => this.store.worlds().find(w => w.id === this.activeSession()?.worldId));

  parsedMessages = computed<ParsedMessage[]>(() => {
    const messages = this.activeSession()?.messages || [];
    return messages.map(msg => {
      const parts: ParsedMessagePart[] = [];
      const regex = /\*\{(.*?)\}\*/gs;
      let lastIndex = 0;
      let match;

      while ((match = regex.exec(msg.text)) !== null) {
        if (match.index > lastIndex) parts.push({ type: 'dialogue', text: msg.text.substring(lastIndex, match.index) });
        parts.push({ type: 'monologue', text: match[1] });
        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < msg.text.length) parts.push({ type: 'dialogue', text: msg.text.substring(lastIndex) });
      if (parts.length === 0) parts.push({ type: 'dialogue', text: msg.text });

      return { ...msg, parts };
    });
  });

  newMessage = '';
  isThinking = signal(false);
  thinkingMessage = signal<string | null>(null);
  
  isJournalOpen = signal(false);
  newJournalEntry = '';
  editingEntryId = signal<string | null>(null);
  editText = '';
  
  isReportModalOpen = signal(false);
  reportReason = '';
  isOptionsMenuOpen = signal(false);
  isDirectorToolkitOpen = signal(false);
  isCompassMenuOpen = signal(false);

  narrativePressure = computed(() => this.activeSession()?.narrativePressure ?? 0);
  stamina = computed(() => this.activeSession()?.stamina ?? 100);
  traits = computed(() => this.character()?.traits ?? []);

  private thinkingTimer: any;
  private thinkingAnimator: any;
  private thinkingTimeout: any;

  constructor() {
    effect(() => {
       const msgs = this.activeSession()?.messages;
       setTimeout(() => this.scrollToBottom(), 100);
    });
  }
  
  onDocumentClick(event: MouseEvent) {
    if (this.isOptionsMenuOpen() && !this.elementRef.nativeElement.contains(event.target)) {
      this.isOptionsMenuOpen.set(false);
    }
  }

  ngOnDestroy() {
    clearTimeout(this.thinkingTimer);
    clearInterval(this.thinkingAnimator);
    clearTimeout(this.thinkingTimeout);
  }

  closeChat() {
    this.sound.playTapSound();
    this.store.activeSessionId.set(null);
  }

  scrollToBottom() {
    if (this.scrollContainer) {
      const el = this.scrollContainer.nativeElement;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }

  handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); this.sendMessage(); return; }
    if (event.key.length === 1 || event.key === 'Backspace') { this.sound.playKeystrokeSound(); }
  }

  async sendMessage() {
    const text = this.newMessage.trim();
    if (!text || this.isThinking()) return;
    this.handleAiInteraction(text);
  }

  async handleAiInteraction(text: string, directorAction?: { type: string, value?: string }) {
    const session = this.activeSession();
    if (!session || this.isThinking()) return;

    this.sound.playSendSound();

    if (!directorAction) {
        this.store.addMessage(session.id, 'user', text);
        this.newMessage = '';
    } else if (text && text.startsWith('(') && text.endsWith(')')) {
        // This is a director action without user text, so don't add to chat history as a user message
    } else if (text) {
        this.store.addMessage(session.id, 'user', text);
        this.newMessage = '';
    }

    this.isThinking.set(true);
    this.isDirectorToolkitOpen.set(false);
    this.isCompassMenuOpen.set(false);
    this.scrollToBottom();

    // Clear previous timers
    clearTimeout(this.thinkingTimer);
    clearInterval(this.thinkingAnimator);
    clearTimeout(this.thinkingTimeout);

    // Show 'is typing' indicator immediately
    this.thinkingMessage.set(`${this.character()?.name || 'Character'} is typing`);

    // After 11 seconds, switch to the new text animation for long waits
    this.thinkingTimer = setTimeout(() => {
      if (!this.isThinking()) return;
      clearInterval(this.thinkingAnimator); // Stop previous interval if any
      const thinkingFrames = ['....', '... ...', '.... ... ....', '.... ... .... ..', '.... ... .... .. 💬'];
      let frameIndex = 0;
      this.thinkingMessage.set(thinkingFrames[frameIndex]);
      this.thinkingAnimator = setInterval(() => {
        frameIndex = (frameIndex + 1) % thinkingFrames.length;
        this.thinkingMessage.set(thinkingFrames[frameIndex]);
      }, 2500);
    }, 11000);
    
    // AI call with 30s timeout
    const aiPromise = this.ai.generateResponse(session, text, directorAction);
    const timeoutPromise = new Promise<string>((_, reject) => {
      this.thinkingTimeout = setTimeout(() => reject(new Error('AI response timed out.')), 30000);
    });

    try {
      const response = await Promise.race([aiPromise, timeoutPromise]);
      this.sound.playReceiveSound();
      this.store.addMessage(session.id, 'model', response);
    } catch (e) {
      console.error(e);
      this.store.addMessage(session.id, 'model', "I seem to have lost my train of thought... (The request timed out).");
    } finally {
      this.isThinking.set(false);
      this.thinkingMessage.set(null);
      clearTimeout(this.thinkingTimer);
      clearInterval(this.thinkingAnimator);
      clearTimeout(this.thinkingTimeout);
    }
  }

  async requestMemory() {
    const session = this.activeSession();
    const char = this.character();
    const world = this.world();
    if (!session || !char || !world || this.isThinking()) return;
    
    this.isDirectorToolkitOpen.set(false);
    this.isThinking.set(true);
    this.sound.playSendSound();
    this.thinkingMessage.set(`${char.name} is remembering...`);

    const timeoutPromise = new Promise<string>((_, reject) => {
      this.thinkingTimeout = setTimeout(() => reject(new Error('AI memory timed out.')), 15000);
    });

    try {
      const memoryPromise = this.ai.generateCharacterMemory(char, world, session);
      const memoryText = await Promise.race([memoryPromise, timeoutPromise]);
      const formattedMemory = `*A memory bubbles to the surface...*\n\n*${memoryText}*`;
      this.store.addMessage(session.id, 'model', formattedMemory);
      this.sound.playReceiveSound();
    } catch (e) {
      console.error('Failed to generate memory:', e);
      this.store.addMessage(session.id, 'model', "*I tried to recall something, but the memory slipped away...*");
    } finally {
      this.isThinking.set(false);
      this.thinkingMessage.set(null);
      clearTimeout(this.thinkingTimeout);
    }
  }

  influenceFate() {
    const text = this.newMessage.trim() || `(The user tugs a fate thread, influencing the narrative.)`;
    this.handleAiInteraction(text, { type: 'fate' });
  }

  steerWithCompass(direction: 'Heart' | 'Mind' | 'Fate' | 'Chaos') {
      const text = this.newMessage.trim() || `(The user turns the narrative compass towards ${direction}.)`;
      this.handleAiInteraction(text, { type: 'compass', value: direction });
  }

  introduceComplication() {
      const text = this.newMessage.trim() || `(The user introduces a complication to the scene.)`;
      this.handleAiInteraction(text, { type: 'complication' });
  }
  
  changeChatMode(mode: ChatMode) {
    const sessionId = this.activeSession()?.id;
    if (sessionId) this.store.updateSessionMode(sessionId, mode);
  }

  toggleInnerMonologue(event: Event) {
    const input = event.target as HTMLInputElement;
    const sessionId = this.activeSession()?.id;
    if(sessionId) this.store.toggleInnerMonologue(sessionId, input.checked);
  }
  
  quickSave() {
    const sessionId = this.activeSession()?.id;
    if(sessionId) {
      this.store.quickSaveSession(sessionId);
      this.sound.playSendSound();
      this.isOptionsMenuOpen.set(false);
    }
  }
  
  quickLoad() {
    const sessionId = this.activeSession()?.id;
    if(sessionId) {
      if(confirm('Load your last quick save? This will replace the current conversation.')) {
        this.store.quickLoadSession(sessionId);
        this.sound.playReceiveSound();
      }
      this.isOptionsMenuOpen.set(false);
    }
  }

  addReaction(messageId: string, reactionType: ReactionType) {
    const sessionId = this.activeSession()?.id;
    if (sessionId) { this.store.addReaction(sessionId, messageId, reactionType); this.sound.playTapSound(); }
  }

  getReactionEmoji(reactionType: ReactionType): string {
    switch (reactionType) {
      case 'Like': return '👍';
      case 'Love': return '❤️';
      case 'Dislike': return '👎';
      case 'Hate': return '😠';
      case 'Interesting': return '🤔';
      case 'Fun': return '😄';
      case 'Helpful': return '💡';
      default: return '';
    }
  }

  toggleJournal() { this.sound.playTapSound(); this.isJournalOpen.set(!this.isJournalOpen()); }

  resetConversation() {
    if (confirm('Are you sure? This will delete all messages in this chat.')) {
      const sessionId = this.activeSession()?.id;
      if (sessionId) this.store.resetSession(sessionId);
    }
    this.isOptionsMenuOpen.set(false);
  }

  blockCharacter() {
    const char = this.character();
    if (char && confirm(`Block ${char.name}? You will no longer see them in the app.`)) {
      this.store.blockCharacter(char.id);
      this.closeChat();
    }
    this.isOptionsMenuOpen.set(false);
  }

  openReportModal() { this.isReportModalOpen.set(true); this.isOptionsMenuOpen.set(false); }
  
  submitReport() {
    if (!this.reportReason.trim()) return;
    alert('Report submitted. Our team will review it shortly.');
    this.reportReason = '';
    this.isReportModalOpen.set(false);
  }

  saveNewEntry() {
    if (!this.newJournalEntry.trim()) return;
    const sessionId = this.activeSession()?.id;
    if (sessionId) { this.store.addJournalEntry(sessionId, this.newJournalEntry.trim()); this.newJournalEntry = ''; this.sound.playSendSound(); }
  }

  startEditing(entry: JournalEntry) { this.editingEntryId.set(entry.id); this.editText = entry.text; }
  saveEditedEntry(entryId: string) { const sessionId = this.activeSession()?.id; if (sessionId && this.editText.trim()) { this.store.updateJournalEntry(sessionId, entryId, this.editText.trim()); this.editingEntryId.set(null); this.editText = ''; } }
  deleteEntry(entryId: string) { const sessionId = this.activeSession()?.id; if (sessionId) { this.store.deleteJournalEntry(sessionId, entryId); } }
}