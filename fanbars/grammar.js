/**
 * Tree-sitter grammar for Fanbars templates (.fbs).
 *
 * The tree is flat: a sequence of raw `content` and `{{ }}` tags. Block
 * tags are not paired so the tree stays stable while typing. Raw content
 * is injected as HTML by the Zed language config.
 */

const IDENT = /[A-Za-z_][A-Za-z0-9_-]*/;

module.exports = grammar({
  name: 'fanbars',

  externals: $ => [
    $.content,
    $.comment,
  ],

  extras: _ => [/\s/],

  word: $ => $.identifier,

  rules: {
    template: $ => repeat(choice(
      $.content,
      $.comment,
      $.variable,
      $.raw_variable,
      $.if_tag,
      $.ifnot_tag,
      $.each_tag,
      $.gen_tag,
      $.partial_tag,
      $.helper_tag,
      $.end_tag,
    )),

    // {{a.b}}  {{a.b ?: "fallback"}}
    variable: $ => seq(
      '{{',
      field('path', $.path),
      optional(seq('?:', field('fallback', $.string))),
      '}}',
    ),

    // {{{a.b}}}
    raw_variable: $ => seq('{{{', field('path', $.path), '}}}'),

    // {{#if a.b}}  {{#if a.b is "x"}}  {{#if a.b isnot "x"}}
    if_tag: $ => seq(
      '{{', '#if',
      field('path', $.path),
      optional(seq(choice('is', 'isnot'), field('value', $.string))),
      '}}',
    ),

    // {{#ifnot a.b}}
    ifnot_tag: $ => seq('{{', '#ifnot', field('path', $.path), '}}'),

    // {{#each v in a.b}}
    each_tag: $ => seq(
      '{{', '#each',
      field('iter', $.identifier),
      'in',
      field('path', $.path),
      '}}',
    ),

    // {{#gen a.b}}
    gen_tag: $ => seq('{{', '#gen', field('path', $.path), '}}'),

    // {{#partial name}}
    partial_tag: $ => seq('{{', '#partial', field('name', $.identifier), '}}'),

    // {{#helper pod::Type.method a.b "lit"}}
    helper_tag: $ => seq(
      '{{', '#helper',
      field('method', $.qname),
      repeat(choice($.path, $.string)),
      '}}',
    ),

    // {{/if}}  {{/ifnot}}  {{/each}}
    end_tag: $ => seq('{{', choice('/if', '/ifnot', '/each'), '}}'),

    path: $ => seq($.identifier, repeat(seq(token.immediate('.'), $.member))),

    member: _ => token.immediate(IDENT),

    qname: $ => seq(
      field('pod', $.identifier),
      token.immediate('::'),
      field('type', alias(token.immediate(IDENT), $.type_name)),
      token.immediate('.'),
      field('name', alias(token.immediate(IDENT), $.method_name)),
    ),

    string: _ => choice(/"[^"]*"/, /'[^']*'/),

    identifier: _ => IDENT,
  },
});
