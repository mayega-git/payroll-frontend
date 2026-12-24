/** Roles and their actions, from docs/acteurs-permissions.md. */
export const HELP = {
  "roles": [
    {
      "role": "Employé",
      "actions": [
        "Demander un congé",
        "Consulter le solde de congés",
        "Demander une avance",
        "S'inscrire à une formation",
        "Consulter ses bulletins",
        "Code : notes de frais",
        "Code : feuilles de temps",
        "Code : ordres de mission",
        "Code : évaluations, compétences, dossier médical, intégration",
        "Code : consultation de fiches"
      ]
    },
    {
      "role": "Manager",
      "actions": [
        "Approuver ou rejeter un congé",
        "Consulter le planning d'équipe",
        "Évaluer la performance",
        "Code : valider les feuilles de temps",
        "Code : traiter les notes de frais",
        "Code : ordres de mission",
        "Code : suivre les recrutements",
        "Code : consultation et formation"
      ]
    },
    {
      "role": "Directeur des Ressources Humaines",
      "actions": [
        "Planifier une formation",
        "Participer aux évaluations",
        "Consulter les alertes de conformité",
        "Code : budgets de formation",
        "Code : recrutement et intégration",
        "Code : indicateurs et conformité",
        "Code : compétences",
        "Code : consultation",
        "Code : comptes et rôles"
      ]
    },
    {
      "role": "Administrateur des Ressources Humaines",
      "actions": [
        "Créer un employé",
        "Modifier les données des Ressources Humaines",
        "Résilier un employé",
        "Gérer les contrats",
        "Gérer les personnes à charge",
        "Lancer la paie",
        "Consulter les CDD expirants",
        "Alertes de conformité",
        "Déclaration CNPS mensuelle",
        "Code : congés, temps, missions, frais, avances",
        "Code : recrutement, évaluations, formations, budgets, compétences, KPI",
        "Code : médecine du travail",
        "Code : validation de la paie",
        "Code : comptes et rôles"
      ]
    },
    {
      "role": "Recruteur",
      "actions": [
        "Créer un employé à l'embauche",
        "Code : offres et candidatures",
        "Code : intégration",
        "Code : compétences et rôles"
      ]
    },
    {
      "role": "Comptable",
      "actions": [
        "Valider la paie",
        "Ordres de paiement",
        "Approuver une avance",
        "Consulter les bulletins",
        "Code : frais et comptabilité"
      ]
    },
    {
      "role": "Administrateur système",
      "actions": [
        "Comptes de gestion, rôles, audit, organisation",
        "Tous les cas des Ressources Humaines"
      ]
    },
    {
      "role": "Gestionnaire de paie",
      "actions": [
        "Calculer la paie",
        "Rubriques, barèmes, documents, solde de tout compte, saisies",
        "Déclarations sociales et consultation"
      ]
    },
    {
      "role": "Administrateur paie autonome",
      "actions": [
        "Toute la paie, validation comprise (UC-06 à UC-08)"
      ]
    },
    {
      "role": "Médecin du travail",
      "actions": [
        "Visites, certificats, convocations, rapport d'activité",
        "Consulter les employés"
      ]
    }
  ],
  "tips": [
    {
      "title": "Inviter un collaborateur",
      "steps": [
        "Le collaborateur crée d’abord son compte yowauth.",
        "Les Ressources Humaines saisissent la demande d’invitation.",
        "L’administrateur système la valide.",
        "L’organisation envoie l’e-mail, puis le collaborateur accepte."
      ]
    },
    {
      "title": "Traiter une demande en attente",
      "steps": [
        "La coche approuve la demande tout de suite.",
        "Pour la refuser avec un motif, ouvrez la demande."
      ]
    }
  ]
} as const;
