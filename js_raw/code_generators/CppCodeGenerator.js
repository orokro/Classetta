import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Cpp.txt?raw';

export class CppCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "C++";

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
		this.DOM.append("<pre><code class=\"cpp\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Includes(item, info) +
					this.buildCode_Definition(item, info) + "\n" +
					this.buildCode_Section(item, info, PUBLIC) +
					this.buildCode_Section(item, info, PROTECTED) +
					this.buildCode_Section(item, info, PRIVATE) +
					"};";

		return ret;
	}

	//C++ names for our types
	typeName(type){
		return ['void', 'int', 'short', 'long', 'unsigned char', 'float', 'double', 'char', 'std::string', 'bool'][parseInt(type)];
	}

	//format a value as a C++ literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case LONG:		return val + 'L';
			case FLOAT:		return this.decimal(val) + 'f';
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return "'" + String(val).charAt(0).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//#include lines the class needs
	buildCode_Includes(item, info){
		var usesStrings = info.members.concat(info.methods).some(function(m){ return parseInt(m.mType)==STRING; });
		return (usesStrings) ? "#include <string>\n\n" : "";
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 'class ' + info.name + ((info.isFinal)?' final':'');

		//C++ has no interfaces, they're just (abstract) classes to inherit from, like the ancestor
		var parents = [];
		if(info.hasAncestor)
			parents.push('public ' + info.ancestor);
		if(info.hasInterfaces)
			parents = parents.concat(info.interfaces.map(function(i){ return 'public ' + i.mName; }));
		if(parents.length>0)
			ret += ' : ' + parents.join(', ');

		return ret + ' {\n';
	}

	//everything with one access level: the constructor and destructor go in public
	buildCode_Section(item, info, access){

		var members = info.members.filter(function(m){ return parseInt(m.access)==access; });
		var methods = info.methods.filter(function(m){ return parseInt(m.access)==access; });
		var ret = '';

		if(access==PUBLIC)
			ret += this.buildCode_Constructor(item, info) + this.buildCode_Destructor(item, info);
		if(methods.length>0)
			ret += this.buildCode_Methods(methods);
		if(members.length>0)
			ret += this.buildCode_Members(members);

		if(ret=='')
			return '';

		return ['private', 'public', 'protected'][access] + ":\n" + ret + "\n";
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = 	"\t" + this.comment("Constructor") +
					"\t" + info.name + "()" + ((info.hasAncestor)?' : ' + info.ancestor + '()':'') + " {\n" +
					"\t\t" + this.comment("...") +
					"\t}\n";
		return ret;
	}

	//build a destructor method for the class (virtual, so subclasses get cleaned up properly)
	buildCode_Destructor(item, info){

		var ret = 	"\n\t" + this.comment("Destructor") +
					"\t" + ((info.isFinal)?'':'virtual ') + "~" + info.name + "() {\n" +
					"\t\t" + this.comment("...") +
					"\t}\n";
		return ret;
	}

	//build out some methods
	buildCode_Methods(methods){

		var ret = "\n\t" + this.comment("Methods");

		for(var i=0; i<methods.length; i++){

			var method = methods[i];
			var type = parseInt(method.mType);

			//only virtual methods can be overridden (or marked final) in C++
			var isVirtual = (method.isAbstract || method.isConst) && !method.isStatic;

			ret += 	"\t" +
					((method.isStatic)?'static ':'') +
					((isVirtual)?'virtual ':'') +
					this.typeName(type) + ' ' + method.mName + "()" +
					((method.isConst && !method.isAbstract && !method.isStatic)?' final':'');

			//abstract methods are "pure virtual" and have no body
			if(method.isAbstract){
				ret += " = 0;\n\n";
				continue;
			}

			ret += 	" {\n" +
					"\t\t" + this.comment("...");

			//non-void methods have to return something
			if(type!=VOID)
				ret += "\t\treturn " + this.literal(type, this.zeroValue(type)) + ";\n";

			ret += "\t}\n\n";
		}

		return ret.replace(/\n\n$/, '\n');
	}

	//build out some member variables
	buildCode_Members(members){

		var ret = "\n\t" + this.comment("Member Variables");

		for(var i=0; i<members.length; i++){

			var member = members[i];
			var type = parseInt(member.mType);
			var val = this.memberValue(member);
			var prefix = '';

			//static members can be set up inside the class since C++17 with "inline"; constants can be constexpr
			//(except strings, which aren't constexpr until C++20)
			if(member.isStatic && member.isConst)
				prefix = (type==STRING) ? 'inline static const ' : 'static constexpr ';
			else if(member.isStatic)
				prefix = 'inline static ';
			else if(member.isConst)
				prefix = 'const ';

			ret += 	"\t" + prefix + this.typeName(type) + ' ' + member.mName +
					((val!=null) ? ' = ' + this.literal(type, val) : '') + ";\n";
		}

		return ret;
	}

	// some useful common code structures, from sample_code/Cpp.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
