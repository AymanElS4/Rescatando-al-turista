import { TestBed } from '@angular/core/testing';
import { QuestService } from './quest.service';
import { NPCS_DATA } from '../data/npcs.data';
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

  it('progresses through objects, word search, family matching, and Speaking', () => {
    const service = TestBed.inject(QuestService);

    expect(service.airportZone()).toBe('interior');
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('start');

    // Step 1: Backpack search in interior
    service.advanceQuestTo(1);
    expect(service.suitcasesVisible()).toBe(true);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('waiting_for_bag');

    // Step 2: Backpack found -> Taxi zone word search
    service.advanceQuestTo(2);
    expect(service.hasFoundBackpack()).toBe(true);
    expect(service.suitcasesVisible()).toBe(false);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act3_start');

    // Step 3: Family matching minigame
    service.advanceQuestTo(3);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act2_start');

    // Step 4: Activity prompt opens the Lima and Cusco Speaking stages.
    service.advanceQuestTo(4);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('act4_lima_1');

    // Step 5: The activityCompleted dialogue follows Speaking.
    service.advanceQuestTo(5);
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

  it('introduces Cusco before its required speaking response and completion dialogue', () => {
    const dialogues = NPCS_DATA['john'].dialogueTree;

    expect(dialogues['act4_lima_2'].options[0].action).toBe('open_speaking_lima');
    expect(dialogues['act4_cusco_1'].options[0].nextDialogId).toBe('act4_cusco_2');
    expect(dialogues['act4_cusco_2'].options[0].action).toBe('open_speaking_cusco');
    expect(dialogues['act4_end_1'].options[0].action).toBe('park_taxi');
    expect(dialogues['act4_end_2'].options[0].action).toBe('complete_level_1');
  });

  it('syncs zone and backpack state when reloading saved mid-level progress', () => {
    const first = TestBed.inject(QuestService);
    first.advanceQuestTo(2);
    TestBed.flushEffects();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const reloaded = TestBed.inject(QuestService);

    expect(reloaded.quest().currentStepIndex).toBe(2);
    expect(reloaded.hasFoundBackpack()).toBe(true);
    expect(reloaded.suitcasesVisible()).toBe(false);
    expect(reloaded.airportZone()).toBe('exterior_taxi');
    reloaded.openDialogue('john');
    expect(reloaded.activeDialogueNodeId()).toBe('act3_start');

    reloaded.advanceQuestTo(3);
    reloaded.syncFromQuest(true);
    expect(reloaded.airportZone()).toBe('exterior_doors');

    reloaded.advanceQuestTo(4);
    reloaded.syncFromQuest(true);
    expect(reloaded.airportZone()).toBe('exterior_taxi');
  });

  it('keeps the current airportZone during backend attempt sync unless syncZone is explicitly enabled', () => {
    const service = TestBed.inject(QuestService);
    expect(service.airportZone()).toBe('interior');

    service.syncProgressFromBackend(2, false, true, false);
    expect(service.quest().currentStepIndex).toBe(2);
    expect(service.airportZone()).toBe('interior');

    service.syncProgressFromBackend(2, false, true, true);
    expect(service.airportZone()).toBe('exterior_taxi');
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

  it('does not reset suitcase search or step index when backend syncs an unsuccessful attempt', () => {
    const service = TestBed.inject(QuestService);
    service.advanceQuestTo(1);
    expect(service.suitcasesVisible()).toBe(true);
    expect(service.quest().currentStepIndex).toBe(1);

    // Simulate failed attempt sync from GameApiService.submitAttempt (questStep = 0, syncZone = false)
    service.syncProgressFromBackend(0, false, true, false);
    expect(service.quest().currentStepIndex).toBe(1);
    expect(service.suitcasesVisible()).toBe(true);
    expect(service.hasFoundBackpack()).toBe(false);

    // Also keep tourist replay active when replaying after level completion
    service.completeModuleOne();
    service.replaySuitcaseActivity();
    service.syncProgressFromBackend(5, true, true, false);
    expect(service.activeDialogueNpcId()).toBe('john');
    expect(service.hasFoundBackpack()).toBe(false);
    service.advanceQuestTo(1);
    service.hasFoundBackpack.set(false);
    service.suitcasesVisible.set(true);
    service.syncProgressFromBackend(5, true, true, false);
    expect(service.suitcasesVisible()).toBe(true);
    expect(service.hasFoundBackpack()).toBe(false);
  });
});
