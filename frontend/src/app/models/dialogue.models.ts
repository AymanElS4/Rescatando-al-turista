export type DialogueAction =
  | 'accept_quest'
  | 'go_to_word_search'
  | 'go_to_exterior_doors'
  | 'open_family_matching'
  | 'open_word_search'
  | 'open_speaking_lima'
  | 'open_speaking_cusco'
  | 'park_taxi'
  | 'complete_level_1'
  | 'close';

export interface DialogueOption {
  text: string;
  nextDialogId?: string;
  action?: DialogueAction;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  speakerRole: string;
  speakerType: 'tourist' | 'guide' | 'supervisor';
  avatarIcon: string;
  text: string;
  englishSnippet?: string;
  audioSimulated: boolean;
  options: DialogueOption[];
}

export interface NPCData {
  id: string;
  name: string;
  role: string;
  avatarIcon: string;
  spriteImage: string;
  color: string;
  x: number;
  y: number;
  initialDialogId: string;
  dialogueTree: Record<string, DialogueNode>;
}
