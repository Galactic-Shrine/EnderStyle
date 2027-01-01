# Site officiel EnderStyle

Le générateur statique maison utilise uniquement la bibliothèque standard de Python. Les pages HTML et gabarits de référence restent dans Demo/ ; Site/site.json déclare les pages effectivement publiées. Les variantes d’accueil, de documentation et les exemples restent distincts. Aucune dépendance Astro, Jekyll ou Bootstrap.

## Construire et valider

- npm ci
- npm run site:build
- npm run site:check
- npm run site:serve (http://127.0.0.1:8000/)

Le dossier Site/Public est généré, non versionné et peut être consulté séparément. La génération vérifie les URL locales, filtre l’index de recherche et exclut les anciennes recettes Odyssey et navbar haut/bas, les documents internes et les ZIP de recette. Les exemples restent fonctionnels sous un sous-chemin GitHub Pages et sur un domaine personnalisé.

## Déploiement GitHub Pages

Après accord de publication, activer GitHub Pages pour le dépôt et choisir GitHub Actions comme source. Le workflow EnderStyle Pages se lance manuellement ; son entrée publish vaut false par défaut, et doit être explicitement activée pour un déploiement depuis master. Le domaine personnalisé enderstyle.galactic-shrine.com est à vérifier et configurer dans les paramètres GitHub Pages, puis activer HTTPS. Aucun tag, release ou publication de paquet n’est effectué par ce workflow.

Les canaux de distribution restent indiqués comme prévus tant qu’aucune version officielle n’est publiée. Les conditions de redistribution des ressources sont conservées dans les notices correspondantes.

## Internationalisation

Les versions française (FR), anglaise (EN), espagnole (ES), portugaise (PT), italienne (IT), japonaise (JA) et allemande (DE) utilisent les mêmes gabarits et ressources. Les dictionnaires JSON `Site/Locales/EnderSite.<langue>.json` contiennent les clés stables. Pour ajouter des textes, construire le site puis lancer `python Site/localize.py --extract` et compléter les six traductions. `python Site/localize.py --strict` vérifie la couverture exacte avant publication. Les blocs de code et aperçus associés restent identiques.

Le serveur local `npm run site:serve -- 8123` fixe le type MIME des modules `.mjs` et n’écoute que sur 127.0.0.1.

## Versions et distribution

`master` est la branche de développement. Chaque publication crée un tag signé `v<version>`. Les préversions restent des tags ; les branches de maintenance sont réservées aux familles majeures stables (par exemple `release/1.x` lorsque cette famille nécessite une maintenance distincte). GitHub Pages récupère les tags, reconstruit chaque instantané avec son propre générateur (`--standalone`) et le publie sous `versions/<version>/`, avec les langues disponibles dans cette version, sa recherche et ses ressources. Le site à la racine reste celui du développement. Le sélecteur conserve la page et la langue quand elles existent dans la version choisie ; les anciennes versions sans espagnol ou portugais utilisent leur langue française de référence. Aucun tag fictif n’est créé.

`python Scripts/publication.py` produit un ZIP de distribution et son SHA-256 dans `Livraisons/Publication/`, à partir des fichiers suivis de `Dist`, `Src`, des licences et des fichiers de présentation. Le dossier `Site` et les recettes ne sont pas inclus. Après publication de la release, relancer le déploiement Pages pour intégrer le tag.

Les archives GitHub destinées à Composer excluent les dossiers de développement avec `export-ignore` dans `.gitattributes`. Le générateur des versions utilise une copie Git exacte de chaque tag, et non une archive de distribution. Les anciens tags restent intacts. Pour chaque instantané disposant du configurateur, les dépendances npm sont installées dans sa copie temporaire à partir du fichier de verrouillage du tag, sans scripts d’installation. Ainsi le compilateur Sass livré reste exactement celui de la version publiée.

## Indexation

La génération complète crée `robots.txt` et `sitemap.xml` depuis le domaine public déclaré dans `Site/site.json`. Les URL canoniques et les liens `hreflang` sont absolus, dans les sept langues disponibles. Les doublons identiques du développement et de la dernière version stable sont consolidés par langue ; les pages réellement différentes et archives restent accessibles. Le sitemap privilégie la vitrine et les documentations stables, sans bloquer les robots ni modifier les tags.
