import { Component, signal, inject, AfterViewInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Dashboard } from './dashboard';
import { MemeGenerator } from './meme-generator';
import { AiFeatureView } from './ai-feature-view';
import { AdOverlay } from './ad-overlay';
import { AdService } from './ad.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [Dashboard, MemeGenerator, AiFeatureView, AdOverlay, MatIconModule],
  template: `
    <div class="min-h-screen bg-zinc-900 relative">
      <!-- Security Overlay for Screenshot Protection -->
      <div id="security-overlay" class="fixed inset-0 z-[9999] bg-black flex items-center justify-center opacity-0 pointer-events-none transition-opacity duration-300 backdrop-blur-3xl">
        <div class="text-center p-8">
          <div class="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse shadow-[0_0_30px_rgba(220,38,38,0.5)]">
            <mat-icon class="text-black text-5xl h-12 w-12">security</mat-icon>
          </div>
          <h2 class="text-3xl font-black italic uppercase text-red-500 tracking-tighter mb-2">Security Protocol Active</h2>
          <p class="text-red-900/60 font-bold uppercase tracking-widest text-xs">Unauthorized Capture Detected // Content Blanked</p>
        </div>
      </div>

      @if (currentView() === 'dashboard') {
        <app-dashboard (selectFeature)="onSelectFeature($event)"></app-dashboard>
      } @else if (currentView() === 'meme') {
        <div class="bg-zinc-900 min-h-screen p-4">
          <button (click)="currentView.set('dashboard')" class="mb-4 flex items-center gap-2 text-red-600 font-black uppercase italic tracking-widest hover:text-red-500 transition-colors">
            <mat-icon>arrow_back</mat-icon>
            Back to Playbook
          </button>
          <app-meme-generator></app-meme-generator>
        </div>
      } @else {
        <app-ai-feature-view 
          [id]="selectedFeatureId()" 
          [title]="featureTitle()" 
          [subtitle]="featureSubtitle()" 
          [icon]="featureIcon()" 
          [type]="featureType()"
          (back)="currentView.set('dashboard')"
        ></app-ai-feature-view>
      }

      <app-ad-overlay></app-ad-overlay>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class App implements AfterViewInit {
  currentView = signal<'dashboard' | 'meme' | 'feature'>('dashboard');
  selectedFeatureId = signal('');
  featureTitle = signal('');
  featureSubtitle = signal('');
  featureIcon = signal('');
  featureType = signal('');

  private adService = inject(AdService);
  private platformId = inject(PLATFORM_ID);

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      const overlay = document.getElementById('security-overlay');
      
      window.addEventListener('blur', () => {
        if (overlay) {
          overlay.classList.remove('opacity-0', 'pointer-events-none');
          overlay.classList.add('opacity-100');
        }
      });

      window.addEventListener('focus', () => {
        if (overlay) {
          overlay.classList.add('opacity-0', 'pointer-events-none');
          overlay.classList.remove('opacity-100');
        }
      });

      // Block common screenshot shortcuts
      window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && (e.key === 'p' || e.key === 's')) {
          e.preventDefault();
        }
      });
    }
  }

  onSelectFeature(id: string) {
    if (id === 'meme') {
      this.currentView.set('meme');
    } else {
      this.selectedFeatureId.set(id);
      this.setupFeature(id);
      this.currentView.set('feature');
    }
    // Trigger ad on navigation
    this.adService.triggerAd();
  }

  private setupFeature(id: string) {
    const features: Record<string, { title: string, subtitle: string, icon: string, type: string }> = {
      'chatbot': { title: 'AI Chatbot', subtitle: 'Gemini 3.1 Pro Intelligence', icon: 'voice_chat', type: 'chat' },
      'search-grounding': { title: 'Search Grounding', subtitle: 'Google Search Verified', icon: 'google', type: 'search' },
      'maps-grounding': { title: 'Maps Grounding', subtitle: 'Google Maps Location Data', icon: 'google_pin', type: 'maps' },
      'thinking': { title: 'Deep Thinking', subtitle: 'Maximum Reasoning Mode', icon: 'network_intelligence', type: 'thinking' },
      'image-pro': { title: 'Nano Banana Pro', subtitle: 'High-Res Image Generation', icon: 'image', type: 'image' },
      'veo-video': { title: 'Veo Video Gen', subtitle: 'Cinematic Video Generation', icon: 'video_spark', type: 'video' },
      'tts': { title: 'Speech Synthesis', subtitle: 'Natural Multi-Speaker TTS', icon: 'audio_spark', type: 'tts' },
      'image-edit': { title: 'AI Image Edit', subtitle: 'Edit with Prompts', icon: 'image_edit_auto', type: 'image' },
      'veo-animate': { title: 'Veo Animate', subtitle: 'Image to Video', icon: 'movie', type: 'video' },
      'fast-ai': { title: 'Fast AI', subtitle: 'Low-Latency Flash Lite', icon: 'bolt', type: 'chat' },
      'analyze-image': { title: 'Image Analysis', subtitle: 'Pro Image Understanding', icon: 'document_scanner', type: 'chat' },
      'video-understanding': { title: 'Video Analysis', subtitle: 'Pro Video Understanding', icon: 'video_library', type: 'chat' },
      'transcribe': { title: 'Audio Transcribe', subtitle: 'Speech to Text', icon: 'speech_to_text', type: 'chat' },
      'aspect-ratio': { title: 'Aspect Ratio', subtitle: 'Precise Image Generation', icon: 'aspect_ratio', type: 'image' },
    };

    const f = features[id] || { title: 'AI Feature', subtitle: 'Powered by Gemini', icon: 'bolt', type: 'chat' };
    this.featureTitle.set(f.title);
    this.featureSubtitle.set(f.subtitle);
    this.featureIcon.set(f.icon);
    this.featureType.set(f.type);
  }
}
