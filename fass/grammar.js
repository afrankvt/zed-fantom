/**
 * Tree-sitter grammar for Fass stylesheets (.fass).
 *
 * Fass is CSS with nesting, `name := value` assignments, `$var` refs,
 * and `@using`. Statements end at a newline or ';'. The external
 * scanner emits a zero-width `_rule_start` when the current statement
 * reaches a '{' before it ends, which separates selectors (`a:hover {`)
 * from declarations (`color: red`).
 */

const NAME = /--?[A-Za-z_][A-Za-z0-9_-]*|[A-Za-z_][A-Za-z0-9_-]*/;

module.exports = grammar({
  name: 'fass',

  externals: $ => [
    $._rule_start,
    $._error_sentinel,
  ],

  extras: $ => [/[ \t\f\r]/, $.comment],

  rules: {
    stylesheet: $ => seq(repeat($._item), optional($._simple)),

    _item: $ => choice(
      $._terminator,
      seq($._simple, $._terminator),
      $.rule_set,
      $.at_rule,
    ),

    _simple: $ => choice($.declaration, $.assignment, $.using),

    _terminator: _ => choice('\n', ';'),

    block: $ => seq('{', repeat($._item), optional($._simple), '}'),

    // ── Statements ──────────────────────────────────────────────

    // @using _vars
    using: $ => seq('@using', field('path', choice($.string, $.using_path))),

    using_path: _ => /[^\s;{}"']+/,

    // name := value
    assignment: $ => seq(
      field('name', alias($._name, $.variable_name)),
      ':=',
      repeat($._value),
    ),

    // prop: value
    declaration: $ => seq(
      field('property', alias($._name, $.property_name)),
      ':',
      repeat($._value),
    ),

    _name: _ => NAME,

    // a.b:hover, & > div {
    rule_set: $ => seq($._rule_start, $.selectors, $.block),

    // @media ... {   @font-face {   @keyframes name {
    at_rule: $ => seq(
      $._rule_start,
      $.at_keyword,
      repeat($._value),
      $.block,
    ),

    at_keyword: _ => /@[A-Za-z-]+/,

    // ── Selectors ───────────────────────────────────────────────

    // line breaks are safe here: the scanner already saw the '{'
    selectors: $ => repeat1(choice($._selector_part, $._comma, '\n')),

    _selector_part: $ => choice(
      $.tag_name,
      $.class_name,
      $.id_name,
      $.pseudo,
      $.attribute,
      $.nesting,
      $.combinator,
      $.keyframe_stop,
      $.variable,
    ),

    tag_name: _ => /[A-Za-z_*][A-Za-z0-9_-]*/,
    class_name: _ => /\.[A-Za-z_-][A-Za-z0-9_-]*/,
    id_name: _ => /#[A-Za-z_-][A-Za-z0-9_-]*/,
    pseudo: _ => /::?[A-Za-z-]+(\(([^()\n]|\([^()\n]*\))*\))?/,
    attribute: _ => /\[[^\]\n]*\]/,
    nesting: _ => '&',
    combinator: _ => choice('>', '+', '~'),
    keyframe_stop: _ => /\d+(\.\d+)?%/,

    // ── Values ──────────────────────────────────────────────────

    _value: $ => choice(
      $.variable,
      $.string,
      $.url,
      $.color,
      $.number,
      $.important,
      $.function_call,
      $.parenthesized,
      $.plain_value,
      $._comma,
      $._other,
    ),

    // ',' may be followed by a line break to continue the statement
    _comma: _ => alias(/,\s*/, ','),

    variable: _ => choice(/\$[A-Za-z0-9_]+/, /\$\{[A-Za-z0-9_]*\}/),
    string: _ => choice(/"[^"\n]*"/, /'[^'\n]*'/),
    url: _ => /url\([^)\n]*\)/,
    color: _ => /#[0-9A-Fa-f]{3,8}/,
    number: _ => /-?(\d+(\.\d+)?|\.\d+)([A-Za-z]+|%)?/,
    important: _ => '!important',

    function_call: $ => seq(
      field('name', $.function_name),
      repeat($._value),
      ')',
    ),

    // includes the open paren so `rgba(` wins over a plain value
    function_name: _ => /-?[A-Za-z_][A-Za-z0-9_-]*\(/,

    parenthesized: $ => seq('(', repeat($._value), ')'),

    plain_value: _ => /-?-?[A-Za-z_][^\s;,{}$()"']*/,

    // anything else (/, *, -, :, =, ...) so odd values never error
    _other: _ => /[^\s;,{}$()"']/,

    comment: _ => token(prec(1, choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    ))),
  },
});
