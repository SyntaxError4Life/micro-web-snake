# Snake WASM : notes de projet

Un Snake joué dans une page web. La logique (déplacement, collisions, pomme,
score) est en C compilé en WebAssembly. Le JS ne fait que trois choses :
envoyer les touches au C, appeler la mise à jour une fois par seconde, et
afficher la grille. Aucune règle du jeu côté JS.

## Arborescence

```
.
├── LICENSE
├── makefile
├── perso
│   └── doc.md
├── src.c
└── web
    ├── assets
    │   ├── script.js
    │   └── style.css
    ├── game
    │   └── index.html
    └── index.html
```

`script.js` est notre code manuel (boucle, inputs, rendu). La glue Emscripten est générée à côté, dans `web/assets/snake.js` et `snake.wasm`.

## Compilation

Emscripten, parce qu'on veut la libc standard et le glue tout fait.

```
emcc src.c -o web/assets/snake.js \
  -s EXPORTED_FUNCTIONS='["_update","_get_grid_ptr","_get_head_ptr","_reset"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap"]' \
  -s INITIAL_MEMORY=<taille fixe>
```

Pas de `ALLOW_MEMORY_GROWTH`. La grille a une taille connue à la compilation, la mémoire ne bouge jamais, donc la vue `Int32Array` créée au démarrage reste valide toute la partie. `INITIAL_MEMORY` est dimensionné pour le runtime plus la grille, et ne change pas.

Makefile (cibles `all` et `clean`) : voir plus bas.

## Côté C

Deux globaux, exposés par pointeur :

```c
#include <stdint.h>

#define WIDTH  20
#define HEIGHT 20

// Grille plate, taille fixe : le JS peut garder sa vue Int32Array.
static int32_t grid[WIDTH * HEIGHT];

// Valeur de la tête, lue par le JS pour la couleur.
static int32_t head_value;

// CELL(x, y) plutôt que grid[y * WIDTH + x].
#define CELL(x, y) grid[(y) * WIDTH + (x)]

int32_t* get_grid_ptr(void) { return grid; }
int32_t* get_head_ptr(void) { return &head_value; }
```

Grille plate plutôt que `[HEIGHT][WIDTH]` : en mémoire c'est exactement la même chose (row-major), mais le pointeur exposé reste un `int32_t*` simple et la macro `CELL` garde le code lisible.

Le contrat d'appel :

```c
/*  Modifie la grille en place. input : 1, 2, 3 ou 4.
    Retour : 0 ou 1, négatif si mort. */
int update(int32_t *grid, int input) {
    // logique du serpent
    return 0;
}
```

