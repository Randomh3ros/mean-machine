import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AdService {
  showAd = signal(false);
  currentAdIndex = signal(1);
  totalAds = signal(3);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private adTimer: any;
  private platformId = inject(PLATFORM_ID);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.startIntervalAd();
    }
  }

  private startIntervalAd() {
    // Show ad every 5 minutes
    this.adTimer = setInterval(() => {
      this.triggerAd();
    }, 5 * 60 * 1000);
  }

  triggerAd(count = 1) {
    this.totalAds.set(count);
    this.currentAdIndex.set(1);
    this.showAd.set(true);
  }

  triggerAds(count = 1) {
    this.triggerAd(count);
  }

  nextAd() {
    if (this.currentAdIndex() < this.totalAds()) {
      this.currentAdIndex.update(i => i + 1);
    } else {
      this.closeAd();
    }
  }

  closeAd() {
    this.showAd.set(false);
  }
}
