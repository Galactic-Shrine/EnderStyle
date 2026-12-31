# Changelog — EnderStyle

Ce document résume les évolutions d’EnderStyle depuis sa création. Les premiers commits ont été reconstruits à partir des sauvegardes de développement et envoyés ensemble. Les changements sont regroupés par domaine, sans date de modification individuelle. Les entrées de développement ne constituent pas des versions publiées.

## [1.0.0]

### Ajouté
- Documentation et exemples dans sept langues ; sélecteur de versions stables et préversions.
- Configurateur dédié : distribution sélective CSS, SCSS, JS/MJS et ressources ; thèmes personnalisés, deux aperçus synchronisés et réglages Sass par composant.
- Primary et Secondary indépendants, nuancier généré depuis Sass, coloration globale ou par zone avec effets plein, teinté, contour, texte et verre.
- Drapeaux par continent, deux formats, cinq tailles, formes réutilisables et exemples image/classe ; cinq tailles d’icônes.
- Modules et variantes : ScrollSpy, plages numériques, calendrier, étiquettes, Kanban, aperçu des composants, utilitaires, cartes et formulaires enrichis.
- Barres de défilement personnalisables, formes globales, bouton invisible et mode visuel combiné.

### Modifié
- Variables Sass réparties par fonction ; bibliothèque cœur autonome, icônes et police optionnelles.
- Classes de drapeaux préfixées es- ; migration de la version courante uniquement, avec exemples avant/après.
- Sources JavaScript formatées selon les conventions ; distribution JS classique et ESM.

### Corrigé
- Accessibilité, focus, clavier, RTL, adaptation mobile et cycle de vie des composants dynamiques.
- Alignement des boutons et liens ; coloration et arrondis des notifications, cartes, listes et accordéons sans chevauchement.

## [1.0.0-alpha.3]

### Ajouté
- Navigation au défilement ScrollSpy native, avec trois démonstrations, suivi indépendant des zones et liens natifs.
- 13 nouveaux motifs Fichiers et transfert en versions contour et pleine : 26 SVG originaux.
- Champ de code temporaire HTML natif, avec six variantes visuelles et états de validation ; aucune transmission ou vérification d’authentification intégrée.
- Assistants de composition et nouveaux utilitaires responsives (alignement, positionnement logique, débordement, largeurs et rayons), avec échelles SCSS configurables.
- 17 motifs originaux supplémentaires pour le temps, le calendrier et la météo (34 SVG).
- Indicateurs natifs de mesure à seuils sémantiques, sept variantes de jauge et de dimensions, distincts des barres de progression.
- Chronologies HTML natives : six variantes verticales, horizontales, alternées et sémantiques, repères configurables.
- 28 motifs originaux supplémentaires de communication (emails, conversations, appels et diffusion), 56 SVG.
- Évaluations HTML natives avec boutons radio, variantes étoile/cœur, format compact et lecture seule.
- Arborescences natives : six variantes, connecteurs, icônes, liens et cases à cocher indépendantes.
- Champs numériques de quantité avec incrémentation/décrémentation natives, contraintes et huit variantes ; module JavaScript autonome et fallback HTML.
- 31 motifs originaux supplémentaires de commerce, paiement et livraison, 62 SVG.
- Champs natifs de durée et aperçu calculé dans une unité choisie, avec sept variantes et module autonome.
- Sélecteurs HTML natifs de date, heure, mois et semaine, huit démonstrations et documentation des dimensions Sass.
- 38 motifs originaux supplémentaires de développement et systèmes, 76 SVG.
- Panneaux redimensionnables au clavier, à la souris et au toucher, avec six variantes et module autonome.
- Dispositions applicatives HTML en grille réactive, six variantes avec navigation et panneaux secondaires.
- 32 motifs originaux d’outils et maintenance, 64 SVG, catégorie dédiée.
- Filtrage local accent-insensible de listes, tableaux et cartes, cinq variantes et module autonome.
- Cartes statistiques natives, sept variantes et dimensions Sass configurables.
- 37 motifs originaux supplémentaires de navigation, actions et édition, 74 SVG.
- Sélection groupée de cases natives avec état indéterminé, filtre, tri et six variantes.
- États vides accessibles, sept variantes de disposition et dimensions Sass configurables.
- 40 motifs originaux d’entreprise et d’organisation, 80 SVG, catégorie dédiée.
- Tableaux natifs à en-têtes, pieds et colonnes épinglés, six variantes supplémentaires et sens de lecture logique.
- Copie de texte et code explicite, cinq variantes et module autonome avec sélection manuelle de secours.
- 44 motifs originaux supplémentaires de voyages, lieux, transports et plein air, 88 SVG.
- Synthèse accessible de validation native des formulaires, cinq variantes et module autonome.
- Édition en ligne de champs HTML natifs, cinq variantes et module autonome avec confirmation et annulation.
- 46 motifs originaux supplémentaires d’éducation, sciences, mathématiques et astronomie, 92 SVG.

- Menus contextuels progressifs, cinq variantes et module autonome avec actions HTML natives et navigation clavier.
- Aides de représentation des touches et raccourcis, six variantes HTML kbd, sans interception globale.

- 46 motifs originaux de santé, accessibilité et vie quotidienne, 92 SVG supplémentaires.

