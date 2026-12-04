export interface SuitcaseItem {
  id: string;
  color: string;
  shape: 'cross' | 'square' | 'triangle' | 'star';
  colorEn: string;
  shapeEn: string;
  x: number;
  y: number;
  isCorrect: boolean;
  feedbackEs: string;
  spriteImg: string;
  spriteLargeImg: string;
}

export const SUITCASES_DATA: SuitcaseItem[] = [
  {
    id: 'suitcase-blue-cross',
    color: '#2563eb',
    shape: 'cross',
    colorEn: 'blue',
    shapeEn: 'cross',
    x: 290,
    y: 320,
    isCorrect: true,
    feedbackEs: 'Yeees! This is my backpack! Thank you for helping me find it!',
    spriteImg: '/assets/backpacks/backpack_blue_cross.png',
    spriteLargeImg: '/assets/backpacks/backpack_blue_cross_128.png'
  },
  {
    id: 'suitcase-red-square',
    color: '#dc2626',
    shape: 'square',
    colorEn: 'red',
    shapeEn: 'square',
    x: 130,
    y: 310,
    isCorrect: false,
    feedbackEs: 'I think… that’s not my backpack, must be somewhere around here…',
    spriteImg: '/assets/backpacks/backpack_red_square.png',
    spriteLargeImg: '/assets/backpacks/backpack_red_square_128.png'
  },
  {
    id: 'suitcase-green-triangle',
    color: '#16a34a',
    shape: 'triangle',
    colorEn: 'green',
    shapeEn: 'triangle',
    x: 430,
    y: 310,
    isCorrect: false,
    feedbackEs: 'That doesn’t seem to be my backpack, it has to be somewhere nearby…',
    spriteImg: '/assets/backpacks/backpack_green_triangle.png',
    spriteLargeImg: '/assets/backpacks/backpack_green_triangle_128.png'
  },
  {
    id: 'suitcase-yellow-star',
    color: '#eab308',
    shape: 'star',
    colorEn: 'yellow',
    shapeEn: 'star',
    x: 230,
    y: 365,
    isCorrect: false,
    feedbackEs: 'This isn’t my backpack either, let’s keep searching for it…',
    spriteImg: '/assets/backpacks/backpack_yellow_star.png',
    spriteLargeImg: '/assets/backpacks/backpack_yellow_star_128.png'
  }
];
