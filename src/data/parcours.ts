import { LL } from '@/lib/geo'
import type { Etape } from '@/types'

/**
 * Étapes de « Sauve la chouette », inspirées du parcours de la chouette (22 étapes officielles
 * balisées par des flèches de bronze). La première étape est le point de départ.
 */
export const PARCOURS: Etape[] = [
  {
    id: 'parcours-darcy',
    nom: 'Jardin Darcy',
    txt: 'Jardin public ouvert en 1880 au-dessus du réservoir d’Henry Darcy, l’ingénieur qui amena l’eau potable à Dijon. À l’entrée veille une copie de l’ours blanc de François Pompon.',
    p: LL(47.32418, 5.03293),
    photo: 'Dijon place Darcy.jpg',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-porte-guillaume',
    nom: 'Porte Guillaume',
    txt: 'Arc de triomphe achevé en 1788 en l’honneur du prince de Condé. Il remplace une porte médiévale de l’enceinte et ouvre la rue de la Liberté.',
    p: LL(47.32328, 5.03472),
    photo: 'Dijon Porte Guillaume.JPG',
    credit: 'Cruccone, CC BY-SA 3.0',
  },
  {
    id: 'parcours-liberte',
    nom: 'Rue de la Liberté',
    txt: 'Ancienne rue Condé, c’est l’artère commerçante du centre, piétonne depuis l’arrivée du tramway en 2012. On y trouve la boutique historique de la moutarde Maille.',
    p: LL(47.3224, 5.03681),
    photo: 'Rue de la Liberté Dijon.JPG',
    credit: 'Arnaud 25, CC BY-SA 3.0',
  },
  {
    id: 'parcours-rude',
    nom: 'Place François-Rude',
    txt: 'La place du Bareuzai, du nom du vigneron qui foule le raisin au sommet de sa fontaine (1904). « Bareuzai » évoque ses jambes rougies par le jus.',
    p: LL(47.32223, 5.03905),
    photo: 'Dijon - Place François Rude - 4.jpg',
    credit: 'Benjamin Smith, CC BY-SA 4.0',
  },
  {
    id: 'parcours-halles',
    nom: 'Les Halles',
    txt: 'Halles centrales à charpente métallique de la fin du XIXᵉ siècle, dans l’esprit de Gustave Eiffel, né à Dijon. Le marché s’y tient plusieurs matins par semaine.',
    p: LL(47.3237, 5.03979),
    photo: 'Dijon - Halles 2.JPG',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-notre-dame',
    nom: 'Église Notre-Dame',
    txt: 'Église gothique du XIIIᵉ siècle à la façade couverte de gargouilles. Son horloge à jacquemart fut rapportée de Courtrai en 1382 par Philippe le Hardi.',
    p: LL(47.32265, 5.04153),
    photo: 'Dijon - Notre-Dame - Jacquemard.jpg',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-vogue',
    nom: 'Hôtel de Vogüé',
    txt: 'Hôtel particulier du début du XVIIᵉ siècle, célèbre pour son toit de tuiles vernissées aux motifs colorés, typiques de la Bourgogne.',
    p: LL(47.3227, 5.04217),
    photo: 'Dijon Hotel de Vogüé.jpg',
    credit: 'François de Dijon, CC BY-SA 3.0',
  },
  {
    id: 'parcours-tour',
    nom: 'Tour Philippe le Bon',
    txt: 'Tour de 46 mètres du palais des ducs de Bourgogne, élevée au XVᵉ siècle. Ses 316 marches mènent à une vue sur toute la ville.',
    p: LL(47.32205, 5.04148),
    photo: 'Dijon - Tour Philippe le Bon.JPG',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-liberation',
    nom: 'Place de la Libération',
    txt: 'L’ancienne place Royale, dessinée en demi-cercle par Jules Hardouin-Mansart face au palais des ducs. Ses jets d’eau au sol font le bonheur des enfants l’été.',
    p: LL(47.32145, 5.0413),
    photo: 'Dijon - Place de la liberation 05.JPG',
    credit: 'Christophe.Finot, CC BY-SA 3.0',
  },
  {
    id: 'parcours-saint-michel',
    nom: 'Église Saint-Michel',
    txt: 'Église à l’intérieur gothique et à la façade Renaissance, l’une des premières de ce style en France, achevée au XVIᵉ siècle.',
    p: LL(47.321, 5.04518),
    photo: 'Dijon - Eglise Saint-Michel 24.JPG',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-saint-benigne',
    nom: 'Cathédrale Saint-Bénigne',
    txt: 'Cathédrale gothique au toit de tuiles vernissées, élevée sur la crypte romane de l’abbaye Saint-Bénigne, dont subsiste une rotonde du XIᵉ siècle.',
    p: LL(47.3215, 5.03452),
    photo: 'Cathédrale St Bénigne - Dijon.jpg',
    credit: 'PRA, CC BY 2.5',
  },
  {
    id: 'parcours-chouette',
    nom: 'Rue de la Chouette',
    txt: 'Sculptée sur un contrefort de Notre-Dame, la chouette porte bonheur : on la caresse de la main gauche en faisant un vœu. Elle a donné son nom au parcours.',
    p: LL(47.32278, 5.04175),
    photo: 'La Chouette ("The Owl") at Notre Dame de Dijon.JPG',
    credit: 'Jellopi, domaine public',
  },
]