- Palettes de commandes locales, cinq variantes et module JavaScript autonome avec recherche, focus clavier et fallback natif.
- Listes ordonnées réorganisables, cinq variantes et module autonome avec boutons accessibles, éléments fixes et préservation des champs.

- 54 motifs originaux supplémentaires de sport, activités, loisirs et création, 108 SVG.

- Sélecteurs de couleur HTML natifs avec saisie HEX synchronisée, nuanciers et six variantes.
- Listes de transfert de sélection multiple native, cinq variantes et module autonome.

- 58 motifs originaux supplémentaires de végétaux, jardin et animaux, 116 SVG.

- Champs de texte avec compteur de longueur compatible maxlength et hauteur adaptative, sept variantes et module autonome.
- Listes descriptives HTML natives, six variantes et dimensions Sass configurables.

- 69 motifs originaux supplémentaires de fruits, légumes, alimentation, boissons et cuisine, 138 SVG.

- Zones défilantes natives horizontales et verticales, six variantes et module autonome.
- Comparaison progressive de deux illustrations avec curseur HTML natif, cinq variantes et module autonome.

- 75 motifs originaux supplémentaires de sécurité, confidentialité, infrastructure et services, 150 SVG.

- Galeries d’images agrandissables avec dialogue HTML natif, navigation clavier et six variantes.
- Assistants natifs de navigation par ancres, retour en haut, décalages et liens d’évitement, six variantes.

- 67 motifs originaux supplémentaires d’architecture, signalétique et logistique, 134 SVG.

- Groupes de champs HTML répétables avec template natif, limites, libellés uniques et six variantes.
- Champs de recherche natifs avec commande d’effacement accessible, sept variantes.

- 85 motifs originaux supplémentaires d’environnement, énergie, industrie et périphériques informatiques, 170 SVG.

- Champs conditionnels HTML natifs avec fieldsets masqués et désactivés selon la sélection, six variantes.
- Sélecteurs de fichiers natifs avec liste de noms et tailles, retrait facultatif, six variantes.

- 98 motifs originaux supplémentaires de maison et domotique, papeterie, données et formats, 196 SVG. Objectif de 2 100 SVG originaux atteint.

- 93 nouvelles options Sass publiques : dimensions des boutons, formulaires, cartes, navbars, menus déroulants, badges, alertes, notifications, progression et chargement. Les valeurs par défaut existantes sont conservées.
- Référence Sass détaillée et recherchable dans les quatre langues, 611 réglages publics au total ; utilitaires de positionnement logique, alignement, ordre et superposition.
- Carrousels : neuf démonstrations, huit fixes et un configurateur unique. Trois types d’indicateurs (numéros, miniatures, points), huit ancrages intérieurs/extérieurs sur les quatre côtés, modification dynamique du type et de la position sans recréer les boutons ni perdre la sélection.
- Commandes de carrousel : flèches groupées ou placées indépendamment, visibilité séparée des flèches/indicateurs et opacité des fonds ; légendes internes ou externes, titre et description, fond et couleurs réglables, texte avec ombre ou contour. Deux démonstrations en véritables images bannière 21:9.
- Documentation courante accessible en FR/EN/ES/PT, 94 pages de référence par langue ; 44 modules JavaScript autonomes et 25 variantes de navbar.

### Corrigé
- Restauration du focus des palettes de commandes sans détourner le focus intentionnel d’un autre contrôle.
- Affinage de huit motifs SVG après comparaison des silhouettes du catalogue complet.
- Fermeture des menus contextuels uniquement après déplacement effectif de leur ancre lors d’un défilement.
- Identifiant du formulaire de préférences distinct de son ancre documentaire.
- Revue visuelle intégrale du catalogue des 2 100 SVG originaux : 1 050 motifs contour/plein, 36 catégories. Affinage de 27 motifs et régénération du sprite ; contrôles de rognage, silhouettes et lisibilité à plusieurs tailles et thèmes.
- Cycle de vie des dialogues, menus, infobulles, notifications, alertes, onglets, accordéons, spoilers et carrousels : restauration de l’état auteur, focus intentionnel, contrôles désactivés et réinitialisation sûre lors des interactions.
- Robustesse des formulaires HTML natifs : plages de dates, groupes conditionnels et répétables, sélections dynamiques, recherche, mots de passe, quantités, durées, champs de fichiers, validation et événements interrompus en cas de destruction.
- Tables, groupes de sélection, listes réorganisables et de transfert : propriété des contrôles imbriqués, tri, limites, mutations dynamiques et restauration du focus.
- Zones de défilement, comparaison et galeries d’images, panneaux redimensionnables : limites natives, réinitialisation et contrôle logique RTL, clavier et focus.
- Thèmes, contrastes forcés, navigation responsive, palette de commandes, copies de texte, filtrage et édition en ligne : accessibilité renforcée et comportement préservé pendant les mises à jour.
- Carrousels : placement et légende vérifiés sur mobile et en RTL, commandes regroupées lorsqu’un ancrage partagé risquerait de provoquer un recouvrement ; transparence du fond sans atténuer les glyphes.
- Suppression du second sommaire des catégories d’icônes sous la recherche et du bouton redondant vers le catalogue des marques ; les menus latéraux et la recherche restent disponibles.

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
