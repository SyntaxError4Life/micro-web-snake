/*
 * ===== Code pour les couleurs du jeu =====
 * https://www.w3schools.com/howto/howto_js_rangeslider.asp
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

/*
 * ===== Code pour la démo =====
 */

// Appelé une fois que le WASM est chargé et prêt.
function init() {
    const form   = document.getElementById("form");
    const aInput = document.getElementById("a");
    const bInput = document.getElementById("b");
    const result = document.getElementById("result");

    // Réserve 4 octets dans la mémoire WASM pour y écrire le résultat.
    // Retourne un entier : l'adresse de cette zone.
    const rPtr = Module._malloc(4);

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        // Lecture des deux champs, 0 si vide ou invalide.
        const a = parseInt(aInput.value, 10) || 0;
        const b = parseInt(bInput.value, 10) || 0;

        // Appel C : le résultat est écrit à l'adresse rPtr, pas retourné.
        Module._add(a, b, rPtr);

        // Lecture du résultat dans la mémoire WASM.
        // rPtr >> 2 convertit l'adresse en octets vers un index de int32.
        result.textContent = Module.HEAP32[rPtr >> 2];
    });
}

// La glue appelle cette fonction quand le module est initialisé.
Module.onRuntimeInitialized = init;