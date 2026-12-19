; Fass syntax highlighting for Zed

(comment) @comment

; ── Statements ────────────────────────────────────────────────
"@using" @keyword
(using_path) @string
(at_keyword) @keyword

(assignment name: (variable_name) @variable)
":=" @operator

(property_name) @property
(declaration ":" @punctuation.delimiter)

; ── Selectors ─────────────────────────────────────────────────
(tag_name) @tag
(class_name) @type
(id_name) @constant
(pseudo) @attribute
(attribute) @attribute
(nesting) @variable.special
(combinator) @operator
(keyframe_stop) @number

; ── Values ────────────────────────────────────────────────────
(variable) @variable
(string) @string
(url) @string.special
(color) @constant
(number) @number
(important) @keyword
(function_name) @function
(plain_value) @constant

; ── Punctuation ───────────────────────────────────────────────
["{" "}" "(" ")"] @punctuation.bracket
["," ";"] @punctuation.delimiter
