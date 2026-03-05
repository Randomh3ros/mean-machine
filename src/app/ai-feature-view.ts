import { Component, inject, signal, Input, Output, EventEmitter } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { AiService } from './ai';
import { AdService } from './ad.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ai-feature-view',
  standalone: true,
  imports: [MatIconModule, FormsModule, CommonModule],
  template: `
    <div class="min-h-screen bg-zinc-900 text-white p-4 md:p-8">
      <div class="max-w-4xl mx-auto">
        <!-- Back Button -->
        <button (click)="back.emit()" class="flex items-center gap-2 text-red-500 font-black uppercase italic tracking-widest mb-8 hover:text-red-400 transition-colors">
          <mat-icon>arrow_back</mat-icon>
          Back to Playbook
        </button>

        <div class="bg-white rounded-3xl overflow-hidden shadow-2xl border-b-8 border-black">
          <div class="bg-red-600 p-8 flex items-center gap-4">
            <div class="w-16 h-16 bg-black rounded-2xl flex items-center justify-center shadow-lg">
              <mat-icon class="text-red-600 text-3xl h-8 w-8">{{ icon }}</mat-icon>
            </div>
            <div>
              <h2 class="text-3xl font-black italic uppercase tracking-tighter text-white">{{ title }}</h2>
              <p class="text-red-100 text-xs font-bold uppercase tracking-widest opacity-80">{{ subtitle }}</p>
            </div>
          </div>

          <div class="p-8 text-zinc-900">
            <!-- Feature Content -->
            <div class="flex flex-col gap-6">
              @if (type === 'chat' || type === 'search' || type === 'maps' || type === 'thinking') {
                <div class="bg-zinc-50 rounded-2xl p-6 min-h-[300px] max-h-[500px] overflow-y-auto border border-zinc-100 flex flex-col gap-4">
                  @for (msg of messages; track msg.id) {
                    <div [ngClass]="msg.role === 'user' ? 'self-end bg-red-600 text-white' : 'self-start bg-zinc-200 text-zinc-800'" 
                         class="max-w-[80%] p-4 rounded-2xl text-sm font-medium shadow-sm">
                      {{ msg.text }}
                    </div>
                  }
                  @if (isLoading()) {
                    <div class="self-start bg-zinc-200 text-zinc-800 p-4 rounded-2xl text-sm font-medium animate-pulse italic">
                      AI is analyzing the field...
                    </div>
                  }
                </div>
                <div class="flex gap-2">
                  <label for="chat-input" class="sr-only">Enter your play</label>
                  <input 
                    id="chat-input"
                    [(ngModel)]="userInput" 
                    (keyup.enter)="submit()"
                    placeholder="Enter your play..." 
                    class="flex-1 bg-zinc-100 border-2 border-transparent focus:border-red-600 rounded-xl px-6 py-4 outline-none transition-all font-medium"
                  >
                  <button 
                    (click)="submit()"
                    [disabled]="isLoading() || !userInput"
                    class="bg-black text-white px-8 py-4 rounded-xl font-black italic uppercase hover:bg-zinc-800 transition-all disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
              }

              @if (type === 'image' || type === 'video') {
                <div class="flex flex-col gap-4">
                  <div class="aspect-video bg-zinc-100 rounded-3xl border-4 border-dashed border-zinc-200 flex items-center justify-center overflow-hidden relative group">
                    @if (resultUrl()) {
                      @if (type === 'video') {
                        <video [src]="resultUrl()" controls class="w-full h-full object-contain"></video>
                      } @else {
                        <img [src]="resultUrl()!" alt="Generated AI content" referrerpolicy="no-referrer" class="w-full h-full object-contain">
                      }
                    } @else {
                      <div class="flex flex-col items-center gap-2 text-zinc-400">
                        <mat-icon class="text-5xl h-12 w-12">{{ type === 'image' ? 'image' : 'movie' }}</mat-icon>
                        <p class="font-bold uppercase italic tracking-widest text-xs">No media generated yet</p>
                      </div>
                    }
                    @if (resultUrl()) {
                      <button 
                        (click)="saveResult()"
                        class="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-white p-3 rounded-2xl hover:bg-red-600 transition-all shadow-xl z-20 group"
                        title="Save to Device"
                      >
                        <mat-icon class="group-hover:scale-110 transition-transform">download</mat-icon>
                      </button>
                    }
                    @if (isLoading()) {
                      <div class="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-center items-center justify-center z-10">
                        <div class="flex flex-col items-center gap-3">
                          <div class="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                          <p class="text-red-600 font-black italic uppercase tracking-widest text-xs">Generating Play...</p>
                        </div>
                      </div>
                    }
                  </div>
                  
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="flex flex-col gap-2">
                      <label for="prompt-input" class="text-[10px] font-black uppercase tracking-widest text-zinc-400">Prompt</label>
                      <textarea 
                        id="prompt-input"
                        [(ngModel)]="userInput" 
                        placeholder="Describe the scene..." 
                        class="bg-zinc-100 border-2 border-transparent focus:border-red-600 rounded-xl px-4 py-3 outline-none transition-all font-medium h-24 resize-none"
                      ></textarea>
                    </div>
                    <div class="flex flex-col gap-4">
                      @if (type === 'image') {
                        <div class="flex flex-col gap-2">
                          <label for="aspect-ratio-select" class="text-[10px] font-black uppercase tracking-widest text-zinc-400">Aspect Ratio</label>
                          <select id="aspect-ratio-select" [(ngModel)]="aspectRatio" class="bg-zinc-100 rounded-xl px-4 py-2 outline-none font-bold uppercase text-xs">
                            <option value="1:1">1:1 Square</option>
                            <option value="16:9">16:9 Cinematic</option>
                            <option value="9:16">9:16 Portrait</option>
                            <option value="4:3">4:3 Classic</option>
                          </select>
                        </div>
                      }
                      <button 
                        (click)="submit()"
                        [disabled]="isLoading() || !userInput"
                        class="mt-auto w-full bg-red-600 text-white py-4 rounded-xl font-black italic uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 disabled:opacity-50"
                      >
                        Generate
                      </button>
                    </div>
                  </div>
                </div>
              }

              @if (type === 'tts') {
                <div class="flex flex-col gap-6">
                  <label for="tts-input" class="sr-only">Enter text to speak</label>
                  <textarea 
                    id="tts-input"
                    [(ngModel)]="userInput" 
                    placeholder="Enter text to speak..." 
                    class="bg-zinc-100 border-2 border-transparent focus:border-red-600 rounded-xl px-6 py-4 outline-none transition-all font-medium h-48"
                  ></textarea>
                  <div class="flex gap-4 items-center">
                    <label for="voice-select" class="sr-only">Select voice</label>
                    <select id="voice-select" [(ngModel)]="voice" class="bg-zinc-100 rounded-xl px-6 py-4 outline-none font-bold uppercase text-sm flex-1">
                      <option value="Kore">Kore (Male)</option>
                      <option value="Puck">Puck (Female)</option>
                      <option value="Charon">Charon (Deep)</option>
                    </select>
                    <button 
                      (click)="submit()"
                      [disabled]="isLoading() || !userInput"
                      class="bg-red-600 text-white px-12 py-4 rounded-xl font-black italic uppercase tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 disabled:opacity-50"
                    >
                      Speak
                    </button>
                  </div>
                  @if (audioUrl()) {
                    <audio [src]="audioUrl()" controls class="w-full mt-4"></audio>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class AiFeatureView {
  @Input() id = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() icon = '';
  @Input() type = '';
  @Output() back = new EventEmitter<void>();

  private aiService = inject(AiService);
  private adService = inject(AdService);

  userInput = '';
  isLoading = signal(false);
  messages: { id: number, role: 'user' | 'ai', text: string }[] = [];
  resultUrl = signal<string | null>(null);
  audioUrl = signal<string | null>(null);
  aspectRatio = '1:1';
  voice = 'Kore';

  saveResult() {
    const url = this.resultUrl();
    if (!url) return;

    const link = document.createElement('a');
    link.href = url;
    link.download = this.type === 'video' ? 'mean-machine-video.mp4' : 'mean-machine-image.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Trigger 2 ads after saving
    this.adService.triggerAd(2);
  }

  async submit() {
    if (!this.userInput) return;
    
    // Trigger ad on submission
    this.adService.triggerAd();

    const input = this.userInput;
    this.userInput = '';
    this.isLoading.set(true);

    if (this.type === 'chat' || this.type === 'search' || this.type === 'maps' || this.type === 'thinking') {
      this.messages.push({ id: Date.now(), role: 'user', text: input });
      
      try {
        let response = '';
        if (this.type === 'chat') response = await this.aiService.chat(input);
        else if (this.type === 'search') response = await this.aiService.searchGrounding(input);
        else if (this.type === 'maps') response = await this.aiService.mapsGrounding(input);
        else if (this.type === 'thinking') response = await this.aiService.deepThinking(input);
        
        this.messages.push({ id: Date.now() + 1, role: 'ai', text: response });
      } catch (err) {
        console.error(err);
        this.messages.push({ id: Date.now() + 1, role: 'ai', text: 'Error processing play. Check the sideline.' });
      }
    } else if (this.type === 'image') {
      try {
        const url = await this.aiService.generateImage(input, { aspectRatio: this.aspectRatio });
        this.resultUrl.set(url);
      } catch (err) {
        console.error(err);
      }
    } else if (this.type === 'tts') {
      try {
        const base64 = await this.aiService.generateSpeech(input, this.voice);
        if (base64) {
          this.audioUrl.set(`data:audio/mpeg;base64,${base64}`);
        }
      } catch (err) {
        console.error(err);
      }
    } else if (this.type === 'video') {
      try {
        let op = await this.aiService.generateVideo(input);
        while (op && typeof op === 'object' && 'done' in op && !op.done) {
          await new Promise(r => setTimeout(r, 5000));
          op = await this.aiService.getOperationStatus(op);
        }
        const videoUrl = (op as { response?: { generatedVideos?: { video?: { uri?: string } }[] } })?.response?.generatedVideos?.[0]?.video?.uri;
        if (videoUrl) {
          this.resultUrl.set(videoUrl);
        }
      } catch (err) {
        console.error(err);
      }
    }

    this.isLoading.set(false);
  }
}
