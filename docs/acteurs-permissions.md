# Acteurs, cas d'utilisation, permissions et plateformes (HRM et Paie)

## 0. À retenir

1. **Aucun héritage entre rôles.** Chaque rôle est une liste plate de permissions (`roles_core.role.permissions`).
2. **Le DRH (`HR_DIRECTOR`) est défini dans la démo (V68) et, depuis la correction E1 sur la branche `hrm/payroll`, dans les modèles de rôles du kernel.** Il n'a aucun espace dans le frontend : il arrive dans l'Espace employé et ne peut y mener aucun de ses cas d'utilisation.
3. **Les permissions `hrm:*` de chaque rôle sont incluses dans celles de `HR_ADMIN`** : le DRH en a 27, l'Admin RH 55.
4. **Manager et Comptable/DAF n'ont pas non plus d'espace propre.** Le rôle `HR_CONTROLLER` est supprimé : ses permissions (consultation globale des domaines RH et KPI) sont intégralement couvertes par `HR_ADMIN`.
5. **Avec un seul rôle par compte, l'organisation de démo HRM+Paie n'a aucun écran permettant de valider une paie** (écart E12).
6. **Un cycle de paie ne peut pas atteindre `PAID`, donc pas être clôturé** (écart E14).

## 1. Sources et limites

| Source | Contenu utilisé |
|---|---|
| `KSM_HRM_PayRoll (5).pdf` | chapitres 3, 5, 6 et 7 |
| Frontend `hrm-payroll` | `packages/shared/src/lib/roles.ts`, `sidebar.ts`, routes BFF, pages |
| Kernel `KSM_Kernel_Layer` | contrôleurs et services `hrm-core` et `payroll-core`, `PermissionCatalogService.java` |
| Migrations | V68, V72, V75, V76, V93, V95, V98, V100, V126, V260 |

Limites :
- Les permissions des rôles sont **calculées à partir des migrations**, sans comparaison avec une base en fonctionnement. Un autre tenant, ou un rôle créé avant le seed, peut différer.
- Les comportements décrits viennent de la **lecture du code**. Ils n'ont pas été rejoués à l'écran.

## 2. Plateformes

| Plateforme | Description | Espaces |
|---|---|---|
| Web HRM (`apps/hrm`, PWA) | Next.js | Employé, Administration RH, Médecine du travail, Contrôle de gestion (inaccessible), Administration système |
| Web Paie (`apps/payroll`, PWA) | Next.js | Gestion de la paie |
| API kernel | `/api/v1/hrm/*`, `/api/v1/payroll/*` | sans interface |

Aucune application mobile native n'a été trouvée.

## 3. Nomenclature des permissions

Format : `module:ressource:action`, par exemple `hrm:leave:approve`. À la connexion, une portée peut être ajoutée : `hrm:leave:approve#ORGANIZATION:<id>`. La paie garde le préfixe `hrm:payroll:*`.

| Action | Sens |
|---|---|
| `create` | créer |
| `read` | consulter |
| `update` | modifier |
| `manage` | piloter le cycle de vie (publier, démarrer, clôturer, annuler) |
| `approve` / `validate` | décider (approuver ou rejeter) |
| `run` | préparer et calculer la paie |
| `accept` / `request` | action du salarié sur lui-même (accepter une mission, demander une formation) |
| `terminate`, `suspend`, `reactivate` | cycle de vie de l'employé |
| `fitness` | voir la seule conclusion d'aptitude, sans détail clinique |

Contrôle : `BusinessAccessPolicy.hasPermission` (kernel), puis `requirePermissionRoute` et `useCan` (frontend). Une permission n'en implique pas une autre (`manage` ne donne pas `read`).

### Catalogue

