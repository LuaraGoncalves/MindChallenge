export type Shape = { id: string; name: string; color: string; path: string };

/** Formas do jogo Encaixar formas, desenhadas num quadro de 100×100. */
export const SHAPES: Shape[] = [
  { id: 'circle', name: 'círculo', color: '#d9534a', path: 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84z' },
  { id: 'square', name: 'quadrado', color: '#3c8fd0', path: 'M12 12h76v76H12z' },
  { id: 'triangle', name: 'triângulo', color: '#e8b03c', path: 'M50 8L93 88H7z' },
  { id: 'star', name: 'estrela', color: '#f08a2c', path: 'M50 5l12.6 28.6 31.1 3.2-23.3 20.9 6.6 30.6L50 72.6 22.9 88.3l6.6-30.6L6.3 36.8l31.1-3.2z' },
  { id: 'heart', name: 'coração', color: '#d6487c', path: 'M50 88C20 66 6 50 6 32 6 18 17 8 30 8c9 0 16 5 20 12 4-7 11-12 20-12 13 0 24 10 24 24 0 18-14 34-44 56z' },
  { id: 'hexagon', name: 'hexágono', color: '#4da77a', path: 'M28 10h44l22 40-22 40H28L6 50z' },
  { id: 'diamond', name: 'losango', color: '#8a5cc7', path: 'M50 4l40 46-40 46-40-46z' },
  { id: 'moon', name: 'lua', color: '#c9b13a', path: 'M62 6a44 44 0 1 0 30 70A36 36 0 0 1 62 6z' },
];
