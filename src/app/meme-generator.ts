import { Component, ElementRef, ViewChild, signal, inject, AfterViewInit, OnDestroy, PLATFORM_ID, computed } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AiService } from './ai';
import { AdService } from './ad.service';
import type Konva from 'konva';

interface MemeTemplate {
  id: string;
  url: string;
  name: string;
}

@Component({
  selector: 'app-meme-generator',
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="min-h-screen bg-black p-4 md:p-8 font-sans text-red-500">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <!-- Left Column: Canvas Area -->
        <div class="lg:col-span-8 flex flex-col gap-4">
          <div class="flex items-center justify-between mb-2">
            <div class="flex gap-2" role="group" aria-label="History controls">
              <button 
                (click)="undo()" 
                [disabled]="undoStack.length === 0"
                class="p-2 bg-zinc-900 border border-red-900/30 rounded-lg hover:bg-zinc-800 disabled:opacity-30 transition-all text-red-500"
                title="Undo"
                aria-label="Undo last action"
              >
                <mat-icon aria-hidden="true">undo</mat-icon>
              </button>
              <button 
                (click)="redo()" 
                [disabled]="redoStack.length === 0"
                class="p-2 bg-zinc-900 border border-red-900/30 rounded-lg hover:bg-zinc-800 disabled:opacity-30 transition-all text-red-500"
                title="Redo"
                aria-label="Redo last action"
              >
                <mat-icon aria-hidden="true">redo</mat-icon>
              </button>
              <div class="h-8 w-px bg-red-900/20 mx-2"></div>
              <button 
                (click)="resetZoom()" 
                class="p-2 bg-zinc-900 border border-red-900/30 rounded-lg hover:bg-zinc-800 transition-all text-red-500"
                title="Reset Zoom"
              >
                <mat-icon aria-hidden="true">zoom_out_map</mat-icon>
              </button>
            </div>
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 bg-black rounded-lg border border-red-600/30 overflow-hidden shadow-lg transform -rotate-2">
                <img src="/public/mean-machine-bg.png" class="w-full h-full object-cover" alt="Logo">
              </div>
              <div class="text-xs font-mono text-red-600 uppercase tracking-widest font-bold">Mean Machine v3.0 // Layer Engine</div>
            </div>
          </div>

          <div class="bg-zinc-900 rounded-2xl shadow-2xl border border-red-900/20 overflow-hidden relative group">
            <div #canvasContainer 
                 class="w-full aspect-square bg-black flex items-center justify-center overflow-hidden cursor-crosshair"
                 (wheel)="handleWheel($event)"
                 role="region" 
                 aria-label="Meme canvas editor">
              @if (!selectedImage()) {
                <div class="text-red-900/50 flex flex-col items-center gap-2">
                  <mat-icon class="text-6xl h-16 w-16" aria-hidden="true">image</mat-icon>
                  <p class="font-bold uppercase tracking-tighter">Initialize System: Select Template</p>
                </div>
              }
            </div>
            
            <!-- Zoom/Pan Info Overlay -->
            <div class="absolute bottom-4 left-4 text-[10px] font-mono text-red-900/40 pointer-events-none uppercase">
              Scroll to Zoom // Drag Stage to Pan
            </div>

            @if (isAnalyzing()) {
              <div class="absolute inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50" role="status" aria-live="polite">
                <div class="flex flex-col items-center gap-4">
                  <div class="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(220,38,38,0.5)]"></div>
                  <p class="text-red-500 font-black tracking-[0.2em] uppercase text-sm animate-pulse">Neural Processing...</p>
                </div>
              </div>
            }
          </div>

          <div class="flex flex-wrap gap-3" role="group" aria-label="Main actions">
            <button 
              (click)="fileInput.click()"
              class="flex items-center gap-2 px-6 py-4 bg-zinc-900 border border-red-900/30 rounded-xl font-bold text-red-500 hover:bg-zinc-800 transition-all shadow-lg active:scale-95 uppercase text-sm"
              aria-label="Upload your own image"
            >
              <mat-icon aria-hidden="true">upload</mat-icon>
              Upload
            </button>
            <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" accept="image/*" aria-hidden="true">

            <button 
              (click)="generateMagicCaptions()"
              [disabled]="!selectedImage() || isAnalyzing()"
              class="flex items-center gap-2 px-6 py-4 bg-red-700 text-black rounded-xl font-black hover:bg-red-600 transition-all shadow-[0_0_20px_rgba(185,28,28,0.3)] disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 uppercase text-sm"
            >
              <mat-icon aria-hidden="true">auto_awesome</mat-icon>
              Magic Caption
            </button>

            <button 
              (click)="downloadMeme()"
              [disabled]="!selectedImage()"
              class="flex items-center gap-2 px-6 py-4 bg-zinc-100 text-black rounded-xl font-black hover:bg-white transition-all shadow-lg disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 uppercase text-sm"
            >
              <mat-icon aria-hidden="true">download</mat-icon>
              Export
            </button>
          </div>

          <!-- Social Sharing -->
          @if (selectedImage()) {
            <div class="flex flex-wrap gap-2 mt-2" role="group" aria-label="Social sharing">
              <button 
                (click)="shareOnTwitter()"
                class="flex items-center gap-2 px-4 py-2 bg-[#1DA1F2] text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-all active:scale-95"
                aria-label="Share on Twitter"
              >
                <mat-icon class="text-sm h-4 w-4" aria-hidden="true">share</mat-icon>
                Twitter
              </button>
              <button 
                (click)="shareOnFacebook()"
                class="flex items-center gap-2 px-4 py-2 bg-[#4267B2] text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-all active:scale-95"
                aria-label="Share on Facebook"
              >
                <mat-icon class="text-sm h-4 w-4" aria-hidden="true">facebook</mat-icon>
                Facebook
              </button>
              <button 
                (click)="shareGeneral()"
                class="flex items-center gap-2 px-4 py-2 bg-zinc-800 text-red-500 rounded-lg text-sm font-semibold hover:bg-zinc-700 transition-all active:scale-95"
                aria-label="More sharing options"
              >
                <mat-icon class="text-sm h-4 w-4" aria-hidden="true">more_horiz</mat-icon>
                Share
              </button>
            </div>
          }
        </div>

        <!-- Right Column: Controls & Layers -->
        <div class="lg:col-span-4 flex flex-col gap-6">
          
          <!-- Layer Management -->
          <div class="bg-zinc-900 p-6 rounded-2xl border border-red-900/20 shadow-xl">
            <h3 class="text-xs font-black uppercase tracking-[0.2em] text-red-600 mb-4 flex items-center justify-between">
              <span class="flex items-center gap-2">
                <mat-icon class="text-sm h-4 w-4" aria-hidden="true">layers</mat-icon>
                Layer Stack
              </span>
              <span class="text-[10px] opacity-50">{{ layers().length }} Objects</span>
            </h3>
            
            <div class="flex flex-col gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              @for (layerNode of layers(); track layerNode.id; let i = $index) {
                <div 
                  class="flex items-center gap-3 p-3 rounded-xl bg-black border border-red-900/10 hover:border-red-600/40 transition-all group"
                  [class.border-red-600]="isSelected(layerNode.node)"
                >
                  <button (click)="selectNode(layerNode.node, $event)" class="flex-1 text-left flex items-center gap-3">
                    <mat-icon class="text-red-900/40 group-hover:text-red-500 transition-colors text-sm h-4 w-4">
                      {{ layerNode.type === 'Text' ? 'title' : 'image' }}
                    </mat-icon>
                    <span class="text-xs font-bold truncate max-w-[120px]">{{ layerNode.name || layerNode.type }}</span>
                  </button>
                  
                  <div class="flex items-center gap-1">
                    <button (click)="toggleLock(layerNode.node)" class="p-1 hover:bg-red-900/20 rounded transition-colors" [title]="layerNode.locked ? 'Unlock' : 'Lock'">
                      <mat-icon class="text-xs h-4 w-4" [class.text-red-600]="layerNode.locked" [class.text-red-900/30]="!layerNode.locked">
                        {{ layerNode.locked ? 'lock' : 'lock_open' }}
                      </mat-icon>
                    </button>
                    <button (click)="moveLayer(layerNode.node, 'up')" [disabled]="i === 0" class="p-1 hover:bg-red-900/20 rounded disabled:opacity-10">
                      <mat-icon class="text-xs h-4 w-4">arrow_upward</mat-icon>
                    </button>
                    <button (click)="moveLayer(layerNode.node, 'down')" [disabled]="i === layers().length - 1" class="p-1 hover:bg-red-900/20 rounded disabled:opacity-10">
                      <mat-icon class="text-xs h-4 w-4">arrow_downward</mat-icon>
                    </button>
                  </div>
                </div>
              } @empty {
                <div class="text-center py-8 text-red-900/30 text-[10px] uppercase font-bold tracking-widest">
                  Stack Empty
                </div>
              }
            </div>

            @if (layers().length > 0) {
              <div class="mt-4 pt-4 border-t border-red-900/10 flex flex-col gap-4">
                <div class="flex items-center justify-between">
                  <span class="text-[10px] font-black uppercase tracking-widest text-red-900/60">Selected Opacity</span>
                  <input 
                    type="range" 
                    min="0" max="1" step="0.1" 
                    [ngModel]="getSelectedOpacity()" 
                    (ngModelChange)="updateSelectedOpacity($event)"
                    class="w-24 accent-red-600"
                  >
                </div>
                <div class="flex gap-2">
                  <button 
                    (click)="groupSelected()"
                    [disabled]="transformer?.nodes()?.length! < 2"
                    class="flex-1 py-2 bg-red-900/20 text-red-500 rounded-lg text-[10px] font-black uppercase hover:bg-red-900/40 transition-all disabled:opacity-20"
                  >
                    Group
                  </button>
                  <button 
                    (click)="selectAll()"
                    class="flex-1 py-2 bg-zinc-800 text-red-500 rounded-lg text-[10px] font-black uppercase hover:bg-zinc-700 transition-all"
                  >
                    Select All
                  </button>
                  <button 
                    (click)="deleteSelected()"
                    [disabled]="transformer?.nodes()?.length === 0"
                    class="flex-1 py-2 bg-red-900/40 text-red-500 rounded-lg text-[10px] font-black uppercase hover:bg-red-900/60 transition-all disabled:opacity-20"
                  >
                    Delete
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Custom Caption -->
          <div class="bg-zinc-900 p-6 rounded-2xl border border-red-900/20 shadow-xl">
            <h3 class="text-xs font-black uppercase tracking-[0.2em] text-red-600 mb-4 flex items-center gap-2">
              <mat-icon class="text-sm h-4 w-4" aria-hidden="true">edit</mat-icon>
              Edit Content
            </h3>
            <div class="flex flex-col gap-3">
              <textarea 
                [(ngModel)]="customCaptionText"
                placeholder="INPUT DATA..."
                class="w-full bg-black border border-red-900/30 rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-red-600 outline-none resize-none h-24 text-red-500 placeholder-red-900/30 font-bold"
              ></textarea>
              <div class="flex gap-2">
                <button 
                  (click)="applyCaption(customCaptionText)"
                  [disabled]="!selectedImage() || !customCaptionText"
                  class="flex-1 py-3 bg-red-700 text-black rounded-xl font-black hover:bg-red-600 disabled:opacity-30 transition-all uppercase text-xs"
                >
                  Inject Text
                </button>
                <button 
                  (click)="clearText()"
                  [disabled]="!selectedImage()"
                  class="px-4 py-3 bg-zinc-800 text-red-500 rounded-xl font-black hover:bg-zinc-700 disabled:opacity-30 transition-all uppercase text-xs"
                >
                  Purge
                </button>
              </div>
            </div>

            <!-- Text Styles -->
            <div class="mt-6 pt-6 border-t border-red-900/10 flex flex-col gap-4">
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-1">
                  <label for="fontEngine" class="text-[9px] font-black uppercase tracking-widest text-red-900/60">Font Engine</label>
                  <select 
                    id="fontEngine"
                    [(ngModel)]="textStyle.fontFamily" 
                    (change)="updateTextStyles()"
                    class="bg-black border border-red-900/30 rounded-lg px-2 py-2 text-[10px] outline-none text-red-500 font-bold"
                  >
                    <option value="Impact">Impact</option>
                    <option value="Inter">Inter</option>
                    <option value="Space Grotesk">Space Grotesk</option>
                    <option value="Arial">Arial</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1">
                  <label for="fontSize" class="text-[9px] font-black uppercase tracking-widest text-red-900/60">Font Size</label>
                  <input 
                    id="fontSize"
                    type="number" 
                    [(ngModel)]="textStyle.fontSize" 
                    (change)="updateTextStyles()"
                    class="bg-black border border-red-900/30 rounded-lg px-2 py-2 text-[10px] outline-none text-red-500 font-bold"
                  >
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button 
                  (click)="textStyle.fontWeight = textStyle.fontWeight === 'bold' ? 'normal' : 'bold'; updateTextStyles()"
                  [class.bg-red-600]="textStyle.fontWeight === 'bold'"
                  [class.text-black]="textStyle.fontWeight === 'bold'"
                  class="flex-1 py-2 border border-red-900/30 rounded-lg text-[10px] font-black uppercase hover:bg-red-900/20 transition-all"
                >
                  Bold
                </button>
                <button 
                  (click)="textStyle.fontStyle = textStyle.fontStyle === 'italic' ? 'normal' : 'italic'; updateTextStyles()"
                  [class.bg-red-600]="textStyle.fontStyle === 'italic'"
                  [class.text-black]="textStyle.fontStyle === 'italic'"
                  class="flex-1 py-2 border border-red-900/30 rounded-lg text-[10px] font-black uppercase hover:bg-red-900/20 transition-all"
                >
                  Italic
                </button>
                <div class="flex bg-black border border-red-900/30 rounded-lg overflow-hidden">
                  <button (click)="textStyle.align = 'left'; updateTextStyles()" [class.bg-red-600]="textStyle.align === 'left'" class="p-2 hover:bg-red-900/20"><mat-icon class="text-xs h-4 w-4">format_align_left</mat-icon></button>
                  <button (click)="textStyle.align = 'center'; updateTextStyles()" [class.bg-red-600]="textStyle.align === 'center'" class="p-2 hover:bg-red-900/20"><mat-icon class="text-xs h-4 w-4">format_align_center</mat-icon></button>
                  <button (click)="textStyle.align = 'right'; updateTextStyles()" [class.bg-red-600]="textStyle.align === 'right'" class="p-2 hover:bg-red-900/20"><mat-icon class="text-xs h-4 w-4">format_align_right</mat-icon></button>
                </div>
              </div>

              <div class="flex flex-col gap-1">
                <label for="colorMatrix" class="text-[9px] font-black uppercase tracking-widest text-red-900/60">Color Matrix (Text/Stroke/Bg)</label>
                <div id="colorMatrix" class="flex gap-3">
                  <input type="color" [(ngModel)]="textStyle.fill" (change)="updateTextStyles()" class="h-10 w-10 rounded-lg cursor-pointer border border-red-900/30 p-1 bg-black" aria-label="Text color">
                  <input type="color" [(ngModel)]="textStyle.stroke" (change)="updateTextStyles()" class="h-10 w-10 rounded-lg cursor-pointer border border-red-900/30 p-1 bg-black" aria-label="Stroke color">
                  <input type="color" [(ngModel)]="textStyle.backgroundColor" (change)="updateTextStyles()" class="h-10 w-10 rounded-lg cursor-pointer border border-red-900/30 p-1 bg-black" aria-label="Background color">
                  <button (click)="textStyle.backgroundColor = 'transparent'; updateTextStyles()" class="h-10 w-10 flex items-center justify-center bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-all border border-red-900/30" aria-label="Reset background color">
                    <mat-icon class="text-xs h-4 w-4 text-red-500">format_color_reset</mat-icon>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Suggested Captions -->
          @if (suggestedCaptions().length > 0) {
            <div class="bg-zinc-900 p-6 rounded-2xl border border-red-900/20 shadow-xl">
              <h3 class="text-xs font-black uppercase tracking-[0.2em] text-red-600 mb-4 flex items-center gap-2">
                <mat-icon class="text-sm h-4 w-4 text-red-500" aria-hidden="true">auto_awesome</mat-icon>
                AI Suggestions
              </h3>
              <div class="flex flex-col gap-2" role="group" aria-label="Suggested captions">
                @for (caption of suggestedCaptions(); track caption) {
                  <button 
                    (click)="applyCaption(caption)"
                    class="text-left p-3 rounded-xl border border-red-900/10 bg-black hover:border-red-600/40 hover:bg-red-900/10 transition-all text-sm font-medium text-red-500"
                  >
                    {{ caption }}
                  </button>
                }
              </div>
            </div>
          }
          
          <!-- Templates -->
          <div class="bg-zinc-900 p-6 rounded-2xl border border-red-900/20 shadow-xl flex-1">
            <h3 class="text-xs font-black uppercase tracking-[0.2em] text-red-600 mb-4 flex items-center justify-between">
              <span class="flex items-center gap-2">
                <mat-icon class="text-sm h-4 w-4" aria-hidden="true">grid_view</mat-icon>
                Base Templates
              </span>
              <span class="text-[10px] opacity-50">{{ filteredTemplates().length }} Found</span>
            </h3>
            
            <div class="mb-4 relative">
              <input 
                type="text" 
                [(ngModel)]="templateSearchTerm"
                placeholder="Search templates..."
                class="w-full bg-black border border-red-900/30 rounded-lg px-8 py-2 text-[10px] outline-none text-red-500 font-bold placeholder-red-900/30"
              >
              <mat-icon class="absolute left-2 top-1/2 -translate-y-1/2 text-red-900/40 text-sm h-4 w-4">search</mat-icon>
            </div>

            <div class="grid grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
              @for (template of filteredTemplates(); track template.id) {
                <button 
                  (click)="selectTemplate(template)"
                  class="aspect-square rounded-lg overflow-hidden border-2 transition-all relative group"
                  [class.border-red-600]="selectedTemplateId() === template.id"
                  [class.border-red-900/20]="selectedTemplateId() !== template.id"
                  [title]="template.name"
                >
                  <img [src]="template.url" [alt]="template.name" class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" referrerpolicy="no-referrer">
                  <div class="absolute inset-0 bg-red-600/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </button>
              }
            </div>
          </div>

          <!-- AI Edit (Bonus) -->
          <div class="bg-zinc-900 p-6 rounded-2xl border border-red-900/20 shadow-xl">
            <h3 class="text-xs font-black uppercase tracking-[0.2em] text-red-600 mb-4 flex items-center gap-2">
              <mat-icon class="text-sm h-4 w-4 text-red-500" aria-hidden="true">magic_button</mat-icon>
              Neural Image Edit
            </h3>
            <div class="flex gap-2">
              <input 
                #editInput
                type="text" 
                placeholder="e.g. 'Add sunglasses'" 
                class="flex-1 bg-black border border-red-900/30 rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-red-600 outline-none text-red-500 placeholder-red-900/30 font-bold"
              >
              <button 
                (click)="aiEdit(editInput.value)"
                [disabled]="!selectedImage() || isAnalyzing()"
                class="p-2 bg-red-700 text-black rounded-xl hover:bg-red-600 transition-all disabled:opacity-30"
                aria-label="Send AI edit prompt"
              >
                <mat-icon aria-hidden="true">send</mat-icon>
              </button>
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
export class MemeGenerator implements AfterViewInit, OnDestroy {
  private aiService = inject(AiService);
  private adService = inject(AdService);
  private platformId = inject(PLATFORM_ID);
  
  @ViewChild('canvasContainer') container!: ElementRef<HTMLDivElement>;
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Konva: any;
  stage?: Konva.Stage;
  layer?: Konva.Layer;
  konvaImage?: Konva.Image;
  transformer?: Konva.Transformer;
  topText?: Konva.Text;
  bottomText?: Konva.Text;
  topTextBg?: Konva.Rect;
  bottomTextBg?: Konva.Rect;

  selectedImage = signal<string | null>(null);
  selectedTemplateId = signal<string | null>(null);
  templateSearchTerm = signal('');
  isAnalyzing = signal(false);
  suggestedCaptions = signal<string[]>([]);
  customCaptionText = '';
  textStyle = {
    fontFamily: 'Impact',
    fontSize: 40,
    fill: '#ff0000',
    stroke: '#000000',
    backgroundColor: 'transparent',
    align: 'center',
    placement: 'split',
    fontWeight: 'bold',
    fontStyle: 'normal'
  };

  layers = signal<{ id: string; name: string; type: string; locked: boolean; node: Konva.Node }[]>([]);

  undoStack: string[] = [];
  redoStack: string[] = [];
  private isHistoryAction = false;

  templates: MemeTemplate[] = [
    { id: '1', name: 'Distracted Boyfriend', url: 'https://picsum.photos/seed/meme1/800/600' },
    { id: '2', name: 'Drake Hotline Bling', url: 'https://picsum.photos/seed/meme2/800/600' },
    { id: '3', name: 'Two Buttons', url: 'https://picsum.photos/seed/meme3/800/600' },
    { id: '4', name: 'Change My Mind', url: 'https://picsum.photos/seed/meme4/800/600' },
    { id: '5', name: 'Woman Yelling at Cat', url: 'https://picsum.photos/seed/meme5/800/600' },
    { id: '6', name: 'Success Kid', url: 'https://picsum.photos/seed/meme6/800/600' },
    { id: '7', name: 'Bernie Sanders Mittens', url: 'https://picsum.photos/seed/meme7/800/600' },
    { id: '8', name: 'This Is Fine', url: 'https://picsum.photos/seed/meme8/800/600' },
    { id: '9', name: 'Spider-Man Pointing', url: 'https://picsum.photos/seed/meme9/800/600' },
  ];

  filteredTemplates = computed(() => {
    const term = this.templateSearchTerm().toLowerCase();
    if (!term) return this.templates;
    return this.templates.filter(t => t.name.toLowerCase().includes(term));
  });

  async ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      const KonvaModule = await import('konva');
      this.Konva = KonvaModule.default;
      this.initKonva();
      window.addEventListener('resize', this.onResize);
    }
  }

  ngOnDestroy() {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('resize', this.onResize);
      this.stage?.destroy();
    }
  }

  private onResize = () => {
    if (this.stage && this.container) {
      const width = this.container.nativeElement.offsetWidth;
      this.stage.width(width);
      this.stage.height(width);
      this.updateImageSize();
      this.updateLayers();
    }
  };

  private initKonva() {
    if (!isPlatformBrowser(this.platformId) || !this.Konva) return;
    const width = this.container.nativeElement.offsetWidth || 600;
    
    const K = this.Konva;

    this.stage = new K.Stage({
      container: this.container.nativeElement,
      width: width,
      height: width,
      draggable: true, // Enable panning
    });

    this.layer = new K.Layer();
    this.stage!.add(this.layer!);

    this.transformer = new K.Transformer({
      rotateEnabled: true,
      enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      padding: 5,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      boundBoxFunc: (oldBox: any, newBox: any) => {
        if (newBox.width < 30 || newBox.height < 30) return oldBox;
        return newBox;
      },
    });
    this.layer!.add(this.transformer!);

    this.stage!.on('click tap', (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (e.target === this.stage) {
        this.transformer?.nodes([]);
        this.layer?.draw();
        return;
      }
    });

    this.stage!.on('dragend transformend', () => {
      this.saveHistory();
      this.updateLayers();
    });

    this.topTextBg = new K.Rect({ name: 'topTextBg', fill: 'transparent', opacity: 0.5 });
    this.bottomTextBg = new K.Rect({ name: 'bottomTextBg', fill: 'transparent', opacity: 0.5 });

    this.topText = new K.Text({
      name: 'topText',
      x: 0, y: 20, text: '',
      fontSize: 40, fontFamily: 'Impact',
      fill: '#ff0000', stroke: 'black', strokeWidth: 2,
      align: 'center', width: width, padding: 20,
      wrap: 'word', draggable: true
    });

    this.bottomText = new K.Text({
      name: 'bottomText',
      x: 0, y: width - 80, text: '',
      fontSize: 40, fontFamily: 'Impact',
      fill: '#ff0000', stroke: 'black', strokeWidth: 2,
      align: 'center', width: width, padding: 20,
      wrap: 'word', draggable: true
    });

    const handleTextEvents = (textNode: Konva.Text, bgNode: Konva.Rect) => {
      textNode.on('dragmove', () => {
        bgNode.x(textNode.x());
        bgNode.y(textNode.y());
      });
      textNode.on('click tap', () => {
        this.transformer?.nodes([textNode]);
        this.layer?.draw();
      });
    };

    handleTextEvents(this.topText!, this.topTextBg!);
    handleTextEvents(this.bottomText!, this.bottomTextBg!);

    this.layer!.add(this.topTextBg!);
    this.layer!.add(this.bottomTextBg!);
    this.layer!.add(this.topText!);
    this.layer!.add(this.bottomText!);
    
    this.updateLayers();
  }

  handleWheel(e: WheelEvent) {
    e.preventDefault();
    if (!this.stage) return;
    const scaleBy = 1.1;
    const oldScale = this.stage.scaleX();
    const pointer = this.stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - this.stage.x()) / oldScale,
      y: (pointer.y - this.stage.y()) / oldScale,
    };

    const newScale = e.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
    this.stage.scale({ x: newScale, y: newScale });

    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };
    this.stage.position(newPos);
    this.stage.batchDraw();
  }

  resetZoom() {
    if (!this.stage) return;
    this.stage.scale({ x: 1, y: 1 });
    this.stage.position({ x: 0, y: 0 });
    this.stage.batchDraw();
  }

  updateLayers() {
    if (!this.layer) return;
    const nodes = this.layer.getChildren((node) => {
      return node !== this.transformer && node.name() !== 'topTextBg' && node.name() !== 'bottomTextBg';
    });
    
    const layerData = nodes.map(node => ({
      id: node.id() || Math.random().toString(36).substr(2, 9),
      name: node.name(),
      type: node.className,
      locked: !node.draggable(),
      node: node
    })).reverse(); // Reverse to show top layers first in UI

    this.layers.set(layerData);
  }

  selectNode(node: Konva.Node, event?: MouseEvent) {
    if (this.transformer) {
      const nodes = this.transformer.nodes();
      if (event?.shiftKey || event?.ctrlKey || event?.metaKey) {
        if (nodes.includes(node)) {
          this.transformer.nodes(nodes.filter(n => n !== node));
        } else {
          this.transformer.nodes([...nodes, node]);
        }
      } else {
        this.transformer.nodes([node]);
      }
      this.layer?.draw();
    }
  }

  selectAll() {
    if (!this.layer || !this.transformer) return;
    const nodes = this.layer.getChildren((node) => {
      return node !== this.transformer && node.name() !== 'topTextBg' && node.name() !== 'bottomTextBg';
    });
    this.transformer.nodes(nodes);
    this.layer.draw();
  }

  deleteSelected() {
    if (!this.transformer || !this.layer) return;
    const nodes = this.transformer.nodes();
    nodes.forEach(node => {
      if (node.name() === 'topText' || node.name() === 'bottomText') {
        (node as Konva.Text).text('');
      } else {
        node.destroy();
      }
    });
    this.transformer.nodes([]);
    this.updateLayers();
    this.saveHistory();
    this.layer.draw();
  }

  getSelectedOpacity() {
    const nodes = this.transformer?.nodes();
    if (!nodes || nodes.length === 0) return 1;
    return nodes[0].opacity();
  }

  updateSelectedOpacity(opacity: number) {
    const nodes = this.transformer?.nodes();
    if (!nodes) return;
    nodes.forEach(node => node.opacity(opacity));
    this.layer?.draw();
    this.saveHistory();
  }

  isSelected(node: Konva.Node) {
    return this.transformer?.nodes().includes(node);
  }

  toggleLock(node: Konva.Node) {
    node.draggable(!node.draggable());
    this.updateLayers();
    this.saveHistory();
  }

  moveLayer(node: Konva.Node, direction: 'up' | 'down') {
    if (direction === 'up') {
      node.moveUp();
    } else {
      node.moveDown();
    }
    this.updateLayers();
    this.saveHistory();
    this.layer?.draw();
  }

  groupSelected() {
    if (!this.transformer || !this.layer || !this.Konva) return;
    const nodes = this.transformer.nodes();
    if (nodes.length < 2) return;

    const group = new this.Konva.Group({
      draggable: true,
      name: 'Group'
    });
    this.layer.add(group);
    nodes.forEach(node => {
      node.moveTo(group);
    });
    this.transformer.nodes([group]);
    this.updateLayers();
    this.saveHistory();
    this.layer.draw();
  }

  selectTemplate(template: MemeTemplate) {
    this.selectedTemplateId.set(template.id);
    this.loadImage(template.url);
    this.saveHistory();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        const result = e.target?.result;
        if (typeof result === 'string') {
          this.selectedTemplateId.set(null);
          this.loadImage(result);
          this.saveHistory();
        }
      };
      reader.readAsDataURL(file);
    }
  }

  private loadImage(url: string) {
    this.selectedImage.set(url);
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      if (!this.layer || !this.Konva) return;

      if (this.konvaImage) this.konvaImage.destroy();

      this.konvaImage = new this.Konva.Image({
        image: img,
        x: 0, y: 0,
        draggable: true,
        name: 'Background Image'
      });

      this.konvaImage!.on('click tap', () => {
        this.transformer?.nodes([this.konvaImage!]);
        this.layer?.draw();
      });

      this.layer.add(this.konvaImage!);
      this.konvaImage!.moveToBottom();
      this.updateImageSize();
      this.transformer?.nodes([this.konvaImage!]);
      this.updateLayers();
      this.layer.draw();
    };
    img.src = url;
  }

  updateImageSize() {
    if (!this.konvaImage || !this.stage) return;
    const stageWidth = this.stage.width();
    const stageHeight = this.stage.height();
    const img = this.konvaImage.image() as HTMLImageElement;
    const ratio = Math.min(stageWidth / img.width, stageHeight / img.height);
    const imgWidth = img.width * ratio;
    const imgHeight = img.height * ratio;
    
    this.konvaImage.width(imgWidth);
    this.konvaImage.height(imgHeight);
    const imgX = (stageWidth - imgWidth) / 2;
    const imgY = (stageHeight - imgHeight) / 2;
    this.konvaImage.x(imgX);
    this.konvaImage.y(imgY);

    if (this.topText && this.topTextBg) {
      this.topText.width(imgWidth);
      this.topText.x(imgX);
      this.topText.y(imgY + 10);
      this.topText.fontSize(imgWidth * 0.08);
      this.topTextBg.width(imgWidth);
      this.topTextBg.x(imgX);
      this.topTextBg.y(this.topText.y());
      this.topTextBg.height(this.topText.height());
    }
    if (this.bottomText && this.bottomTextBg) {
      this.bottomText.width(imgWidth);
      this.bottomText.x(imgX);
      this.bottomText.fontSize(imgWidth * 0.08);
      const bottomY = imgY + imgHeight - this.bottomText.height() - 10;
      this.bottomText.y(bottomY);
      this.bottomTextBg.width(imgWidth);
      this.bottomTextBg.x(imgX);
      this.bottomTextBg.y(this.bottomText.y());
      this.bottomTextBg.height(this.bottomText.height());
    }
  }

  async generateMagicCaptions() {
    const currentImage = this.selectedImage();
    if (!currentImage) return;

    this.isAnalyzing.set(true);
    try {
      const captions = await this.aiService.generateCaptions(currentImage);
      this.suggestedCaptions.set(captions);
    } catch (e) {
      console.error(e);
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  applyCaption(caption: string) {
    if (!this.topText || !this.bottomText || !this.layer) return;

    const upperCaption = caption.toUpperCase();
    const lines = upperCaption.split('\n');
    
    if (this.textStyle.placement === 'top') {
      this.topText.text(upperCaption);
      this.bottomText.text('');
    } else if (this.textStyle.placement === 'bottom') {
      this.topText.text('');
      this.bottomText.text(upperCaption);
    } else {
      // Split logic
      if (lines.length >= 2) {
        this.topText.text(lines[0]);
        this.bottomText.text(lines.slice(1).join('\n'));
      } else {
        const words = upperCaption.split(' ');
        if (words.length > 4) {
          const mid = Math.ceil(words.length / 2);
          this.topText.text(words.slice(0, mid).join(' '));
          this.bottomText.text(words.slice(mid).join(' '));
        } else {
          this.topText.text('');
          this.bottomText.text(upperCaption);
        }
      }
    }

    this.updateTextStyles();
    this.layer.draw();
    this.saveHistory();
  }

  clearText() {
    if (!this.topText || !this.bottomText || !this.layer) return;
    this.topText.text('');
    this.bottomText.text('');
    this.customCaptionText = '';
    this.layer.draw();
    this.saveHistory();
  }

  updateTextStyles() {
    if (!this.topText || !this.bottomText || !this.layer) return;
    
    const styles = {
      fontFamily: this.textStyle.fontFamily,
      fontSize: this.textStyle.fontSize,
      fill: this.textStyle.fill,
      stroke: this.textStyle.stroke,
      align: this.textStyle.align,
      fontWeight: this.textStyle.fontWeight,
      fontStyle: this.textStyle.fontStyle
    };

    this.topText.setAttrs(styles);
    this.bottomText.setAttrs(styles);

    if (this.topTextBg) {
      this.topTextBg.fill(this.textStyle.backgroundColor);
      this.topTextBg.height(this.topText.height());
    }
    if (this.bottomTextBg) {
      this.bottomTextBg.fill(this.textStyle.backgroundColor);
      this.bottomTextBg.height(this.bottomText.height());
      this.bottomTextBg.y(this.bottomText.y());
    }

    this.layer.draw();
    
    // Don't save history on every style change if it's too frequent, 
    // but for now let's do it for simplicity.
    this.saveHistory();
  }

  async aiEdit(prompt: string) {
    if (!prompt || !this.selectedImage()) return;
    
    this.isAnalyzing.set(true);
    try {
      const result = await this.aiService.editImage(this.selectedImage()!, prompt);
      if (result) {
        this.loadImage(result);
        this.saveHistory();
      }
    } catch (e) {
      console.error(e);
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  saveHistory() {
    if (!this.stage || this.isHistoryAction) return;
    const json = this.stage.toJSON();
    // Only push if different from last
    if (this.undoStack.length > 0 && this.undoStack[this.undoStack.length - 1] === json) return;
    
    this.undoStack.push(json);
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
  }

  undo() {
    if (this.undoStack.length <= 1 || !this.stage) return;
    
    this.isHistoryAction = true;
    const currentState = this.undoStack.pop()!;
    this.redoStack.push(currentState);
    
    const prevState = this.undoStack[this.undoStack.length - 1];
    this.loadState(prevState);
    this.isHistoryAction = false;
  }

  redo() {
    if (this.redoStack.length === 0 || !this.stage) return;
    
    this.isHistoryAction = true;
    const nextState = this.redoStack.pop()!;
    this.undoStack.push(nextState);
    
    this.loadState(nextState);
    this.isHistoryAction = false;
  }

  private loadState(json: string) {
    if (!this.stage || !this.layer) return;
    
    this.stage.destroyChildren();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const K = this.Konva as any;
    const tempStage = K.Node.create(json);
    const newLayer = tempStage.findOne('Layer');
    
    if (newLayer) {
      this.stage.add(newLayer);
      this.layer = newLayer as Konva.Layer;
      
      // Re-find our references
      this.konvaImage = newLayer.findOne('Image') as Konva.Image;
      this.topText = newLayer.findOne('.topText') as Konva.Text;
      this.bottomText = newLayer.findOne('.bottomText') as Konva.Text;
      this.topTextBg = newLayer.findOne('.topTextBg') as Konva.Rect;
      this.bottomTextBg = newLayer.findOne('.bottomTextBg') as Konva.Rect;
      this.transformer = newLayer.findOne('Transformer') as Konva.Transformer;
      
      // Re-attach events to new objects
      if (this.konvaImage) {
        this.konvaImage.on('click tap', () => {
          if (this.transformer && this.konvaImage) {
            this.transformer.nodes([this.konvaImage]);
            this.layer?.draw();
          }
        });
      }

      const handleTextClick = (textNode: Konva.Text) => {
        if (this.transformer) {
          this.transformer.nodes([textNode]);
          this.layer?.draw();
        }
      };

      if (this.topText) {
        this.topText.on('click tap', () => handleTextClick(this.topText!));
        this.topText.on('dragmove', () => {
          if (this.topText && this.topTextBg) {
            this.topTextBg.x(this.topText.x());
            this.topTextBg.y(this.topText.y());
          }
        });
      }

      if (this.bottomText) {
        this.bottomText.on('click tap', () => handleTextClick(this.bottomText!));
        this.bottomText.on('dragmove', () => {
          if (this.bottomText && this.bottomTextBg) {
            this.bottomTextBg.x(this.bottomText.x());
            this.bottomTextBg.y(this.bottomText.y());
          }
        });
      }
      
      this.stage.on('click tap', (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
        if (e.target === this.stage) {
          this.transformer?.nodes([]);
          this.layer?.draw();
          return;
        }
      });

      this.stage.on('dragend transformend', () => {
        this.saveHistory();
        this.updateLayers();
      });

      this.updateLayers();
    }
    
    this.stage.draw();
  }

  downloadMeme() {
    if (!isPlatformBrowser(this.platformId) || !this.stage) return;
    // Hide transformer before export
    const oldNodes = this.transformer?.nodes() || [];
    this.transformer?.nodes([]);
    this.layer?.draw();

    const dataURL = this.stage.toDataURL({ pixelRatio: 2 });
    
    // Restore transformer
    this.transformer?.nodes(oldNodes);
    this.layer?.draw();

    const link = document.createElement('a');
    link.download = 'meme.png';
    link.href = dataURL;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Trigger 2 ads after saving
    this.adService.triggerAd(2);
  }

  shareOnTwitter() {
    if (!isPlatformBrowser(this.platformId)) return;
    const text = encodeURIComponent('Check out this meme I made with Mean Machine AI!');
    const url = `https://twitter.com/intent/tweet?text=${text}`;
    window.open(url, '_blank');
  }

  shareOnFacebook() {
    if (!isPlatformBrowser(this.platformId)) return;
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`;
    window.open(url, '_blank');
  }

  async shareGeneral() {
    if (!isPlatformBrowser(this.platformId) || !this.stage) return;
    
    // Hide transformer before export
    const oldNodes = this.transformer?.nodes() || [];
    this.transformer?.nodes([]);
    this.layer?.draw();
    
    const dataURL = this.stage.toDataURL({ pixelRatio: 2 });
    
    // Restore transformer
    this.transformer?.nodes(oldNodes);
    this.layer?.draw();

    if (navigator.share) {
      try {
        const blob = await (await fetch(dataURL)).blob();
        const file = new File([blob], 'meme.png', { type: 'image/png' });
        await navigator.share({
          files: [file],
          title: 'Mean Machine Meme',
          text: 'Check out this meme I made!',
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback: copy link or just download
      this.downloadMeme();
      alert('Sharing not supported on this browser. Meme downloaded instead.');
    }
  }
}