| Permission | Explication | Endpoints principaux |
|---|---|---|
| `hrm:employee:create` | Créer une fiche employé | `POST /api/v1/hrm/employees`, `GET .../check-cnps` |
| `hrm:employee:read` | Consulter les fiches employés (toute l'organisation) | `GET /employees`, `/{id}`, `/profile`, `/timeline` |
| `hrm:employee:update` | Modifier une fiche | `PUT /employees/{id}`, `/photo`, `/personal-info` |
| `hrm:employee:terminate` / `suspend` / `reactivate` | Résilier, suspendre, réactiver | `PUT /employees/{id}/terminate`, `/suspend`, `/reactivate` |
| `hrm:contract:create` / `read` | Créer, consulter les contrats | `/employees/{id}/contracts` |
| `hrm:contract:update` | Renouveler, modifier, résilier un contrat | `.../contracts/{cid}`, `/renew`, `/terminate` |
| `hrm:dependent:create` / `read` | Personnes à charge | `/employees/{id}/dependents` |
| `hrm:onboarding:create` / `read` / `manage` | Tâches d'intégration | `onboarding-tasks` |
| `hrm:recruitment:create` / `read` / `manage` | Offres, candidatures, entretiens | `job-offers`, `applications`, `interviews` |
| `hrm:leave:create` / `read` / `approve` | Demander, consulter, décider les congés | `/leaves`, `/approve`, `/reject` |
| `hrm:timesheet:create` / `read` / `validate` | Feuilles de temps | `timesheets` |
| `hrm:mission:create` / `read` / `manage` / `accept` | Ordres de mission | `mission-orders` |
| `hrm:expense:create` / `read` / `manage` | Notes de frais | rapports de frais, `approve`, `reject`, `reimburse` |
| `hrm:loan:create` / `read` / `approve` | Avances et prêts | `loan-advances` |
| `hrm:medical:create` / `read` | Dossier médical complet | visites, certificats, convocations |
| `hrm:medical:fitness` | Conclusion d'aptitude seulement | `GET /medical/fitness` |
| `hrm:review:create` / `read` / `manage` | Évaluations de performance | `reviews` |
| `hrm:training:create` / `read` / `manage` / `request` | Formations | `trainings`, `enrollments`, `requests` |
| `hrm:budget:create` / `read` / `manage` | Budgets de formation | `training-budgets` |
| `hrm:skill:create` / `read` | Compétences | `skills` |
| `hrm:declaration:create` / `read` / `manage` | Déclarations sociales (RH) | `declarations` |
| `hrm:kpi:create` / `read` | Indicateurs RH | KPI |
| `hrm:payroll:read` | Consulter paie, bulletins, paramètres | `GET /api/v1/payroll/*` |
| `hrm:payroll:run` | Calculer la paie et gérer ses paramètres | `POST /api/v1/payroll/runs`, variables, rubriques |
| `hrm:payroll:validate` | Valider, approuver, payer, clôturer | `/runs/{id}/validate`, `reject`, `approve`, `initiate-payment`, `close` |
| `tenant:admin` | Administration du tenant | comptes de gestion |
| `administration:read` / `write` / `roles:read` / `assignments:write` | Consulter, gérer rôles et affectations | `/api/administration/*` |
| `accounting:read` / `write` / `post` | Comptabilité | accounting-core |

Libre-service sans permission (il suffit d'être connecté) : `/leaves/mine`, `/loan-advances/mine`, `/reviews/me/{id}/acknowledge`, `/api/v1/payroll/my-entries`, profil personnel.

## 4. Correspondance acteurs, rôles et espaces

| Acteur | Rôle (code) | Compte de démo | Espace obtenu |
|---|---|---|---|
| Employé | `EMPLOYEE` | `employee` | HRM : Employé |
| Manager | `MANAGER` | `manager` | HRM : Employé (rôle non reconnu) |
| DRH | `HR_DIRECTOR` | `drh` | HRM : Employé (rôle non reconnu) |
| Admin RH | `HR_ADMIN` | `hr.admin` | HRM : Administration RH |
| Recruteur | `RECRUITER` | `recruiter` | HRM : Administration RH (déduit de `employee:create`) |
| Comptable / DAF | `ACCOUNTANT` | `accountant` | HRM : Employé (rôle non reconnu) |
| Super Admin | `SUPER_ADMIN` | `super.admin` | HRM : Administration système seulement |
| Gestionnaire de paie | `PAYROLL_MANAGER` | `payroll` | Paie |
| Administrateur paie autonome | `PAYROLL_ADMIN` | `payroll.standalone` | Paie |
| Médecin du travail | `OCCUPATIONAL_DOCTOR` | `doctor` | HRM : Médecine du travail |

**Attribution des rôles :** l'administrateur système attribue toutes les fonctions (Admin RH, DRH, Comptable, Gestionnaire de paie, Médecin : un titulaire ; Manager, Recruteur : plusieurs). La délégation au DRH a été écartée : elle sortait des modules HRM et paie. `EMPLOYEE` est attribué automatiquement à la création du compte d'un employé.

Quand le code de rôle n'est pas reconnu, le frontend déduit l'espace (`roles.ts`, `inferRoleSlugFromPermissions`), dans cet ordre : `tenant:admin` donne Administration système ; sinon `employee:create` donne Administration RH ; sinon `payroll:run` donne Paie ; sinon `medical:create` donne Médecin ; sinon Employé.

## 5. Tableaux par acteur

« UC-xx » renvoie au cahier §3.3. « Fig. 3.1 » désigne un cas présent seulement dans le diagramme global. « Code » désigne un cas absent du cahier.

### 5.1 Employé

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| Employé | UC-09 Demander un congé | `hrm:leave:create` : créer une demande<br>`hrm:leave:read` : suivre ses demandes | HRM, Employé, Congés |
| Employé | Fig. 3.1 Consulter le solde de congés | `hrm:leave:read` : lire les soldes | HRM, Employé, Congés |
| Employé | UC-11 Demander une avance | `hrm:loan:create` : créer une demande (l'écran utilise le libre-service `/mine`)<br>`hrm:loan:read` : afficher le menu et suivre | HRM, Employé, Prêts |
| Employé | UC-14 S'inscrire à une formation | `hrm:training:read` : voir le catalogue<br>`hrm:training:request` : demander l'inscription | HRM, Employé, Formations |
| Employé | Fig. 3.1 Consulter ses bulletins | libre-service (aucune permission requise) ; le rôle a aussi `hrm:payroll:read` | HRM, Employé, Bulletins |
| Employé | Code : notes de frais | `hrm:expense:create` : saisir et soumettre<br>`hrm:expense:read` : consulter | HRM, Employé, Frais |
| Employé | Code : feuilles de temps | `hrm:timesheet:create` : saisir et soumettre<br>`hrm:timesheet:read` : consulter | HRM, Employé, Temps |
| Employé | Code : ordres de mission | `hrm:mission:read` : consulter<br>`hrm:mission:accept` : accepter ou refuser | HRM, Employé, Missions |
| Employé | Code : évaluations, compétences, dossier médical, intégration | `hrm:review:read`, `hrm:skill:read`, `hrm:medical:read`, `hrm:onboarding:read` : consulter | HRM, Employé |
| Employé | Code : consultation de fiches | `hrm:employee:read`, `hrm:contract:read`, `hrm:dependent:read` : ouvrent les données de **toute l'organisation** côté API | API |

### 5.2 Manager

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| Manager | UC-10 Approuver ou rejeter un congé | `hrm:leave:approve` : décider<br>`hrm:leave:read` : consulter | API. Aucune file d'attente à l'écran |
| Manager | Fig. 3.1 Consulter le planning d'équipe | `hrm:leave:read` : lire les congés | Non implémenté |
| Manager | UC-15 Évaluer la performance | `hrm:review:create` : ouvrir un bilan<br>`hrm:review:manage` : objectifs, notes, soumission, clôture<br>`hrm:review:read` : consulter | API. L'Espace employé ne montre que ses propres bilans |
| Manager | Code : valider les feuilles de temps | `hrm:timesheet:validate` : valider ou rejeter<br>`hrm:timesheet:read` : consulter | API |
| Manager | Code : traiter les notes de frais | `hrm:expense:manage` : approuver, rejeter, rembourser<br>`hrm:expense:read` : consulter | API |
| Manager | Code : ordres de mission | `hrm:mission:create` : créer<br>`hrm:mission:manage` : piloter<br>`hrm:mission:read` : consulter<br>`hrm:mission:accept` : accepter la sienne | API (ses missions à l'écran) |
| Manager | Code : suivre les recrutements | `hrm:recruitment:read` : consulter<br>`hrm:recruitment:manage` : faire avancer les candidatures | API |
| Manager | Code : consultation et formation | `hrm:employee:read`, `hrm:contract:read`, `hrm:dependent:read`, `hrm:training:read`, `hrm:skill:read` : consulter<br>`hrm:training:request` : demander une formation | HRM, Employé (formations, compétences) |

Le Manager n'a pas `leave:create`, `loan:create`, `expense:create` ni `timesheet:create` : avec ce seul rôle, il ne peut pas agir comme salarié sur ces domaines.

### 5.3 DRH

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| DRH | UC-13 Planifier une formation | `hrm:training:create` : créer<br>`hrm:training:manage` : démarrer, clôturer, inscrire, approuver les demandes<br>`hrm:training:read` : consulter | API. Aucun écran pour le DRH |
| DRH | UC-15 Participer aux évaluations | `hrm:review:create` : ouvrir<br>`hrm:review:manage` : évaluer et clôturer<br>`hrm:review:read` : consulter | API |
| DRH | Fig. 3.1 Consulter les alertes de conformité | aucune permission dédiée | Non implémenté |
| DRH | Code : budgets de formation | `hrm:budget:create` : créer<br>`hrm:budget:manage` : engager, réaliser<br>`hrm:budget:read` : consulter | API |
| DRH | Code : recrutement et intégration | `hrm:recruitment:create` / `read` / `manage` : offres et candidatures<br>`hrm:onboarding:create` / `read` / `manage` : tâches d'intégration | API |
| DRH | Code : indicateurs et conformité | `hrm:kpi:create`, `hrm:kpi:read` : indicateurs<br>`hrm:declaration:read` : déclarations sociales | API |
| DRH | Code : compétences | `hrm:skill:create` : créer<br>`hrm:skill:read` : consulter | HRM, Employé (consultation) |
| DRH | Code : consultation | `hrm:employee:read`, `hrm:contract:read`, `hrm:dependent:read`, `hrm:leave:read`, `hrm:timesheet:read`, `hrm:payroll:read` : consulter<br>`hrm:medical:read` : dossier clinique complet | API ; à l'écran, ses propres congés, temps et dossier |
| DRH | Code : comptes et rôles | `administration:read`, `administration:roles:read` : consulter<br>`administration:assignments:write` : affecter des rôles | API |

Le DRH n'a ni `leave:approve`, ni `leave:create`, ni `training:request`, ni `mission:accept`.

### 5.4 Admin RH

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| Admin RH | UC-01 Créer un employé | `hrm:employee:create` : créer la fiche | HRM, Admin RH, Employés |
| Admin RH | UC-02 Modifier les données RH | `hrm:employee:update` : modifier | HRM, Admin RH, Employés |
| Admin RH | UC-03 Résilier un employé | `hrm:employee:terminate` : résilier (aussi `suspend`, `reactivate`) | HRM, Admin RH, Employés |
| Admin RH | UC-04 Gérer les contrats | `hrm:contract:create` : créer<br>`hrm:contract:read` : consulter<br>`hrm:contract:update` : modifier, renouveler, résilier (corrigé, E5) | HRM, Admin RH, Contrats |
| Admin RH | UC-05 Gérer les personnes à charge | `hrm:dependent:create` : ajouter<br>`hrm:dependent:read` : consulter | HRM, Admin RH, fiche employé |
| Admin RH | UC-06 Lancer la paie | `hrm:payroll:run` : calculer<br>`hrm:payroll:read` : consulter | **API seulement** : pas de menu paie en HRM, accès refusé à l'app Paie |
| Admin RH | Fig. 3.1 Consulter les CDD expirants | `hrm:contract:read` : consulter | HRM, tableau de bord et liste des contrats |
| Admin RH | Fig. 3.1 Alertes de conformité | aucune permission dédiée | Non implémenté |
| Admin RH | Fig. 3.1 Déclaration CNPS mensuelle | `hrm:declaration:create` : créer<br>`hrm:declaration:manage` : générer, soumettre, acquitter<br>`hrm:declaration:read` : consulter | HRM, Admin RH, Déclarations |
| Admin RH | Code : congés, temps, missions, frais, avances | `hrm:leave:approve`, `hrm:timesheet:validate`, `hrm:loan:approve` : décider<br>`hrm:mission:create`, `hrm:mission:manage`, `hrm:expense:manage` : piloter<br>et les `read` correspondants | HRM, Admin RH |
| Admin RH | Code : recrutement, évaluations, formations, budgets, compétences, KPI | `create` / `manage` / `read` de chaque ressource | HRM, Admin RH (KPI « bientôt disponible ») |
| Admin RH | Code : médecine du travail | `hrm:medical:create` : saisir<br>`hrm:medical:read` : dossier complet | HRM, Admin RH, Médical |
| Admin RH | Code : validation de la paie | `hrm:payroll:validate` : valider et payer | API seulement |
| Admin RH | Code : comptes et rôles | `administration:read` / `write` / `roles:read` / `assignments:write` : rôles et affectations | API |

L'Admin RH possède les 55 permissions `hrm:*`, y compris celles du libre-service.

### 5.5 Recruteur

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| Recruteur | UC-01 Créer un employé à l'embauche | `hrm:employee:create` : créer<br>`hrm:employee:read` : consulter<br>`hrm:contract:create`, `hrm:contract:read` : contrat initial | HRM, Admin RH, Employés |
| Recruteur | Code : offres et candidatures | `hrm:recruitment:create` / `read` / `manage` : offres et pipeline | HRM, Admin RH, Recrutement |
| Recruteur | Code : intégration | `hrm:onboarding:create` / `read` / `manage` : tâches d'intégration | HRM, Admin RH, Intégration (voir E19) |
| Recruteur | Code : compétences et rôles | `hrm:skill:read` : consulter<br>`administration:read`, `administration:roles:read`, `administration:assignments:write` : rôles | HRM, Admin RH ; API |

### 5.6 Comptable / DAF

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| Comptable / DAF | UC-07 Valider la paie | `hrm:payroll:validate` : valider, rejeter, approuver<br>`hrm:payroll:read` : consulter | API seulement |
| Comptable / DAF | UC-08 Ordres de paiement | `hrm:payroll:validate` : lancer le paiement | API seulement |
| Comptable / DAF | UC-12 Approuver une avance | `hrm:loan:approve` : décider<br>`hrm:loan:read` : consulter | API seulement (à l'écran : ses propres prêts) |
| Comptable / DAF | Fig. 3.1 Consulter les bulletins | `hrm:payroll:read` : consulter | API seulement |
| Comptable / DAF | Code : frais et comptabilité | `hrm:expense:manage`, `hrm:expense:read` : traiter les frais<br>`accounting:read` / `write` / `post` : écritures | API |

### 5.7 Acteurs présents dans le code mais absents du cahier

| Acteur | Cas d'utilisation | Permissions (nomenclature : explication) | Plateforme |
|---|---|---|---|
| Super Admin | Comptes de gestion, rôles, audit, organisation | `tenant:admin` : administrer le tenant<br>`administration:*` : rôles et audit<br>`organizations:write`, `settings:read` / `write` : organisation | HRM, Administration système |
| Super Admin | Tous les cas RH | les 55 permissions `hrm:*` | API seulement : son espace ne contient pas d'écran RH |
| Gestionnaire de paie | UC-06 Calculer la paie | `hrm:payroll:run` : calculer<br>`hrm:payroll:read` : consulter | Paie : cycles, variables, rappels |
| Gestionnaire de paie | Rubriques, barèmes, documents, solde de tout compte, saisies | `hrm:payroll:run` : gérer<br>`hrm:payroll:read` : consulter | Paie |
| Gestionnaire de paie | Déclarations sociales et consultation | `hrm:declaration:create` / `manage` / `read` : déclarations<br>`hrm:kpi:read`, `hrm:employee:read`, `hrm:contract:read`, `hrm:dependent:read`, `hrm:leave:read`, `hrm:timesheet:read`, `hrm:expense:read`, `hrm:loan:read` : consulter | Paie (déclarations) ; API |
| Administrateur paie autonome | Toute la paie, validation comprise (UC-06 à UC-08) | `hrm:payroll:read`, `hrm:payroll:run`, `hrm:payroll:validate` | Paie, dont la gestion locale des employés |
| Médecin du travail | Visites, certificats, convocations, rapport d'activité | `hrm:medical:create` : saisir<br>`hrm:medical:read` : dossier complet | HRM, Médecine du travail |
| Médecin du travail | Consulter les employés | `hrm:employee:read`, `hrm:contract:read`, `hrm:dependent:read` : consulter | HRM, Médecine du travail |

### 5.8 Acteurs système

| Acteur | Cas d'utilisation | Permissions | Plateforme |
|---|---|---|---|
| Planificateur | Acquisition des congés (DS-HRM-06) | aucune (tâche interne) ; relance manuelle : `hrm:leave:approve` | Kernel, passage quotidien à 02 h, un crédit par mois |
| accounting-core | Écritures de paie | aucune (événement `PAYROLL_ACCOUNTING_ENTRY`) | Kernel |
| treasury-core | Exécuter les ordres de paiement (UC-08) | le retour de paiement exige `hrm:payroll:validate` | Aucun consommateur de `PAYMENT_ORDER_CREATED` trouvé dans le dépôt |

## 6. Matrice rôles x permissions

Colonnes : SA = Super Admin, ADM = Admin RH, DRH, MGR = Manager, EMP = Employé, REC = Recruteur, MED = Médecin, CTL = Contrôleur, CPT = Comptable, GP = Gestionnaire de paie, PA = Paie autonome.

| Permission | SA | ADM | DRH | MGR | EMP | REC | MED | CTL | CPT | GP | PA |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `hrm:budget:create` | X | X | X |  |  |  |  |  |  |  |  |
| `hrm:budget:manage` | X | X | X |  |  |  |  |  |  |  |  |
| `hrm:budget:read` | X | X | X |  |  |  |  | X |  |  |  |
| `hrm:contract:create` | X | X |  |  |  | X |  |  |  |  |  |
| `hrm:contract:read` | X | X | X | X | X | X | X | X |  | X |  |
| `hrm:contract:update` | X | X |  |  |  |  |  |  |  |  |  |
| `hrm:declaration:create` | X | X |  |  |  |  |  |  |  | X |  |
| `hrm:declaration:manage` | X | X |  |  |  |  |  |  |  | X |  |
| `hrm:declaration:read` | X | X | X |  |  |  |  | X |  | X |  |
| `hrm:dependent:create` | X | X |  |  |  |  |  |  |  |  |  |
| `hrm:dependent:read` | X | X | X | X | X |  | X | X |  | X |  |
| `hrm:employee:create` | X | X |  |  |  | X |  |  |  |  |  |
| `hrm:employee:reactivate` | X | X |  |  |  |  |  |  |  |  |  |
| `hrm:employee:read` | X | X | X | X | X | X | X | X |  | X |  |
| `hrm:employee:suspend` | X | X |  |  |  |  |  |  |  |  |  |
| `hrm:employee:terminate` | X | X |  |  |  |  |  |  |  |  |  |
| `hrm:employee:update` | X | X |  |  |  |  |  |  |  |  |  |
| `hrm:expense:create` | X | X |  |  | X |  |  |  |  |  |  |
| `hrm:expense:manage` | X | X |  | X |  |  |  |  | X |  |  |
| `hrm:expense:read` | X | X |  | X | X |  |  | X | X | X |  |
| `hrm:kpi:create` | X | X | X |  |  |  |  | X |  |  |  |
| `hrm:kpi:read` | X | X | X |  |  |  |  | X |  | X |  |
| `hrm:leave:approve` | X | X |  | X |  |  |  |  |  |  |  |
| `hrm:leave:create` | X | X |  |  | X |  |  |  |  |  |  |
| `hrm:leave:read` | X | X | X | X | X |  |  | X |  | X |  |
| `hrm:loan:approve` | X | X |  |  |  |  |  |  | X |  |  |
| `hrm:loan:create` | X | X |  |  | X |  |  |  |  |  |  |
| `hrm:loan:read` | X | X |  |  | X |  |  | X | X | X |  |
| `hrm:medical:create` | X | X |  |  |  |  | X |  |  |  |  |
| `hrm:medical:fitness` |  |  |  |  |  |  |  |  |  |  |  |
| `hrm:medical:read` | X | X | X |  | X |  | X | X |  |  |  |
| `hrm:mission:accept` | X | X |  | X | X |  |  |  |  |  |  |
| `hrm:mission:create` | X | X |  | X |  |  |  |  |  |  |  |
| `hrm:mission:manage` | X | X |  | X |  |  |  |  |  |  |  |
| `hrm:mission:read` | X | X |  | X | X |  |  | X |  |  |  |
| `hrm:onboarding:create` | X | X | X |  |  | X |  |  |  |  |  |
| `hrm:onboarding:manage` | X | X | X |  |  | X |  |  |  |  |  |
| `hrm:onboarding:read` | X | X | X |  | X | X |  | X |  |  |  |
| `hrm:payroll:read` | X | X | X |  | X |  |  | X | X | X | X |
| `hrm:payroll:run` | X | X |  |  |  |  |  |  |  | X | X |
| `hrm:payroll:validate` | X | X |  |  |  |  |  |  | X |  | X |
| `hrm:recruitment:create` | X | X | X |  |  | X |  |  |  |  |  |
| `hrm:recruitment:manage` | X | X | X | X |  | X |  |  |  |  |  |
| `hrm:recruitment:read` | X | X | X | X |  | X |  | X |  |  |  |
| `hrm:review:create` | X | X | X | X |  |  |  |  |  |  |  |
| `hrm:review:manage` | X | X | X | X |  |  |  |  |  |  |  |
| `hrm:review:read` | X | X | X | X | X |  |  | X |  |  |  |
| `hrm:skill:create` | X | X | X |  |  |  |  |  |  |  |  |
| `hrm:skill:read` | X | X | X | X | X | X |  | X |  |  |  |
| `hrm:timesheet:create` | X | X |  |  | X |  |  |  |  |  |  |
| `hrm:timesheet:read` | X | X | X | X | X |  |  | X |  | X |  |
| `hrm:timesheet:validate` | X | X |  | X |  |  |  |  |  |  |  |
| `hrm:training:create` | X | X | X |  |  |  |  |  |  |  |  |
| `hrm:training:manage` | X | X | X |  |  |  |  |  |  |  |  |
| `hrm:training:read` | X | X | X | X | X |  |  | X |  |  |  |
| `hrm:training:request` | X | X |  | X | X |  |  |  |  |  |  |
| **Total `hrm:*`** | 55 | 55 | 27 | 21 | 20 | 11 | 5 | 19 | 6 | 13 | 3 |

## 7. Relations entre rôles (existant)

**Aucun héritage n'est défini.** Preuves :
- `roles_core.role` (V1, V16) a `code`, `name`, `permissions text[]`, `scope_type` : aucune colonne parent.
- `Role.java` (roles-core) ne porte aucune référence à un autre rôle.
- Le clonage d'un rôle copie ses permissions une fois, sans lien avec l'original.

Les seules relations sont des **inclusions de fait**, calculées sur les permissions `hrm:*` :

![Relations de fait](diagrammes/acteurs/relations-de-fait.svg)

| Constat | Conséquence |
|---|---|
| `SUPER_ADMIN` et `HR_ADMIN` ont le même ensemble `hrm:*` | La différence porte sur l'administration |
| Chaque autre rôle est inclus dans `HR_ADMIN` | L'Admin RH peut faire tout ce que fait le DRH, avec 28 permissions de plus |
| `MANAGER` et `HR_DIRECTOR` ne s'incluent pas | Le Manager approuve les congés, pas le DRH ; le DRH gère formations et budgets, pas le Manager |
| `EMPLOYEE` n'est inclus que dans `HR_ADMIN` et `SUPER_ADMIN` | Manager, DRH, Recruteur et autres ne peuvent ni demander de congé ni saisir de temps ou de frais |

Pour juger les droits, il faut lire la matrice (§6) rôle par rôle : aucun droit ne se déduit d'une position hiérarchique.

## 8. Diagrammes d'activité UC-01 à UC-15

Les diagrammes sont de **niveau analyse** : ils décrivent le scénario métier du cahier, sans élément d'implémentation ni d'infrastructure. Chaque couloir associe un acteur au système (« Acteur : Système HRM », ou « Système Payroll » pour la paie, UC-06 à UC-08). La permission et les différences constatées dans le code sont indiquées dans le texte, autour de chaque diagramme.

### UC-01 : Créer un employé
Permission : `hrm:employee:create`. Plateforme : HRM, Admin RH.

![UC-01](diagrammes/activite/uc-01-creer-employe.svg)

Dans le code : le contrat initial est facultatif ; seul `EMPLOYEE_CREATED` est publié ; un profil financier tiers est aussi créé ; un numéro CNPS en double est refusé.

### UC-02 : Modifier les données RH
Permission : `hrm:employee:update`. Plateforme : HRM, Admin RH.

![UC-02](diagrammes/activite/uc-02-modifier-employe.svg)

Dans le code : le statut `TERMINATED` n'est pas vérifié (`Employee.update`), contrairement à la précondition du cahier.

### UC-03 : Résilier un employé
Permission : `hrm:employee:terminate`. Plateforme : HRM, Admin RH.

![UC-03](diagrammes/activite/uc-03-resilier-employe.svg)

Dans le code : conforme sur le statut et le contrat ; le service ne publie pas d'événement.

### UC-04 : Gérer les contrats
Permissions : `hrm:contract:create`, `hrm:contract:update`. Plateforme : HRM, Admin RH.

![UC-04](diagrammes/activite/uc-04-gerer-contrats.svg)

Dans le code : renouvellement, résiliation et modification sont ouverts à l'Admin RH depuis la correction E5 (V261) ; aucun appel n'attache un document à un contrat existant.

### UC-05 : Gérer les personnes à charge
Permission : `hrm:dependent:create`. Plateforme : HRM, Admin RH.

![UC-05](diagrammes/activite/uc-05-personnes-a-charge.svg)

Dans le code : pas de certificat à l'ajout ; la majoration vaut 2 jours par an et par enfant de **moins de 6 ans**, sans plafond (cahier : moins de 14 ans, plafonnée).

### UC-06 : Lancer la paie
Permission : `hrm:payroll:run`. Plateforme : Paie.

![UC-06](diagrammes/activite/uc-06-calcul-paie.svg)

Dans le code : `POST /api/v1/payroll/runs` (cahier : `/api/v1/hrm/payroll/run`) ; un cycle existant est recalculé tant qu'il n'est pas `VALIDATED` (cahier : erreur 409) ; l'Admin RH a le droit mais pas d'écran.

### UC-07 : Valider la paie
Permission : `hrm:payroll:validate`. Plateforme : Paie.

![UC-07](diagrammes/activite/uc-07-valider-paie.svg)

Dans le code : le rejet donne `REJECTED` (cahier : `DRAFT`) ; la validation accepte `CALCULATED` ou `REVIEW` ; deux étapes s'ajoutent, `approve` (publie l'écriture comptable) puis `initiate-payment` (publie les ordres de paiement).

### UC-08 : Ordres de paiement
Permission : `hrm:payroll:validate`. Plateforme : API et Paie.

![UC-08](diagrammes/activite/uc-08-ordres-paiement.svg)

Dans le code : les ordres partent à `initiate-payment`, pas à la validation ; le retour de paiement met à jour le bulletin seulement ; le cycle ne passe pas à `PAID`.

### UC-09 : Demander un congé
Permission : `hrm:leave:create`. Plateforme : HRM, Employé.

![UC-09](diagrammes/activite/uc-09-demander-conge.svg)

Dans le code : le solde n'est contrôlé que pour le congé annuel ; le « manager » résolu est **l'employé lui-même** (`ActorCoreHrmActorPort.resolveManager`).

### UC-10 : Approuver ou rejeter un congé
Permission : `hrm:leave:approve`. Plateforme : HRM, Admin RH (pas d'écran pour le Manager).

![UC-10](diagrammes/activite/uc-10-traiter-conge.svg)

Dans le code : aucun contrôle d'équipe, tout porteur de la permission décide toute demande ; le rejet ne publie pas d'événement ; le solde n'est débité que pour le congé annuel.

### UC-11 : Demander une avance
Permission : libre-service. Plateforme : HRM, Employé.

![UC-11](diagrammes/activite/uc-11-demander-avance.svg)

Dans le code : **le plafond n'est pas contrôlé** (`LoanAdvanceService` calcule le cumul sans l'utiliser).

### UC-12 : Approuver une avance
Permission : `hrm:loan:approve`. Plateforme : HRM, Admin RH (pas d'écran pour le Comptable).

![UC-12](diagrammes/activite/uc-12-approuver-avance.svg)

Dans le code : conforme à UC-12 (`PENDING` vers `IN_REPAYMENT`). Le cahier se contredit : sa machine à états (§5.4) passe par `APPROVED`.

### UC-13 : Planifier une formation
Permission : `hrm:training:create`. Plateforme : HRM, Admin RH (pas d'écran pour le DRH).

![UC-13](diagrammes/activite/uc-13-planifier-formation.svg)

Dans le code : conforme (statut `PLANNED`).

### UC-14 : S'inscrire à une formation
Permissions : `hrm:training:request` (salarié), `hrm:training:manage` (décision). Plateforme : HRM, Employé.

![UC-14](diagrammes/activite/uc-14-inscription-formation.svg)

Dans le code : le salarié crée une **demande** (`PENDING`) qui doit être approuvée avant l'inscription ; **aucun écran ne permet de l'approuver** ; le Manager n'a pas `training:manage` ; le nombre de places n'est pas contrôlé.

### UC-15 : Évaluation de performance
Permissions : `hrm:review:create`, `hrm:review:manage`. Plateforme : HRM, Admin RH.

![UC-15](diagrammes/activite/uc-15-evaluation.svg)

Dans le code : mêmes statuts que le cahier ; l'identité de l'évaluateur est fournie par le client ; Manager et DRH n'ont pas d'écran.

## 9. Écarts entre le cahier et le code

K = `KSM_Kernel_Layer`, F = `hrm-payroll`.

| N° | Écart | Cahier | Code | Impact |
|---|---|---|---|---|
| E1 | **Corrigé** (branche `hrm/payroll`, non commité) : le DRH n'était défini que dans le seed | Table 3.1, UC-13, UC-15 | K `AdministrationApplicationService` : modèle `HR_DIRECTOR`, mêmes droits que la démo | Un tenant existant sans DRH l'obtient par `POST /api/administration/roles/defaults` |
| E2 | Aucun héritage ni relation entre acteurs | Fig. 3.1 sans généralisation | K `V1__baseline.sql`, `Role.java` | Droits illisibles sans la matrice |
| E3 | **Partiellement corrigé** (branche `hrm/payroll`, non commité) : Manager, DRH, Recruteur, Comptable. L'admin système peut les voir et les attribuer (DRH et Comptable : un titulaire ; Manager et Recruteur : plusieurs). **Reste** : leurs espaces et écrans | Table 3.1 | F `roles.ts` (`MANAGEMENT_FUNCTION_CODES`, `SINGLE_HOLDER_FUNCTION_CODES`), routes et écrans `admin` | Manager, DRH et Comptable arrivent encore dans l'Espace employé |
| E4 | Espace Contrôleur inaccessible | absent | F `roles.ts:169-188` | Pages jamais atteintes |
| E5 | **Corrigé** (branche `hrm/payroll`, non commité) : `hrm:contract:update` n'était accordée à personne | UC-04 | K catalogue, modèles RH et migration `V261__hrm_contract_update_permission.sql` | Effectif au prochain démarrage du kernel (puis reconnexion) |
| E6 | **Corrigé** (branche `hrm/payroll`, non commité) : `hrm:medical:fitness` accordée à HR_ADMIN, SUPER_ADMIN, ORGANIZATION_ADMIN, HR_DIRECTOR | absent | K `AdministrationApplicationService.java` + migration `V262__hrm_medical_permissions.sql` | `/medical/fitness` accessible |
| E7 | **Corrigé** (branche `hrm/payroll`, non commité) : DRH n'a plus `hrm:medical:read` (clinique) ; remplacé par `hrm:medical:fitness` (aptitude) | absent | K `AdministrationApplicationService.java` + migration `V262__hrm_medical_permissions.sql` | Données cliniques non exposées au DRH |
| E8 | L'Employé lit les données de toute l'organisation | « ses bulletins » | K contrôleurs `employees`, `payroll` (pas de portée SELF) | Salaires et dossiers exposés |
| E9 | Aucun contrôle manager et équipe | « congés de son équipe » | K `LeaveService.approveLeave` | Approbation hors équipe possible |
| E10 | **Corrigé** (branche `hrm/payroll`, non commité) : `resolveManager()` lit le `managerId` de l'employé et résout son acteur | UC-09 étape 4 | K `ActorCoreHrmActorPort.java` + injection `EmployeeRepository` | Circuit de validation correct |
| E11 | **Corrigé** (branche `hrm/payroll`, non commité) : section « Paie » ajoutée dans la sidebar Admin RH (`hrm:payroll:read`) + page `/hr-admin/payroll` avec lien vers l'app Paie | UC-06 | F `sidebar.ts` + `hr-admin/payroll/page.tsx` | Admin RH accède aux cycles de paie |
| E12 | **Corrigé** via E11 + E13 : Admin RH a désormais un point d'entrée paie dans l'app HRM, et le template PAYROLL_MANAGER ne garde plus `validate` (aligné sur seed V98) | UC-07 (Comptable) | F sidebar + K template | Cycle de validation accessible |
| E13 | **Corrigé** (branche `hrm/payroll`, non commité) : `hrm:payroll:validate` retiré du template PAYROLL_MANAGER | absent | K `AdministrationApplicationService.java` constante `PAYROLL_PERMISSIONS` | Templates et seeds alignés |
| E14 | **Corrigé** (branche `hrm/payroll`, non commité) : `handlePaymentCallback` appelle `run.markPaid()` quand toutes les entries sont PAID | machine à états §5.2 | K `PayrollRunService.java` | Cycle passe à `PAID` puis `CLOSED` |
| E15 | **Corrigé** (branche `hrm/payroll`, non commité) : plafond `hrm.loan.max-active-amount` (défaut 500 000 FCFA) rejeté si dépassé | UC-11 | K `LoanAdvanceService.java` | Endettement limité |
| E16 | **Corrigé** (branche `hrm/payroll`, non commité) : panel demandes de formation avec boutons Approuver/Rejeter dans l'espace Admin RH | UC-14 | F `training-requests-panel.tsx` + BFF routes `approve/` `reject/` + page `hr-admin/trainings/page.tsx` | Demandes traitables depuis l'interface |
| E17 | **Corrigé** (branche `hrm/payroll`, non commité) : limite d'âge enfants 6 → 14 ans | DS-HRM-06 | K `LeaveAccrualService.java` constante `CHILD_AGE_LIMIT` | Soldes alignés sur le code du travail camerounais |
| E18 | **Corrigé** (branche `hrm/payroll`, non commité) : espace Manager créé avec planning d'équipe (grille mois × collaborateur) et alertes de conformité (contrats expirants + visites médicales) | Fig. 3.1, Table 3.1 | F `manager/layout.tsx`, `manager/team-schedule/`, `manager/compliance-alerts/`, BFF `employees/team`, `leaves/team`, `team/compliance`, lib `contract-alerts.ts` | Planning et alertes fonctionnels pour le Manager |
| E19 | **Corrigé** (branche `hrm/payroll`, non commité) : écran onboarding Admin RH remplacé par `OnboardingAdminPanel` (sélecteur employé + tâches) | absent | F `onboarding-admin-panel.tsx` + `hr-admin/recruitment/onboarding/page.tsx` | Suivi des recrues fonctionnel |
| E20 | **Corrigé** (branche `hrm/payroll`, non commité) : `/api/v1/payroll` mappé vers `PlatformServiceCode.PAYROLL` | absent | K `PlatformServiceRouteResolver.java` | Abonnement Paie vérifié |
| E21 | **Corrigé** (branche `hrm/payroll`, non commité) : `dashboard/page.tsx` des deux apps détecte un slug cross-app et affiche un message d'orientation avec lien vers la bonne app | absent | F `apps/hrm/dashboard/page.tsx` + `apps/payroll/dashboard/page.tsx` | Erreur 404 remplacée par page d'orientation |
| E22 | **Corrigé** (branche `hrm/payroll`, non commité) : 6 pages remplacent `.includes()` brut par `hasPermission()` | absent | F `expenses/page.tsx`, `expenses/new/page.tsx`, `leaves/page.tsx`, `loans/page.tsx`, `mission-orders/page.tsx`, `mission-orders/new/page.tsx`, `timesheets/page.tsx` | Checks strippent correctement le suffixe `#ORGANIZATION:<uuid>` |
| E23 | **Corrigé** (branche `hrm/payroll`, non commité) : ucBadge retirés de `PageHeader` et de ~60 composants + clés i18n | §3.3 | F `page-header.tsx`, composants, fichiers i18n | Numéros d'UC ne polluent plus l'interface |
| E24 | **Corrigé** (branche `hrm/payroll`, non commité) : stepper renommé « Vérif. Admin RH » et « Approbation Comptable » | UC-07 : Comptable | F `payroll-status.ts`, i18n `fr/payroll.json`, `en/payroll.json` | Labels alignés sur le cahier |
| E-LOGIN | **Corrigé** (branche `hrm/payroll`, non commité) : comptes multi-organisation obtenaient « not found » / « tenant not found » | Connexion multi-org | F `login/route.ts`, `select-context/route.ts` (hrm + payroll) : le BFF detecte N > 1 orgs via les permissions scopees et redirige vers `/select-context` ; le BFF ne transmet plus l'`organizationId` au kernel `select-context` et configure le workspace dans la session BFF | Connexion multi-org fonctionnelle avec selecteur d'organisation |
