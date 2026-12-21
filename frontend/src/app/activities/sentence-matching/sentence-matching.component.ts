import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameApiService, AttemptSubmission } from '../../services/game-api.service';
import { levelOneDialogues } from '../../features/game/dialogues/level-one-dialogues';
import { EXTERIOR_ASSETS } from '../../utils/assets.constants';
import confetti from 'canvas-confetti';

interface TripletTarget {
  id: string;
  familyId: 'bianca' | 'jason' | 'shawn';
  professionId: string;
  placeId: string;
  label: string;
  explanationEn: string;
  sentenceEn: string;
  color: string;
  icon: string;
}

const famDlg = levelOneDialogues.airportExteriorFamilyActivity.familyIntroduction;
const errDlg = levelOneDialogues.airportExteriorFamilyActivity.incorrectMatches.responses;

const TARGET_TRIPLETS: TripletTarget[] = [
  {
    id: 'sentence_bianca',
    familyId: 'bianca',
    professionId: 'receptionist',
    placeId: 'hotel',
    label: 'Daughter Bianca',
    explanationEn: famDlg.daughterBianca,
    sentenceEn: 'My daughter Bianca is a receptionist in a very cozy hotel in the city.',
    color: '#2563eb',
    icon: '👩‍💼'
  },
  {
    id: 'sentence_jason',
    familyId: 'jason',
    professionId: 'chef',
    placeId: 'restaurant',
    label: 'Cousin Jason',
    explanationEn: famDlg.cousinJason,
    sentenceEn: 'My cousin Jason is a chef in a local restaurant.',
    color: '#d97706',
    icon: '👨‍🍳'
  },
  {
    id: 'sentence_shawn',
    familyId: 'shawn',
    professionId: 'police',
    placeId: 'touristic',
    label: 'Uncle Shawn',
    explanationEn: famDlg.uncleShawn,
    sentenceEn: 'My uncle Shawn is a police officer around touristic places.',
    color: '#16a34a',
    icon: '👮‍♂️'
  }
];

const FAMILY_INTRO_STEPS = [
  { label: 'Familia en Lima', icon: '🖼️', text: famDlg.introduction },
  { label: 'Bianca (Daughter)', icon: '👩‍💼', text: famDlg.daughterBianca },
  { label: 'Jason (Cousin)', icon: '👨‍🍳', text: famDlg.cousinJason },
  { label: 'Shawn (Uncle)', icon: '👮‍♂️', text: famDlg.uncleShawn },
];

const COL_FAMILY = [
  { id: 'bianca', text: 'Daughter Bianca', icon: '👩‍💼' },
  { id: 'jason', text: 'Cousin Jason', icon: '👨‍🍳' },
  { id: 'shawn', text: 'Uncle Shawn', icon: '👮‍♂️' }
];

const COL_PROFESSIONS = [
  { id: 'chef', text: 'chef', icon: '🍳' },
  { id: 'police', text: 'police officer', icon: '🚓' },
  { id: 'receptionist', text: 'receptionist', icon: '🛎️' }
];

const COL_PLACES = [
  { id: 'touristic', text: 'touristic places', icon: '🏛️' },
  { id: 'hotel', text: 'cozy hotel', icon: '🏨' },
  { id: 'restaurant', text: 'local restaurant', icon: '🍽️' }
];

type MatchColumn = 0 | 1 | 2;
type MatchOption = { id: string; column: MatchColumn };

