import { Component, inject } from '@angular/core';
import { AdService } from './ad.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-ad-overlay',
  standalone: true,
  imports: [MatIconModule],
  template: `
    @if (adService.showAd()) {
      <div class="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm">
        <div class="bg-zinc-900 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300 border border-red-900/40">
          <div class="bg-red-700 p-4 flex justify-between items-center text-white">
            <div class="flex flex-col">
              <h2 class="font-black uppercase tracking-tighter italic text-lg leading-none">Sponsor Message</h2>
              <span class="text-[10px] font-mono opacity-70 uppercase tracking-widest">Ad {{ adService.currentAdIndex() }} of {{ adService.totalAds() }}</span>
            </div>
            <button (click)="adService.nextAd()" class="hover:bg-red-800 p-2 rounded-full transition-colors flex items-center gap-2 group">
              <span class="text-xs font-bold uppercase hidden group-hover:inline">Skip</span>
              <mat-icon>skip_next</mat-icon>
            </button>
          </div>
          <div class="p-8 flex flex-col items-center text-center gap-8">
            <div class="w-32 h-32 bg-black rounded-2xl flex items-center justify-center border-2 border-red-900/40 overflow-hidden shadow-[0_0_30px_rgba(185,28,28,0.2)]">
              <img src="/public/mean-machine-bg.png" class="w-full h-full object-cover" alt="Ad Logo">
            </div>
            <div>
              <h3 class="text-3xl font-black italic uppercase text-red-500 leading-tight">Mean Machine <br> Official Gear</h3>
              <p class="text-red-900/60 mt-4 font-medium">Support the engine. Keep the machine running with official merchandise and exclusive drops.</p>
            </div>
            
            <div class="w-full space-y-3">
              <button (click)="adService.nextAd()" class="w-full py-5 bg-red-700 text-black font-black uppercase italic tracking-[0.2em] hover:bg-red-600 transition-all rounded-xl shadow-[0_10px_20px_rgba(185,28,28,0.3)] active:scale-95">
                {{ adService.currentAdIndex() === adService.totalAds() ? 'Finish' : 'Next Ad' }}
              </button>
              <p class="text-[10px] text-red-900/40 uppercase font-bold tracking-widest">Click to proceed to next sponsor</p>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class AdOverlay {
  adService = inject(AdService);
}
