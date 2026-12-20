# IISE 2027 – Application de la délégation

Application web installable (PWA) pour gérer une délégation de 46 personnes pendant un congrès d'ingénierie étudiante :

- **Horaire en calendrier** : vendredi, samedi, dimanche, avec fiche détaillée, ligne « maintenant » et export vers l'agenda (.ics).
- **Canal de communication** : Général, Annonces (réservé aux chefs), Logistique. Notifications quand l'application est ouverte.
- **Délégation** : liste des membres inscrits (x / 46), qui est en ligne, téléphones cliquables.
- **Installable** sur iPhone, Android et ordinateur, fonctionne hors ligne pour l'horaire.
- Aux couleurs du logo IISE ULaval – 599 et de l'horaire visuel.

Aucun serveur à gérer : l'application est hébergée gratuitement par **GitHub Pages**, et les messages sont stockés dans une base **Firebase Realtime Database** gratuite.

## 1. Publier sur GitHub (5 minutes)

**Option rapide** (avec [GitHub CLI](https://cli.github.com)) :

```bash
gh auth login
./publier.sh iise-delegation
```

**Option manuelle** :

1. Créez un dépôt public `iise-delegation` sur github.com.
2. Envoyez-y tous les fichiers de ce dossier (`git push` ou « Upload files »).
3. Dépôt → *Settings* → *Pages* → *Deploy from a branch* → `main` / `(root)` → *Save*.
4. L'application est en ligne à `https://VOTRE-COMPTE.github.io/iise-delegation/`.

## 2. Activer le canal de discussion (Firebase, gratuit)

Sans cette étape, l'application fonctionne en **mode démo** (messages sauvegardés seulement sur l'appareil).

1. Allez sur <https://console.firebase.google.com> → *Ajouter un projet*.
2. *Build* → *Realtime Database* → *Créer une base de données* (région la plus proche, mode verrouillé).
3. Onglet *Règles* : collez le contenu de `firebase-rules.json` → *Publier*.
4. Copiez l'URL de la base (ex. `https://iise-delegation-default-rtdb.firebaseio.com`) dans `js/config.js` :
   ```js
   FIREBASE_URL: "https://iise-delegation-default-rtdb.firebaseio.com",
   ```
5. Commit + push. Au besoin, changez `VERSION` dans `sw.js` pour forcer la mise à jour chez tout le monde.

### Comment fonctionne l'accès

- Les données de chaque délégation sont rangées sous `/d/<code>/`. Les règles interdisent de lister la base : **il faut connaître le code de délégation** pour lire ou écrire. Choisissez un code long et peu devinable (ex. `ulaval-599-hiver-2027-x7k`) et partagez-le seulement avec la délégation.
- Le **code chef** est choisi par la première personne qui coche « Je suis chef de délégation » : il est enregistré sous forme de hachage SHA-256, jamais en clair. Les chefs peuvent écrire dans *Annonces* et supprimer des messages.
- Limite : c'est une protection suffisante pour un groupe privé de 46 personnes, mais pas une sécurité de niveau bancaire (le contrôle se fait dans l'application, pas dans la base). N'y mettez pas de renseignements sensibles.

## 3. Personnaliser

| Quoi | Où |
|---|---|
| Date du congrès (active « en ce moment », dates, .ics) | `js/config.js` → `DATE_VENDREDI: "AAAA-MM-JJ"` |
| Canaux, taille de la délégation | `js/config.js` |
| Heures, lieux, notes de chaque activité | `js/schedule.js` |
| Couleurs et polices | `css/style.css` (variables en haut) |

Les heures de `schedule.js` ont été estimées d'après l'image de l'horaire : vérifiez-les.

## 4. Installer l'application

Page `install.html` : bouton d'installation, **raccourci HTML téléchargeable** (un fichier qui ouvre l'application d'un double-clic) et **code QR** à imprimer ou projeter pour les 46 membres.

## Tester en local

```bash
python3 -m http.server 8000   # puis ouvrir http://localhost:8000
```

## Structure

```
index.html            Application
install.html          Installation, raccourci HTML, code QR
manifest.webmanifest  Métadonnées PWA
sw.js                 Mode hors ligne
js/                   config, schedule (horaire), store (Firebase/démo), app
css/style.css         Style (palette du logo)
assets/, icons/       Logo et icônes
firebase-rules.json   Règles de la base
publier.sh            Publication GitHub + Pages en une commande
```
