import { TestBed } from '@angular/core/testing';
import { GameService } from './game.service';
import { PlayerService } from './player.service';
import { QuestService } from './quest.service';

describe('Level 1 Progression, Soles, Grades & Replay', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('awards 100 Soles only once per completed level', () => {
    const player = TestBed.inject(PlayerService);
    expect(player.soles()).toBe(0);

    const first = player.awardLevelSolesOnce(1, 100);
    expect(first).toBe(true);
    expect(player.soles()).toBe(100);

    const second = player.awardLevelSolesOnce(1, 100);
    expect(second).toBe(false);
    expect(player.soles()).toBe(100);
  });

  it('allows buying and equipping paid attributes only when player has enough Soles', () => {
    const player = TestBed.inject(PlayerService);

    const failedBuy = player.purchaseOrEquipAttribute({
      id: 'head_montera',
      category: 'head',
      price: 50,
      hatValue: 'montera',
    });
    expect(failedBuy.ok).toBe(false);
    expect(failedBuy.reason).toBe('insufficient_soles');

    player.awardLevelSolesOnce(1, 100);
    const bought = player.purchaseOrEquipAttribute({
      id: 'head_montera',
      category: 'head',
      price: 50,
      hatValue: 'montera',
    });
    expect(bought.ok).toBe(true);
    expect(bought.purchased).toBe(true);
    expect(player.soles()).toBe(50);
    expect(player.isCustomizationUnlocked('head_montera')).toBe(true);

    // Re-equipping an already unlocked item costs 0 Soles
    const reEquip = player.purchaseOrEquipAttribute({
      id: 'head_montera',
      category: 'head',
      price: 50,
      hatValue: 'montera',
    });
    expect(reEquip.ok).toBe(true);
    expect(reEquip.purchased).toBe(false);
    expect(player.soles()).toBe(50);
  });

  it('calculates activity grades from attempts and records completed levels in Bitacora', () => {
    const game = TestBed.inject(GameService);

    const g1 = game.recordActivityGrade({
      levelId: 1,
      activityType: 'suitcase_search',
      title: 'Actividad 1',
      attempts: 1,
      notes: '1 intento',
    });
    expect(g1.score).toBe(20);

    const g2 = game.recordActivityGrade({
      levelId: 1,
      activityType: 'word_search',
      title: 'Actividad 2',
      attempts: 2,
      notes: '2 intentos',
    });
    expect(g2.score).toBe(17);

    const lvl = game.recordLevelCompleted(1, 'Nivel 1: Aeropuerto', 100);
    expect(lvl.solesAwarded).toBe(100);
    expect(lvl.averageScore).toBe(18.5);
    expect(game.isLevelCompleted(1)).toBe(true);
  });

  it('allows replaying the suitcase activity through the tourist dialogue even after Level 1 is completed', () => {
    const quest = TestBed.inject(QuestService);
    quest.completeModuleOne();
    expect(quest.hasFoundBackpack()).toBe(true);
    expect(quest.suitcasesVisible()).toBe(false);

    quest.replaySuitcaseActivity();
    expect(quest.hasFoundBackpack()).toBe(false);
    expect(quest.suitcasesVisible()).toBe(false);
    expect(quest.activeActivityModal()).toBe('none');
    expect(quest.activeDialogueNpcId()).toBe('john');
    expect(quest.activeDialogueNodeId()).toBe('start');
  });
});
