#include <emscripten.h>

void add(int a, int b, int *r) {
    *r = a + b;
}

// emcc src.c -o web/build/add.js -s EXPORTED_FUNCTIONS='["_add","_malloc","_free"]'