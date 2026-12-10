# Compilateur C vers WASM
EMCC     := emcc

# Fichier source C
SRC      := src.c

# Fichiers générés par Emscripten
OUT_JS   := web/assets/snake.js
OUT_WASM := web/assets/snake.wasm

# Options de compilation
EMFLAGS := \
  -s EXPORTED_FUNCTIONS='["_update","_get_grid_ptr"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap"]' \
  -s ALLOW_MEMORY_GROWTH=1

# Cible par défaut
all: $(OUT_JS)

# Compile le C en JS + WASM
$(OUT_JS): $(SRC)
	$(EMCC) $(SRC) -o $(OUT_JS) $(EMFLAGS)

# Supprime les fichiers générés
clean:
	rm -f $(OUT_JS) $(OUT_WASM)

.PHONY: all clean