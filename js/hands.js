// Mains disponibles pour les entretiens.
// Pour ajouter une main : copier un objet, changer l'id, les joueurs, les actions et la question.
// Montants en BB. "to" = montant total mis par le joueur sur la street.
// "questions" : liste de { at, prompt, range? }. "at" = index dans "actions" de la décision de Hero ;
// le replay s'arrête juste avant, puis montre l'action réelle de Hero et continue jusqu'à la question suivante.
// "range" (facultatif) : { who: 'hero' | 'villain', title, prompt, options } pour faire dessiner une range.
// L'ancien format "question" (une seule question + range de Hero) marche toujours.
// Range de call préflop de Vilain (CO) face au squeeze de BB après open CO + call BTN, au combo près (GTO Wizard, MTT 100 BB).
const CO_CALL_VS_SQUEEZE = '2d2c: 0.03,2h2c: 0.03,2h2d: 0.03,2s2c: 0.03,2s2d: 0.03,2s2h: 0.03,3d3c: 0.115,3h3c: 0.115,3h3d: 0.115,3s3c: 0.115,3s3d: 0.115,3s3h: 0.115,4d4c: 0.34,4h4c: 0.34,4h4d: 0.34,4s4c: 0.34,4s4d: 0.34,4s4h: 0.34,5c4c: 0.23,5d4d: 0.23,5d5c: 0.31,5h4h: 0.23,5h5c: 0.31,5h5d: 0.31,5s4s: 0.23,5s5c: 0.31,5s5d: 0.31,5s5h: 0.31,6c5c: 0.155,6d5d: 0.155,6d6c: 0.74,6h5h: 0.155,6h6c: 0.74,6h6d: 0.74,6s5s: 0.155,6s6c: 0.74,6s6d: 0.74,6s6h: 0.74,7c6c: 0.315,7d6d: 0.315,7d7c: 0.875000015,7h6h: 0.315,7h7c: 0.875000015,7h7d: 0.875000015,7s6s: 0.315,7s7c: 0.875000015,7s7d: 0.875000015,7s7h: 0.875000015,8c7c: 0.175,8d7d: 0.175,8d8c: 0.96,8h7h: 0.175,8h8c: 0.96,8h8d: 0.96,8s7s: 0.175,8s8c: 0.96,8s8d: 0.96,8s8h: 0.96,9c8c: 0.125,9d8d: 0.125,9d9c: 0.975,9h8h: 0.125,9h9c: 0.975,9h9d: 0.975,9s8s: 0.125,9s9c: 0.975,9s9d: 0.975,9s9h: 0.975,Tc9c: 0.86,Td9d: 0.86,TdTc: 0.665,Th9h: 0.86,ThTc: 0.665,ThTd: 0.665,Ts9s: 0.86,TsTc: 0.665,TsTd: 0.665,TsTh: 0.665,Jc9c: 0.35,JcTc: 0.825,Jd9d: 0.35,JdTd: 0.825,JdJc: 0.135,Jh9h: 0.35,JhTh: 0.825,JhJc: 0.135,JhJd: 0.135,Js9s: 0.35,JsTs: 0.825,JsJc: 0.135,JsJd: 0.135,JsJh: 0.135,QcTc: 0.84,QcJc: 0.88,QdTd: 0.84,QdJd: 0.88,QdQc: 0.495,QhTh: 0.84,QhJh: 0.88,QhQc: 0.495,QhQd: 0.495,QsTs: 0.84,QsJs: 0.88,QsQc: 0.495,QsQd: 0.495,QsQh: 0.495,Kc6c: 0.375,Kc9c: 0.81,KcTc: 0.94,KcJc: 1,KcQc: 0.005,KcQd: 0.65,KcQh: 0.65,KcQs: 0.65,Kd6d: 0.375,Kd9d: 0.81,KdTd: 0.94,KdJd: 1,KdQc: 0.65,KdQd: 0.005,KdQh: 0.65,KdQs: 0.65,KdKc: 0.37,Kh6h: 0.375,Kh9h: 0.81,KhTh: 0.94,KhJh: 1,KhQc: 0.65,KhQd: 0.65,KhQh: 0.005,KhQs: 0.65,KhKc: 0.37,KhKd: 0.37,Ks6s: 0.375,Ks9s: 0.81,KsTs: 0.94,KsJs: 1,KsQc: 0.65,KsQd: 0.65,KsQh: 0.65,KsQs: 0.005,KsKc: 0.37,KsKd: 0.37,KsKh: 0.37,Ac3c: 0.04,Ac4c: 0.73,Ac5c: 0.925,Ac8c: 0.44,Ac9c: 0.735,AcTc: 1,AcJc: 1,AcJd: 0.26,AcJh: 0.26,AcJs: 0.26,AcQc: 1,AcQd: 0.805,AcQh: 0.805,AcQs: 0.805,AcKc: 0.17,Ad3d: 0.04,Ad4d: 0.73,Ad5d: 0.925,Ad8d: 0.44,Ad9d: 0.735,AdTd: 1,AdJc: 0.26,AdJd: 1,AdJh: 0.26,AdJs: 0.26,AdQc: 0.805,AdQd: 1,AdQh: 0.805,AdQs: 0.805,AdKd: 0.17,AdAc: 0.42,Ah3h: 0.04,Ah4h: 0.73,Ah5h: 0.925,Ah8h: 0.44,Ah9h: 0.735,AhTh: 1,AhJc: 0.26,AhJd: 0.26,AhJh: 1,AhJs: 0.26,AhQc: 0.805,AhQd: 0.805,AhQh: 1,AhQs: 0.805,AhKh: 0.17,AhAc: 0.42,AhAd: 0.42,As3s: 0.04,As4s: 0.73,As5s: 0.925,As8s: 0.44,As9s: 0.735,AsTs: 1,AsJc: 0.26,AsJd: 0.26,AsJh: 0.26,AsJs: 1,AsQc: 0.805,AsQd: 0.805,AsQh: 0.805,AsQs: 1,AsKs: 0.17,AsAc: 0.42,AsAd: 0.42,AsAh: 0.42';

