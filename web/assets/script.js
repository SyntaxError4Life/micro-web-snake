/*
 * ===== Code pour les couleurs du jeu =====
 */

/* Récupère les éléments de la page */
const barreSerpent  = document.getElementById("barre-serpent");
const apercuSerpent = document.getElementById("apercu-serpent");
const barrePomme    = document.getElementById("barre-pomme");
const apercuPomme   = document.getElementById("apercu-pomme");

/* Met à jour la couleur du cadre à côté de la barre */
const majCouleur = (barre, apercu) => {
    apercu.style.background = "hsl(" + barre.value + ", 70%, 50%)";
};

/* À chaque déplacement de la barre */
barreSerpent.oninput = () => majCouleur(barreSerpent, apercuSerpent);
barrePomme.oninput   = () => majCouleur(barrePomme, apercuPomme);

/* Couleur affichée au chargement de la page */
majCouleur(barreSerpent, apercuSerpent);
majCouleur(barrePomme, apercuPomme);