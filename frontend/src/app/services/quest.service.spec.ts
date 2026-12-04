import { TestBed } from '@angular/core/testing';
import { QuestService } from './quest.service';
import {
  WORD_COORDINATES,
  WORD_SEARCH_GRID,
  WORD_SEARCH_TARGETS,
  generateWordSearchPuzzle,
} from '../data/activities.data';

describe('QuestService (Updated Level 1 Flow)', () => {
  beforeEach(() => {
    localStorage.removeItem('rpg_quest');
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem('rpg_quest');
  });

  it('progresses through Interior -> Exterior Doors -> Exterior Taxi -> Speaking without regression', () => {
    const service = TestBed.inject(QuestService);

    expect(service.airportZone()).toBe('interior');
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('start');

    // Step 1: Backpack search in interior
    service.advanceQuestTo(1);
    expect(service.suitcasesVisible()).toBe(true);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('waiting_for_bag');

    // Step 2: Backpack found -> Exterior doors (Activity 2)
    service.advanceQuestTo(2);
    expect(service.hasFoundBackpack()).toBe(true);
    expect(service.suitcasesVisible()).toBe(false);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act2_start');

    // Step 3: Family matching minigame
    service.advanceQuestTo(3);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act2_intro_2');

    // Step 4: Taxi zone weather question (Activity 3)
    service.advanceQuestTo(4);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act3_start');

    // Step 6: Speaking (Activity 4 - Lima & Cusco clothes)
    service.advanceQuestTo(6);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act4_lima_1');

    // Step 7: Taxi parked & trip start
    service.advanceQuestTo(7);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act4_end_1');
    service.taxiParked.set(true);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act4_end_2');

    // Completing module keeps completed dialogue
    service.completeModuleOne();
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('quest_completed');
  });

  it('syncs zone and backpack state when reloading saved mid-level progress', () => {
    const first = TestBed.inject(QuestService);
    first.advanceQuestTo(4);
    TestBed.flushEffects();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const reloaded = TestBed.inject(QuestService);

    expect(reloaded.quest().currentStepIndex).toBe(4);
    expect(reloaded.hasFoundBackpack()).toBe(true);
    expect(reloaded.suitcasesVisible()).toBe(false);
    expect(reloaded.airportZone()).toBe('exterior_taxi');
    reloaded.openDialogue('john');
    expect(reloaded.activeDialogueNodeId()).toBe('act3_start');
  });

  it('has valid word search coordinates matching every Lima weather target word', () => {
    for (const target of WORD_SEARCH_TARGETS) {
      const coords = WORD_COORDINATES[target.word];
      expect(coords).toBeDefined();
      const formed = coords.map(([r, c]) => WORD_SEARCH_GRID[r][c]).join('');
      expect(formed).toBe(target.word);
    }
  });

  it('generates randomized 9x9 word search grids with all target words placed along valid lines', () => {
    const signatures = new Set<string>();

    for (let run = 0; run < 6; run++) {
      const puzzle = generateWordSearchPuzzle(WORD_SEARCH_TARGETS, 9);
      expect(puzzle.grid.length).toBe(9);
      puzzle.grid.forEach(row => expect(row.length).toBe(9));

      for (const target of WORD_SEARCH_TARGETS) {
        const coords = puzzle.coordinates[target.word];
        expect(coords).toBeDefined();
        expect(coords.length).toBe(target.word.length);

        const formed = coords.map(([r, c]) => puzzle.grid[r][c]).join('');
        expect(formed).toBe(target.word);

        if (coords.length > 1) {
          const dr = coords[1][0] - coords[0][0];
          const dc = coords[1][1] - coords[0][1];
          for (let i = 1; i < coords.length; i++) {
            expect(coords[i][0] - coords[i - 1][0]).toBe(dr);
            expect(coords[i][1] - coords[i - 1][1]).toBe(dc);
          }
        }
      }

      signatures.add(JSON.stringify(puzzle.coordinates));
    }

    expect(signatures.size).toBeGreaterThan(1);
  });
});
