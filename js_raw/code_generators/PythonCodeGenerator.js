import { PUBLIC, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Python.txt?raw';

export class PythonCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "Python";

		//set up comment styles
		this.singleLineComments = "# ";
		this.multiLineComments = { 	  open: '\"\"\"\n',
									 close: '\n\"\"\"',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							private: false,
							interfaces: false,
							methods: {
										private: false,
										protected: false
									 },
							members: {
										private: false,
										protected: false
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"python\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Imports(item, info) +
					this.buildCode_Definition(item, info) +
					this.buildCode_StaticMembers(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info);

		return ret;
	}

	//python names for our types, used for type hints
	typeName(type){
		return ['None', 'int', 'int', 'int', 'int', 'float', 'float', 'str', 'str', 'bool'][parseInt(type)];
	}

	//format a value as a Python literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return this.quote(String(val).charAt(0));
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'True' : 'False';
			default:		return String(val);
		}
	}

	//name of a member or method, with a leading _ if it's not public (that's Python's convention for "private")
	pyName(thing){
		return ((thing.access==PUBLIC)?'':'_') + thing.mName;
	}

	//the imports the class needs, if any
	buildCode_Imports(item, info){

		var ret = '';

		if(info.isAbstract)
			ret += "from abc import ABC, abstractmethod\n";

		var typing = [];
		if(info.hasConstMembers)
			typing.push('Final');
		if(info.isFinal || info.methods.some(function(m){ return m.isConst==true && m.isAbstract!=true; }))
			typing.push('final');
		if(typing.length>0)
			ret += "from typing import " + typing.join(', ') + "\n";

		return ret;
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		//build the left part that usually looks like "class Foo(Bar):"
		var ret = 	"\n\n" + ((info.isFinal)?"@final\n":"") + "class " + ((info.isPublic)?'':'_') + info.name;

		//parent classes: the ancestor, and ABC for abstract classes
		var parents = [];
		if(info.hasAncestor)
			parents.push(info.ancestor);
		if(info.isAbstract)
			parents.push('ABC');
		if(parents.length>0)
			ret += '(' + parents.join(', ') + ')';

		return ret + ":\n";

	}

	//in python the static members (and constants) are declared on the class, seperately from the instance variables
	buildCode_StaticMembers(item, info){

		//class level members: statics and constants
		var me = this;
		var members = info.members.filter(function(m){ return m.isStatic==true || m.isConst==true; });

		//code to return
		var ret = '';

		if(members.length>0){

			//code to return:
			ret = "\n\t" + this.comment("Class Variables (static) and Constants");

			//loop over members
			for(var i=0; i<members.length; i++){

				var member = members[i];
				var val = this.memberValue(member);
				var type = this.typeName(member.mType);

				ret += 	"\t" + this.pyName(member) + ": " +
						((member.isConst)?'Final[' + type + ']':((val==null)?type + ' | None':type)) +
						" = " + ((val!=null)?this.literal(member.mType, val):'None') + "\n";

			}//next i

		}//endif has members

		return ret;
	}

	//build a constructor method for the class, which is also where the instance variables live
	buildCode_Constructor(item, info){

		var ret="\n\t" + this.comment("Constructor") +
				"\tdef __init__(self) -> None:\n";

		//if the class has an ancestor lets call super in the constructor!
		if(info.hasAncestor)
			ret += 	"\t\t" + this.comment("Call Super Constructor") +
					"\t\tsuper().__init__()\n\n";

		ret += this.buildCode_Members(item, info);

		ret += "\t\t" + this.comment("...");

		//a function needs at least one statement in it
		if(!info.hasAncestor && ret.indexOf("self.")<0)
			ret += "\t\tpass\n";

		return ret;
	}

	//build out all the (instance) member variables
	buildCode_Members(item, info){

		//instance members: everything that's not static or constant
		var members = info.members.filter(function(m){ return m.isStatic!=true && m.isConst!=true; });

		//code to return
		var ret = '';

		if(members.length>0){

			//code to return:
			ret = "\t\t" + this.comment("Instance Variables");

			//loop over members
			for(var i=0; i<members.length; i++){

				var member = members[i];
				var val = this.memberValue(member);
				var type = this.typeName(member.mType);

				ret += 	"\t\tself." + this.pyName(member) + ": " +
						((val==null)?type + ' | None':type) +
						" = " + ((val!=null)?this.literal(member.mType, val):'None') + "\n";

			}//next i

			ret += "\n";

		}//endif has members

		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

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

				//decorators
				if(method.isAbstract)
					ret += "\t@abstractmethod\n";
				if(method.isStatic)
					ret += "\t@staticmethod\n";
				if(method.isConst && !method.isAbstract)
					ret += "\t@final\n";

				ret += 	"\tdef " + this.pyName(method) + "(" + ((method.isStatic)?'':'self') + ") -> " + this.typeName(type) + ":\n";

				//abstract methods have no body
				if(method.isAbstract){
					ret += "\t\t...\n\n";
					continue;
				}

				ret += "\t\t" + this.comment("...");
				ret += (type==VOID) ? "\t\tpass\n\n" : "\t\treturn " + this.literal(type, this.zeroValue(type)) + "\n\n";

			}//next i

		}//endif has methods

		return ret;
	}

	// some useful common code structures, from sample_code/Python.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
