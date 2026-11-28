# Calendrier de l'Avent du Coureur — mise en route

L'appli (`index.html`) est gratuite : on s'inscrit avec prénom + mail, on reçoit un **code unique** par mail, et le code ouvre le calendrier.
Les inscrits et leur progression arrivent dans un **Google Sheet**.

Sans réglage, l'appli tourne en **mode démo** : le code s'affiche à l'écran au lieu d'être envoyé.

## 1. Créer le « serveur » Google (10 min, une seule fois)

1. Sur Google Drive, crée un Google Sheet vide nommé **Calendrier Avent – Inscrits**.
2. Menu **Extensions → Apps Script**.
3. Efface le contenu, colle tout le fichier `script-google.gs`, puis **Enregistrer**.
4. Vérifie la ligne `URL_APPLI` en haut du script (adresse de l'appli en ligne).
5. **Déployer → Nouveau déploiement** → type **Application Web**
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
   - **Déployer**, accepte les autorisations (Gmail + Sheets), copie l'**URL de l'application Web** (finit par `/exec`).
6. Dans le menu du haut de l'éditeur, choisis la fonction **installerRappel** puis **Exécuter** : le mail de 7 h est programmé (du 1er au 24 déc.).

## 2. Brancher l'appli

Dans `index.html`, remplace :

```js
const API_URL = "";
```

par l'URL copiée à l'étape 5 :

```js
const API_URL = "https://script.google.com/macros/s/XXXXXXXX/exec";
```

## Bon à savoir

- **Limite Gmail** : un compte Gmail gratuit envoie environ 100 mails par jour (codes + rappels). Au-delà de ~90 inscrits avec rappel, les derniers ne reçoivent pas le mail du matin ; le bouton « Rappel 7 h dans mon agenda » de l'appli prend le relais.
- **Mode test** : ajoute `#test` à la fin de l'adresse pour ouvrir toutes les cases (invisible pour les participants).
- Même mail = même code (renvoyé si la personne s'inscrit deux fois).
- Colonne « Infos coaching » = les personnes qui acceptent de recevoir tes offres (n'écris qu'à celles-là).
