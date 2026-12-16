import { VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/PHP.txt?raw';

export class PHPCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "PHP";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							private: false,
							methods: {
									 },
							members: {
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"php\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	"<?php\n\n" +
					this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info)  + "\n" +
					this.buildCode_Constants(item, info) +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"}";

		return ret;
	}

	//PHP names for our types
	typeName(type){
		return ['void', 'int', 'int', 'int', 'int', 'float', 'float', 'string', 'string', 'bool'][parseInt(type)];
	}

	//format a value as a PHP literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return this.quote(String(val).charAt(0)).replace(/\$/g, '\\$');
			case STRING:	return this.quote(val).replace(/\$/g, '\\$');
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		//build the left part that usually looks like "final class Foo"
		var ret = 	((info.isAbstract)?'abstract ':'') +
					((info.isFinal)?'final ':'') +
					'class ' + info.name;

		//if it extends anything, add that here:
		if(info.hasAncestor)
			ret += ' extends ' + info.ancestor;

		//if it implements any interfaces, add those here:
		if(info.hasInterfaces)
			ret += ' implements ' + info.interfaces.map(function(i){ return i.mName; }).join(', ');

		//finally add the '{'
		ret += ' {';
		return ret;

	}

	//constants are class constants in PHP
	buildCode_Constants(item, info){

		var accessToStr = ['private', 'public', 'protected'];
		var me = this;
		var members = info.members.filter(function(m){ return m.isConst==true; });
		if(members.length==0)
			return '';

		var ret = "\n\t" + this.comment("Class Constants");
		members.forEach(function(m){
			ret += "\t" + accessToStr[m.access] + " const " + m.mName + " = " + me.literal(m.mType, me.memberValue(m)) + ";\n";
		});
		return ret;
	}

	//build out all the member variables
	buildCode_Members(item, info){

		var accessToStr = ['private', 'public', 'protected'];
		var me = this;
		var members = info.members.filter(function(m){ return m.isConst!=true; });
		if(members.length==0)
			return '';

		var ret = "\n\t" + this.comment("Member Variables");
		members.forEach(function(m){
			var val = me.memberValue(m);
			ret += 	"\t" + accessToStr[m.access] + ' ' +
					((m.isStatic)?'static ':'') +
					((val==null)?'?':'') + me.typeName(m.mType) + ' $' + m.mName +
					" = " + ((val==null)?'null':me.literal(m.mType, val)) + ";\n";
		});
		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = 	"\n\t" + this.comment("Constructor") +
					"\tpublic function __construct() {\n";

		//if the class has an ancestor lets call super in the constructor!
		if(info.hasAncestor)
			ret += 	"\t\t" + this.comment("Call Super Constructor") +
					"\t\tparent::__construct();\n\n";

		ret +=	"\t\t" + this.comment("...") +
				"\t}\n";
		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var accessToStr = ['private', 'public', 'protected'];

		//get list of methods
		var methods = info.methods;

		//code to return
		var ret = '';

		if(info.hasMethods){

			//code to return:
			ret = "\n\t" + this.comment("Methods");

			//loop over methods
			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				ret += 	"\t" +
						((method.isAbstract)?'abstract ':'') +
						((method.isConst && !method.isAbstract)?'final ':'') +
						accessToStr[method.access] + ' ' +
						((method.isStatic)?'static ':'') +
						'function ' + method.mName + '(): ' + this.typeName(type);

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
			}//next i

			//no blank line after the last method
			ret = ret.replace(/\n\n$/, '\n');

		}//endif has methods

		return ret;
	}

	// some useful common code structures, from sample_code/PHP.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
