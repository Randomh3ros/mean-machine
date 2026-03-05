import { Component, Output, EventEmitter, AfterViewInit, ElementRef, ViewChildren, QueryList, ViewChild, inject, PLATFORM_ID } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { animate, stagger } from "motion";

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  type: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MatIconModule, CommonModule],
  template: `
    <div class="min-h-screen bg-zinc-900 text-white font-sans selection:bg-red-600 selection:text-white relative overflow-hidden">
      <!-- App Background Image -->
      <div class="fixed inset-0 z-0 opacity-20 pointer-events-none">
        <img src="/public/mean-machine-bg.png" class="w-full h-full object-cover grayscale" alt="Background">
        <div class="absolute inset-0 bg-gradient-to-b from-black/60 via-black/80 to-black"></div>
      </div>

      <div class="relative z-10 min-h-screen flex flex-col">
        <!-- Header / Jersey Pattern -->
        <header #header class="relative h-72 bg-red-600 overflow-hidden flex items-end p-8 border-b-8 border-black shadow-2xl">
          <div class="absolute inset-0 opacity-20 pointer-events-none">
            <img src="/public/mean-machine-bg.png" class="w-full h-full object-cover mix-blend-overlay" alt="Header BG">
          </div>
          <div class="relative z-10 flex flex-col gap-4">
            <div class="flex items-center gap-4">
              <div class="w-20 h-20 bg-black rounded-2xl flex items-center justify-center shadow-2xl border-2 border-white/20 overflow-hidden transform -rotate-3">
                <img src="/public/mean-machine-bg.png" class="w-full h-full object-cover" alt="Logo">
              </div>
              <div class="flex flex-col">
                <h1 class="text-6xl font-black italic uppercase tracking-tighter text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]">Mean Machine AI</h1>
                <p class="text-red-100 font-bold uppercase tracking-[0.2em] text-xs opacity-90">The Ultimate AI Playbook • Powered by Gemini</p>
              </div>
            </div>
          </div>
          <div class="absolute top-8 right-8 flex gap-4">
            <div class="w-20 h-20 border-4 border-white/30 rounded-full flex items-center justify-center font-black text-3xl italic text-white/60 shadow-inner bg-black/20 backdrop-blur-sm">18</div>
          </div>
        </header>

        <!-- Main Content -->
        <main class="max-w-7xl mx-auto p-8 -mt-16 relative z-20 w-full">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          @for (feature of features; track feature.id) {
            <button 
              #featureCard
              (click)="selectFeature.emit(feature.id)"
              class="group relative bg-black rounded-3xl p-6 text-left transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-red-600/20 border-b-4 border-red-900/20 hover:border-red-600 overflow-hidden opacity-0"
            >
              <!-- Hover Background Accent -->
              <div class="absolute top-0 right-0 w-32 h-32 bg-red-600/5 rounded-full -mr-16 -mt-16 transition-all group-hover:scale-150 group-hover:bg-red-600/10"></div>
              
              <div class="relative z-10 flex flex-col h-full gap-4">
                <div class="w-12 h-12 rounded-2xl flex items-center justify-center transition-colors shadow-lg" [ngClass]="feature.color">
                  <mat-icon class="text-white h-6 w-6">{{ feature.icon }}</mat-icon>
                </div>
                
                <div>
                  <h3 class="text-red-500 font-black italic uppercase tracking-tight text-lg leading-tight group-hover:text-red-400 transition-colors">{{ feature.title }}</h3>
                  <p class="text-red-900/60 text-xs font-medium mt-1 leading-relaxed group-hover:text-red-900/80 transition-colors">{{ feature.description }}</p>
                </div>

                <div class="mt-auto pt-4 flex items-center justify-between">
                  <span class="text-[10px] font-black uppercase tracking-widest text-red-900/40 group-hover:text-red-600 transition-colors">Launch Feature</span>
                  <mat-icon class="text-red-900/20 group-hover:text-red-600 group-hover:translate-x-1 transition-all h-4 w-4">arrow_forward</mat-icon>
                </div>
              </div>
            </button>
          }
        </div>
      </main>

      <!-- Footer -->
      <footer class="p-12 text-center border-t border-zinc-800 mt-12">
        <div class="flex justify-center gap-8 mb-8 opacity-40 grayscale hover:grayscale-0 transition-all">
          <mat-icon class="h-8 w-8">google</mat-icon>
          <mat-icon class="h-8 w-8">bolt</mat-icon>
          <mat-icon class="h-8 w-8">auto_awesome</mat-icon>
        </div>
        <p class="text-zinc-600 text-[10px] font-black uppercase tracking-[0.3em]">© 2026 Mean Machine AI • All Rights Reserved</p>
      </footer>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class Dashboard implements AfterViewInit {
  @Output() selectFeature = new EventEmitter<string>();
  @ViewChildren('featureCard') cards!: QueryList<ElementRef>;
  @ViewChild('header') header!: ElementRef;

  private platformId = inject(PLATFORM_ID);

  features: Feature[] = [
    { id: 'meme', title: 'Meme Generator', description: 'Classic meme creation with AI magic.', icon: 'image_edit_auto', color: 'bg-red-600', type: 'feature' },
    { id: 'live-voice', title: 'Live Voice AI', description: 'Real-time conversational audio with Gemini Live.', icon: 'audio_spark', color: 'bg-zinc-900', type: 'feature' },
    { id: 'veo-animate', title: 'Veo Animate', description: 'Transform static images into cinematic 16:9 videos.', icon: 'movie', color: 'bg-red-600', type: 'feature' },
    { id: 'search-grounding', title: 'Search Grounding', description: 'Get verified real-time info via Google Search.', icon: 'google', color: 'bg-zinc-900', type: 'feature' },
    { id: 'maps-grounding', title: 'Maps Grounding', description: 'Location-aware intelligence with Google Maps.', icon: 'google_pin', color: 'bg-red-600', type: 'feature' },
    { id: 'image-pro', title: 'Nano Banana Pro', description: 'Pro-grade image generation up to 4K resolution.', icon: 'image', color: 'bg-zinc-900', type: 'feature' },
    { id: 'chatbot', title: 'AI Chatbot', description: 'Advanced reasoning with Gemini 3.1 Pro.', icon: 'voice_chat', color: 'bg-red-600', type: 'feature' },
    { id: 'veo-video', title: 'Veo Video Gen', description: 'Prompt-based video generation with Veo 3.', icon: 'video_spark', color: 'bg-zinc-900', type: 'feature' },
    { id: 'aspect-ratio', title: 'Aspect Ratio Control', description: 'Custom image generation with precise ratios.', icon: 'aspect_ratio', color: 'bg-red-600', type: 'feature' },
    { id: 'analyze-image', title: 'Image Analysis', description: 'Deep visual understanding and document scanning.', icon: 'document_scanner', color: 'bg-zinc-900', type: 'feature' },
    { id: 'fast-ai', title: 'Fast AI Responses', description: 'Low-latency intelligence with Flash-Lite.', icon: 'bolt', color: 'bg-red-600', type: 'feature' },
    { id: 'video-understanding', title: 'Video Analysis', description: 'Extract key insights from video content.', icon: 'video_library', color: 'bg-zinc-900', type: 'feature' },
    { id: 'transcribe', title: 'Audio Transcribe', description: 'High-accuracy speech-to-text transcription.', icon: 'speech_to_text', color: 'bg-red-600', type: 'feature' },
    { id: 'thinking', title: 'Deep Thinking', description: 'Handle complex queries with maximum reasoning.', icon: 'network_intelligence', color: 'bg-zinc-900', type: 'feature' },
    { id: 'tts', title: 'Speech Synthesis', description: 'Natural multi-speaker text-to-speech.', icon: 'audio_spark', color: 'bg-red-600', type: 'feature' },
    { id: 'image-edit', title: 'AI Image Edit', description: 'Edit photos with simple text prompts.', icon: 'image_edit_auto', color: 'bg-zinc-900', type: 'feature' },
  ];

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      // Animate header
      animate(this.header.nativeElement, { opacity: [0, 1], y: [-50, 0] }, { duration: 0.8, ease: "easeOut" });

      // Animate cards with stagger
      const cardElements = this.cards.map(card => card.nativeElement);
      animate(cardElements, { opacity: [0, 1], y: [50, 0] }, { delay: stagger(0.05), duration: 0.5, ease: "easeOut" });
    }
  }
}
