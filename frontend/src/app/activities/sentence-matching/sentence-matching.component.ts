import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import confetti from 'canvas-confetti';

interface TripletTarget {
  id: string;
  familyId: string;
  professionId: string;
  placeId: string;
  sentenceEs: string;
  sentenceEn: string;
  color: string;
}

const TARGET_TRIPLETS: TripletTarget[] = [
  {
    id: 'sentence_1',
    familyId: 'uncle',
    professionId: 'police',
    placeId: 'police_station',
    sentenceEs: 'Mi tío es un policía trabajando en la estación de policía',
    sentenceEn: 'My uncle is a police officer working at the police station',
    color: '#2563eb'
  },
  {
    id: 'sentence_2',
    familyId: 'aunt',
    professionId: 'receptionist',
    placeId: 'hotel',
    sentenceEs: 'Mi tía es una recepcionista en un hotel',
    sentenceEn: 'My aunt is a receptionist in a hotel',
    color: '#16a34a'
  },
  {
    id: 'sentence_3',
    familyId: 'cousin',
    professionId: 'chef',
    placeId: 'restaurant',
    sentenceEs: 'Mi primo es un chef en un restaurante',
    sentenceEn: 'My cousin is a chef in a restaurant',
    color: '#d97706'
  }
];

const COL_FAMILY = [
  { id: 'uncle', text: 'my uncle', icon: '👨🏽' },
  { id: 'aunt', text: 'my aunt', icon: '👩🏽' },
  { id: 'cousin', text: 'my cousin', icon: '👦🏽' }
];

const COL_PROFESSIONS = [
  { id: 'chef', text: 'chef', icon: '👨‍🍳' },
  { id: 'receptionist', text: 'receptionist', icon: '💁‍♀️' },
  { id: 'police', text: 'police officer', icon: '👮‍♂️' }
];

const COL_PLACES = [
  { id: 'police_station', text: 'police station', icon: '🚓' },
  { id: 'restaurant', text: 'restaurant', icon: '🍽️' },
  { id: 'hotel', text: 'hotel', icon: '🏨' }
];

type MatchColumn = 0 | 1 | 2;
type MatchOption = { id: string; column: MatchColumn };