@Component({
  selector: 'app-sentence-matching-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sentence-matching.component.html',
  styleUrl: './sentence-matching.component.scss'
})
export class SentenceMatchingModalComponent implements OnInit, OnDestroy {
  @ViewChild('matchingGrid') matchingGridRef!: ElementRef<HTMLDivElement>;

  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);
  private gameApi = inject(GameApiService);

  public activeModal = this.questService.activeActivityModal;
  public targetTriplets = TARGET_TRIPLETS;
  public colFamily = COL_FAMILY;
  public colProfessions = COL_PROFESSIONS;
  public colPlaces = COL_PLACES;
  public introSteps = FAMILY_INTRO_STEPS;
  public turistaPortrait = EXTERIOR_ASSETS.turistaPortrait;
  public bgUrl = EXTERIOR_ASSETS.doorsBg;

  public showIntroBanner: boolean = true;
  public introStepIndex: number = 0;
  public errorBannerText: string = '';

  public completedTripletIds: string[] = [];
  public activePath: MatchOption[] = [];
  public activePathIsInvalid: boolean = false;
  public hoveredOptionId: string | null = null;
  public currentPointerPos: { x: number; y: number } | null = null;
  private isPointerDown: boolean = false;
  private wrongAttempts: number = 0;
  public isSubmittingAttempt = false;
  private firstCompletionWhenSubmitting = false;
  private levelAlreadyCompletedWhenSubmitting = false;

  constructor() {
    effect(() => {
      if (this.activeModal() === 'sentence_matching') {
        this.resetForOpen();
      } else {
        this.speech.cancel(this);
      }
    });
  }

  ngOnInit(): void {}

  private resetForOpen(): void {
    this.completedTripletIds = [];
    this.activePath = [];
    this.activePathIsInvalid = false;
    this.isPointerDown = false;
    this.currentPointerPos = null;
    this.wrongAttempts = 0;
    this.isSubmittingAttempt = false;
    this.errorBannerText = '';
    this.showIntroBanner = true;
    this.introStepIndex = 0;
    if (this.gameService.settings().soundEnabled) {
      this.speech.speakWithOwner(this, this.introSteps[0].text);
    }
  }

  get currentIntroStep() {
    return this.introSteps[this.introStepIndex];
  }
  //para que se hable el intro
  public speakCurrentIntro(): void {
    this.speech.speakWithOwner(this, this.currentIntroStep.text);
  }
  //siguiente audio
  public nextIntroStep(): void {
    this.audio.playClick();
    if (this.introStepIndex < this.introSteps.length - 1) {
      this.introStepIndex++;
      if (this.gameService.settings().soundEnabled) {
        this.speech.speakWithOwner(this, this.currentIntroStep.text);
      }
    } else {
      this.showIntroBanner = false;
    }
  }

  public reopenIntro(): void {
    this.introStepIndex = 0;
    this.showIntroBanner = true;
    this.speakCurrentIntro();
  }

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

  public isOptionHovered(id: string): boolean {
    return this.hoveredOptionId === id;
  }

  public setHoveredOption(id: string | null): void {
    this.hoveredOptionId = id;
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
    this.speech.speakWithOwner(this, phrase);
  }

  public clearActivePath(): void {
    this.activePath = [];
    this.activePathIsInvalid = false;
    this.hoveredOptionId = null;
    this.isPointerDown = false;
    this.currentPointerPos = null;
  }

  public close(): void {
    this.questService.activeActivityModal.set('none');
  }

  public onPointerDown(event: PointerEvent): void {
    if (this.showIntroBanner || this.isSubmittingAttempt) return;
    const opt = this.getOptionFromPoint(event.clientX, event.clientY);
    if (!opt) return;

    if (opt.column === 0) {
      if (this.isFamilyCompleted(opt.id)) return;
      this.isPointerDown = true;
      this.activePath = [opt];
      this.activePathIsInvalid = false;
      this.errorBannerText = '';
      this.updatePointerCoords(event.clientX, event.clientY);
      this.audio.playPop();
      return;
    }

    if (opt.column === 1) {
      if (this.isProfessionCompleted(opt.id)) return;
      const last = this.activePath[this.activePath.length - 1];

      if (last && last.id === opt.id) {
        this.isPointerDown = true;
        this.updatePointerCoords(event.clientX, event.clientY);
        this.audio.playPop();
        return;
      }

      if (this.activePath.length === 1 && this.activePath[0].column === 0) {
        this.activePath.push(opt);
        this.isPointerDown = true;
        this.updatePointerCoords(event.clientX, event.clientY);
        this.audio.playPop();
        return;
      }

      if (this.activePath.length === 2 && this.activePath[1].column === 1 && this.activePath[1].id !== opt.id) {
        this.activePath[1] = opt;
        this.isPointerDown = true;
        this.updatePointerCoords(event.clientX, event.clientY);
        this.audio.playPop();
        return;
      }
    }

    if (opt.column === 2) {
      if (this.isPlaceCompleted(opt.id)) return;
      if (this.activePath.length === 2 && this.activePath[1].column === 1) {
        this.activePath.push(opt);
        this.audio.playPop();
        this.validateActivePath();
      }
    }
  }

  public onPointerMove(event: PointerEvent): void {
    const opt = this.getOptionFromPoint(event.clientX, event.clientY);
    this.hoveredOptionId = opt ? opt.id : null;

    if (!this.isPointerDown) return;
    this.updatePointerCoords(event.clientX, event.clientY);

    if (!opt) return;

    if (opt.column === 1 && !this.isProfessionCompleted(opt.id)) {
      if (this.activePath.length === 1 && this.activePath[0].column === 0) {
        this.activePath.push(opt);
        this.audio.playPop();
      } else if (this.activePath.length === 2 && this.activePath[1].id !== opt.id) {
        this.activePath[1] = opt;
        this.audio.playPop();
      }
    } else if (opt.column === 2 && !this.isPlaceCompleted(opt.id)) {
      if (this.activePath.length === 2 && this.activePath[1].column === 1) {
        this.activePath.push(opt);
        this.audio.playPop();
      } else if (this.activePath.length === 3 && this.activePath[2].id !== opt.id) {
        this.activePath[2] = opt;
        this.audio.playPop();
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

  @HostListener('window:pointerup', ['$event'])
  public onPointerUp(event: PointerEvent): void {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    this.currentPointerPos = null;
    this.hoveredOptionId = null;

    const opt = this.getOptionFromPoint(event.clientX, event.clientY);
    if (opt) {
      const last = this.activePath[this.activePath.length - 1];
      if (last && opt.id !== last.id && opt.column === last.column + 1) {
        if ((opt.column === 1 && !this.isProfessionCompleted(opt.id)) ||
            (opt.column === 2 && !this.isPlaceCompleted(opt.id))) {
          this.activePath.push(opt);
          this.audio.playPop();
        }
      }
    }

    if (this.activePath.length === 3) {
      this.validateActivePath();
    }
  }

  @HostListener('window:resize')
  public onWindowResize(): void {
    // Triggers change detection so SVG line coordinates stay aligned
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
      this.errorBannerText = '';
      this.audio.playSuccess();
      this.speech.speakWithOwner(this, matched.explanationEn);
      this.clearActivePath();

      if (this.completedTripletIds.length === TARGET_TRIPLETS.length) {
        this.onAllCompleted();
      }
    } else {
      const errIdx = this.wrongAttempts % errDlg.length;
      this.wrongAttempts++;
      this.activePathIsInvalid = true;
      this.audio.playError();

      const mistakenChar = TARGET_TRIPLETS.find(t => t.familyId === c1.id) ?? TARGET_TRIPLETS[0];
      const touristIntroLine = errDlg[errIdx].touristLine;
      this.errorBannerText = `${touristIntroLine} — "${mistakenChar.explanationEn}"`;
      this.speech.speakWithOwner(this, `${touristIntroLine}. ${mistakenChar.explanationEn}`);
      const failedResponse = this.buildUnionResponse(c1.id, c2.id, c3.id);
      if (failedResponse) {
        this.submitUnionResponses([failedResponse], false);
      }

      setTimeout(() => this.clearActivePath(), 700);
    }
  }

  private onAllCompleted(): void {
    this.firstCompletionWhenSubmitting = !this.questService.quest().steps[3]?.isCompleted;
    this.levelAlreadyCompletedWhenSubmitting = this.questService.quest().status === 'completed';
    const responses = TARGET_TRIPLETS
      .map((target) => this.buildUnionResponse(target.familyId, target.professionId, target.placeId))
      .filter((response): response is NonNullable<AttemptSubmission['respuestas_union']>[number] => response !== null);
    if (responses.length !== TARGET_TRIPLETS.length) {
      this.errorBannerText = 'El backend no tiene configuradas todas las relaciones de esta actividad.';
      this.completedTripletIds = [];
      return;
    }
    this.submitUnionResponses(responses, true);
  }

  private buildUnionResponse(
    familyId: string,
    professionId: string,
    placeId: string,
  ): NonNullable<AttemptSubmission['respuestas_union']>[number] | null {
    const exercise = this.gameApi.exerciseByType('UNIR_CON_LINEAS');
    const config = exercise?.unir_lineas;
    if (!exercise || !config) {
      return null;
    }

    const family = COL_FAMILY.find((item) => item.id === familyId);
    const profession = COL_PROFESSIONS.find((item) => item.id === professionId);
    const place = COL_PLACES.find((item) => item.id === placeId);
    if (!family || !profession || !place) {
      return null;
    }

    const element = (category: 'PERSONAJE' | 'OCUPACION' | 'LUGAR', label: string) =>
      config.elementos.find((item) =>
        item.categoria === category && this.normalizeMatchText(item.contenido) === this.normalizeMatchText(label),
      );
    const person = element('PERSONAJE', family.text);
    const occupation = element('OCUPACION', profession.text);
    const location = element('LUGAR', place.text);
    const familyName = family.id;
    const sentence = config.enunciados.find((item) =>
      this.normalizeMatchText(item.texto).includes(familyName),
    );
    if (!person || !occupation || !location || !sentence) {
      return null;
    }

    return {
      enunciado_union_id: sentence.enunciado_union_id,
      personaje: person.elemento_id,
      ocupacion: occupation.elemento_id,
      lugar: location.elemento_id,
    };
  }

  private normalizeMatchText(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  private submitUnionResponses(
    responses: NonNullable<AttemptSubmission['respuestas_union']>,
    isFinal: boolean,
  ): void {
    const exercise = this.gameApi.exerciseByType('UNIR_CON_LINEAS');
    if (!exercise) {
      this.errorBannerText = 'El backend no tiene configurada la actividad de unir.';
      if (isFinal) this.completedTripletIds = [];
      return;
    }

    this.isSubmittingAttempt = true;
    this.gameApi.submitAttempt({
      ejercicio: exercise.ejercicio_id,
      respuestas_union: responses,
    }).subscribe({
      next: (attempt) => {
        this.isSubmittingAttempt = false;
        if (!isFinal) {
          if (!attempt.completado) {
            return;
          }
          return;
        }
        if (!attempt.completado) {
          this.completedTripletIds = [];
          this.errorBannerText = attempt.retroalimentaciones[0]?.mensaje_es ??
            'El backend no pudo validar las relaciones. Inténtalo otra vez.';
          return;
        }

        try {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        } catch {}

        const attempts = 1 + this.wrongAttempts;
        const wasLevelCompleted = this.levelAlreadyCompletedWhenSubmitting;
        if (this.firstCompletionWhenSubmitting) {
          this.playerService.addXp(160);
        }
        const grade = this.gameService.calculateGradeFromAttempts(attempts);
        this.gameService.showFeedback({
          title: `¡EXCELENTE TRABAJO! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
          message: `¡Reconociste a toda la familia del turista en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}!`,
          englishPhrase: 'Bianca (receptionist), Jason (chef), Shawn (police officer)',
          isSuccess: true,
          tipLabel: wasLevelCompleted ? 'Estado:' : 'Siguiente actividad:',
          tip: wasLevelCompleted
            ? 'Actividad rejugada. Tu nota fue actualizada en la Bitácora.'
            : 'Escucha al turista y ayúdalo a elegir una recomendación para el clima de Lima.',
          onContinue: () => {
            this.completedTripletIds = [];
            this.wrongAttempts = 0;
            this.errorBannerText = '';
            this.clearActivePath();
            this.questService.activeActivityModal.set('none');
            if (!wasLevelCompleted) {
              this.questService.airportZone.set('exterior_taxi');
              this.questService.cameraShot.set('medium');
              this.questService.openDialogue('john', 'act4_lima_1');
            }
          }
        });
      },
      error: (error: unknown) => {
        this.isSubmittingAttempt = false;
        const message = this.gameApi.getErrorMessage(error);
        if (isFinal) {
          this.completedTripletIds = [];
        }
        this.errorBannerText = message;
      },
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

  ngOnDestroy(): void {
    this.speech.cancel(this);
  }
}
