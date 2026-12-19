; Fanbars syntax highlighting for Zed
; Raw content between tags is injected as HTML (see injections.scm)

(comment) @comment

; ── Tag delimiters ────────────────────────────────────────────
["{{" "}}" "{{{" "}}}"] @punctuation.special

; ── Keywords ──────────────────────────────────────────────────
[
  "#if"
  "#ifnot"
  "#each"
  "#gen"
  "#partial"
  "#helper"
  "/if"
  "/ifnot"
  "/each"
] @keyword

["in" "is" "isnot"] @keyword
"?:" @operator

; ── Variables ─────────────────────────────────────────────────
(path (identifier) @variable)
(path (member) @property)
(path "." @punctuation.delimiter)

(each_tag iter: (identifier) @variable)
(partial_tag name: (identifier) @function)

; ── Helper method ─────────────────────────────────────────────
(qname pod: (identifier) @module)
(qname (type_name) @type)
(qname (method_name) @function)
(qname ["::" "."] @punctuation.delimiter)

; ── Literals ──────────────────────────────────────────────────
(string) @string
