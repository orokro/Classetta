import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Lua.txt?raw';

export class LuaCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Lua";

		//set up comment styles
		this.singleLineComments = "-- ";
		this.multiLineComments = { 	  open: '--[[\n',
									 close: '\n]]',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							private: false,
							final: false,
							abstract: false,
							interfaces: false,
							types: false,
							methods: {
										private: false,
										protected: false,
										final: false,
										abstract: false
									 },
							members: {
										private: false,
										protected: false,
										final: false
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"lua\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) +
					this.buildCode_Statics(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"return " + info.name;

		return ret;
	}

	//Lua doesn't have classes; tables and metatables are used to build them
	getWarningText(info){
		return 	CodeGenerator.prototype.getWarningText.call(this, info) +
				"\nNote: Lua has no classes. A table, with a metatable pointing back to it, does the same job.\n";
	}

	//format a value as a Lua literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return this.quote(String(val).charAt(0));
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = this.comment("The class is a table, and is also the metatable its objects look up methods in");

		//with an ancestor, anything the class doesn't have is looked up there instead
		if(info.hasAncestor)
			ret += 	"local " + info.name + " = setmetatable({}, { __index = " + info.ancestor + " })\n";
		else
			ret += 	"local " + info.name + " = {}\n";

		return ret + info.name + ".__index = " + info.name + "\n\n";
	}

	//statics just go in the class's table
	buildCode_Statics(item, info){

		var me = this;
		var ret = '';

		if(info.hasStaticMembers){

			ret = this.comment("Static Member Variables, stored on the class's table");

			info.staticMembers.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	info.name + "." + m.mName + " = " + ((val!=null) ? me.literal(m.mType, val) : 'nil') + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var me = this;
		var ret = this.comment("Constructor") +
				  "function " + info.name + ".new()\n";

		if(info.hasAncestor)
			ret += 	"\t" + this.comment("Call Super Constructor, then make the object one of ours") +
					"\tlocal self = setmetatable(" + info.ancestor + ".new(), " + info.name + ")\n";
		else
			ret += 	"\tlocal self = setmetatable({}, " + info.name + ")\n";

		//the member variables are just fields set on the new object
		var members = info.members.filter(function(m){ return !m.isStatic; });
		if(members.length>0){
			ret += "\n\t" + this.comment("Member Variables");
			members.forEach(function(m){
				var val = me.memberValue(m);
				ret += "\tself." + m.mName + " = " + ((val!=null) ? me.literal(m.mType, val) : 'nil') + "\n";
			});
		}

		return 	ret + "\n\t" + this.comment("...") +
				"\treturn self\n" +
				"end\n\n";
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var ret = '';

		if(info.hasMethods){

			ret = this.comment("Methods (the colon passes the object in as \"self\"; statics use a dot)");

			for(var i=0; i<info.methods.length; i++){

				var method = info.methods[i];
				var type = parseInt(method.mType);

				ret += "function " + info.name + ((method.isStatic)?'.':':') + method.mName + "()\n";

				//there are no abstract methods, so complain if it wasn't overridden
				if(method.isAbstract)
					ret += "\terror(\"Subclasses must override " + method.mName + "()\")\n";
				else{
					ret += "\t" + this.comment("...");

					//it doesn't have to, but give back something of the right kind
					if(type!=VOID)
						ret += "\treturn " + this.literal(type, this.zeroValue(type)) + "\n";
				}

				ret += "end\n\n";
			}
		}

		return ret;
	}

	// some useful common code structures, from sample_code/Lua.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
