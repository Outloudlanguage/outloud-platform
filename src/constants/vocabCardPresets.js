import React from 'react';

// ==========================================
// 1. AUDIO SPRITES (Exact Cloudflare R2 URLs & Cut Timestamps)
// ==========================================
export const VOCAB_AUDIO_SPRITES = {
  alphabet: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Alphabet.mp3',
    slices: {
      a: [0.00, 0.35], b: [1.97, 2.37], c: [3.77, 4.33], d: [5.67, 6.11],
      e: [7.47, 7.89], f: [9.30, 9.82], g: [11.03, 11.55], h: [12.72, 13.29],
      i: [14.43, 14.96], j: [16.17, 16.71], k: [17.80, 18.40], l: [19.56, 20.07],
      m: [21.29, 21.83], n: [23.10, 23.63], o: [24.88, 25.35], p: [26.56, 27.05],
      q: [28.21, 28.79], r: [29.96, 30.51], s: [31.64, 32.24], t: [33.43, 33.98],
      u: [35.17, 35.76], v: [36.85, 37.45], w: [38.67, 39.36], x: [40.44, 41.08],
      y: [42.13, 42.75], z: [43.83, 44.43],
    },
  },
  numbers: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Numbers.mp3',
    slices: {
      '0': [0.01, 0.56], '1': [2.41, 2.88], '2': [4.96, 5.41], '3': [7.46, 7.98],
      '4': [9.84, 10.40], '5': [12.14, 12.78], '6': [14.39, 15.13], '7': [16.85, 17.55],
      '8': [19.32, 19.79], '9': [21.88, 22.61], '10': [24.20, 24.83], '11': [26.48, 27.18],
      '12': [28.97, 29.64], '13': [31.51, 32.25], '14': [33.97, 34.75], '15': [36.53, 37.26],
      '16': [38.88, 39.80], '17': [41.47, 42.39], '18': [44.02, 44.78], '19': [46.44, 47.30],
      '20': [48.95, 49.61], '21': [51.56, 52.47], '22': [54.11, 55.05], '23': [56.85, 57.78],
      '24': [59.53, 60.54], '25': [62.27, 63.27], '26': [64.92, 65.91], '27': [67.62, 68.63],
      '28': [70.39, 71.28], '29': [73.15, 74.21], '30': [76.03, 76.80], '40': [78.87, 79.49],
      '50': [81.30, 82.06], '60': [83.96, 84.80], '70': [86.59, 87.43], '80': [89.40, 89.97],
      '90': [91.74, 92.46], '100': [94.29, 95.10], '200': [96.97, 97.79], '300': [99.69, 100.58],
      '400': [102.43, 103.34], '500': [105.21, 106.08], '600': [107.91, 108.94], '700': [110.69, 111.70],
      '800': [113.54, 114.35], '900': [116.19, 117.16], '1000': [118.91, 119.95],
    },
  },
  colors: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Colors.mp3',
    slices: {
      red: [0.00, 0.49], blue: [2.17, 2.69], yellow: [4.15, 4.77], green: [6.14, 6.77],
      orange: [8.04, 8.75], purple: [10.12, 10.70], pink: [12.10, 12.63], brown: [14.21, 14.82],
      black: [16.45, 16.99], white: [18.45, 18.99], gray: [20.49, 21.09], gold: [22.60, 23.07],
    },
  },
  shapes: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Shapes.mp3',
    slices: {
      circle: [0.00, 0.58], square: [2.86, 3.58], triangle: [5.57, 6.29], rectangle: [8.34, 9.08],
      oval: [11.21, 11.77], star: [13.85, 14.53], diamond: [16.63, 17.21], heart: [19.49, 19.99],
      pentagon: [22.41, 23.18], hexagon: [25.23, 26.02], crescent: [28.02, 28.69], semicircle: [30.79, 31.71],
    },
  },
  weather: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Weather.mp3',
    slices: {
      sunny: [0.01, 0.55], cloudy: [2.40, 3.18], partly_cloudy: [4.74, 5.57], rainy: [7.48, 8.47],
      stormy: [9.57, 10.49], snowy: [11.91, 12.65], windy: [14.49, 15.27], foggy: [16.97, 17.60],
      rainbow: [19.31, 20.06], hot: [21.79, 22.31], cold: [23.94, 24.52], hail: [26.35, 26.83],
    },
  },
  clock_time: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Clock%20hours.mp3',
    slices: {
      one_o_clock: [0.01, 0.66], three_o_clock: [2.95, 3.69], six_o_clock: [6.10, 6.94],
      nine_o_clock: [9.12, 10.04], twelve_o_clock: [12.13, 13.00], half_past_two: [14.83, 15.98],
      half_past_seven: [18.31, 19.38], half_past_ten: [21.64, 22.68], quarter_past_four: [24.65, 25.79],
      quarter_past_eight: [28.19, 29.33], quarter_to_five: [31.28, 32.25], quarter_to_eleven: [34.42, 35.43],
    },
  },
  prepositions: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Prepositions%20of%20location.mp3',
    slices: {
      in: [0.00, 0.53], on: [1.73, 2.31], under: [3.70, 4.33], next_to: [5.81, 6.67],
      behind: [8.24, 9.00], in_front_of: [10.49, 11.37], between: [12.72, 13.49], above: [15.01, 15.75],
      inside: [17.36, 18.15], outside: [19.55, 20.34], near: [21.71, 22.32], far: [23.91, 24.45],
    },
  },
  directions: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Directions.mp3',
    slices: {
      up: [0.00, 0.30], down: [2.01, 2.54], left: [4.18, 4.74], right: [6.36, 6.90],
      go_straight: [8.42, 9.15], turn_left: [10.84, 11.59], turn_right: [13.38, 14.10],
      u_turn: [15.70, 16.41], turn_around: [18.12, 18.94], cross_the_street: [20.34, 21.20],
      stop: [22.86, 23.38], go: [25.18, 25.64],
    },
  },
  ordinals: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Ordinal%20numbers.mp3',
    slices: {
      first: [0.00, 0.61], second: [2.23, 2.93], third: [4.56, 5.10], fourth: [6.84, 7.48],
      fifth: [9.17, 9.79], sixth: [11.39, 12.07], seventh: [13.47, 14.20], eighth: [15.78, 16.33],
      ninth: [17.89, 18.54], tenth: [19.92, 20.50], eleventh: [22.02, 22.78], twelfth: [24.27, 25.00],
    },
  },
  emotions: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Emotions.mp3',
    slices: {
      happy: [0.00, 0.48], sad: [2.03, 2.64], angry: [4.20, 4.76], surprised: [6.17, 7.01],
      scared: [8.25, 9.00], sleepy: [10.61, 11.28], confused: [12.83, 13.82], excited: [15.08, 15.82],
      calm: [17.45, 18.08], sick: [19.59, 20.29], bored: [21.80, 22.41], proud: [23.79, 24.46],
    },
  },
  signs: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Everyday%20and%20Travel%20signs.mp3',
    slices: {
      stop: [0.00, 0.57], exit: [2.29, 2.84], entrance: [4.71, 5.43], restrooms: [7.02, 7.83],
      wi_fi: [9.24, 9.92], parking: [11.45, 12.04], first_aid: [13.58, 14.38], information: [15.87, 16.70],
      no_smoking: [18.08, 18.94], no_photos: [20.40, 21.41], elevator: [22.84, 23.51], recycling: [25.00, 25.79],
    },
  },
  days: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Days%20of%20the%20week.mp3',
    slices: {
      monday: [0.06, 0.62], tuesday: [2.34, 2.98], wednesday: [4.99, 5.63], thursday: [7.34, 7.98],
      friday: [9.70, 10.31], saturday: [11.99, 12.69], sunday: [14.40, 14.99],
    },
  },
  months: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Months.mp3',
    slices: {
      january: [0.04, 0.65], february: [2.47, 3.14], march: [4.82, 5.49], april: [7.13, 7.70],
      may: [9.50, 10.07], june: [11.97, 12.62], july: [14.32, 14.99], august: [16.97, 17.68],
      september: [19.52, 20.30], october: [22.01, 22.77], november: [24.51, 25.22], december: [26.64, 27.25],
    },
  },
  seasons: {
    audioSpriteUrl: 'https://pub-f968bc599b9e4b30965522b355899a7e.r2.dev/Seasons.mp3',
    slices: {
      spring: [0.00, 0.54], summer: [2.25, 2.81], fall: [4.78, 5.26], winter: [7.23, 7.77],
    },
  },
};

