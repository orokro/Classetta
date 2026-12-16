import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/FSharp.txt?raw';

//F# goes by indentation, and doesn't allow tabs, so this generator indents with spaces
const IN = "    ";

export class FSharpCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "F#";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '(*\n',
									 close: '\n*)',
									prefix: IN	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							methods: {
										protected: false
									 },
							members: {
										protected: false
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"fsharp\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		var ret = 	this.buildCode_Warnings(item, info) +
					"module Models\n\n" +
					this.buildCode_Definition(item, info) +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Properties(item, info) +
					this.buildCode_Methods(item, info) +
					this.buildCode_Interfaces(item, info);

		return ret.replace(/\n+$/, '');
	}

	//F# names for our types
	typeName(type){
		return ['unit', 'int', 'int16', 'int64', 'sbyte', 'float32', 'float', 'char', 'string', 'bool'][parseInt(type)];
	}

	//format a value as an F# literal of the given type (the suffix sets the number's type)
	literal(type, val){
		switch(parseInt(type)){
			case SHORT:		return val + 's';
			case LONG:		return val + 'L';
			case BYTE:		return val + 'y';
			case FLOAT:		return this.decimal(val) + 'f';
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return "'" + String(val).charAt(0).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			case VOID:		return '()';
			default:		return String(val);
		}
	}

	isPublic(thing){
		return parseInt(thing.access)==PUBLIC;
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = '';

		//abstract and final (sealed) are attributes in F#
		if(info.isAbstract)
			ret += "[<AbstractClass>]\n";
		else if(info.isFinal)
			ret += "[<Sealed>]\n";

		//the () after the name is the class's (primary) constructor
		ret += "type " + ((info.isPublic)?'':'private ') + info.name + "() =\n";

		if(info.hasAncestor)
			ret += IN + "inherit " + info.ancestor + "()\n";

		return ret + "\n";
	}

	//private members are "let" bindings, which only the class itself can see
	buildCode_Members(item, info){

		var me = this;
		var members = info.members.filter(function(m){ return !me.isPublic(m); });
		var ret = '';

		if(members.length>0){

			ret = IN + this.comment("Private Member Variables (let bindings are private, and only change if mutable)");

			members.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	IN + ((m.isStatic)?'static ':'') + 'let ' + ((m.isConst)?'':'mutable ') +
						m.mName + ': ' +
						//every value has to start out as something, so a missing one is an option
						((val==null) ? me.typeName(m.mType) + ' option = None' : me.typeName(m.mType) + ' = ' + me.literal(m.mType, val)) + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = IN + this.comment("Constructor: a \"do\" block runs when an object is made");

		//the super constructor is called by the "inherit" line above
		if(info.hasAncestor)
			ret += IN + this.comment("(the Super Constructor was already called by inherit " + info.ancestor + "() above)");

		return ret + IN + "do\n" + IN + IN + this.comment("...") + IN + IN + "()\n";
	}

	//public members are properties
	buildCode_Properties(item, info){

		var me = this;
		var members = info.members.filter(function(m){ return me.isPublic(m); });
		var ret = '';

		if(members.length>0){

			ret = "\n" + IN + this.comment("Public Member Variables, as properties");

			members.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	IN + ((m.isStatic)?'static ':'') + 'member val ' + m.mName + ': ' +
						((val==null) ? me.typeName(m.mType) + ' option = None' : me.typeName(m.mType) + ' = ' + me.literal(m.mType, val)) +
						//a constant gets only a getter
						((m.isConst)?'':' with get, set') + "\n";
			});
		}

		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var ret = '';

		if(info.hasMethods){

			ret = "\n" + IN + this.comment("Methods");

			for(var i=0; i<info.methods.length; i++){

				var method = info.methods[i];
				var type = parseInt(method.mType);

				//abstract methods are just a signature
				if(method.isAbstract){
					ret += IN + "abstract member " + method.mName + ": unit -> " + this.typeName(type) + "\n\n";
					continue;
				}

				//"this" can be any name; it's how the method refers to its own object
				ret += 	IN + ((method.isStatic)?'static member ':'member ') +
						((this.isPublic(method))?'':'private ') +
						((method.isStatic)?'':'this.') + method.mName + "() : " + this.typeName(type) + " =\n" +
						IN + IN + this.comment("...") +
						//the last expression is the return value
						IN + IN + this.literal(type, this.zeroValue(type)) + "\n\n";
			}

			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	//interfaces are implemented in their own section at the end
	buildCode_Interfaces(item, info){

		var ret = '';

		if(info.hasInterfaces){

			ret = "\n" + IN + this.comment("Interfaces (their methods would go in an \"interface ... with\" block)");

			info.interfaces.forEach(function(i){
				ret += IN + "interface " + i.mName + "\n";
			});
		}

		return ret;
	}

	// some useful common code structures, from sample_code/FSharp.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
