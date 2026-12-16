import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Go.txt?raw';

export class GoCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Go";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							abstract: false,
							final: false,
							methods: {
										abstract: false,
										final: false,
										protected: false
									 },
							members: {
										final: false,
										protected: false
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"go\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		var ret = 	this.buildCode_Warnings(item, info) +
					"package models\n\n" +
					this.buildCode_Statics(item, info) +
					this.buildCode_Struct(item, info) +
					this.buildCode_Interfaces(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info);

		return ret.replace(/\n+$/, '');
	}

	//Go doesn't have classes; it has structs with methods attached, and no public/private keywords:
	//a name that starts with an Upper case letter is visible outside the package, and a lower case one isn't.
	getWarningText(info){
		return 	CodeGenerator.prototype.getWarningText.call(this, info) +
				"\nNote: Go has no classes. A struct with methods attached does the same job." +
				"\nNote: Go has no public/private. Names starting with a capital letter are public, so names were re-capitalized to match.\n";
	}

	//Go names for our types (Go's "byte" is unsigned, so int8 is the closer match)
	typeName(type){
		return ['', 'int', 'int16', 'int64', 'int8', 'float32', 'float64', 'rune', 'string', 'bool'][parseInt(type)];
	}

	//format a value as a Go literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return "'" + String(val).charAt(0).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
			case STRING:	return this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//capitalize a name to make it public, or lower-case it to make it private
	goName(name, isPublic){
		name = String(name);
		return (isPublic ? name.charAt(0).toUpperCase() : name.charAt(0).toLowerCase()) + name.substr(1);
	}

	//the struct's own name, which is public if the class is
	typeOf(info){
		return this.goName(info.name, info.isPublic);
	}

	//statics belong to the package, so they're prefixed with the struct's name to keep them apart
	staticName(info, thing){
		return this.typeOf(info) + this.firstToUpper(thing.mName);
	}

	//package level variables, constants and functions stand in for statics
	buildCode_Statics(item, info){

		var me = this;
		var ret = '';

		if(info.hasStaticMembers){

			ret = this.comment("Go has no static members; package level variables do the same job");

			info.staticMembers.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	((m.isConst)?'const ':'var ') +
						me.staticName(info, m) + ' ' + me.typeName(m.mType) +
						((val!=null) ? ' = ' + me.literal(m.mType, val) : '') + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//the struct holds the member variables
	buildCode_Struct(item, info){

		var me = this;
		var ret = "type " + this.typeOf(info) + " struct {\n";

		//Go has embedding instead of inheritance: the ancestor's fields and methods become part of this struct
		if(info.hasAncestor)
			ret += 	"\t" + this.comment("Embedding the \"ancestor\" pulls in its fields and methods") +
					"\t" + info.ancestor + "\n" +
					((info.members.length>info.staticMembers.length)?"\n":"");

		var members = info.members.filter(function(m){ return !m.isStatic; });
		if(members.length>0){

			ret += "\t" + this.comment("Member Variables");

			members.forEach(function(m){
				ret += 	"\t" + me.goName(m.mName, parseInt(m.access)==PUBLIC) + ' ' + me.typeName(m.mType) +
						((m.isConst)?' ' + me.comment("(Go can't make fields constant)", false):'') + "\n";
			});
		}

		return ret + "}\n\n";
	}

	//Go interfaces are satisfied automatically, but this line makes the compiler check it
	buildCode_Interfaces(item, info){

		var me = this;
		var ret = '';

		if(info.hasInterfaces){

			ret = this.comment("Interfaces are implemented automatically, just by having the right methods.") +
				  this.comment("These lines make the compiler check that " + this.typeOf(info) + " really does.");

			info.interfaces.forEach(function(i){
				ret += "var _ " + i.mName + " = (*" + me.typeOf(info) + ")(nil)\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var me = this;
		var name = this.typeOf(info);

		//by convention, the constructor is a plain function called NewSomething
		var ret = 	this.comment("Constructor: by convention, a function called New" + this.firstToUpper(info.name)) +
					"func " + this.goName("New" + this.firstToUpper(info.name), info.isPublic) + "() *" + name + " {\n";

		//the starting values of the fields go in the struct literal
		var fields = [];
		if(info.hasAncestor)
			fields.push(info.ancestor + ": " + info.ancestor + "{}");
		info.members.forEach(function(m){
			var val = me.memberValue(m);
			if(!m.isStatic && val!=null)
				fields.push(me.goName(m.mName, parseInt(m.access)==PUBLIC) + ": " + me.literal(m.mType, val));
		});

		if(fields.length>0)
			ret += "\treturn &" + name + "{\n\t\t" + fields.join(",\n\t\t") + ",\n\t}\n";
		else
			ret += "\treturn &" + name + "{}\n";

		return ret + "}\n\n";
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var ret = (info.hasMethods) ? this.comment("Methods") : '';

		//the "receiver" is Go's name for this/self, usually just the type's first letter
		var receiver = String(info.name).charAt(0).toLowerCase();

		for(var i=0; i<info.methods.length; i++){

			var method = info.methods[i];
			var type = parseInt(method.mType);
			var isPublic = (parseInt(method.access)==PUBLIC);

			//statics are plain functions; everything else is attached to the struct
			if(method.isStatic)
				ret += "func " + this.staticName(info, method) + "()";
			else
				ret += "func (" + receiver + " *" + this.typeOf(info) + ") " + this.goName(method.mName, isPublic) + "()";

			ret += ((type==VOID)?'':' ' + this.typeName(type)) + " {\n" +
					"\t" + this.comment("...");

			//non-void methods have to return something
			if(type!=VOID)
				ret += "\treturn " + this.literal(type, this.zeroValue(type)) + "\n";

			ret += "}\n\n";
		}

		return ret;
	}

	// some useful common code structures, from sample_code/Go.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