// Range de 3-bet de Hero (CO) face à l'open de MP, main AJo : HRC, sizes 3,5 et 4,5 BB additionnés.
const CO_3BET_VS_MP = 'AA:0.997, QQ:0.001, JJ:0.005, TT:0.156, 99:0.039, 88:0.023, AKs:0.05, AQs:0.235, AJs:0.001, A9s:0.057, A8s:0.121, A7s:0.064, A6s:0.075, A5s:0.007, A4s:0.156, A3s:0.304, A2s:0.085, QTs:0.002, AQo:0.064, AJo:0.156, ATo:0.159, A5o:0.003, A4o:0.001, KQo:0.002';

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
      { n: 'Joueur 1', p: 'BTN', s: 6.025 },
      { n: 'Joueur 2', p: 'SB', s: 13.425 },
      { n: 'Joueur 3', p: 'BB', s: 22.325 },
      { n: 'Joueur 4', p: 'UTG', s: 28.625 },
      { n: 'Joueur 5', p: 'UTG1', s: 24.425 },
      { n: 'Vilain', p: 'MP', s: 18.225 },
      { n: 'Joueur 6', p: 'HJ', s: 37.925 }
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
    questions: [
      { at: 5, prompt: 'Vilain open à 2 BB depuis le MP, HJ se couche. C’est à toi avec AJo.',
        range: { who: 'hero', title: 'Range de Hero', prompt: 'Dessine ta range au CO face à l’open 2 BB de Vilain (MP), 13 BB effectifs.',
          options: [
            { id: 'fold', label: 'Fold', color: '#6b7a99' },
            { id: 'call', label: 'Call', color: '#2f9e57' },
            // solParts : dans l'espace coach, une case par size HRC, additionnées.
            { id: '3b', label: '3-bet (3,5-4,5 BB)', color: '#e9a23b', solParts: ['3-bet 3,5 BB', '3-bet 4,5 BB'] },
            { id: 'ai', label: 'All-in', color: '#b3203a' }
          ] } },
      { at: 12, prompt: 'Tu as 3-bet à 3,5 BB et Vilain a payé. Flop T♣ 6♣ 2♠, pot 9,5 BB, il te reste 9,3 BB. Vilain check.' },
      { at: 12, rangeOnly: true, prompt: 'Même spot : comment joues-tu ta range ici ?',
        range: { who: 'hero', title: 'Stratégie flop de Hero (range de 3-bet)', heading: 'Dessine ta stratégie au flop',
          prompt: 'Peins ce que tu checks et ce que tu mises sur T♣ 6♣ 2♠ après le check de Vilain. La grille part de ta range de 3-bet : les mains grisées n’y sont pas.',
          askSize: 'Quel(s) size(s) utilises-tu quand tu mises ?',
          base: CO_3BET_VS_MP,
          options: [
            { id: 'check', label: 'Check', color: '#2f9e57' },
            { id: 'bet', label: 'Bet', color: '#b3203a' }
          ] } },
      { at: 16, prompt: 'Tu as misé 1,5 BB et Vilain a payé. Turn 5♣, pot 12,5 BB, il te reste 7,8 BB. Vilain check.' }
    ]
  },
  {
    id: 'mtt-76s-bb-vs-sb',
    title: '7♣6♣ en BB face à l’open de SB (83 BB)',
    level: 'Premier niveau',
    blindsChips: '600/1 200, ante 150',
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
  },
  {
    id: 'pko-kjs-btn-squeeze',
    title: 'K♣J♣ au BTN (PKO, 253 BB)',
    level: 'Premier niveau',
    blindsChips: '100/200, ante 25',
    context: 'Gravity · Road to Winamax Series 1 000 € · 250 € PKO · premier niveau (100/200, ante 25) · 6 joueurs',
    payouts: [],
    bounties: [['Vilain (CO)', '160,5 €'], ['Hero (BTN)', '128,4 €'], ['BB', '107 €']],
    payoutsNote: 'Bounties progressifs',
    blinds: { sb: 0.5, bb: 1, ante: 0.125 },
    // Reconstituée depuis les captures du replayer (montants affichés en BB, arrondis au dixième).
    players: [
      { n: 'Hero', p: 'BTN', s: 253.225, c: ['Kc', 'Jc'], hero: true, ko: '128,4 €' },
      { n: 'Joueur 1', p: 'SB', s: 99.725 },
      { n: 'Joueur 2', p: 'BB', s: 100.525, ko: '107 €' },
      { n: 'Joueur 3', p: 'UTG', s: 154.525 },
      { n: 'Joueur 4', p: 'HJ', s: 208.125 },
      { n: 'Vilain', p: 'CO', s: 158.025, ko: '160,5 €' }
    ],
    actions: [
      { k: 'start', st: 'Préflop' },
      { i: 3, k: 'f' }, { i: 4, k: 'f' },
      { i: 5, k: 'r', to: 2 },
      { i: 0, k: 'c', to: 2 },                          // 4 : question 1
      { i: 1, k: 'f' },
      { i: 2, k: 'r', to: 15 },
      { i: 5, k: 'c', to: 15 },
      { i: 0, k: 'c', to: 15 },                         // 8 : question 2
      { k: 'street', st: 'Flop', cards: ['Th', 'Ad', 'Qd'] },
      { i: 2, k: 'x' },
      { i: 5, k: 'b', to: 14.8 },                       // 11 : question 3 (stratégie de Vilain)
      { i: 0, k: 'c', to: 14.8 },                       // 12 : question 4
      { i: 2, k: 'c', to: 14.8 },
      { k: 'street', st: 'Turn', cards: ['Td'] },
      { i: 2, k: 'x' },
      { i: 5, k: 'b', to: 21.8 },
      { i: 0, k: 'c', to: 21.8 },                       // 17 : question 5
      { i: 2, k: 'f' },
      { k: 'street', st: 'River', cards: ['6h'] },
      { i: 5, k: 'ai', to: 106.3 }
    ],
    questions: [
      { at: 4, prompt: 'UTG et HJ se couchent. Vilain open à 2 BB au CO. Tu es au BTN avec K♣J♣ et 253 BB ; Vilain a 158 BB.' },
      { at: 8, prompt: 'Tu as call. La SB se couche, la BB (100 BB) squeeze à 15 BB et Vilain call. C’est à toi.' },
      { at: 11, ask: 'villain', prompt: 'Flop T♥ A♦ Q♦, pot 46,3 BB, à trois. La BB check. Comment Vilain (CO) doit-il jouer sa range ici ?',
        range: { who: 'villain', title: 'Stratégie flop de Vilain (après le check de la BB)', heading: 'Dessine la stratégie de Vilain au flop',
          prompt: 'Dessine grossièrement ce que Vilain mise et ce qu’il check sur T♥ A♦ Q♦ après le check de la BB. La grille part de sa range de call face au squeeze : les mains grisées n’y sont pas.',
          askSize: 'Quel size théorique pour Vilain quand il mise ?',
          base: CO_CALL_VS_SQUEEZE,
          options: [
            { id: 'check', label: 'Check', color: '#2f9e57' },
            { id: 'bet', label: 'Bet', color: '#b3203a' }
          ] } },
      { at: 12, prompt: 'Vilain mise 14,8 BB (un tiers du pot). C’est à toi, la BB parle encore après toi.' },
      { at: 17, prompt: 'Tu as call et la BB aussi. Turn T♦, pot 90,7 BB. La BB check, Vilain mise 21,8 BB (un quart du pot).' },
      { at: 21, prompt: 'La BB s’est couchée au turn. River 6♥, pot 134,2 BB. Vilain est all-in pour 106,3 BB. C’est à toi.' }
    ]
  }
];
