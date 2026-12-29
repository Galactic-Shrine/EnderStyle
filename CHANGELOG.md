# Changelog — EnderStyle

Ce document résume les évolutions d’EnderStyle depuis sa création. Les premiers commits ont été reconstruits à partir des sauvegardes de développement et envoyés ensemble. Les changements sont regroupés par domaine, sans date de modification individuelle. Les entrées de développement ne constituent pas des versions publiées.

## [1.0.0-alpha.2]

### Ajouté
- Notifications Toast accessibles, accordéons exclusifs ou multiples et formulaires par étapes.
- Autocomplétion HTML native, sélection multiple filtrable, dépôt de fichiers et intervalles de dates.
- Huit nouveaux modules ES indépendants, styles thématisables et documentation enrichie.
- Chips statiques, sélectionnables et supprimables ; libellés flottants et champs de mot de passe à visibilité configurable.
- Organisation de la documentation en neuf catégories, échelle typographique responsive, 21 variantes de pagination, 10 navigations, 9 modèles d’onglets et 6 exemples de progression, 9 modèles de badges et de cartes, séparation des alertes et panneaux coulissants avec variantes dédiées.
- Documentation et recherche disponibles en français, anglais, espagnol et portugais ; les anciennes versions gardent leurs propres langues.

- Grille CSS Grid avec six niveaux responsives, colonnes automatiques, grilles imbriquées, espacements par axe, conteneurs fluides et adaptatifs ; réglages Sass étendus et seize exemples.
- Vingt-cinq variantes de navbar, dont six à contrôles transparents et recherche centrée, avec indication facultative du raccourci Alt S.
- Guide Composer, intégration Webpack et page Migration, en quatre langues.
- Alertes distinctes des toasts, avec vingt-trois démonstrations individuelles ; dix variantes de notification toast, dont quatre à fond coloré inversé.
- Ancrages diagonaux des menus déroulants ; variantes de navigation latérale et panneaux coulissants indépendants.

### Modifié et corrigé
- Thème clair adouci, cartes plus compactes, progression animée sans rupture du motif, et pagination harmonisée.
- Navbar du site transparente, indication de page active par la couleur du texte et sélecteur de langue avec drapeaux arrondis.
- Documentation classée par usage, exemples avec code copiable et historique des versions conservé.
- Publication contrôlée par GitHub Actions : npm via éditeur de confiance, synchronisation Packagist à partir des tags.

## [1.0.0-alpha.1]

### Corrigé
- Archives GitHub et Composer allégées : exclusion des sources du site, des exemples et des outils de développement.
- Reconstruction de la documentation versionnée depuis les sources Git exactes, indépendamment des archives de distribution.
- Accès npm et CDN vérifiés et pilotés par version.

## [1.0.0-alpha.0] — Première préversion

### Ajouté
- Navbar complète et responsive : choix des positions et formes, logos, menus déroulants à quatre directions, recherche, navigation latérale et panneaux coulissants.
- Thèmes clair, sombre, système et Ender, avec choix mémorisé et variables personnalisables.
- Catalogue d’icônes SVG originales (344 fichiers, 172 pictogrammes avec variantes contour et pleine), catégorisation, recherche et catalogue de marques distinct.
- Documentation harmonisée en pleine largeur, sommaires repliables, recherche globale et locale, coloration syntaxique multilangage, exemples avec code copiable et galeries autonomes.
- Page d’accueil de présentation et canaux de distribution prévus, sans lien de version officielle fictif.
- Listes, avatars (ronds, carrés, arrondis, hexagonaux et octogonaux), boutons, squelettes de chargement, infobulles, popovers, spoilers, tableaux triables, médias et carrousels configurables.
- Modules JavaScript ES natifs et import maps, en complément du bundle classique.
- Typographie configurable en SCSS et CSS : polices système par défaut, Shrine Sans facultative sous licence distincte, utilisée dans la documentation officielle.

### Modifié et corrigé
- Générateur statique maison et préparation du site GitHub Pages, avec filtrage des recettes internes et vérification des liens.
- Documentation versionnée et sélecteur de versions ; archive de distribution dédiée, indépendante des sources du site.
- Site bilingue français/anglais, index Docs par catégorie, sélecteur de langue, fil d’Ariane et index de recherche dérivé des pages réellement générées.
- 39 pages par langue, documentation de grille, utilitaires et menus déroulants enrichie, aperçu local HTTP avec types MIME des modules natifs.
- Synchronisation de la collection de drapeaux SVG flag-icons 7.10.0 avec conservation de sa licence MIT et de sa provenance.
- Documentation interne conservée localement ; documentation publique séparée dans le site.
- Mise à jour de sécurité de Terser vers 5.51.3 (outil de minification de développement).
- Réorganisation des sources SCSS, harmonisation des composants et optimisation des exemples, de la navigation et du focus.
- Correction des SVG de la loupe, de la clé et de la main ; vérification visuelle des variantes.
- Carrousel automatique facultatif, respect des préférences de mouvement réduit, pause et reprise, corrections de compatibilité navigateur.

### Socle et premiers composants
- Socle HTML5, SCSS et JavaScript natif, grille configurable (12 colonnes par défaut), thèmes et composants de base.
- Formulaires, boutons, navigation, tableaux, dialogues, onglets, progression, pagination, messages interactifs et utilitaires.
- CSS et JavaScript compilés et minifiés ; démonstration Odyssey et archives de recette locale.
- Configuration des drapeaux et premières validations automatisées des composants et du navigateur.

### Historique initial

- Sauvegarde et consolidation des modifications locales existantes avant organisation multi-dépôts. Cette étape marque la reprise attestée du travail sur les sources.

- Ajout des fichiers CSS de distribution et des ressources SVG de drapeaux.

- Mise à jour du README et création de la documentation française.

- Création du dépôt EnderStyle et premier commit.
