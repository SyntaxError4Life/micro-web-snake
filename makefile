# Compilateur C vers WASM
EMCC     := emcc

# Fichier source C
SRC      := src.c

# Fichiers générés par Emscripten
OUT_JS   := web/build/snake.js
OUT_WASM := web/build/snake.wasm

# Options de compilation
EMFLAGS := \
  -s EXPORTED_FUNCTIONS='["_update","_get_grid_ptr","_get_head_ptr","_reset"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap"]' \
  -s INITIAL_MEMORY=16777216

# Cible par défaut
all: $(OUT_JS)

# Compile le C en JS + WASM
$(OUT_JS): $(SRC)
	@mkdir -p web/build
	$(EMCC) $(SRC) -o $(OUT_JS) $(EMFLAGS)

# Supprime les fichiers générés
clean:
	rm -f $(OUT_JS) $(OUT_WASM)

.PHONY: all clean