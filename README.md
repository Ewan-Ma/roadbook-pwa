# Roadbook PWA — Pilote / Copilote

Deux téléphones, un compteur de roadbook synchronisé en direct : KM Départ (GPS), KM Roadbook (recalé par le copilote), vitesse, checkpoints, pauses, GPS de secours, bilan et exports JSON / CSV / GPX.

Stack : React, Vite, TypeScript, Tailwind. Synchro : Supabase Realtime (Broadcast). Hébergement : GitHub Pages.

## 1. Base temps réel (Supabase, 2 min, gratuit)
1. Sur supabase.com : **New project**.
2. **Project Settings → API** : copiez **Project URL** et la clé **anon public** (publique, sans secret). Ne prenez jamais la clé `service_role`.
3. Aucune table nécessaire pour la synchro. *(Optionnel : collez `supabase.sql` dans **SQL Editor** pour activer la sauvegarde cloud de la session.)*
4. Si la connexion échoue : **Project Settings → Realtime**, vérifiez que l'accès public aux canaux Broadcast est autorisé.

## 2. Mettre le code sur GitHub
Créez un dépôt vide (ex. `roadbook`) sur github.com, puis dans ce dossier :
```bash
git init
git add .
git commit -m "Roadbook PWA"
git branch -M main
git remote add origin https://github.com/VOTRE_COMPTE/roadbook.git
git push -u origin main
```

## 3. Activer GitHub Pages et connecter la base
Dans le dépôt GitHub :
1. **Settings → Pages → Build and deployment → Source : GitHub Actions**.
2. **Settings → Secrets and variables → Actions → onglet Variables → New repository variable** : créez
   `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` avec les valeurs de l'étape 1.
3. **Actions → Deploy to GitHub Pages → Run workflow** (ou faites un nouveau `git push`).

L'app est en ligne sur `https://VOTRE_COMPTE.github.io/roadbook/` (HTTPS, requis pour le GPS). Après un changement des variables, relancez le workflow.

## 4. Utiliser sur deux téléphones
1. Ouvrez l'URL sur les deux téléphones (Android Chrome « Installer l'application », iOS Safari Partager → « Sur l'écran d'accueil »).
2. Téléphone 1 : **Pilote** → **Créer une session** → notez le code.
3. Téléphone 2 : **Copilote** → saisir le code → **Rejoindre**.

## Développement local
```bash
npm install
cp .env.example .env   # puis renseigner les 2 valeurs
npm run dev
npm run build          # vérifie TypeScript + build
```
Sans `.env`, l'app fonctionne en mode local (synchro entre onglets du même appareil). **Mode démo** : pilote simulé + copilote sur le même écran.

## Fonctions
- **GPS de secours** : activable côté copilote. Si le GPS du pilote est perdu > 5 s ou nettement moins précis (> 30 m contre < 10 m), le comptage bascule sur le copilote sans saut de distance, et revient au pilote quand son signal est rétabli. Badge de source et précision sur les deux écrans.
- **Pause / Reprendre** (pilote et copilote) : kilomètres figés, temps de roulage séparé du temps de pause.
- **Persistance** : sauvegarde locale continue, bouton « Reprendre la session en cours » à l'accueil, récupération auprès de l'autre téléphone (et dans la table `sessions` si créée).
- **Terminer le trip** (copilote, avec confirmation) : bilan complet et exports sur les deux téléphones.