// ==========================================
// 2. MASTER NUMBER DEFINITIONS (0–1,000)
// ==========================================
const NUMBER_WORDS = {
  0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven',
  8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Eleven', 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen',
  15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty',
  21: 'Twenty-one', 22: 'Twenty-two', 23: 'Twenty-three', 24: 'Twenty-four', 25: 'Twenty-five',
  26: 'Twenty-six', 27: 'Twenty-seven', 28: 'Twenty-eight', 29: 'Twenty-nine',
  30: 'Thirty', 40: 'Forty', 50: 'Fifty', 60: 'Sixty', 70: 'Seventy', 80: 'Eighty', 90: 'Ninety',
  100: 'One hundred', 200: 'Two hundred', 300: 'Three hundred', 400: 'Four hundred',
  500: 'Five hundred', 600: 'Six hundred', 700: 'Seven hundred', 800: 'Eight hundred',
  900: 'Nine hundred', 1000: 'One thousand',
};

const SEQ_0_20 = Array.from({ length: 21 }, (_, i) => i);
const SEQ_0_100 = [...Array.from({ length: 30 }, (_, i) => i), 30, 40, 50, 60, 70, 80, 90, 100];
const SEQ_0_1000 = [...SEQ_0_100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];

const buildNumberCards = (seq) =>
  seq.map((n) => ({
    id: String(n),
    key: String(n),
    label: NUMBER_WORDS[n],
    display: n === 1000 ? '1,000' : String(n),
    visualKind: 'number',
    numValue: n,
  }));

