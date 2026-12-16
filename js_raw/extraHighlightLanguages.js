/*
	Syntax highlighting for the languages the bundled (2015) highlight.js doesn't know about.

	The old highlight.pack.js is kept because it highlights the code with the <hr> and extra samples
	mixed in, which newer versions no longer do. Its language definitions use short property names:
		k = keywords, c = contains, cN = className, b = begin, e = end, bK = beginKeywords,
		eE = excludeEnd, r = relevance, i = illegal
	and modes such as hljs.CLCM (// comments), hljs.CBCM (block comments), hljs.QSM ("strings").
*/

//a class name after one of the given keywords
function classMode(hljs, keywords){
	return { cN: 'class', bK: keywords, e: /[{(:=\n]/, eE: true, c: [hljs.UTM] };
}

//numbers with the usual suffixes (L, f, 32i, etc)
var NUMBER = { cN: 'number', b: '\\b(0[xX][a-fA-F0-9_]+|0[bB][01_]+|\\d[\\d_]*(\\.\\d[\\d_]*)?([eE][+-]?\\d+)?)[a-zA-Z0-9]*\\b', r: 0 };

export function registerExtraHighlightLanguages(hljs){

	if(typeof(hljs)==="undefined" || !hljs.registerLanguage)
		return;

	hljs.registerLanguage('kotlin', function(hljs){
		return {
			aliases: ['kt'],
			k: {
				keyword: 'abstract as break by class companion const constructor continue do else enum false final for fun get ' +
						 'if import in init inner interface internal is lateinit null object open out override package private ' +
						 'protected public return sealed set super suspend this throw true try typealias val var vararg when where while data',
				literal: 'true false null',
				built_in: 'Unit Int Short Long Byte Float Double Char String Boolean Any Nothing println listOf mapOf setOf'
			},
			c: [
				hljs.CLCM, hljs.CBCM,
				{ cN: 'string', b: '"""', e: '"""' },
				hljs.QSM, hljs.ASM,
				classMode(hljs, 'class interface object'),
				{ cN: 'annotation', b: /@\w+/ },
				NUMBER
			]
		};
	});

	hljs.registerLanguage('rust', function(hljs){
		return {
			aliases: ['rs'],
			k: {
				keyword: 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod ' +
						 'move mut pub ref return self Self static struct super trait true type unsafe use where while',
				literal: 'true false Some None Ok Err',
				built_in: 'i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Result Box ' +
						  'println! print! format! vec! panic! assert! assert_eq! todo! unimplemented!'
			},
			c: [
				hljs.CLCM, hljs.C('/\\*', '\\*/', { c: ['self'] }),
				hljs.inherit(hljs.QSM, { i: null }),
				{ cN: 'string', b: /'(\\.|[^\\'])'/ },
				classMode(hljs, 'struct enum trait impl'),
				{ cN: 'preprocessor', b: /#!?\[/, e: /\]/ },
				{ cN: 'built_in', b: /\b\w+!/ },
				NUMBER
			]
		};
	});

	hljs.registerLanguage('scala', function(hljs){
		return {
			k: {
				keyword: 'abstract case catch class def do else extends false final finally for forSome given if implicit import ' +
						 'lazy match new null object override package private protected return sealed super then this throw ' +
						 'trait try true type val var while with yield',
				literal: 'true false null None Nil',
				built_in: 'Unit Int Short Long Byte Float Double Char String Boolean Any AnyRef Nothing Option Some List Map Seq println'
			},
			c: [
				hljs.CLCM, hljs.CBCM,
				{ cN: 'string', b: '"""', e: '"""' },
				hljs.QSM,
				{ cN: 'string', b: /'(\\.|[^\\'])'/ },
				classMode(hljs, 'class object trait'),
				{ cN: 'annotation', b: /@\w+/ },
				NUMBER
			]
		};
	});

	hljs.registerLanguage('fsharp', function(hljs){
		return {
			aliases: ['fs'],
			k: {
				keyword: 'abstract and as assert base begin class default delegate do done downcast downto elif else end ' +
						 'exception extern false finally for fun function global if in inherit inline interface internal lazy ' +
						 'let match member module mutable namespace new null of open or override private public rec return ' +
						 'sig static struct then to true try type upcast use val void when while with yield',
				literal: 'true false null None Some',
				built_in: 'unit int int16 int64 sbyte byte float float32 double char string bool option list printfn printf List Seq Array'
			},
			c: [
				hljs.CLCM,
				hljs.C('\\(\\*', '\\*\\)'),
				{ cN: 'string', b: '"""', e: '"""' },
				hljs.QSM,
				{ cN: 'string', b: /'(\\.|[^\\'])'/ },
				classMode(hljs, 'type'),
				{ cN: 'preprocessor', b: /\[</, e: />\]/ },
				NUMBER
			]
		};
	});
}
