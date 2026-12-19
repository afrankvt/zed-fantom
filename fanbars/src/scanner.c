#include "tree_sitter/parser.h"

// External scanner for Fanbars:
//
//   CONTENT: raw text up to the next '{{' (or EOF)
//   COMMENT: '{{!--' ... '--}}', nesting like the Fanbars parser;
//            an unclosed comment runs to EOF so typing stays stable

enum TokenType { CONTENT, COMMENT };

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

void *tree_sitter_fanbars_external_scanner_create(void) { return NULL; }
void tree_sitter_fanbars_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_fanbars_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_fanbars_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

// Scan comment body after the opening '{{!--'.
static bool scan_comment_body(TSLexer *lexer) {
  unsigned depth = 1;
  while (!lexer->eof(lexer)) {
    if (lexer->lookahead == '{') {
      unsigned n = 0;
      while (lexer->lookahead == '{') { advance(lexer); n++; }
      if (n < 2 || lexer->lookahead != '!') continue;
      advance(lexer);
      if (lexer->lookahead != '-') continue;
      advance(lexer);
      if (lexer->lookahead != '-') continue;
      advance(lexer);
      depth++;
    } else if (lexer->lookahead == '-') {
      unsigned n = 0;
      while (lexer->lookahead == '-') { advance(lexer); n++; }
      if (n < 2 || lexer->lookahead != '}') continue;
      advance(lexer);
      if (lexer->lookahead != '}') continue;
      advance(lexer);
      if (--depth == 0) break;
    } else {
      advance(lexer);
    }
  }
  lexer->mark_end(lexer);
  lexer->result_symbol = COMMENT;
  return true;
}

bool tree_sitter_fanbars_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  if (!valid_symbols[CONTENT] && !valid_symbols[COMMENT]) return false;

  bool has_content = false;
  while (!lexer->eof(lexer)) {
    if (lexer->lookahead == '{') {
      lexer->mark_end(lexer);
      advance(lexer);
      if (lexer->lookahead == '{') {
        // '{{' ends content; if nothing before it, check for a comment
        if (has_content) break;
        advance(lexer);
        if (!valid_symbols[COMMENT] || lexer->lookahead != '!') return false;
        advance(lexer);
        if (lexer->lookahead != '-') return false;
        advance(lexer);
        if (lexer->lookahead != '-') return false;
        advance(lexer);
        return scan_comment_body(lexer);
      }
    } else {
      advance(lexer);
    }
    has_content = true;
    lexer->mark_end(lexer);
  }

  if (!has_content || !valid_symbols[CONTENT]) return false;
  lexer->result_symbol = CONTENT;
  return true;
}
