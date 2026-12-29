# Publication EnderStyle — npm et Packagist

Les workflows restent séparés de GitHub Pages. `release-packages.yml` se lance uniquement de façon manuelle et ne crée ni tag ni release. Il vérifie le tag annoté et le commit (signatures vérifiées par GitHub), l’existence de la release, la version de master, les manifestes, la compilation, les tests et le contenu des archives. Toutes les options de publication sont désactivées par défaut.

## Réglages npm à effectuer avant la prochaine publication

1. Intégrer le workflow à master et au prochain tag signé, en respectant le processus habituel.
2. Dans GitHub, créer l’environnement `npm-release` et restreindre les déploiements aux tags de publication autorisés (par exemple `v*`). Activer des validations humaines si adaptées à l’organisation. Protéger les tags GitHub contre la modification.
3. Sur npmjs.com, ouvrir @galactic-shrine/ender-style → Settings → Trusted publishing. Choisir GitHub Actions et renseigner exactement :
   - Organisation : `Galactic-Shrine`
   - Dépôt : `EnderStyle`
   - Workflow : `release-packages.yml`
   - Environment : `npm-release`
   - Autoriser `npm publish` ; la publication directe via OIDC est volontaire. Ne pas autoriser les commandes de modification de dist-tags si inutiles. Le workflow sépare la validation du job de publication et n’exécute pas de scripts du paquet avec les permissions OIDC.
4. Ne créer cette configuration que peu avant le prochain envoi approuvé : selon la documentation npm en vigueur, une nouvelle configuration expire sans première publication réussie dans les deux jours. Vérifier la première livraison avant de désactiver d’éventuels jetons historiques.

Le runner hébergé utilise Node 24, npm ≥ 11.5.1, et `id-token: write` uniquement dans le job de publication. Aucun jeton npm permanent ni phrase secrète de signature Git n’est nécessaire. Les preuves de provenance npm se rattachent au tag exécuté. Canal automatique : alpha/beta/rc pour préversions, latest pour une version stable ; une préversion ne promeut donc jamais latest.

## Relancer uniquement les contrôles npm et CDN

Le job `publish-npm` envoie le paquet ; le job indépendant `verify-npm` vérifie ensuite l’intégrité du tarball et du CDN avec un délai de propagation étendu. Il ne dispose d’aucun droit OIDC ni d’environnement de publication. Si seule la vérification échoue, relancer uniquement les jobs échoués, sans réexécuter la publication réussie.

Pour tout tag déjà publié, même antérieur à cette séparation, lancer le workflow de lecture seule depuis master :

```powershell
gh workflow run verify-npm.yml --ref master -f version=1.0.0-alpha.2
```

Il vérifie le tag et le commit signés, le ZIP GitHub, l’intégrité npm, la correspondance des fichiers Dist et Src, le CDN et, si présente, la provenance. Aucun envoi vers npm, aucune modification de dist-tag. Ne pas relancer l’ancien job combiné après une publication acceptée.

## Réglages Packagist

Packagist ne reçoit pas un tarball par GitHub Actions : il indexe les tags du dépôt. La méthode recommandée est la connexion GitHub → Packagist existante, avec le webhook push du dépôt public, et aucun secret supplémentaire dans Actions. Sur Packagist, contrôler que le paquet galactic-shrine/ender-style est synchronisé automatiquement et que l’application GitHub a accès à l’organisation. Ne pas modifier le dépôt privé archivé.

Le workflow peut vérifier cette indexation et réaliser une installation Composer en mode distribution. Pour un rafraîchissement explicite uniquement, prévoir l’environnement GitHub `packagist-release` avec la variable `PACKAGIST_USERNAME` (nom du mainteneur Packagist) et le secret `PACKAGIST_SAFE_TOKEN` (API token SAFE fourni par le compte). Restreindre cet environnement aux tags de publication. Le job ne requiert ni token principal ni jeton si le webhook suffit. Ne jamais coller le jeton dans le dépôt, un journal ou un chat.

Attention : une fois le webhook activé, Packagist peut indexer automatiquement un tag dès son push. Le workflow ne contrôle pas cette publication externe ; il en vérifie la disponibilité. Les archives GitHub/Composer excluent le site à l’aide de .gitattributes et sont vérifiées avant toute livraison.

## Exécution future, après autorisation de la release

Le workflow doit exister à la fois sur la branche par défaut et sur le tag sélectionné. Ne lancer que lorsque le tag signé a été poussé, la release GitHub créée et la version de master correspondante. Dans l’exemple PowerShell ci-dessous, les paramètres sont volontairement remplis au moment du lancement ; aucun tag ni paquet actuel n’est modifié.

```powershell
$tag = "v<VERSION>"
$commit = git rev-parse "$tag^{commit}"
gh workflow run release-packages.yml --ref $tag -f commit=$commit
```

Cette commande valide sans publication. Une fois la validation réussie ET la publication expressément approuvée, relancer avec les options voulues et le même tag et SHA :

```powershell
gh workflow run release-packages.yml --ref $tag -f commit=$commit -f publish_npm=true -f check_packagist=true
```

Si le webhook Packagist n’est pas opérationnel et qu’un token SAFE a été configuré, ajouter `-f refresh_packagist=true`. Éviter cette option si le webhook suffit. Le workflow refuse les anciens tags, les SHA incorrects, les versions npm déjà existantes et les sources non cohérentes. Si npm a accepté un envoi mais que l’indexation ou le CDN tarde, ne surtout pas relancer l’envoi : vérifier manuellement l’état du paquet et du CDN. Une fois tous les canaux confirmés, procéder à la mise à jour distincte et signée de Site/distribution.json, puis au déploiement Pages habituel (aucune mutation automatique du site ici).

Références :
- npm Trusted publishing : https://docs.npmjs.com/trusted-publishers/
- Configuration du hook GitHub Packagist : https://packagist.org/about#how-to-update-packages
- API Packagist, Update a package : https://packagist.org/apidoc#update-package
- Exécution manuelle GitHub Actions : https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow

