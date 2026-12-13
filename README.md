# Entretiens poker

Quiz de mains pour les entretiens d'élèves : replay de la main jusqu'à la décision de Hero, choix de l'action, puis range à dessiner (fréquences mixtes).

- **Candidats :** `https://stachstandel52-sys.github.io/entretiens-poker/` (ou `?main=<id>` pour imposer une main).
- **Coach :** `https://stachstandel52-sys.github.io/entretiens-poker/admin.html` (connexion par lien email).

## Fonctionnement

- Site statique servi par GitHub Pages.
- Réponses stockées dans Supabase (`supabase/schema.sql`). Les règles RLS font que les candidats peuvent seulement envoyer une réponse ; seul le compte admin lit les réponses et les solutions HRC.
- Ajouter une main : copier un objet dans `js/hands.js` (joueurs, actions, question).

## Trainer probe turn

Trainer du probe turn de la BB (40bb, flop check-check, vs BU et vs LJ, 145 flops PioSOLVER) : trouver les sizes utilisées, jouer 5 mains (check / size / mix, seuil 15 %), correction et range 13×13.

- **Page :** `https://stachstandel52-sys.github.io/entretiens-poker/probe-turn/`
- Données : `probe-turn/data/<POS>_<flop>.json`, générées par `build_trainer.py` (dossier `D:\Claude\Turn Raise IP\probe\trainer`).

## Quiz petit 3-bet 4,5 bb

Quiz sur les ranges du doc « Réaction de l'opener face au petit 3-bet 4,5 bb » : le joueur entre son nom, choisit ranges théoriques, exploit ou les deux, puis répond main par main (fold, call, petit 3-bet 4,5, jam) sur 2 situations (BTN 61 vs open HJ 16,5 ; CO 16,5 vs open HJ 25) et 4 stades (mid-game, bulle, demi, TF). Correction après chaque situation ; les réponses vont dans la table `submissions` (`hand_id` = `q3b-theorie`, `q3b-exploit` ou `q3b-tout`).

- **Élèves :** `https://stachstandel52-sys.github.io/entretiens-poker/quiz-3bet/`
- **Coach :** `https://stachstandel52-sys.github.io/entretiens-poker/quiz-3bet/coach.html` (email + mot de passe, ou lien par email)
- Données : `quiz-3bet/data.js`, générées depuis les exports HRC (5 mains à la fois, une ou deux actions cochées par main ; 1 point si l’élève coche exactement les actions jouées à 25 % ou plus par la solution, ½ s’il en a au moins une).