// ==========================================
// 3. ALL 16 SELECTABLE PRESET TEMPLATES
// ==========================================
export const VOCAB_PRESET_TEMPLATES = {
  alphabet: {
    id: 'alphabet',
    title: 'The Alphabet (A–Z)',
    subtitle: '26 letters in paced groups of 6',
    cefrHint: 'A1',
    spriteKey: 'alphabet',
    hideLabelInQuiz: true,
    previewKey: 'a',
    previewKind: 'alphabet',
    cards: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((L) => ({
      id: L.toLowerCase(),
      key: L.toLowerCase(),
      label: `Letter ${L}`,
      display: `${L}${L.toLowerCase()}`,
      isVowel: ['A', 'E', 'I', 'O', 'U'].includes(L),
      visualKind: 'alphabet',
    })),
  },
  numbers_20: {
    id: 'numbers_20',
    title: 'Numbers: 0 to 20',
    subtitle: 'Foundational counting + visual counters',
    cefrHint: 'A1',
    spriteKey: 'numbers',
    hideLabelInQuiz: true,
    previewKey: '7',
    previewKind: 'number',
    cards: buildNumberCards(SEQ_0_20),
  },
  numbers_100: {
    id: 'numbers_100',
    title: 'Numbers: 0 to 100',
    subtitle: '0–29 compound pattern + tens to 100',
    cefrHint: 'A1',
    spriteKey: 'numbers',
    hideLabelInQuiz: true,
    previewKey: '24',
    previewKind: 'number',
    cards: buildNumberCards(SEQ_0_100),
  },
  numbers_1000: {
    id: 'numbers_1000',
    title: 'Numbers: 0 to 1,000',
    subtitle: '0–29, tens, and hundreds to 1,000',
    cefrHint: 'A1–A2',
    spriteKey: 'numbers',
    hideLabelInQuiz: true,
    previewKey: '1000',
    previewKind: 'number',
    cards: buildNumberCards(SEQ_0_1000),
  },
  colors: {
    id: 'colors',
    title: 'Colors',
    subtitle: '12 vivid ink droplets',
    cefrHint: 'A1',
    spriteKey: 'colors',
    hideLabelInQuiz: true,
    previewKey: 'yellow',
    previewKind: 'color',
    cards: [
      { id: 'red', key: 'red', label: 'Red', hex: '#e5484d', visualKind: 'color' },
      { id: 'blue', key: 'blue', label: 'Blue', hex: '#3b82f6', visualKind: 'color' },
      { id: 'yellow', key: 'yellow', label: 'Yellow', hex: '#ffc749', visualKind: 'color' },
      { id: 'green', key: 'green', label: 'Green', hex: '#16a37f', visualKind: 'color' },
      { id: 'orange', key: 'orange', label: 'Orange', hex: '#f97316', visualKind: 'color' },
      { id: 'purple', key: 'purple', label: 'Purple', hex: '#7c5cbf', visualKind: 'color' },
      { id: 'pink', key: 'pink', label: 'Pink', hex: '#f472b6', visualKind: 'color' },
      { id: 'brown', key: 'brown', label: 'Brown', hex: '#925c36', visualKind: 'color' },
      { id: 'black', key: 'black', label: 'Black', hex: '#1e2246', visualKind: 'color' },
      { id: 'white', key: 'white', label: 'White', hex: '#ffffff', visualKind: 'color' },
      { id: 'gray', key: 'gray', label: 'Gray', hex: '#94a3b8', visualKind: 'color' },
      { id: 'gold', key: 'gold', label: 'Gold', hex: '#d4a017', visualKind: 'color' },
    ],
  },
  shapes: {
    id: 'shapes',
    title: 'Shapes',
    subtitle: '12 geometric figures',
    cefrHint: 'A1',
    spriteKey: 'shapes',
    hideLabelInQuiz: true,
    previewKey: 'star',
    previewKind: 'shape',
    cards: [
      { id: 'circle', key: 'circle', label: 'Circle', visualKind: 'shape' },
      { id: 'square', key: 'square', label: 'Square', visualKind: 'shape' },
      { id: 'triangle', key: 'triangle', label: 'Triangle', visualKind: 'shape' },
      { id: 'rectangle', key: 'rectangle', label: 'Rectangle', visualKind: 'shape' },
      { id: 'oval', key: 'oval', label: 'Oval', visualKind: 'shape' },
      { id: 'star', key: 'star', label: 'Star', visualKind: 'shape' },
      { id: 'diamond', key: 'diamond', label: 'Diamond', visualKind: 'shape' },
      { id: 'heart', key: 'heart', label: 'Heart', visualKind: 'shape' },
      { id: 'pentagon', key: 'pentagon', label: 'Pentagon', visualKind: 'shape' },
      { id: 'hexagon', key: 'hexagon', label: 'Hexagon', visualKind: 'shape' },
      { id: 'crescent', key: 'crescent', label: 'Crescent', visualKind: 'shape' },
      { id: 'semicircle', key: 'semicircle', label: 'Semicircle', visualKind: 'shape' },
    ],
  },
  weather: {
    id: 'weather',
    title: 'Weather',
    subtitle: '12 sky & climate conditions',
    cefrHint: 'A1–A2',
    spriteKey: 'weather',
    hideLabelInQuiz: true,
    previewKey: 'sunny',
    previewKind: 'weather',
    cards: [
      { id: 'sunny', key: 'sunny', label: 'Sunny', visualKind: 'weather' },
      { id: 'cloudy', key: 'cloudy', label: 'Cloudy', visualKind: 'weather' },
      { id: 'partly_cloudy', key: 'partly_cloudy', label: 'Partly cloudy', visualKind: 'weather' },
      { id: 'rainy', key: 'rainy', label: 'Rainy', visualKind: 'weather' },
      { id: 'stormy', key: 'stormy', label: 'Stormy', visualKind: 'weather' },
      { id: 'snowy', key: 'snowy', label: 'Snowy', visualKind: 'weather' },
      { id: 'windy', key: 'windy', label: 'Windy', visualKind: 'weather' },
      { id: 'foggy', key: 'foggy', label: 'Foggy', visualKind: 'weather' },
      { id: 'rainbow', key: 'rainbow', label: 'Rainbow', visualKind: 'weather' },
      { id: 'hot', key: 'hot', label: 'Hot', visualKind: 'weather' },
      { id: 'cold', key: 'cold', label: 'Cold', visualKind: 'weather' },
      { id: 'hail', key: 'hail', label: 'Hail', visualKind: 'weather' },
    ],
  },
  clock_time: {
    id: 'clock_time',
    title: 'Clock Faces (Telling Time)',
    subtitle: "O'clock, half past & quarter times",
    cefrHint: 'A1–A2',
    spriteKey: 'clock_time',
    hideLabelInQuiz: true,
    previewKey: 'quarter_past_four',
    previewKind: 'clock',
    cards: [
      { id: 'one_o_clock', key: 'one_o_clock', label: "One o'clock", hour: 1, min: 0, visualKind: 'clock' },
      { id: 'three_o_clock', key: 'three_o_clock', label: "Three o'clock", hour: 3, min: 0, visualKind: 'clock' },
      { id: 'six_o_clock', key: 'six_o_clock', label: "Six o'clock", hour: 6, min: 0, visualKind: 'clock' },
      { id: 'nine_o_clock', key: 'nine_o_clock', label: "Nine o'clock", hour: 9, min: 0, visualKind: 'clock' },
      { id: 'twelve_o_clock', key: 'twelve_o_clock', label: "Twelve o'clock", hour: 12, min: 0, visualKind: 'clock' },
      { id: 'half_past_two', key: 'half_past_two', label: 'Half past two', hour: 2, min: 30, visualKind: 'clock' },
      { id: 'half_past_seven', key: 'half_past_seven', label: 'Half past seven', hour: 7, min: 30, visualKind: 'clock' },
      { id: 'half_past_ten', key: 'half_past_ten', label: 'Half past ten', hour: 10, min: 30, visualKind: 'clock' },
      { id: 'quarter_past_four', key: 'quarter_past_four', label: 'Quarter past four', hour: 4, min: 15, visualKind: 'clock' },
      { id: 'quarter_past_eight', key: 'quarter_past_eight', label: 'Quarter past eight', hour: 8, min: 15, visualKind: 'clock' },
      { id: 'quarter_to_five', key: 'quarter_to_five', label: 'Quarter to five', hour: 4, min: 45, visualKind: 'clock' },
      { id: 'quarter_to_eleven', key: 'quarter_to_eleven', label: 'Quarter to eleven', hour: 10, min: 45, visualKind: 'clock' },
    ],
  },
  prepositions: {
    id: 'prepositions',
    title: 'Spatial Prepositions',
    subtitle: '12 ball-and-box spatial diagrams',
    cefrHint: 'A1–A2',
    spriteKey: 'prepositions',
    hideLabelInQuiz: true,
    previewKey: 'on',
    previewKind: 'preposition',
    cards: [
      { id: 'in', key: 'in', label: 'In', visualKind: 'preposition' },
      { id: 'on', key: 'on', label: 'On', visualKind: 'preposition' },
      { id: 'under', key: 'under', label: 'Under', visualKind: 'preposition' },
      { id: 'next_to', key: 'next_to', label: 'Next to', visualKind: 'preposition' },
      { id: 'behind', key: 'behind', label: 'Behind', visualKind: 'preposition' },
      { id: 'in_front_of', key: 'in_front_of', label: 'In front of', visualKind: 'preposition' },
      { id: 'between', key: 'between', label: 'Between', visualKind: 'preposition' },
      { id: 'above', key: 'above', label: 'Above', visualKind: 'preposition' },
      { id: 'inside', key: 'inside', label: 'Inside', visualKind: 'preposition' },
      { id: 'outside', key: 'outside', label: 'Outside', visualKind: 'preposition' },
      { id: 'near', key: 'near', label: 'Near', visualKind: 'preposition' },
      { id: 'far', key: 'far', label: 'Far', visualKind: 'preposition' },
    ],
  },
  directions: {
    id: 'directions',
    title: 'Directions & Movement',
    subtitle: '12 navigation & street commands',
    cefrHint: 'A1–A2',
    spriteKey: 'directions',
    hideLabelInQuiz: true,
    previewKey: 'turn_right',
    previewKind: 'direction',
    cards: [
      { id: 'up', key: 'up', label: 'Up', visualKind: 'direction' },
      { id: 'down', key: 'down', label: 'Down', visualKind: 'direction' },
      { id: 'left', key: 'left', label: 'Left', visualKind: 'direction' },
      { id: 'right', key: 'right', label: 'Right', visualKind: 'direction' },
      { id: 'go_straight', key: 'go_straight', label: 'Go straight', visualKind: 'direction' },
      { id: 'turn_left', key: 'turn_left', label: 'Turn left', visualKind: 'direction' },
      { id: 'turn_right', key: 'turn_right', label: 'Turn right', visualKind: 'direction' },
      { id: 'u_turn', key: 'u_turn', label: 'U-turn', visualKind: 'direction' },
      { id: 'turn_around', key: 'turn_around', label: 'Turn around', visualKind: 'direction' },
      { id: 'cross_the_street', key: 'cross_the_street', label: 'Cross the street', visualKind: 'direction' },
      { id: 'stop', key: 'stop', label: 'Stop', visualKind: 'direction' },
      { id: 'go', key: 'go', label: 'Go', visualKind: 'direction' },
    ],
  },
  ordinals: {
    id: 'ordinals',
    title: 'Ordinal Numbers (1st–12th)',
    subtitle: 'Rankings, dates & floor order',
    cefrHint: 'A1–A2',
    spriteKey: 'ordinals',
    hideLabelInQuiz: true,
    previewKey: 'first',
    previewKind: 'ordinal',
    cards: [
      { id: 'first', key: 'first', label: 'First', display: '1st', rank: 1, visualKind: 'ordinal' },
      { id: 'second', key: 'second', label: 'Second', display: '2nd', rank: 2, visualKind: 'ordinal' },
      { id: 'third', key: 'third', label: 'Third', display: '3rd', rank: 3, visualKind: 'ordinal' },
      { id: 'fourth', key: 'fourth', label: 'Fourth', display: '4th', rank: 4, visualKind: 'ordinal' },
      { id: 'fifth', key: 'fifth', label: 'Fifth', display: '5th', rank: 5, visualKind: 'ordinal' },
      { id: 'sixth', key: 'sixth', label: 'Sixth', display: '6th', rank: 6, visualKind: 'ordinal' },
      { id: 'seventh', key: 'seventh', label: 'Seventh', display: '7th', rank: 7, visualKind: 'ordinal' },
      { id: 'eighth', key: 'eighth', label: 'Eighth', display: '8th', rank: 8, visualKind: 'ordinal' },
      { id: 'ninth', key: 'ninth', label: 'Ninth', display: '9th', rank: 9, visualKind: 'ordinal' },
      { id: 'tenth', key: 'tenth', label: 'Tenth', display: '10th', rank: 10, visualKind: 'ordinal' },
      { id: 'eleventh', key: 'eleventh', label: 'Eleventh', display: '11th', rank: 11, visualKind: 'ordinal' },
      { id: 'twelfth', key: 'twelfth', label: 'Twelfth', display: '12th', rank: 12, visualKind: 'ordinal' },
    ],
  },
  emotions: {
    id: 'emotions',
    title: 'Emotions & Feelings',
    subtitle: '12 expressive duotone faces',
    cefrHint: 'A1–A2',
    spriteKey: 'emotions',
    hideLabelInQuiz: true,
    previewKey: 'happy',
    previewKind: 'emotion',
    cards: [
      { id: 'happy', key: 'happy', label: 'Happy', visualKind: 'emotion' },
      { id: 'sad', key: 'sad', label: 'Sad', visualKind: 'emotion' },
      { id: 'angry', key: 'angry', label: 'Angry', visualKind: 'emotion' },
      { id: 'surprised', key: 'surprised', label: 'Surprised', visualKind: 'emotion' },
      { id: 'scared', key: 'scared', label: 'Scared', visualKind: 'emotion' },
      { id: 'sleepy', key: 'sleepy', label: 'Sleepy', visualKind: 'emotion' },
      { id: 'confused', key: 'confused', label: 'Confused', visualKind: 'emotion' },
      { id: 'excited', key: 'excited', label: 'Excited', visualKind: 'emotion' },
      { id: 'calm', key: 'calm', label: 'Calm', visualKind: 'emotion' },
      { id: 'sick', key: 'sick', label: 'Sick', visualKind: 'emotion' },
      { id: 'bored', key: 'bored', label: 'Bored', visualKind: 'emotion' },
      { id: 'proud', key: 'proud', label: 'Proud', visualKind: 'emotion' },
    ],
  },
  signs: {
    id: 'signs',
    title: 'Everyday & Travel Signs',
    subtitle: '12 international city & airport signs',
    cefrHint: 'A2–B1',
    spriteKey: 'signs',
    hideLabelInQuiz: true,
    previewKey: 'wi_fi',
    previewKind: 'sign',
    cards: [
      { id: 'stop', key: 'stop', label: 'Stop', visualKind: 'sign' },
      { id: 'exit', key: 'exit', label: 'Exit', visualKind: 'sign' },
      { id: 'entrance', key: 'entrance', label: 'Entrance', visualKind: 'sign' },
      { id: 'restrooms', key: 'restrooms', label: 'Restrooms', visualKind: 'sign' },
      { id: 'wi_fi', key: 'wi_fi', label: 'Wi-Fi', visualKind: 'sign' },
      { id: 'parking', key: 'parking', label: 'Parking', visualKind: 'sign' },
      { id: 'first_aid', key: 'first_aid', label: 'First aid', visualKind: 'sign' },
      { id: 'information', key: 'information', label: 'Information', visualKind: 'sign' },
      { id: 'no_smoking', key: 'no_smoking', label: 'No smoking', visualKind: 'sign' },
      { id: 'no_photos', key: 'no_photos', label: 'No photos', visualKind: 'sign' },
      { id: 'elevator', key: 'elevator', label: 'Elevator', visualKind: 'sign' },
      { id: 'recycling', key: 'recycling', label: 'Recycling', visualKind: 'sign' },
    ],
  },
  days: {
    id: 'days',
    title: 'Days of the Week',
    subtitle: '7 days with calendar strip highlight',
    cefrHint: 'A1',
    spriteKey: 'days',
    hideLabelInQuiz: false,
    previewKey: 'monday',
    previewKind: 'day',
    cards: [
      { id: 'monday', key: 'monday', label: 'Monday', dayIdx: 0, short: 'MON', visualKind: 'day' },
      { id: 'tuesday', key: 'tuesday', label: 'Tuesday', dayIdx: 1, short: 'TUE', visualKind: 'day' },
      { id: 'wednesday', key: 'wednesday', label: 'Wednesday', dayIdx: 2, short: 'WED', visualKind: 'day' },
      { id: 'thursday', key: 'thursday', label: 'Thursday', dayIdx: 3, short: 'THU', visualKind: 'day' },
      { id: 'friday', key: 'friday', label: 'Friday', dayIdx: 4, short: 'FRI', visualKind: 'day' },
      { id: 'saturday', key: 'saturday', label: 'Saturday', dayIdx: 5, short: 'SAT', isWeekend: true, visualKind: 'day' },
      { id: 'sunday', key: 'sunday', label: 'Sunday', dayIdx: 6, short: 'SUN', isWeekend: true, visualKind: 'day' },
    ],
  },
  months: {
    id: 'months',
    title: 'Months of the Year',
    subtitle: '12 calendar pages (Jan–Dec)',
    cefrHint: 'A1',
    spriteKey: 'months',
    hideLabelInQuiz: false,
    previewKey: 'january',
    previewKind: 'month',
    cards: [
      { id: 'january', key: 'january', label: 'January', monthNum: '01', season: 'winter', visualKind: 'month' },
      { id: 'february', key: 'february', label: 'February', monthNum: '02', season: 'winter', visualKind: 'month' },
      { id: 'march', key: 'march', label: 'March', monthNum: '03', season: 'spring', visualKind: 'month' },
      { id: 'april', key: 'april', label: 'April', monthNum: '04', season: 'spring', visualKind: 'month' },
      { id: 'may', key: 'may', label: 'May', monthNum: '05', season: 'spring', visualKind: 'month' },
      { id: 'june', key: 'june', label: 'June', monthNum: '06', season: 'summer', visualKind: 'month' },
      { id: 'july', key: 'july', label: 'July', monthNum: '07', season: 'summer', visualKind: 'month' },
      { id: 'august', key: 'august', label: 'August', monthNum: '08', season: 'summer', visualKind: 'month' },
      { id: 'september', key: 'september', label: 'September', monthNum: '09', season: 'fall', visualKind: 'month' },
      { id: 'october', key: 'october', label: 'October', monthNum: '10', season: 'fall', visualKind: 'month' },
      { id: 'november', key: 'november', label: 'November', monthNum: '11', season: 'fall', visualKind: 'month' },
      { id: 'december', key: 'december', label: 'December', monthNum: '12', season: 'winter', visualKind: 'month' },
    ],
  },
  seasons: {
    id: 'seasons',
    title: 'Seasons',
    subtitle: 'Spring, Summer, Fall & Winter',
    cefrHint: 'A1',
    spriteKey: 'seasons',
    hideLabelInQuiz: true,
    previewKey: 'spring',
    previewKind: 'season',
    cards: [
      { id: 'spring', key: 'spring', label: 'Spring', visualKind: 'season' },
      { id: 'summer', key: 'summer', label: 'Summer', visualKind: 'season' },
      { id: 'fall', key: 'fall', label: 'Fall', visualKind: 'season' },
      { id: 'winter', key: 'winter', label: 'Winter', visualKind: 'season' },
    ],
  },
};

