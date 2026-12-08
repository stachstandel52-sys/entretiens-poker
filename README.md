# Entretiens poker

Quiz de mains pour les entretiens d'élèves : replay de la main jusqu'à la décision de Hero, choix de l'action, puis range à dessiner (fréquences mixtes).

- **Candidats :** `https://stachstandel52-sys.github.io/entretiens-poker/` (ou `?main=<id>` pour imposer une main).
- **Coach :** `https://stachstandel52-sys.github.io/entretiens-poker/admin.html` (connexion par lien email).

## Fonctionnement

- Site statique servi par GitHub Pages.
- Réponses stockées dans Supabase (`supabase/schema.sql`). Les règles RLS font que les candidats peuvent seulement envoyer une réponse ; seul le compte admin lit les réponses et les solutions HRC.
- Ajouter une main : copier un objet dans `js/hands.js` (joueurs, actions, question).
