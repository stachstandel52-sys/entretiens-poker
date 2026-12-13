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