export const VOCAB_PRESET_LIST = Object.values(VOCAB_PRESET_TEMPLATES);

// Resolves a preset template or custom element payload into normalized cards + sprite metadata
export const resolveVocabDeck = (data = {}) => {
  if (data.sourceType === 'custom' && Array.isArray(data.customCards)) {
    return {
      title: data.title || 'Custom Vocabulary',
      subtitle: `${data.customCards.length} visual cards`,
      hideLabelInQuiz: data.hideLabelInQuiz !== false,
      sprite: null,
      cards: data.customCards.map((c, idx) => ({
        id: c.id || `custom_${idx}`,
        key: c.id || `custom_${idx}`,
        label: c.label || '',
        imageUrl: c.imageUrl || '',
        audioUrl: c.audioUrl || '',
        visualKind: 'custom',
      })),
    };
  }

  const tpl = VOCAB_PRESET_TEMPLATES[data.presetId] || VOCAB_PRESET_TEMPLATES.alphabet;
  const sprite = VOCAB_AUDIO_SPRITES[tpl.spriteKey] || null;
  return {
    title: data.title || tpl.title,
    subtitle: tpl.subtitle,
    hideLabelInQuiz: tpl.hideLabelInQuiz,
    sprite,
    cards: tpl.cards,
  };
};

// ==========================================
// 4. CLEAN OUTLOUD DUOTONE VECTOR RENDERER
//    (Uniform 2.4px #1e2246 strokes, flat matte fills, dot eyes)
// ==========================================
const INK = '#1e2246';
const GOLD = '#ffc749';
const PERI = '#626a9f';
const PERI_LIGHT = '#e8eaf7';
const MINT = '#16a37f';
const CORAL = '#ee665b';

const renderClockSvg = (hour = 3, min = 0) => {
  const minAngle = min * 6;
  const hourAngle = ((hour % 12) + min / 60) * 30;
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
      <circle cx="50" cy="50" r="38" fill="#ffffff" stroke={INK} strokeWidth="2.8" />
      <circle cx="50" cy="50" r="32" fill="#fffaf0" stroke={PERI_LIGHT} strokeWidth="2" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
        const isQuarter = deg % 90 === 0;
        return (
          <line
            key={deg}
            x1="50"
            y1={isQuarter ? '18' : '21'}
            x2="50"
            y2="25"
            stroke={isQuarter ? INK : PERI}
            strokeWidth={isQuarter ? '2.6' : '1.6'}
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        );
      })}
      {/* Minute Hand */}
      <line
        x1="50" y1="50" x2="50" y2="24"
        stroke={PERI} strokeWidth="3.2" strokeLinecap="round"
        transform={`rotate(${minAngle} 50 50)`}
      />
      {/* Hour Hand */}
      <line
        x1="50" y1="50" x2="50" y2="31"
        stroke={INK} strokeWidth="4.2" strokeLinecap="round"
        transform={`rotate(${hourAngle} 50 50)`}
      />
      <circle cx="50" cy="50" r="4.2" fill={GOLD} stroke={INK} strokeWidth="2.2" />
    </svg>
  );
};

