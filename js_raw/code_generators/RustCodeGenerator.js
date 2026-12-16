import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Rust.txt?raw';

export class RustCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Rust";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		//(every Rust struct is already "final", since nothing can inherit from it)
		this.features = {
							abstract: false,
							inheritance: false,
							methods: {
										abstract: false,
										protected: false
									 },
							members: {
										protected: false
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"rust\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Statics(item, info) +
					this.buildCode_Struct(item, info) +
					"impl " + info.name + " {\n" +
					this.buildCode_Constants(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"}\n" +
					this.buildCode_Traits(item, info) +
					this.buildCode_Destructor(item, info);

		return ret.replace(/\n+$/, '');
	}

	//Rust doesn't have classes; a struct holds the data, and an "impl" block holds its methods
	getWarningText(info){
		return 	CodeGenerator.prototype.getWarningText.call(this, info) +
				"\nNote: Rust has no classes. A struct plus an impl block of methods does the same job." +
				"\nNote: Rust names fields and methods in snake_case, so names were converted to match.\n";
	}

	//Rust names for our types
	typeName(type){
		return ['()', 'i32', 'i16', 'i64', 'i8', 'f32', 'f64', 'char', 'String', 'bool'][parseInt(type)];
	}

	//format a value as a Rust literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return "'" + String(val).charAt(0).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
			case STRING:	return (val==='') ? 'String::new()' : 'String::from(' + this.quote(val) + ')';
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//turn someName into some_name, the way Rust likes it
	snake(name){
		return String(name).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
	}

	//constants and statics are written in SCREAMING_CASE
	screaming(name){
		return this.snake(name).toUpperCase();
	}

	//only pub, or nothing for private
	accessOf(thing){
		return (parseInt(thing.access)==PUBLIC) ? 'pub ' : '';
	}

	//Rust's only shared mutable statics need a lock around them (or "unsafe"), so a Mutex is used
	buildCode_Statics(item, info){

		var me = this;
		var statics = info.staticMembers.filter(function(m){ return !m.isConst; });
		var ret = '';

		if(statics.length>0){

			ret = 	"use std::sync::Mutex;\n\n" +
					this.comment("Rust has no static fields. A static outside the struct does the job,") +
					this.comment("and it needs a Mutex around it so it can be changed safely.");

			statics.forEach(function(m){
				var val = me.memberValue(m);
				var type = parseInt(m.mType);

				//a String can't be built in a static, so a fixed &str is used for those
				var rustType = (type==STRING) ? "&'static str" : me.typeName(type);
				var rustVal = (val==null) ? 'None' :
								((type==STRING) ? me.quote(val) : me.literal(type, val));
				if(val==null) rustType = 'Option<' + rustType + '>';

				ret += 	me.accessOf(m) + "static " + me.screaming(info.name + '_' + m.mName) +
						": Mutex<" + rustType + "> = Mutex::new(" + rustVal + ");\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//the struct holds the member variables
	buildCode_Struct(item, info){

		var me = this;
		var members = info.members.filter(function(m){ return !m.isStatic; });

		var ret = "#[derive(Debug)]\n" +
				  ((info.isPublic)?'pub ':'') + "struct " + info.name + " {\n";

		if(members.length>0){

			ret += "\t" + this.comment("Member Variables");

			members.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	"\t" + me.accessOf(m) + me.snake(m.mName) + ": " +
						//a field with no value has to be an Option
						((val==null) ? 'Option<' + me.typeName(m.mType) + '>' : me.typeName(m.mType)) +
						"," + ((m.isConst)?' ' + me.comment("(constant: Rust fields can't be marked so, just don't change it)", false):'') + "\n";
			});
		}

		return ret + "}\n\n";
	}

	//static constants become "associated constants", which live in the impl block
	buildCode_Constants(item, info){

		var me = this;
		var consts = info.staticMembers.filter(function(m){ return m.isConst; });
		var ret = '';

		if(consts.length>0){

			ret = "\t" + this.comment("Constants");

			consts.forEach(function(m){
				var type = parseInt(m.mType);
				var val = me.memberValue(m);
				ret += 	"\t" + me.accessOf(m) + "const " + me.screaming(m.mName) + ": " +
						((type==STRING) ? "&'static str" : me.typeName(type)) + " = " +
						((type==STRING) ? me.quote(val) : me.literal(type, val)) + ";\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var me = this;

		var ret = 	"\t" + this.comment("Constructor: by convention, an associated function called new") +
					"\tpub fn new() -> Self {\n" +
					"\t\t" + this.comment("...");

		//every field has to be given a value when the struct is made
		var fields = [];
		info.members.forEach(function(m){
			if(m.isStatic) return;
			var val = me.memberValue(m);
			fields.push(me.snake(m.mName) + ": " + ((val==null) ? 'None' : me.literal(m.mType, val)));
		});

		if(fields.length>0)
			ret += "\t\tSelf {\n\t\t\t" + fields.join(",\n\t\t\t") + ",\n\t\t}\n";
		else
			ret += "\t\tSelf {}\n";

		return ret + "\t}\n";
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var ret = '';

		if(info.hasMethods){

			ret = "\n\t" + this.comment("Methods");

			for(var i=0; i<info.methods.length; i++){

				var method = info.methods[i];
				var type = parseInt(method.mType);

				//methods take &self (or &mut self to change the struct); statics simply leave it out
				ret += 	"\t" + this.accessOf(method) + "fn " + this.snake(method.mName) +
						"(" + ((method.isStatic)?'':'&self') + ")" +
						((type==VOID)?'':' -> ' + this.typeName(type)) + " {\n" +
						"\t\t" + this.comment("...");

				//the last expression, with no semicolon, is the return value
				if(type!=VOID)
					ret += "\t\t" + this.literal(type, this.zeroValue(type)) + "\n";

				ret += "\t}\n\n";
			}

			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	//Rust's interfaces are called traits, and each gets its own impl block
	buildCode_Traits(item, info){

		var me = this;
		var ret = '';

		info.interfaces.forEach(function(i){
			ret += 	"\nimpl " + i.mName + " for " + info.name + " {\n" +
					"\t" + me.comment("(the " + i.mName + " trait's methods go here)") +
					"}\n";
		});

		return ret;
	}

	//build a destructor method for the class:
	buildCode_Destructor(item, info){

		return 	"\n" + this.comment("Optional Destructor") +
				"impl Drop for " + info.name + " {\n" +
				"\tfn drop(&mut self) {\n" +
				"\t\t" + this.comment("...") +
				"\t}\n" +
				"}\n";
	}

	// some useful common code structures, from sample_code/Rust.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
