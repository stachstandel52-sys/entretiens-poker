// Mains disponibles pour les entretiens.
// Pour ajouter une main : copier un objet, changer l'id, les joueurs, les actions et la question.
// Montants en BB. "to" = montant total mis par le joueur sur la street.
// "question" : l'index dans "actions" où le replay s'arrête pour poser la question à Hero.
window.HANDS = [
  {
    id: 'tf-ajo-co-vs-mp',
    title: 'AJo au CO à 13 BB face à l’open de MP',
    context: 'Table finale · 8 joueurs restants · 13 payés',
    payouts: [13125, 9200, 6075, 4775, 3850, 3000, 2375, 1850],
    currency: '¥',
    payoutsNote: 'Places 9 à 13 déjà payées',
    blinds: { sb: 0.5, bb: 1, ante: 0.125 },
    // Ordre d'affichage autour de la table : Hero en bas, puis dans le sens des aiguilles d'une montre.
    players: [
      { n: 'Hero', p: 'CO', s: 12.925, c: ['Ah', 'Jc'], hero: true },
      { n: 'callsberg', p: 'BTN', s: 6.025 },
      { n: 'ChegadeGG', p: 'SB', s: 13.425 },
      { n: 'TyChiti', p: 'BB', s: 22.325 },
      { n: 'Gulchinski', p: 'UTG', s: 28.625 },
      { n: '尼古拉斯杰克逊', p: 'UTG1', s: 24.425 },
      { n: 'Miranda1410', p: 'MP', s: 18.225 },
      { n: 'LosseMachine', p: 'HJ', s: 37.925 }
    ],
    actions: [
      { k: 'start', st: 'Préflop' },
      { i: 4, k: 'f' }, { i: 5, k: 'f' }, { i: 6, k: 'r', to: 2 }, { i: 7, k: 'f' },
      { i: 0, k: 'r', to: 3.5 },
      { i: 1, k: 'f' }, { i: 2, k: 'f' }, { i: 3, k: 'f' }, { i: 6, k: 'c', to: 3.5 },
      { k: 'street', st: 'Flop', cards: ['Tc', '6c', '2s'] },
      { i: 6, k: 'x' }, { i: 0, k: 'b', to: 1.5 }, { i: 6, k: 'c', to: 1.5 },
      { k: 'street', st: 'Turn', cards: ['5c'] },
      { i: 6, k: 'x' }, { i: 0, k: 'ai', to: 7.8 }, { i: 6, k: 'f' }
    ],
    question: {
      at: 5,
      prompt: 'MP open à 2 BB, HJ se couche. C’est à toi avec AJo.',
      rangePrompt: 'Dessine ta range au CO face à l’open 2 BB de MP (13 BB effectifs).',
      options: [
        { id: 'fold', label: 'Fold', color: '#6b7a99' },
        { id: 'call', label: 'Call', color: '#2f9e57' },
        // solParts : dans l'espace coach, une case par size HRC, additionnées.
        { id: '3b', label: '3-bet (3,5-4,5 BB)', color: '#e9a23b', solParts: ['3-bet 3,5 BB', '3-bet 4,5 BB'] },
        { id: 'ai', label: 'All-in', color: '#b3203a' }
      ]
    }
  }
];