const renderShapeSvg = (key) => {
  const shapes = {
    circle: <circle cx="50" cy="50" r="30" fill={GOLD} stroke={INK} strokeWidth="2.8" />,
    square: <rect x="22" y="22" width="56" height="56" rx="4" fill={PERI} stroke={INK} strokeWidth="2.8" />,
    triangle: <polygon points="50,18 82,78 18,78" fill={MINT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />,
    rectangle: <rect x="14" y="28" width="72" height="44" rx="4" fill={GOLD} stroke={INK} strokeWidth="2.8" />,
    oval: <ellipse cx="50" cy="50" rx="36" ry="23" fill={PERI} stroke={INK} strokeWidth="2.8" />,
    star: (
      <polygon
        points="50,14 60,37 85,39 66,56 72,81 50,68 28,81 34,56 15,39 40,37"
        fill={GOLD} stroke={INK} strokeWidth="2.8" strokeLinejoin="round"
      />
    ),
    diamond: <polygon points="50,14 82,50 50,86 18,50" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />,
    heart: (
      <path
        d="M50 81 C50 81 17 61 17 37 C17 24 27 17 37 17 C43 17 48 21 50 26 C52 21 57 17 63 17 C73 17 83 24 83 37 C83 61 50 81 50 81 Z"
        fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round"
      />
    ),
    pentagon: <polygon points="50,15 83,39 70,79 30,79 17,39" fill={MINT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />,
    hexagon: <polygon points="50,15 80,32 80,68 50,85 20,68 20,32" fill={PERI} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />,
    crescent: (
      <path
        d="M64 19 C44 19 29 33 29 51 C29 69 44 83 64 83 C70 83 75 81 79 78 C66 78 55 66 55 51 C55 36 66 24 79 24 C75 21 70 19 64 19 Z"
        fill={GOLD} stroke={INK} strokeWidth="2.8" strokeLinejoin="round"
      />
    ),
    semicircle: (
      <path d="M16 66 A34 34 0 0 1 84 66 Z" fill={MINT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    ),
  };
  return <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">{shapes[key] || shapes.circle}</svg>;
};

const renderWeatherSvg = (key) => {
  const cloudPath = 'M28 66 H72 C80 66 85 60 85 53 C85 46 79 41 72 41 C70 30 61 23 50 23 C38 23 29 31 28 42 C21 43 16 48 16 55 C16 61 21 66 28 66 Z';
  const items = {
    sunny: (
      <g>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
          <line key={d} x1="50" y1="12" x2="50" y2="21" stroke={INK} strokeWidth="3" strokeLinecap="round" transform={`rotate(${d} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="20" fill={GOLD} stroke={INK} strokeWidth="2.8" />
      </g>
    ),
    cloudy: <path d={cloudPath} fill="#ffffff" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />,
    partly_cloudy: (
      <g>
        <circle cx="66" cy="34" r="14" fill={GOLD} stroke={INK} strokeWidth="2.5" />
        <path d="M24 72 H66 C73 72 78 67 78 61 C78 55 73 50 66 50 C64 41 56 35 46 35 C36 35 28 42 27 51 C20 52 16 57 16 62 C16 68 20 72 24 72 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      </g>
    ),
    rainy: (
      <g>
        <path d="M26 54 H72 C79 54 83 49 83 43 C83 37 78 32 71 32 C69 23 61 17 51 17 C40 17 32 24 31 33 C24 34 19 39 19 45 C19 50 22 54 26 54 Z" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        {[33, 50, 67].map((x) => (
          <path key={x} d={`M${x} 64 C${x - 4} 72 ${x - 4} 78 ${x} 80 C${x + 4} 78 ${x + 4} 72 ${x} 64 Z`} fill={PERI} stroke={INK} strokeWidth="2" />
        ))}
      </g>
    ),
    stormy: (
      <g>
        <path d="M26 52 H72 C79 52 83 47 83 41 C83 35 78 30 71 30 C69 21 61 15 51 15 C40 15 32 22 31 31 C24 32 19 37 19 43 C19 48 22 52 26 52 Z" fill={PERI} stroke={INK} strokeWidth="2.6" />
        <polygon points="52,48 39,69 50,69 46,87 63,63 52,63" fill={GOLD} stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
      </g>
    ),
    snowy: (
      <g>
        <path d="M26 52 H72 C79 52 83 47 83 41 C83 35 78 30 71 30 C69 21 61 15 51 15 C40 15 32 22 31 31 C24 32 19 37 19 43 C19 48 22 52 26 52 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
        {[[34, 68], [50, 76], [66, 68]].map(([cx, cy], idx) => (
          <g key={idx}>
            <line x1={cx - 5} y1={cy} x2={cx + 5} y2={cy} stroke={PERI} strokeWidth="2.4" strokeLinecap="round" />
            <line x1={cx} y1={cy - 5} x2={cx} y2={cy + 5} stroke={PERI} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
      </g>
    ),
    windy: (
      <g strokeLinecap="round">
        <path d="M16 38 H62 C70 38 74 33 74 28 C74 22 69 19 64 21" stroke={INK} strokeWidth="3.2" />
        <path d="M12 52 H76 C83 52 87 57 87 62 C87 67 82 71 77 69" stroke={PERI} strokeWidth="3.2" />
        <path d="M22 66 H56 C61 66 64 70 64 74 C64 78 60 80 57 79" stroke={GOLD} strokeWidth="3.2" />
      </g>
    ),
    foggy: (
      <g strokeLinecap="round">
        <path d="M26 48 H74 C80 48 84 44 84 38 C84 32 79 28 73 28 C71 20 63 15 54 15 C44 15 36 21 35 29 C28 30 23 35 23 41 C23 45 24 48 26 48 Z" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.5" />
        <line x1="18" y1="60" x2="82" y2="60" stroke={PERI} strokeWidth="3.4" />
        <line x1="26" y1="70" x2="74" y2="70" stroke={INK} strokeWidth="3.4" />
        <line x1="18" y1="80" x2="68" y2="80" stroke={PERI} strokeWidth="3.4" />
      </g>
    ),
    rainbow: (
      <g strokeLinecap="round">
        <path d="M16 72 A34 34 0 0 1 84 72" stroke={CORAL} strokeWidth="6" />
        <path d="M24 72 A26 26 0 0 1 76 72" stroke={GOLD} strokeWidth="6" />
        <path d="M32 72 A18 18 0 0 1 68 72" stroke={MINT} strokeWidth="6" />
        <path d="M40 72 A10 10 0 0 1 60 72" stroke={PERI} strokeWidth="5" />
        <circle cx="18" cy="74" r="7" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
        <circle cx="82" cy="74" r="7" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
      </g>
    ),
    hot: (
      <g>
        <rect x="42" y="16" width="16" height="48" rx="8" fill="#ffffff" stroke={INK} strokeWidth="2.8" />
        <circle cx="50" cy="70" r="14" fill={CORAL} stroke={INK} strokeWidth="2.8" />
        <rect x="46" y="28" width="8" height="36" rx="4" fill={CORAL} />
        <line x1="66" y1="26" x2="74" y2="26" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
        <line x1="66" y1="36" x2="77" y2="36" stroke={CORAL} strokeWidth="3" strokeLinecap="round" />
        <line x1="66" y1="46" x2="73" y2="46" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      </g>
    ),
    cold: (
      <g stroke={INK} strokeWidth="2.8" strokeLinecap="round">
        {[0, 60, 120].map((d) => (
          <g key={d} transform={`rotate(${d} 50 50)`}>
            <line x1="50" y1="16" x2="50" y2="84" stroke={PERI} strokeWidth="3.2" />
            <polyline points="42,24 50,31 58,24" fill="none" stroke={INK} strokeWidth="2.4" />
            <polyline points="42,76 50,69 58,76" fill="none" stroke={INK} strokeWidth="2.4" />
          </g>
        ))}
        <circle cx="50" cy="50" r="7" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.4" />
      </g>
    ),
    hail: (
      <g>
        <path d="M26 52 H72 C79 52 83 47 83 41 C83 35 78 30 71 30 C69 21 61 15 51 15 C40 15 32 22 31 31 C24 32 19 37 19 43 C19 48 22 52 26 52 Z" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        <circle cx="34" cy="67" r="5" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
        <circle cx="52" cy="77" r="5.5" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
        <circle cx="67" cy="66" r="4.8" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
        <circle cx="42" cy="83" r="4" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.2" />
      </g>
    ),
  };
  return <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">{items[key] || items.sunny}</svg>;
};

const renderPrepositionSvg = (key) => {
  // Consistent visual grammar: Gold sphere + Periwinkle box
  const box = (x = 30, y = 42, w = 40, h = 36) => (
    <rect x={x} y={y} width={w} height={h} rx="7" fill={PERI} stroke={INK} strokeWidth="2.6" />
  );
  const ball = (cx, cy, r = 11) => (
    <circle cx={cx} cy={cy} r={r} fill={GOLD} stroke={INK} strokeWidth="2.6" />
  );

  const scenes = {
    in: (
      <g>
        <path d="M26 44 V78 C26 81 28 83 31 83 H69 C72 83 74 81 74 78 V44" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        {ball(50, 52, 12)}
        <path d="M26 56 H74 V78 C74 81 72 83 69 83 H31 C28 83 26 81 26 78 Z" fill={PERI} stroke={INK} strokeWidth="2.6" />
      </g>
    ),
    on: <g>{box(28, 50, 44, 34)}{ball(50, 38, 12)}</g>,
    under: <g>{box(26, 20, 48, 30)}{ball(50, 72, 12)}</g>,
    next_to: <g>{box(16, 44, 38, 36)}{ball(72, 68, 12)}</g>,
    behind: <g>{ball(62, 39, 13)}{box(26, 42, 42, 38)}</g>,
    in_front_of: <g>{box(32, 30, 42, 38)}{ball(38, 70, 13)}</g>,
    between: <g>{box(10, 42, 24, 36)}{ball(50, 66, 11)}{box(66, 42, 24, 36)}</g>,
    above: (
      <g>
        {ball(50, 22, 11)}
        <line x1="50" y1="37" x2="50" y2="48" stroke={INK} strokeWidth="2.2" strokeDasharray="3 3" />
        {box(28, 54, 44, 32)}
      </g>
    ),
    inside: (
      <g>
        <rect x="20" y="22" width="60" height="58" rx="10" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" strokeDasharray="5 4" />
        {ball(50, 51, 13)}
      </g>
    ),
    outside: (
      <g>
        <rect x="14" y="28" width="46" height="46" rx="10" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        {ball(78, 58, 12)}
      </g>
    ),
    near: (
      <g>
        {box(18, 44, 34, 34)}
        <line x1="56" y1="62" x2="65" y2="62" stroke={MINT} strokeWidth="2.6" />
        {ball(77, 62, 11)}
      </g>
    ),
    far: (
      <g>
        {box(10, 48, 26, 28)}
        <line x1="40" y1="62" x2="72" y2="62" stroke={CORAL} strokeWidth="2.4" strokeDasharray="4 4" />
        {ball(84, 62, 8)}
      </g>
    ),
  };

  return <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">{scenes[key] || scenes.on}</svg>;
};

const renderDirectionSvg = (key) => {
  const scenes = {
    up: (
      <g>
        <circle cx="50" cy="50" r="36" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        <path d="M50 72 V28 M34 44 L50 28 L66 44" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    down: (
      <g>
        <circle cx="50" cy="50" r="36" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        <path d="M50 28 V72 M34 56 L50 72 L66 56" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    left: (
      <g>
        <circle cx="50" cy="50" r="36" fill={GOLD} stroke={INK} strokeWidth="2.6" />
        <path d="M72 50 H28 M44 34 L28 50 L44 66" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    right: (
      <g>
        <circle cx="50" cy="50" r="36" fill={GOLD} stroke={INK} strokeWidth="2.6" />
        <path d="M28 50 H72 M56 34 L72 50 L56 66" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    go_straight: (
      <g>
        <rect x="20" y="14" width="60" height="72" rx="14" fill={MINT} stroke={INK} strokeWidth="2.6" />
        <path d="M50 74 V28 M36 42 L50 28 L64 42" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    turn_left: (
      <g>
        <rect x="16" y="16" width="68" height="68" rx="14" fill={PERI} stroke={INK} strokeWidth="2.6" />
        <path d="M62 72 V44 C62 38 57 36 52 36 H30 M42 25 L30 36 L42 47" stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    turn_right: (
      <g>
        <rect x="16" y="16" width="68" height="68" rx="14" fill={PERI} stroke={INK} strokeWidth="2.6" />
        <path d="M38 72 V44 C38 38 43 36 48 36 H70 M58 25 L70 36 L58 47" stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    u_turn: (
      <g>
        <rect x="16" y="16" width="68" height="68" rx="14" fill={GOLD} stroke={INK} strokeWidth="2.6" />
        <path d="M64 72 V42 C64 31 57 26 49 26 C41 26 35 31 35 42 V64 M25 54 L35 64 L45 54" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    turn_around: (
      <g>
        <circle cx="50" cy="50" r="36" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        <path d="M68 44 A20 20 0 1 0 65 63" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />
        <polyline points="57,36 70,45 73,30" stroke={INK} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    cross_the_street: (
      <g>
        <rect x="16" y="20" width="68" height="60" rx="12" fill={PERI} stroke={INK} strokeWidth="2.6" />
        {[28, 42, 56, 70].map((y) => (
          <rect key={y} x="26" y={y} width="48" height="7" rx="3" fill="#ffffff" />
        ))}
        <path d="M22 50 H78 M67 40 L78 50 L67 60" stroke={GOLD} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    stop: (
      <g>
        <polygon points="34,14 66,14 86,34 86,66 66,86 34,86 14,66 14,34" fill={CORAL} stroke={INK} strokeWidth="2.8" />
        <rect x="30" y="45" width="40" height="10" rx="5" fill="#ffffff" />
      </g>
    ),
    go: (
      <g>
        <circle cx="50" cy="50" r="36" fill={MINT} stroke={INK} strokeWidth="2.8" />
        <polygon points="41,32 71,50 41,68" fill="#ffffff" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      </g>
    ),
  };
  return <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">{scenes[key] || scenes.up}</svg>;
};

const renderEmotionSvg = (key) => {
  // Minimalist flat OutLoud faces — clean dot eyes (no sclera/pupils)
  const bgMap = {
    happy: GOLD, excited: GOLD, proud: GOLD,
    sad: PERI_LIGHT, sleepy: PERI_LIGHT, bored: PERI_LIGHT, confused: PERI_LIGHT,
    angry: CORAL, scared: '#fdebc0', surprised: '#fdebc0',
    calm: '#d5f5ea', sick: '#d5f5ea',
  };
  const faceFill = bgMap[key] || GOLD;

  const features = {
    happy: (
      <g>
        <circle cx="38" cy="44" r="3.4" fill={INK} />
        <circle cx="62" cy="44" r="3.4" fill={INK} />
        <path d="M35 58 Q50 72 65 58" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      </g>
    ),
    sad: (
      <g>
        <circle cx="38" cy="44" r="3.4" fill={INK} />
        <circle cx="62" cy="44" r="3.4" fill={INK} />
        <path d="M36 66 Q50 54 64 66" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M67 52 C64 58 64 62 67 64 C70 62 70 58 67 52 Z" fill={PERI} />
      </g>
    ),
    angry: (
      <g>
        <line x1="31" y1="36" x2="44" y2="42" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <line x1="69" y1="36" x2="56" y2="42" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="38" cy="47" r="3.2" fill={INK} />
        <circle cx="62" cy="47" r="3.2" fill={INK} />
        <path d="M37 66 Q50 56 63 66" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      </g>
    ),
    surprised: (
      <g>
        <circle cx="38" cy="42" r="3.6" fill={INK} />
        <circle cx="62" cy="42" r="3.6" fill={INK} />
        <ellipse cx="50" cy="63" rx="7" ry="10" fill={INK} />
      </g>
    ),
    scared: (
      <g>
        <path d="M32 37 Q38 33 43 37" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M57 37 Q62 33 68 37" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="38" cy="45" r="3.4" fill={INK} />
        <circle cx="62" cy="45" r="3.4" fill={INK} />
        <path d="M35 64 Q40 59 45 64 T55 64 T65 64" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
    ),
    sleepy: (
      <g>
        <path d="M32 46 Q38 51 44 46" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M56 46 Q62 51 68 46" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="50" cy="63" rx="6" ry="4.5" fill={INK} />
        <text x="71" y="28" fill={PERI} fontSize="13" fontWeight="800">z</text>
        <text x="79" y="20" fill={INK} fontSize="11" fontWeight="800">Z</text>
      </g>
    ),
    confused: (
      <g>
        <line x1="32" y1="36" x2="43" y2="39" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M56 36 Q62 32 68 37" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="38" cy="45" r="3.3" fill={INK} />
        <circle cx="62" cy="45" r="3.3" fill={INK} />
        <path d="M38 64 Q46 59 54 64 Q60 67 65 62" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <text x="75" y="29" fill={PERI} fontSize="16" fontWeight="800">?</text>
      </g>
    ),
    excited: (
      <g>
        <path d="M33 46 L38 40 L43 46" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M57 46 L62 40 L67 46" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M34 56 H66 C65 69 58 74 50 74 C42 74 35 69 34 56 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
        <path d="M18 24 L20 29 L25 31 L20 33 L18 38 L16 33 L11 31 L16 29 Z" fill={MINT} />
        <path d="M82 20 L84 24 L88 26 L84 28 L82 32 L80 28 L76 26 L80 24 Z" fill={PERI} />
      </g>
    ),
    calm: (
      <g>
        <path d="M32 45 Q38 41 44 45" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M56 45 Q62 41 68 45" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M40 60 Q50 66 60 60" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      </g>
    ),
    sick: (
      <g>
        <line x1="34" y1="41" x2="42" y2="48" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <line x1="42" y1="41" x2="34" y2="48" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <line x1="58" y1="41" x2="66" y2="48" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <line x1="66" y1="41" x2="58" y2="48" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M37 64 Q50 58 63 64" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <line x1="56" y1="62" x2="77" y2="54" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
        <line x1="56" y1="62" x2="77" y2="54" stroke={CORAL} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    ),
    bored: (
      <g>
        <line x1="32" y1="43" x2="44" y2="43" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <line x1="56" y1="43" x2="68" y2="43" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx="38" cy="46" r="2.6" fill={INK} />
        <circle cx="62" cy="46" r="2.6" fill={INK} />
        <line x1="38" y1="63" x2="62" y2="63" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
    ),
    proud: (
      <g>
        <path d="M32 44 Q38 39 44 44" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M56 44 Q62 39 68 44" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M36 58 Q50 70 64 56" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="29" cy="54" r="4" fill={CORAL} opacity="0.4" />
        <circle cx="71" cy="54" r="4" fill={CORAL} opacity="0.4" />
      </g>
    ),
  };

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
      <circle cx="50" cy="50" r="35" fill={faceFill} stroke={INK} strokeWidth="2.8" />
      {features[key] || features.happy}
    </svg>
  );
};

const renderSignSvg = (key) => {
  const scenes = {
    stop: (
      <g>
        <polygon points="34,14 66,14 86,34 86,66 66,86 34,86 14,66 14,34" fill={CORAL} stroke={INK} strokeWidth="2.8" />
        <text x="50" y="57" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="900" fontFamily="Montserrat, sans-serif">STOP</text>
      </g>
    ),
    exit: (
      <g>
        <rect x="14" y="22" width="72" height="56" rx="12" fill={MINT} stroke={INK} strokeWidth="2.8" />
        <rect x="24" y="32" width="22" height="36" rx="3" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <path d="M52 50 H76 M66 40 L76 50 L66 60" stroke="#ffffff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    entrance: (
      <g>
        <rect x="14" y="22" width="72" height="56" rx="12" fill={PERI} stroke={INK} strokeWidth="2.8" />
        <rect x="54" y="32" width="22" height="36" rx="3" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <path d="M24 50 H48 M38 40 L48 50 L38 60" stroke={GOLD} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    restrooms: (
      <g>
        <rect x="14" y="16" width="72" height="68" rx="14" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        <circle cx="34" cy="34" r="6" fill={INK} />
        <rect x="28" y="43" width="12" height="24" rx="4" fill={PERI} stroke={INK} strokeWidth="2" />
        <line x1="50" y1="26" x2="50" y2="74" stroke={INK} strokeWidth="2.2" />
        <circle cx="66" cy="34" r="6" fill={INK} />
        <polygon points="66,43 76,67 56,67" fill={GOLD} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      </g>
    ),
    wi_fi: (
      <g strokeLinecap="round">
        <path d="M20 42 C36 27 64 27 80 42" stroke={PERI} strokeWidth="5.5" />
        <path d="M30 55 C41 45 59 45 70 55" stroke={INK} strokeWidth="5.5" />
        <path d="M40 67 C45 62 55 62 60 67" stroke={MINT} strokeWidth="5.5" />
        <circle cx="50" cy="78" r="5" fill={GOLD} stroke={INK} strokeWidth="2.4" />
      </g>
    ),
    parking: (
      <g>
        <rect x="16" y="16" width="68" height="68" rx="16" fill={PERI} stroke={INK} strokeWidth="2.8" />
        <text x="50" y="69" textAnchor="middle" fill="#ffffff" fontSize="52" fontWeight="900" fontFamily="Montserrat, sans-serif">P</text>
      </g>
    ),
    first_aid: (
      <g>
        <rect x="16" y="16" width="68" height="68" rx="16" fill="#ffffff" stroke={INK} strokeWidth="2.8" />
        <path d="M42 28 H58 V42 H72 V58 H58 V72 H42 V58 H28 V42 H42 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      </g>
    ),
    information: (
      <g>
        <circle cx="50" cy="50" r="36" fill={GOLD} stroke={INK} strokeWidth="2.8" />
        <circle cx="50" cy="31" r="5" fill={INK} />
        <rect x="45" y="42" width="10" height="28" rx="5" fill={INK} />
      </g>
    ),
    no_smoking: (
      <g>
        <circle cx="50" cy="50" r="35" fill="#ffffff" stroke={CORAL} strokeWidth="6" />
        <rect x="26" y="48" width="38" height="9" rx="2" fill={INK} />
        <rect x="64" y="48" width="10" height="9" rx="2" fill={GOLD} stroke={INK} strokeWidth="1.5" />
        <line x1="25" y1="25" x2="75" y2="75" stroke={CORAL} strokeWidth="6" strokeLinecap="round" />
      </g>
    ),
    no_photos: (
      <g>
        <circle cx="50" cy="50" r="35" fill="#ffffff" stroke={CORAL} strokeWidth="6" />
        <rect x="30" y="38" width="40" height="26" rx="5" fill={PERI} stroke={INK} strokeWidth="2.2" />
        <circle cx="50" cy="51" r="7" fill="#ffffff" stroke={INK} strokeWidth="2" />
        <line x1="25" y1="25" x2="75" y2="75" stroke={CORAL} strokeWidth="6" strokeLinecap="round" />
      </g>
    ),
    elevator: (
      <g>
        <rect x="20" y="16" width="60" height="68" rx="12" fill={PERI_LIGHT} stroke={INK} strokeWidth="2.6" />
        <polygon points="36,30 43,40 29,40" fill={INK} />
        <polygon points="64,40 71,30 57,30" fill={INK} />
        <circle cx="42" cy="53" r="4.5" fill={INK} />
        <rect x="37" y="60" width="10" height="15" rx="3" fill={GOLD} stroke={INK} strokeWidth="2" />
        <circle cx="58" cy="53" r="4.5" fill={INK} />
        <rect x="53" y="60" width="10" height="15" rx="3" fill={PERI} stroke={INK} strokeWidth="2" />
      </g>
    ),
    recycling: (
      <g>
        <circle cx="50" cy="50" r="36" fill="#e7faf3" stroke={INK} strokeWidth="2.6" />
        <path d="M50 24 L66 48 H56 M72 64 L54 74 L58 65 M28 64 L36 42 L44 48" stroke={MINT} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="50,21 57,30 43,30" fill={MINT} />
        <polygon points="75,66 64,68 69,58" fill={MINT} />
        <polygon points="25,66 31,56 36,66" fill={MINT} />
      </g>
    ),
  };
  return <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">{scenes[key] || scenes.stop}</svg>;
};

const renderSeasonSvg = (key) => {
  const scenes = {
    spring: (
      <g>
        {[0, 72, 144, 216, 288].map((d) => (
          <ellipse key={d} cx="50" cy="28" rx="11" ry="16" fill="#f472b6" stroke={INK} strokeWidth="2.4" transform={`rotate(${d} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="11" fill={GOLD} stroke={INK} strokeWidth="2.6" />
      </g>
    ),
    summer: renderWeatherSvg('sunny'),
    fall: (
      <g>
        <path
          d="M50 14 L58 34 L78 28 L68 48 L84 58 L62 64 L64 76 L50 68 L36 76 L38 64 L16 58 L32 48 L22 28 L42 34 Z"
          fill="#f97316" stroke={INK} strokeWidth="2.6" strokeLinejoin="round"
        />
        <line x1="50" y1="66" x2="50" y2="87" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      </g>
    ),
    winter: renderWeatherSvg('cold'),
  };
  return key === 'summer' || key === 'winter' ? scenes[key] : (
    <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">{scenes[key] || scenes.spring}</svg>
  );
};

export const VocabPresetVisual = ({ card, compact = false }) => {
  if (!card) return null;

  // Custom R2 image
  if (card.visualKind === 'custom') {
    if (card.imageUrl) {
      return (
        <img
          src={card.imageUrl}
          alt={card.label || 'Vocabulary'}
          loading="lazy"
          decoding="async"
          draggable="false"
          className="w-full h-full object-contain rounded-xl select-none pointer-events-none"
        />
      );
    }
    return (
      <div className="w-full h-full flex items-center justify-center text-center px-2">
        <span className="text-lg sm:text-xl font-extrabold text-[#1e2246] leading-tight">
          {card.label}
        </span>
      </div>
    );
  }

  // Alphabet
  if (card.visualKind === 'alphabet') {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full">
        <span
          className={`${compact ? 'text-2xl' : 'text-4xl sm:text-5xl'} font-extrabold tracking-tight leading-none`}
          style={{ color: card.isVowel ? '#454d82' : INK }}
        >
          {card.display}
        </span>
        {!compact && (
          <span
            className={`mt-2 text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${
              card.isVowel
                ? 'bg-[#ffc749] text-[#1e2246] border-[#1e2246]'
                : 'bg-[#e8eaf7] text-[#454d82] border-[#626a9f]/30'
            }`}
          >
            {card.isVowel ? 'Vowel' : 'Consonant'}
          </span>
        )}
      </div>
    );
  }

  // Numbers (0–1,000)
  if (card.visualKind === 'number') {
    const n = card.numValue;
    const isHundred = n >= 100;
    const isTen = n >= 20 && n < 100 && n % 10 === 0;
    return (
      <div className="flex flex-col items-center justify-center w-full h-full">
        <span
          className={`${
            compact ? 'text-xl' : n >= 1000 ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl'
          } font-extrabold tracking-tight leading-none ${
            isHundred ? 'text-[#454d82]' : isTen ? 'text-[#128063]' : 'text-[#1e2246]'
          }`}
        >
          {card.display}
        </span>
        {/* Visual dot counters for 1–10 so beginners grasp quantity without translation */}
        {!compact && n >= 1 && n <= 10 && (
          <div className="flex flex-wrap justify-center gap-1 max-w-[74px] mt-2.5">
            {Array.from({ length: n }).map((_, idx) => (
              <span
                key={idx}
                className="w-2.5 h-2.5 rounded-full bg-[#ffc749] border border-[#1e2246]"
              />
            ))}
          </div>
        )}
        {!compact && n === 0 && (
          <span className="mt-2 w-6 h-1.5 rounded-full bg-[#dfe2f2] border border-[#1e2246]/30" />
        )}
      </div>
    );
  }

  // Colors
  if (card.visualKind === 'color') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
        <path
          d="M50 14 C50 14 23 45 23 63 C23 78 35 88 50 88 C65 88 77 78 77 63 C77 45 50 14 50 14 Z"
          fill={card.hex}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M36 60 C36 69 41 75 47 77"
          stroke={card.id === 'white' ? '#dfe2f2' : 'rgba(255,255,255,0.55)'}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (card.visualKind === 'shape') return renderShapeSvg(card.key);
  if (card.visualKind === 'weather') return renderWeatherSvg(card.key);
  if (card.visualKind === 'clock') return renderClockSvg(card.hour, card.min);
  if (card.visualKind === 'preposition') return renderPrepositionSvg(card.key);
  if (card.visualKind === 'direction') return renderDirectionSvg(card.key);
  if (card.visualKind === 'emotion') return renderEmotionSvg(card.key);
  if (card.visualKind === 'sign') return renderSignSvg(card.key);
  if (card.visualKind === 'season') return renderSeasonSvg(card.key);

  // Ordinals (1st–12th)
  if (card.visualKind === 'ordinal') {
    const medalFill = card.rank === 1 ? GOLD : card.rank === 2 ? PERI_LIGHT : card.rank === 3 ? '#f7b277' : '#ffffff';
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
        <path d="M37 64 L31 88 L46 80 L50 88 L54 80 L69 88 L63 64" fill={PERI} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="50" cy="44" r="28" fill={medalFill} stroke={INK} strokeWidth="2.8" />
        <text x="50" y="52" textAnchor="middle" fill={INK} fontSize="22" fontWeight="900" fontFamily="Montserrat, sans-serif">
          {card.display}
        </text>
      </svg>
    );
  }

  // Days of the week
  if (card.visualKind === 'day') {
    return (
      <div className="w-full flex flex-col items-center justify-center gap-2 px-1">
        <div className="flex items-center gap-1">
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
            <span
              key={idx}
              className={`h-2.5 rounded-full border border-[#1e2246] transition-all ${
                idx === card.dayIdx
                  ? 'w-5 bg-[#ffc749]'
                  : idx >= 5
                  ? 'w-2 bg-[#d5daf2]'
                  : 'w-2 bg-white'
              }`}
            />
          ))}
        </div>
        <span className={`${compact ? 'text-sm' : 'text-lg sm:text-xl'} font-extrabold text-[#1e2246] leading-tight`}>
          {card.label}
        </span>
        {!compact && (
          <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#626a9f]">
            Day {card.dayIdx + 1} / 7
          </span>
        )}
      </div>
    );
  }

  // Months of the year
  if (card.visualKind === 'month') {
    const headerColors = { winter: '#626a9f', spring: '#16a37f', summer: '#ffc749', fall: '#ee665b' };
    const textOnHeader = card.season === 'summer' ? INK : '#ffffff';
    return (
      <div className="w-full flex flex-col items-center justify-center">
        <div className="w-20 sm:w-24 rounded-2xl border-2 border-[#1e2246] bg-white overflow-hidden shadow-sm">
          <div
            className="py-1 text-center text-[9px] font-extrabold uppercase tracking-widest border-b-2 border-[#1e2246]"
            style={{ backgroundColor: headerColors[card.season] || PERI, color: textOnHeader }}
          >
            Month {card.monthNum}
          </div>
          <div className="py-2.5 px-1 text-center text-xs sm:text-sm font-extrabold text-[#1e2246] truncate">
            {card.label}
          </div>
        </div>
      </div>
    );
  }

  return null;
};