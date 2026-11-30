---
name: verifier-lieux-et-credits
description: Ajouter ou modifier un lieu de GéoChouette (trésor ou étape du parcours) — vérifier ses coordonnées, choisir une photo Wikimedia Commons sous licence libre et en reporter le crédit exact. À utiliser pour toute modification de src/data/tresors.ts ou src/data/parcours.ts.
---

# Vérifier les lieux et les crédits photo

## Coordonnées

1. Chercher les coordonnées du lieu sur au moins une source fiable (base Mérimée / monumentum.fr,
   Wikipédia, Commons « Camera location » ou « Object location »). Noter la source dans le message
   de commit.
2. Saisir `p: LL(lat, lon)` (WGS84, 5 décimales). Le rayon `r` (mètres) : ~40-60 pour un monument,
   davantage pour un grand espace (lac : 350).
3. Contrôler visuellement : `npm run dev`, ouvrir le jeu, et vérifier sur la photo aérienne que le
   point tombe bien sur le lieu (une erreur de 100 m change le niveau de piquant).
4. `npm run test:unit` vérifie que le lieu est à moins de 5 km de Dijon.

## Photo et crédit

1. Chercher une photo du lieu sur Wikimedia Commons (`site:commons.wikimedia.org File <lieu> Dijon`).
   Préférer une photo nette, cadrée sur le lieu (elle sera affichée en rond dans le jeu de la chouette).
2. Ouvrir la section **Licensing** de la page du fichier et relever l'auteur et la licence exacte.
   N'accepter que : domaine public, CC0, CC BY, CC BY-SA. Éviter les fichiers seulement sous GFDL
   (contraignant : texte de licence à joindre).
3. Renseigner `photo` (nom exact du fichier, espaces compris) et `credit: 'Auteur, licence'`
   (ex. `'Christophe.Finot, CC BY-SA 2.5'`). Le test unitaire refuse un crédit sans licence.
4. Pour une œuvre d'art récente photographiée (sculpture, fresque), vérifier que l'artiste est mort
   depuis plus de 70 ans ; sinon, ne pas l'utiliser sans autorisation.

## Textes

- `txt` et `facts` ne sont montrés qu'après la trouvaille : ils peuvent contenir le nom du lieu.
- Chaque fait doit venir d'une source vérifiable ; en cas de doute, formuler au conditionnel
  ou retirer le fait. Pas de date ou de chiffre de mémoire.

Puis lancer le skill `tester-le-jeu`.
