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
    p: LL(47.32418, 5.03293),
    photo: 'Dijon place Darcy.jpg',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-porte-guillaume',
    nom: 'Porte Guillaume',
    p: LL(47.32328, 5.03472),
    photo: 'Dijon Porte Guillaume.JPG',
    credit: 'Cruccone, CC BY-SA 3.0',
  },
  {
    id: 'parcours-liberte',
    nom: 'Rue de la Liberté',
    p: LL(47.3224, 5.03681),
    photo: 'Rue de la Liberté Dijon.JPG',
    credit: 'Arnaud 25, CC BY-SA 3.0',
  },
  {
    id: 'parcours-rude',
    nom: 'Place François-Rude',
    p: LL(47.32223, 5.03905),
    photo: 'Dijon - Place François Rude - 4.jpg',
    credit: 'Benjamin Smith, CC BY-SA 4.0',
  },
  {
    id: 'parcours-halles',
    nom: 'Les Halles',
    p: LL(47.3237, 5.03979),
    photo: 'Dijon - Halles 2.JPG',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-notre-dame',
    nom: 'Église Notre-Dame',
    p: LL(47.32265, 5.04153),
    photo: 'Dijon - Notre-Dame - Jacquemard.jpg',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-vogue',
    nom: 'Hôtel de Vogüé',
    p: LL(47.3227, 5.04217),
    photo: 'Dijon Hotel de Vogüé.jpg',
    credit: 'François de Dijon, CC BY-SA 3.0',
  },
  {
    id: 'parcours-tour',
    nom: 'Tour Philippe le Bon',
    p: LL(47.32205, 5.04148),
    photo: 'Dijon - Tour Philippe le Bon.JPG',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-liberation',
    nom: 'Place de la Libération',
    p: LL(47.32145, 5.0413),
    photo: 'Dijon - Place de la liberation 05.JPG',
    credit: 'Christophe.Finot, CC BY-SA 3.0',
  },
  {
    id: 'parcours-saint-michel',
    nom: 'Église Saint-Michel',
    p: LL(47.321, 5.04518),
    photo: 'Dijon - Eglise Saint-Michel 24.JPG',
    credit: 'Christophe.Finot, CC BY-SA 2.5',
  },
  {
    id: 'parcours-saint-benigne',
    nom: 'Cathédrale Saint-Bénigne',
    p: LL(47.3215, 5.03452),
    photo: 'Cathédrale St Bénigne - Dijon.jpg',
    credit: 'PRA, CC BY 2.5',
  },
  {
    id: 'parcours-chouette',
    nom: 'Rue de la Chouette',
    p: LL(47.32278, 5.04175),
    photo: 'La Chouette ("The Owl") at Notre Dame de Dijon.JPG',
    credit: 'Jellopi, domaine public',
  },
]
