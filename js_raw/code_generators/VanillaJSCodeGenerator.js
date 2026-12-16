import { PUBLIC, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/VanillaJS.txt?raw';

export class VanillaJSCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "JavaScript (ES5)";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							interfaces: false,
							final: false,
							abstract: false,
							private: false,
							types: false,
							methods: {
										final: false,
										abstract: false,
										private: false,
										protected: false
									 },
							members: {
										final: false,
										private: false,
										protected: false
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"javascript\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

		//colorize it
		hljs.highlightBlock(this.codeDOM[0]);
	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Inheritance(item, info) +
					this.buildCode_Methods(item, info) +
					this.buildCode_Statics(item, info);

		return ret.replace(/\n+$/, '');
	}

	//format a value as a JavaScript literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case CHAR:		return this.quote(String(val).charAt(0));
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//name of a member or method, with a leading _ if it's not public (the old convention for "private")
	jsName(thing){
		return ((thing.access==PUBLIC)?'':'_') + thing.mName;
	}

	//in ES5 the class *is* its constructor function, which also sets up the instance variables
	buildCode_Constructor(item, info){

		var me = this;
		var ret = 	this.comment("Constructor") +
					"function " + info.name + "(){\n";

		//JavaScript has no abstract classes, but a constructor can refuse to build the class itself
		if(info.isAbstract)
			ret += 	"\t" + this.comment("JavaScript has no abstract classes, but this stops the class itself being created") +
					"\tif(this.constructor === " + info.name + ")\n" +
					"\t\tthrow new TypeError(\"Cannot create an instance of the abstract class " + info.name + "\");\n\n";

		//if the class has an ancestor lets call its constructor too
		if(info.hasAncestor)
			ret += 	"\t" + this.comment("Call Super Constructor") +
					"\t" + info.ancestor + ".call(this);\n\n";

		var members = info.members.filter(function(m){ return m.isStatic!=true && m.isConst!=true; });
		if(members.length>0){
			ret += "\t" + this.comment("Member Variables");
			members.forEach(function(m){
				var val = me.memberValue(m);
				ret += "\tthis." + me.jsName(m) + " = " + ((val==null)?'null':me.literal(m.mType, val)) + ";\n";
			});
			ret += "\n";
		}

		ret +=	"\t" + this.comment("...") +
				"}\n";
		return ret;
	}

	//inheritance in ES5 means chaining the prototypes together
	buildCode_Inheritance(item, info){

		if(!info.hasAncestor)
			return '';

		return 	"\n" + this.comment("Inherit from " + info.ancestor) +
				info.name + ".prototype = Object.create(" + info.ancestor + ".prototype);\n" +
				info.name + ".prototype.constructor = " + info.name + ";\n";
	}

	//instance methods live on the prototype
	buildCode_Methods(item, info){

		var me = this;
		var methods = info.methods.filter(function(m){ return m.isStatic!=true; });
		if(methods.length==0)
			return '';

		var ret = "\n" + this.comment("Methods");
		methods.forEach(function(m){
			ret += info.name + ".prototype." + me.jsName(m) + " = function(){\n";
			if(m.isAbstract)
				ret += "\tthrow new Error(\"Abstract method " + m.mName + "() must be implemented by a subclass\");\n";
			else
				ret += "\t" + me.comment("...");
			ret += "};\n\n";
		});
		return ret;
	}

	//static members, constants and static methods hang off the constructor function itself
	buildCode_Statics(item, info){

		var me = this;
		var ret = '';

		var constants = info.members.filter(function(m){ return m.isConst==true; });
		if(constants.length>0){
			ret += 	"\n" + this.comment("Constants") +
					this.comment("NOTE: ES5 has no constant properties, ALL_CAPS is just a convention.");
			constants.forEach(function(m){
				ret += info.name + "." + me.jsName(m) + " = " + me.literal(m.mType, me.memberValue(m)) + ";\n";
			});
		}

		var statics = info.members.filter(function(m){ return m.isStatic==true && m.isConst!=true; });
		if(statics.length>0){
			ret += "\n" + this.comment("Static Members");
			statics.forEach(function(m){
				var val = me.memberValue(m);
				ret += info.name + "." + me.jsName(m) + " = " + ((val==null)?'null':me.literal(m.mType, val)) + ";\n";
			});
		}

		var methods = info.methods.filter(function(m){ return m.isStatic==true; });
		if(methods.length>0){
			ret += "\n" + this.comment("Static Methods");
			methods.forEach(function(m){
				ret += 	info.name + "." + me.jsName(m) + " = function(){\n" +
						"\t" + me.comment("...") +
						"};\n";
			});
		}

		return ret;
	}

	// some useful common code structures, from sample_code/VanillaJS.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