@Component({
  selector: 'app-sentence-matching-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sentence-matching.component.html'
})
export class SentenceMatchingModalComponent implements OnInit, OnDestroy {
  @ViewChild('matchingGrid') matchingGridRef!: ElementRef<HTMLDivElement>;

  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);

  public activeModal = this.questService.activeActivityModal;
  public targetTriplets = TARGET_TRIPLETS;
  public colFamily = COL_FAMILY;
  public colProfessions = COL_PROFESSIONS;
  public colPlaces = COL_PLACES;

  public completedTripletIds: string[] = [];
  public activePath: MatchOption[] = [];
  public activePathIsInvalid: boolean = false;
  public currentPointerPos: { x: number; y: number } | null = null;
  private isPointerDown: boolean = false;
  private wrongAttempts: number = 0;

  ngOnInit(): void {}

  public isTripletCompleted(id: string): boolean {
    return this.completedTripletIds.includes(id);
  }

  public isFamilyCompleted(id: string): boolean {
    return this.completedTripletIds.some(tId => {
      const t = TARGET_TRIPLETS.find(x => x.id === tId);
      return t?.familyId === id;
    });
  }

  public isProfessionCompleted(id: string): boolean {
    return this.completedTripletIds.some(tId => {
      const t = TARGET_TRIPLETS.find(x => x.id === tId);
      return t?.professionId === id;
    });
  }

  public isPlaceCompleted(id: string): boolean {
    return this.completedTripletIds.some(tId => {
      const t = TARGET_TRIPLETS.find(x => x.id === tId);
      return t?.placeId === id;
    });
  }

  public isOptionSelected(id: string): boolean {
    return this.activePath.some(opt => opt.id === id);
  }

  get activeSummary(): string {
    if (this.activePath.length === 0) return '';
    return this.activePath.map(opt => this.getOptionName(opt.id)).join(' → ');
  }

  private getOptionName(id: string): string {
    const f = this.colFamily.find(x => x.id === id);
    if (f) return f.text;
    const p = this.colProfessions.find(x => x.id === id);
    if (p) return p.text;
    const l = this.colPlaces.find(x => x.id === id);
    if (l) return l.text;
    return id;
  }

  public speak(phrase: string): void {
    this.speech.speak(phrase);
  }

  public clearActivePath(): void {
    this.activePath = [];
    this.activePathIsInvalid = false;
    this.isPointerDown = false;
    this.currentPointerPos = null;
  }

  public close(): void {
    this.questService.activeActivityModal.set('none');
  }

  // Pointer Dragging and Matching logic
  public onPointerDown(event: PointerEvent): void {
    const opt = this.getOptionFromPoint(event.clientX, event.clientY);
    if (!opt) return;

    // Caso 1: Iniciar desde la Columna 1 (Personaje)
    if (opt.column === 0) {
      if (this.isFamilyCompleted(opt.id)) return;
      this.isPointerDown = true;
      this.activePath = [opt];
      this.activePathIsInvalid = false;
      this.updatePointerCoords(event.clientX, event.clientY);
      this.audio.playPop();
      return;
    }

    // Caso 2: Re-tomar la línea desde el cuadro de la Columna 2 donde se quedó
    if (opt.column === 1) {
      if (this.isProfessionCompleted(opt.id)) return;
      const last = this.activePath[this.activePath.length - 1];

      // Si ya habíamos conectado la columna 1 y estamos en esta casilla de columna 2 (o es la que conectamos recién)
      if (last && last.id === opt.id) {
        this.isPointerDown = true;
        this.updatePointerCoords(event.clientX, event.clientY);
        this.audio.playPop();
        return;
      }

      // Si teníamos solo la columna 1 seleccionada y ahora presionamos directamente en la columna 2
      if (this.activePath.length === 1 && this.activePath[0].column === 0) {
        this.activePath.push(opt);
        this.isPointerDown = true;
        this.updatePointerCoords(event.clientX, event.clientY);
        this.audio.playPop();
        return;
      }
    }

    // Caso 3: Clic directo en Columna 3 (si ya teníamos columna 1 y 2)
    if (opt.column === 2) {
      if (this.isPlaceCompleted(opt.id)) return;
      if (this.activePath.length === 2 && this.activePath[1].column === 1) {
        this.activePath.push(opt);
        this.audio.playPop();
        this.validateActivePath();
      }
    }
  }

  public handleOptionClick(opt: MatchOption): void {
    if (this.activePath.length === 0) {
      if (opt.column === 0 && !this.isFamilyCompleted(opt.id)) {
        this.activePath = [opt];
        this.activePathIsInvalid = false;
        this.audio.playPop();
      }
      return;
    }

    const last = this.activePath[this.activePath.length - 1];
    if (opt.column === last.column + 1) {
      this.activePath.push(opt);
      this.audio.playPop();
      if (this.activePath.length === 3) {
        this.validateActivePath();
      }
    } else if (opt.column === 0) {
      // Reiniciar selección con un nuevo personaje
      this.activePath = [opt];
      this.activePathIsInvalid = false;
      this.audio.playPop();
    }
  }

  public onPointerMove(event: PointerEvent): void {
    if (!this.isPointerDown) return;
    this.updatePointerCoords(event.clientX, event.clientY);

    // Si mientras arrastras pasas por la casilla final (Col 3), opcionalmente también puedes soltarla o conectarla
    const opt = this.getOptionFromPoint(event.clientX, event.clientY);
    if (opt) {
      const last = this.activePath[this.activePath.length - 1];
      if (last && opt.id !== last.id && opt.column === last.column + 1) {
        // En movimiento solo preparamos; la conexión definitiva se asegura en move o al soltar
      }
    }
  }

  private updatePointerCoords(clientX: number, clientY: number): void {
    if (!this.matchingGridRef?.nativeElement) return;
    const gridRect = this.matchingGridRef.nativeElement.getBoundingClientRect();
    this.currentPointerPos = {
      x: clientX - gridRect.left,
      y: clientY - gridRect.top
    };
  }

  public onPointerUp(event: PointerEvent): void {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    this.currentPointerPos = null;

    // Al soltar el cursor, detectamos si aterrizó sobre una casilla válida
    const opt = this.getOptionFromPoint(event.clientX, event.clientY);
    if (opt) {
      const last = this.activePath[this.activePath.length - 1];
      if (last && opt.id !== last.id) {
        if (opt.column === last.column + 1) {
          this.activePath.push(opt);
          this.audio.playPop();
        }
      }
    }

    // Si ya completó la terna (Personaje + Ocupación + Lugar), validamos
    if (this.activePath.length === 3) {
      this.validateActivePath();
    }
  }

  public onPointerCancel(): void {
    this.clearActivePath();
  }

  private getOptionFromPoint(clientX: number, clientY: number): MatchOption | null {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const btn = el.closest('[data-match-option]');
    if (!btn) return null;

    const col = Number(btn.getAttribute('data-match-column')) as MatchColumn;
    const id = btn.getAttribute('data-match-id');
    if (!id || isNaN(col)) return null;

    return { id, column: col };
  }

  private validateActivePath(): void {
    if (this.activePath.length !== 3 || this.activePathIsInvalid) {
      if (this.activePath.length > 0) {
        this.activePathIsInvalid = true;
        setTimeout(() => this.clearActivePath(), 600);
      }
      return;
    }

    const [c1, c2, c3] = this.activePath;
    const matched = TARGET_TRIPLETS.find(t => 
      !this.completedTripletIds.includes(t.id) &&
      t.familyId === c1.id &&
      t.professionId === c2.id &&
      t.placeId === c3.id
    );

    if (matched) {
      this.completedTripletIds.push(matched.id);
      this.audio.playSuccess();
      this.speech.speak(matched.sentenceEn);
      this.clearActivePath();

      if (this.completedTripletIds.length === TARGET_TRIPLETS.length) {
        this.onAllCompleted();
      }
    } else {
      this.wrongAttempts++;
      this.activePathIsInvalid = true;
      this.audio.playError();
      setTimeout(() => this.clearActivePath(), 600);
    }
  }

  private onAllCompleted(): void {
    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch {}

    const attempts = 1 + this.wrongAttempts;
    const wasLevelCompleted = this.questService.quest().status === 'completed';
    const firstCompletion = !this.questService.quest().steps[4]?.isCompleted;
    if (firstCompletion) {
      this.playerService.addXp(160);
    }

    const grade = this.gameService.recordActivityGrade({
      levelId: 1,
      activityType: 'multiple_choice',
      title: 'Actividad 3: Unir con Líneas',
      attempts,
      notes: `Columnas conectadas con ${this.wrongAttempts} ${this.wrongAttempts === 1 ? 'error' : 'errores'}.`,
    });

    if (!wasLevelCompleted) {
      this.questService.advanceQuestTo(5);
    }

    this.gameService.showFeedback({
      title: `¡EXCELENTE TRABAJO! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
      message: `¡Conectaste todas las columnas en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}!`,
      englishPhrase: 'My uncle is a police officer working at the police station',
      isSuccess: true,
      tip: wasLevelCompleted
        ? 'Actividad rejugada. Tu nota fue actualizada en la Bitácora.'
        : 'Ahora continúa con la sección de pronunciación oral (Speaking Section).',
      onContinue: () => {
        this.completedTripletIds = [];
        this.wrongAttempts = 0;
        this.clearActivePath();
        this.questService.activeActivityModal.set('none');
        if (!wasLevelCompleted) {
          this.questService.openDialogue('john', 'matching_done');
        }
      }
    });
  }

  get completedLines() {
    return TARGET_TRIPLETS.filter(t => this.completedTripletIds.includes(t.id)).map(t => ({
      color: t.color,
      points: this.getPointsForIds([t.familyId, t.professionId, t.placeId])
    })).filter(x => !!x.points);
  }

  get activePointsString(): string {
    if (this.activePath.length === 0) return '';
    const pointsStr = this.getPointsForIds(this.activePath.map(x => x.id));
    if (!this.currentPointerPos) return pointsStr;

    // Conectar el último punto hacia la posición actual del cursor (elástico en tiempo real)
    if (pointsStr) {
      return `${pointsStr} ${this.currentPointerPos.x},${this.currentPointerPos.y}`;
    }
    return '';
  }

  private getPointsForIds(ids: string[]): string {
    if (!this.matchingGridRef?.nativeElement) return '';
    const gridRect = this.matchingGridRef.nativeElement.getBoundingClientRect();

    const points: string[] = [];
    for (const id of ids) {
      const btn = this.matchingGridRef.nativeElement.querySelector(`[data-match-id="${id}"]`);
      if (btn) {
        const r = btn.getBoundingClientRect();
        const x = r.left + r.width / 2 - gridRect.left;
        const y = r.top + r.height / 2 - gridRect.top;
        points.push(`${x},${y}`);
      }
    }
    return points.join(' ');
  }

  ngOnDestroy(): void {}
}
