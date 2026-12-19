#include "tree_sitter/parser.h"

// External scanner for Fass:
//
//   RULE_START: zero-width token emitted at the start of a statement
//               when the statement reaches '{' before it ends (newline,
//               ';', '}', or EOF). A line ending in ',' continues onto
//               the next line, so multi-line selector lists work.

enum TokenType { RULE_START, ERROR_SENTINEL };

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }
static void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

void *tree_sitter_fass_external_scanner_create(void) { return NULL; }
void tree_sitter_fass_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_fass_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_fass_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

bool tree_sitter_fass_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  // skip during error recovery
  if (valid_symbols[ERROR_SENTINEL] || !valid_symbols[RULE_START]) return false;

  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
         lexer->lookahead == '\r' || lexer->lookahead == '\f') skip(lexer);

  // token is zero-width; everything below is lookahead only
  lexer->mark_end(lexer);

  int c = lexer->lookahead;
  if (c == 0 || c == '\n' || c == ';' || c == '{' || c == '}' || c == '/') return false;

  unsigned parens = 0;
  int last = 0;  // last non-space char on the current line
  while (!lexer->eof(lexer)) {
    c = lexer->lookahead;
    if (c == '{') {
      if (parens > 0) { advance(lexer); continue; }
      lexer->result_symbol = RULE_START;
      return true;
    }
    if (c == ';' || c == '}') return false;
    if (c == '\n') {
      if (last != ',') return false;
      last = 0;
      advance(lexer);
      continue;
    }
    if (c == '"' || c == '\'') {
      int q = c;
      advance(lexer);
      while (!lexer->eof(lexer) && lexer->lookahead != q && lexer->lookahead != '\n') advance(lexer);
      if (lexer->lookahead == q) advance(lexer);
      last = q;
      continue;
    }
    if (c == '$') {
      // ${var} is not a block
      advance(lexer);
      if (lexer->lookahead == '{') {
        while (!lexer->eof(lexer) && lexer->lookahead != '}' && lexer->lookahead != '\n') advance(lexer);
        if (lexer->lookahead == '}') advance(lexer);
      }
      last = '$';
      continue;
    }
    if (c == '/' && parens == 0) {
      advance(lexer);
      if (lexer->lookahead == '/') {
        // line comment: skip to end of line, keep 'last' for ',' continuation
        while (!lexer->eof(lexer) && lexer->lookahead != '\n') advance(lexer);
        continue;
      }
      last = '/';
      continue;
    }
    if (c == '(') parens++;
    if (c == ')' && parens > 0) parens--;
    if (c != ' ' && c != '\t' && c != '\r' && c != '\f') last = c;
    advance(lexer);
  }
  return false;
}
