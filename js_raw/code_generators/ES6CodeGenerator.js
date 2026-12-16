import { PRIVATE, PUBLIC, PROTECTED, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/ES6.txt?raw';

export class ES6CodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "JavaScript";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							interfaces: false,
							abstract: false,
							final: false,
							private: false,
							types: false,
							methods: {
										final: false,
										abstract: false,
										protected: false
									 },
							members: {
										final: false,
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
					this.buildCode_Definition(item, info) + "\n" +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"}";

		return ret;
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

	//name of a member or method: private (and protected, which JS doesn't have) ones get a #, which makes them truly private
	jsName(thing){
		switch(parseInt(thing.access)){
			case PRIVATE:
			case PROTECTED:	return '#' + thing.mName;
			default:		return thing.mName;
		}
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 'class ' + info.name;

		//if it extends anything, add that here:
		if(info.hasAncestor)
			ret += ' extends ' + info.ancestor;

		return ret + ' {\n';
	}

	//class fields: constants, statics, then instance members
	buildCode_Members(item, info){

		var me = this;
		var ret = '';
		var field = function(m){
			var val = me.memberValue(m);
			return "\t" + ((m.isStatic || m.isConst)?'static ':'') + me.jsName(m) +
					" = " + ((val==null)?'null':me.literal(m.mType, val)) + ";\n";
		};

		var constants = info.members.filter(function(m){ return m.isConst==true; });
		if(constants.length>0){
			ret += 	"\t" + this.comment("Constants") +
					"\t" + this.comment("NOTE: JavaScript has no constant fields. ALL_CAPS static fields are the convention,") +
					"\t" + this.comment("and Object.freeze() can lock them down if you need it.");
			constants.forEach(function(m){ ret += field(m); });
			ret += "\n";
		}

		var statics = info.members.filter(function(m){ return m.isStatic==true && m.isConst!=true; });
		if(statics.length>0){
			ret += "\t" + this.comment("Static Members");
			statics.forEach(function(m){ ret += field(m); });
			ret += "\n";
		}

		var members = info.members.filter(function(m){ return m.isStatic!=true && m.isConst!=true; });
		if(members.length>0){
			ret += "\t" + this.comment("Member Variables");
			members.forEach(function(m){ ret += field(m); });
			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = 	"\t" + this.comment("Constructor") +
					"\tconstructor(){\n";

		//if the class has an ancestor lets call super in the constructor!
		if(info.hasAncestor)
			ret += 	"\t\t" + this.comment("Call Super Constructor") +
					"\t\tsuper();\n\n";

		//JavaScript has no abstract classes, but a constructor can refuse to build the class itself
		if(info.isAbstract)
			ret += 	"\t\t" + this.comment("JavaScript has no abstract classes, but this stops the class itself being created") +
					"\t\tif(new.target === " + info.name + ")\n" +
					"\t\t\tthrow new TypeError(\"Cannot create an instance of the abstract class " + info.name + "\");\n\n";

		ret +=	"\t\t" + this.comment("...") +
				"\t}\n";
		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var methods = info.methods;
		var ret = '';

		if(info.hasMethods){

			ret = "\n\t" + this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];

				ret += "\t" + ((method.isStatic)?'static ':'') + this.jsName(method) + "(){\n";

				//abstract methods just complain if a subclass didn't replace them
				if(method.isAbstract)
					ret += "\t\tthrow new Error(\"Abstract method " + method.mName + "() must be implemented by a subclass\");\n";
				else
					ret += "\t\t" + this.comment("...");

				ret += "\t}\n\n";
			}

			//no blank line after the last method
			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	// some useful common code structures, from sample_code/ES6.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
