export interface GedDestination {
  key: string;
  label: string;
  href: string;
  description: string;
  features: string[];
  adminOnly?: boolean;
}

export const GED_DESTINATIONS: GedDestination[] = [
  {
    key: "acquisition",
    label: "Acquisition",
    href: "/dashboard/acquisition",
    description: "Import par glisser-déposer, scanner, application mobile, e-mail, dossiers surveillés et import en masse",
    features: ["Glisser-déposer", "Scanner", "Application mobile", "E-mail", "Dossiers surveillés", "Import en masse"],
  },
  {
    key: "organisation",
    label: "Organisation",
    href: "/dashboard/organisation",
    description: "Plans de classement, dossiers, sous-dossiers, tags, catégories et métadonnées personnalisées",
    features: ["Plans de classement", "Dossiers", "Sous-dossiers", "Tags", "Catégories", "Métadonnées personnalisées"],
  },
  {
    key: "numerisation",
    label: "Numérisation",
    href: "/dashboard/numerisation",
    description: "OCR, reconnaissance des codes-barres et QR codes, rotation et nettoyage automatique",
    features: ["OCR", "Codes-barres", "QR codes", "Rotation", "Nettoyage automatique"],
  },
  {
    key: "recherche",
    label: "Recherche",
    href: "/dashboard/recherche",
    description: "Recherche plein texte, multicritère, filtres, métadonnées, historique et recherches enregistrées",
    features: ["Plein texte", "Multicritère", "Filtres", "Métadonnées", "Historique", "Recherches enregistrées"],
  },
  {
    key: "versions",
    label: "Versions",
    href: "/dashboard/versions",
    description: "Historique complet, restauration, comparaison, verrouillage et validation des versions",
    features: ["Historique complet", "Restauration", "Comparaison", "Verrouillage", "Validation"],
  },
  {
    key: "previsualisation",
    label: "Prévisualisation",
    href: "/dashboard/previsualisation",
    description: "Lecture de PDF, Word, Excel, images, vidéos et autres formats sans téléchargement",
    features: ["PDF", "Word", "Excel", "Images", "Vidéos", "Autres formats"],
  },
  {
    key: "partage",
    label: "Partage",
    href: "/dashboard/partage",
    description: "Liens sécurisés, date d'expiration, mot de passe, restriction de téléchargement",
    features: ["Liens sécurisés", "Date d'expiration", "Mot de passe", "Restriction de téléchargement"],
  },
  {
    key: "collaboration",
    label: "Collaboration",
    href: "/dashboard/collaboration",
    description: "Commentaires, annotations, mentions, fils de discussion, tâches et notifications",
    features: ["Commentaires", "Annotations", "Mentions", "Fils de discussion", "Tâches", "Notifications"],
  },
  {
    key: "workflows",
    label: "Workflows",
    href: "/dashboard/workflows",
    description: "Circuits de validation, approbation, visa, rejet, révision et publication",
    features: ["Validation", "Approbation", "Visa", "Rejet", "Révision", "Publication"],
  },
  {
    key: "securite",
    label: "Sécurité",
    href: "/dashboard/securite",
    description: "Gestion des rôles, droits par dossier/document, MFA, chiffrement et journalisation",
    features: ["Rôles", "Droits dossier/document", "MFA", "Chiffrement", "Journalisation"],
    adminOnly: true,
  },
  {
    key: "archives",
    label: "Archivage",
    href: "/dashboard/archives",
    description: "Durées de conservation, gel juridique, versement, destruction contrôlée et PDF/A",
    features: ["Durées de conservation", "Gel juridique", "Versement", "Destruction contrôlée", "PDF/A"],
  },
  {
    key: "administration",
    label: "Administration",
    href: "/dashboard/administration",
    description: "Utilisateurs, groupes, quotas, stockage, modèles, journaux et paramètres globaux",
    features: ["Utilisateurs", "Groupes", "Quotas", "Stockage", "Modèles", "Journaux", "Paramètres globaux"],
    adminOnly: true,
  },
];

export function getGedDestinationByKey(key: string) {
  return GED_DESTINATIONS.find((destination) => destination.key === key);
}

export function getGedDestinationByPath(path: string) {
  return GED_DESTINATIONS.find((destination) => destination.href === path);
}
