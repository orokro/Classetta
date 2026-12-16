import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Dart.txt?raw';

export class DartCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Dart";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							methods: {
										final: false,
										protected: false
									 },
							members: {
										protected: false
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"dart\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) + "\n" +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"}";

		return ret;
	}

	//Dart has no public/private keywords: a name starting with _ is private to its file
	getWarningText(info){
		return 	CodeGenerator.prototype.getWarningText.call(this, info) +
				"\nNote: Dart has no private keyword. Names that start with an _ are private (to the file), so they were renamed to match.\n";
	}

	//Dart names for our types (it only has one integer type, one decimal type, and no char)
	typeName(type){
		return ['void', 'int', 'int', 'int', 'int', 'double', 'double', 'String', 'String', 'bool'][parseInt(type)];
	}

	//format a value as a Dart literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return this.dartString(String(val).charAt(0));
			case STRING:	return this.dartString(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//Dart prefers single quotes, and $ starts string interpolation so it needs escaping
	dartString(str){
		return "'" + String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$/g, '\\$') + "'";
	}

	//private things get an underscore at the start of their name
	dartName(thing){
		return ((parseInt(thing.access)==PUBLIC)?'':'_') + thing.mName;
	}

	//the class's name, with an _ if it's private
	className(info){
		return ((info.isPublic)?'':'_') + info.name;
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 	((info.isAbstract)?'abstract ':'') +
					((info.isFinal && !info.isAbstract)?'final ':'') +
					'class ' + this.className(info);

		//if it extends anything, add that here:
		if(info.hasAncestor)
			ret += ' extends ' + info.ancestor;

		//any class can be used as an interface in Dart, so they're all listed after "implements"
		if(info.hasInterfaces)
			ret += ' implements ' + info.interfaces.map(function(i){ return i.mName; }).join(', ');

		return ret + ' {\n';
	}

	//build out all the member variables
	buildCode_Members(item, info){

		var me = this;
		var ret = '';

		if(info.hasMembers){

			ret = "\t" + this.comment("Member Variables");

			info.members.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	"\t" + ((m.isStatic)?'static ':'') +
						//a static constant is a compile-time "const"; an instance one can only be "final"
						((m.isConst)?((m.isStatic)?'const ':'final '):'') +
						me.typeName(m.mType) +
						//a variable with no value has to be nullable
						((val==null)?'? ':' ') + me.dartName(m) +
						((val!=null) ? ' = ' + me.literal(m.mType, val) : '') + ";\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var name = this.className(info);

		//the super constructor is called in the "initializer list", after the colon
		return 	"\t" + this.comment("Constructor") +
				"\t" + name + "()" + ((info.hasAncestor)?' : super()':'') + " {\n" +
				"\t\t" + this.comment("...") +
				"\t}\n";
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var methods = info.methods;
		var ret = '';

		if(info.hasMethods){

			ret = "\n\t" + this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				ret += 	"\t" + ((method.isStatic)?'static ':'') +
						this.typeName(type) + ' ' + this.dartName(method) + "()";

				//abstract methods just have no body
				if(method.isAbstract){
					ret += ";\n\n";
					continue;
				}

				ret += " {\n\t\t" + this.comment("...");

				//non-void methods have to return something
				if(type!=VOID)
					ret += "\t\treturn " + this.literal(type, this.zeroValue(type)) + ";\n";

				ret += "\t}\n\n";
			}

			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	// some useful common code structures, from sample_code/Dart.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
