// Mains disponibles pour les entretiens.
// Pour ajouter une main : copier un objet, changer l'id, les joueurs, les actions et la question.
// Montants en BB. "to" = montant total mis par le joueur sur la street.
// "questions" : liste de { at, prompt, range? }. "at" = index dans "actions" de la décision de Hero ;
// le replay s'arrête juste avant, puis montre l'action réelle de Hero et continue jusqu'à la question suivante.
// "range" (facultatif) : { who: 'hero' | 'villain', title, prompt, options } pour faire dessiner une range.
// L'ancien format "question" (une seule question + range de Hero) marche toujours.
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
  },
  {
    id: 'mtt-76s-bb-vs-sb',
    title: '7♣6♣ en BB face à l’open de SB (83 BB)',
    context: 'MTT $1 500 GTD · Niveau 1 (600/1 200, ante 150) · 7 joueurs à la table',
    payouts: [],
    payoutsNote: 'Début de tournoi : loin des places payées.',
    blinds: { sb: 0.5, bb: 1, ante: 0.125 },
    // Montants de la HH en jetons divisés par la BB (1 200).
    players: [
      { n: 'Hero', p: 'BB', s: 99550 / 1200, c: ['7c', '6c'], hero: true },
      { n: 'Joueur 1', p: 'UTG', s: 102385 / 1200 },
      { n: 'Joueur 2', p: 'MP', s: 101650 / 1200 },
      { n: 'Joueur 3', p: 'HJ', s: 92470 / 1200 },
      { n: 'Joueur 4', p: 'CO', s: 100000 / 1200 },
      { n: 'Joueur 5', p: 'BTN', s: 97750 / 1200 },
      { n: 'Vilain', p: 'SB', s: 106195 / 1200 }
    ],
    actions: [
      { k: 'start', st: 'Préflop' },
      { i: 1, k: 'f' }, { i: 2, k: 'f' }, { i: 3, k: 'f' }, { i: 4, k: 'f' }, { i: 5, k: 'f' },
      { i: 6, k: 'r', to: 3.5 },
      { i: 0, k: 'r', to: 11.5 },                       // 7 : question 1
      { i: 6, k: 'r', to: 24.5 },
      { i: 0, k: 'c', to: 24.5 },                       // 9 : question 2 + range de 4-bet de Vilain
      { k: 'street', st: 'Flop', cards: ['Kd', '7h', 'Ac'] },
      { i: 6, k: 'b', to: 14963 / 1200 },
      { i: 0, k: 'c', to: 14963 / 1200 },               // 12 : question 3
      { k: 'street', st: 'Turn', cards: ['Kh'] },
      { i: 6, k: 'x' },
      { i: 0, k: 'b', to: 14044 / 1200 },               // 15 : question 4
      { i: 6, k: 'c', to: 14044 / 1200 },
      { k: 'street', st: 'River', cards: ['8d'] },
      { i: 6, k: 'x' },
      { i: 0, k: 'ai', to: 40993 / 1200 },              // 19 : question 5
      { i: 6, k: 'c', to: 40993 / 1200 }
    ],
    questions: [
      { at: 7, prompt: 'Tout le monde se couche jusqu’à Vilain, qui relance à 3,5 BB depuis la SB. Tu es en BB avec 7♣6♣, 83 BB effectifs.' },
      { at: 9, prompt: 'Tu as 3-bet à 11,5 BB. Vilain 4-bet à 24,5 BB. C’est à toi.',
        range: { who: 'villain', title: 'Range de Vilain face au 3-bet',
          prompt: 'Dessine la range de Vilain (SB, 88 BB) face à ton 3-bet à 11,5 BB : ce qu’il fold, ce qu’il call, ce qu’il 4-bet à 24,5 BB et ce qu’il jam.',
          options: [
            { id: 'fold', label: 'Fold', color: '#6b7a99' },
            { id: 'call', label: 'Call', color: '#2f9e57' },
            { id: '4b', label: '4-bet 24,5 BB', color: '#e9a23b' },
            { id: 'jam', label: 'All-in', color: '#b3203a' }
          ] } },
      { at: 12, prompt: 'Tu as payé le 4-bet. Flop K♦ 7♥ A♣, pot 49,9 BB. Vilain mise 12,5 BB (un quart du pot).' },
      { at: 15, prompt: 'Tu as payé au flop. Turn K♥, pot 74,8 BB. Vilain check.' },
      { at: 19, prompt: 'Tu as misé 11,7 BB au turn et Vilain a payé. River 8♦, pot 98,2 BB. Vilain check. Il te reste 34,2 BB.' }
    ]
  }
];
