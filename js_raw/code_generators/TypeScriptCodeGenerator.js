import { VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/TypeScript.txt?raw';

export class TypeScriptCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "TypeScript";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							final: false,
							private: false,
							methods: {
										final: false
									 },
							members: {
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"typescript\"></code></pre>");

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

	//TypeScript names for our types
	typeName(type){
		return ['void', 'number', 'number', 'number', 'number', 'number', 'number', 'string', 'string', 'boolean'][parseInt(type)];
	}

	//format a value as a TypeScript literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case CHAR:		return this.quote(String(val).charAt(0));
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = ((info.isAbstract)?'abstract ':'') + 'class ' + info.name;

		//if it extends anything, add that here:
		if(info.hasAncestor)
			ret += ' extends ' + info.ancestor;

		//if it implements any interfaces, add those here:
		if(info.hasInterfaces)
			ret += ' implements ' + info.interfaces.map(function(i){ return i.mName; }).join(', ');

		return ret + ' {\n';
	}

	//class fields: constants, statics, then instance members
	buildCode_Members(item, info){

		var accessToStr = ['private', 'public', 'protected'];
		var me = this;
		var ret = '';
		var field = function(m){
			var val = me.memberValue(m);
			return 	"\t" + accessToStr[m.access] + ' ' +
					((m.isStatic)?'static ':'') +
					((m.isConst)?'readonly ':'') +
					m.mName + ': ' + me.typeName(m.mType) + ((val==null)?' | null':'') +
					" = " + ((val==null)?'null':me.literal(m.mType, val)) + ";\n";
		};

		var constants = info.members.filter(function(m){ return m.isConst==true; });
		if(constants.length>0){
			ret += "\t" + this.comment("Constants");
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

		ret +=	"\t\t" + this.comment("...") +
				"\t}\n";
		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var accessToStr = ['private', 'public', 'protected'];
		var methods = info.methods;
		var ret = '';

		if(info.hasMethods){

			ret = "\n\t" + this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				ret += 	"\t" + accessToStr[method.access] + ' ' +
						((method.isAbstract)?'abstract ':'') +
						((method.isStatic)?'static ':'') +
						method.mName + "(): " + this.typeName(type);

				//abstract methods have no body
				if(method.isAbstract){
					ret += ";\n\n";
					continue;
				}

				ret += 	" {\n" +
						"\t\t" + this.comment("...");

				//non-void methods have to return something
				if(type!=VOID)
					ret += "\t\treturn " + this.literal(type, this.zeroValue(type)) + ";\n";

				ret += "\t}\n\n";
			}

			//no blank line after the last method
			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	// some useful common code structures, from sample_code/TypeScript.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
