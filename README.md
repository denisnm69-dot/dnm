# Calculateur de caisse américaine

Application web autonome (aucune dépendance) qui calcule les dimensions
intérieures d'une caisse américaine selon le nombre de coffrets à y placer,
avec visualisation 3D interactive et simulation manuelle de la disposition.

## Utilisation

Téléchargez ce dépôt en ZIP (bouton « Code » → « Download ZIP »), extrayez-le,
puis ouvrez `index.html` dans votre navigateur.

Ou en local : `python3 -m http.server 8000` puis ouvrir `http://localhost:8000`.

## Fonctionnalités

- Saisie des dimensions du coffret (L × l × h), du nombre de coffrets,
  de l'épaisseur des parois et des jeux (entre coffrets, coffret/paroi).
- Mode **automatique** : meilleure disposition (volume intérieur minimal)
  parmi toutes les grilles X × Y × couches et les 6 orientations du coffret.
- Mode **manuel** : réglage direct de X, Y, couches et orientation pour
  simuler un changement de disposition, avec mise à jour 3D en temps réel.
- Vue 3D : glisser pour pivoter, molette pour zoomer.
- Résultats : dimensions intérieures/extérieures, disposition, taux de
  remplissage, places vides.

## Tests

```
node test-calcul.js   # tests unitaires du calcul
node test-rendu.js    # smoke test du moteur 3D
```
