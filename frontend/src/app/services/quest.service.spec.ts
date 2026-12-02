import { TestBed } from '@angular/core/testing';
import { QuestService } from './quest.service';

describe('QuestService', () => {
  beforeEach(() => {
    localStorage.removeItem('rpg_quest');
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem('rpg_quest');
  });

  it('progresses John dialogue cleanly without regressing to start after backpack is found', () => {
    const service = TestBed.inject(QuestService);

    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('start');

    service.advanceQuestTo(1);
    expect(service.suitcasesVisible()).toBe(true);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('waiting_for_bag');

    service.advanceQuestTo(2);
    expect(service.hasFoundBackpack()).toBe(true);
    expect(service.suitcasesVisible()).toBe(false);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('bag_found');

    // Exiting Word Search or intro before finishing keeps John on word_search_intro
    service.advanceQuestTo(3);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('word_search_intro');

    // Exiting Sentence Matching before finishing keeps John on word_search_done
    service.advanceQuestTo(4);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('word_search_done');

    // Exiting Speaking before finishing keeps John on matching_done
    service.advanceQuestTo(5);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('matching_done');

    // Step 6 directs back to Don Mateo, never back to start
    service.advanceQuestTo(6);
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('all_activities_done');
    service.openDialogue('mateo');
    expect(service.activeDialogueNodeId()).toBe('mateo_reward');

    // Completing module keeps completed dialogue for both NPCs
    service.completeModuleOne();
    service.openDialogue('john');
    expect(service.activeDialogueNodeId()).toBe('quest_completed');
    service.openDialogue('mateo');
    expect(service.activeDialogueNodeId()).toBe('quest_completed');
  });

  it('syncs hasFoundBackpack and hides suitcases when reloading saved mid-level progress', () => {
    const first = TestBed.inject(QuestService);
    first.advanceQuestTo(4);
    TestBed.flushEffects();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const reloaded = TestBed.inject(QuestService);

    expect(reloaded.quest().currentStepIndex).toBe(4);
    expect(reloaded.hasFoundBackpack()).toBe(true);
    expect(reloaded.suitcasesVisible()).toBe(false);
    reloaded.openDialogue('john');
    expect(reloaded.activeDialogueNodeId()).toBe('word_search_done');
  });
});