`input` vaut 1, 2, 3 ou 4. `head_value` est maintenue par le C (c'est lui qui fait avancer le serpent), le JS ne fait que la lire.

Reset :

```c
// Remise à zéro, appelée au démarrage et au redémarrage.
void reset(void) {
    ...
}
```

Remet la grille à zéro, replace le serpent à sa position de départ, remet `head_value` à sa valeur initiale. Appelé au démarrage et au redémarrage.

## Frontière C et JS

Rien n'est accessible avant `Module.onRuntimeInitialized`. Avant ça, `HEAP32` n'existe pas encore.

```js
const gridPtr = Module._get_grid_ptr();
const grid    = new Int32Array(Module.HEAP32.buffer, gridPtr, WIDTH * HEIGHT);
const headPtr = Module._get_head_ptr();
```

`grid` n'est pas une copie : c'est une vue sur la même mémoire que celle du C.

Le C écrit `grid[i]`, le JS le lit immédiatement, et inversement. Pas de recopie à chaque tick.

`head_value` se lit avec `Module.HEAP32[headPtr >> 2]` (décalage de 2 parce
qu'un `int32` fait 4 octets).

## Inputs

`keydown` sur `window`. On mappe vers 1, 2, 3 ou 4 et on garde seulement le dernier dans `lastInput`. Il n'est jamais remis à zéro après l'appel : tant qu'aucune nouvelle touche n'arrive, on renvoie la même valeur.

`event.code` plutôt que `event.key`, pour être indépendant du layout clavier.

Ignorer les événements IME : `if (event.isComposing || event.keyCode === 229) return;`.

## Boucle

Un appel `_update` par seconde, le rendu suit chaque appel.

```
INITIALISATION
  attendre onRuntimeInitialized
  gridPtr, grid, headPtr
  lastInput = 0
  Module._reset()
  brancher keydown sur lastInput
  démarrer le minuteur (1 s)

TICK
  ret = Module._update(gridPtr, lastInput)

  si ret < 0 :
      afficher la grille une dernière fois
      arrêter le minuteur
      attendre un redémarrage
      sortir

  afficher la grille
```

Démarrage : `_reset()` puis minuteur.

Arrêt : `_update` renvoie une valeur négative. Dernier affichage, minuteur stoppé, la grille reste lisible (état final visible).

Redémarrage : un événement (touche ou bouton) appelle `_reset()` et relance le minuteur. Le minuteur ne tourne pas pendant l'état mort.

## Affichage

Convention de la grille :

| valeur | sens |
|---|---|
| `0` | case vide, noir |
| `-1` | pomme |
| `head_value` | tête, couleur pleine |
| entre `0` et `head_value` | queue, gradient vers le noir |

Le JS parcourt la liste plate, calcule `x` et `y`, choisit la couleur et place un `█` (U+2588) à la position. Il ne cherche pas la tête dans la grille : il lit `head_value`, c'est le C qui la maintient. Le JS ne fait aucune analyse, juste de l'affichage.

```js
const headValue = Module.HEAP32[headPtr >> 2];
for (let i = 0; i < WIDTH * HEIGHT; i++) {
    const v = grid[i];
    // couleur selon v et headValue
}
```

Le conteneur de grille est remplacé à chaque tick : on construit les `WIDTH * HEIGHT` cellules et on injecte le tout. À 1 Hz, le coût est négligeable. Si un jour ça coince, on gardera les cellules et on ne changera que `style.color`.

CSS : police monospace, `line-height` et `letter-spacing` réglés pour que les `█` forment une grille sans trous.

## Makefile

```makefile
# Compilateur C vers WASM
EMCC     := emcc

# Fichier source C
SRC      := src.c

# Fichiers générés par Emscripten
OUT_JS   := web/assets/snake.js
OUT_WASM := web/assets/snake.wasm

# Options de compilation
EMFLAGS := \
  -s EXPORTED_FUNCTIONS='["_update","_get_grid_ptr","_get_head_ptr","_reset"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap"]' \
  -s INITIAL_MEMORY=<taille fixe>

# Cible par défaut
all: $(OUT_JS)

# Compile le C en JS + WASM
$(OUT_JS): $(SRC)
	$(EMCC) $(SRC) -o $(OUT_JS) $(EMFLAGS)

# Supprime les fichiers générés
clean:
	rm -f $(OUT_JS) $(OUT_WASM)

.PHONY: all clean
```

## Sources

Récupérées via une recherche, à revérifier au besoin.

1. MDN, Loading and running WebAssembly code
   https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Loading_and_running
   Les trois façons de charger un `.wasm`. Utile si on n'utilise pas la glue.

2. MDN, WebAssembly.Memory
   https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory
   `buffer`, `grow()`. La mémoire est toujours little-endian.

3. Emscripten, Interacting with code
   https://emscripten.org/docs/porting/connecting_cpp_and_javascript/Interacting-with-code.html
   `ccall`/`cwrap`, `EXPORTED_FUNCTIONS`, préfixe `_`, `getValue`/`setValue`.

4. Emscripten, Module object
   https://emscripten.org/docs/api_reference/module.html
   `onRuntimeInitialized`, `wasmMemory`, `locateFile`.

5. Emscripten, Compiler Settings Reference
   https://emscripten.org/docs/tools_reference/settings_reference.html
   La définition de chaque flag, dont `INITIAL_MEMORY` et `ALLOW_MEMORY_GROWTH`.

6. Chrome for Developers, Compiling C and C++ to WebAssembly with Emscripten
   https://developer.chrome.com/docs/modern-web-guidance/guides/wasm/cpp-on-the-web
   Règles de build, et l'idée de minimiser les franchissements entre JS et Wasm en traitant des buffers entiers en un appel. C'est ce qu'on fait avec notre tick à 1 Hz.

7. MDN, Anatomy of a video game
   https://developer.mozilla.org/en-US/docs/Games/Anatomy
   `setInterval` vs `requestAnimationFrame`, découplage update/draw.

8. Gaffer On Games, Fix Your Timestep!
   https://gafferongames.com/post/fix_your_timestep/
   La référence du fixed timestep, avec accumulateur.

9. Jakub Tomšů, Reliable fixed timestep and inputs
   https://jakubtomsu.github.io/posts/input_in_fixed_timestep/
   Explique pourquoi un tick lent peut perdre des inputs. On garde le dernier input par choix, mais c'est bon à savoir.

10. MDN, Element: keydown event
    https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event
    `event.code`, cas IME.

11. MDN, background-clip
    https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/background-clip
    Pas utile pour la grille (on colore cellule par cellule). Gardé au cas où pour un titre ou le HUD.

## Reste à trancher

- Minuteur : `setInterval` (simple) ou `requestAnimationFrame` avec
  accumulateur (gère mieux le retour d'onglet en arrière-plan).
- Valeurs exactes de `WIDTH`, `HEIGHT` et de `INITIAL_MEMORY`.
- Mécanisme du redémarrage : touche (laquelle ?) ou bouton dans la page.