import { PRIVATE, PUBLIC, PROTECTED, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Ruby.txt?raw';

export class RubyCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "Ruby";

		//set up comment styles
		this.singleLineComments = "# ";
		this.multiLineComments = { 	  open: '=begin\n',
									 close: '\n=end',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							abstract: false,
							final: false,
							private: false,
							types: false,
							methods: {
										abstract: false,
										final: false
									 },
							members: {
										protected: false
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"ruby\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

		//colorize it
		hljs.highlightBlock(this.codeDOM[0]);
	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) +
					this.buildCode_Constants(item, info) +
					this.buildCode_StaticMembers(item, info) +
					this.buildCode_PublicMembers(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(info, PUBLIC) +
					this.buildCode_Methods(info, PROTECTED) +
					this.buildCode_Methods(info, PRIVATE) +
					"end";

		return ret;
	}

	//format a value as a Ruby literal of the given type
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

	//the value a member starts with, as Ruby code
	valueOf(member){
		var val = this.memberValue(member);
		return (val==null) ? 'nil' : this.literal(member.mType, val);
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		//build the left part that usually looks like "class Foo < Bar"
		var ret = 	'class ' + info.name;

		//if it extends anything, add that here:
		if(info.hasAncestor)
			ret += ' < ' + info.ancestor;

		ret += "\n";

		//Ruby has no interfaces; the closest thing is mixing in a module
		if(info.hasInterfaces){
			ret += "\n\t" + this.comment("Ruby has no interfaces, the closest thing is to mix in a module");
			for(var i=0; i<info.interfaces.length; i++)
				ret += "\tinclude " + info.interfaces[i].mName + "\n";
		}

		return ret;
	}

	//constants: Ruby constants are just names that start with a capital letter
	buildCode_Constants(item, info){

		var me = this;
		var members = info.members.filter(function(m){ return m.isConst==true; });
		if(members.length==0)
			return '';

		var ret = "\n\t" + this.comment("Constants");
		members.forEach(function(m){
			ret += "\t" + m.mName.toUpperCase() + " = " + me.valueOf(m) + "\n";
		});
		return ret;
	}

	//static members are class variables in Ruby, which start with @@
	buildCode_StaticMembers(item, info){

		var me = this;
		var members = info.members.filter(function(m){ return m.isStatic==true && m.isConst!=true; });
		if(members.length==0)
			return '';

		var ret = "\n\t" + this.comment("Class Variables (static)");
		members.forEach(function(m){
			ret += "\t@@" + m.mName + " = " + me.valueOf(m) + "\n";
		});
		return ret;
	}

	//public instance members get accessor methods, since instance variables are always private in Ruby
	buildCode_PublicMembers(item, info){

		var members = info.members.filter(function(m){ return m.access==PUBLIC && m.isStatic!=true && m.isConst!=true; });
		if(members.length==0)
			return '';

		var ret = 	"\n\t" + this.comment("Public members") +
					"\t" + this.comment("NOTE: instance variables are always private in Ruby, so public ones get accessor methods.") +
					"\t" + this.comment("attr_reader makes them read-only, and attr_writer write-only.");
		ret += "\tattr_accessor " + members.map(function(m){ return ':' + m.mName; }).join(', ') + "\n";
		return ret;
	}

	//build the constructor, which sets up all the instance variables
	buildCode_Constructor(item, info){

		var me = this;
		var ret = 	"\n\t" + this.comment("Constructor") +
					"\tdef initialize\n";

		//if the class has an ancestor lets call super in the constructor!
		if(info.hasAncestor)
			ret += 	"\t\t" + this.comment("Call Super Constructor") +
					"\t\tsuper\n\n";

		var members = info.members.filter(function(m){ return m.isStatic!=true && m.isConst!=true; });
		if(members.length>0){
			ret += "\t\t" + this.comment("Instance Variables");
			members.forEach(function(m){
				ret += "\t\t@" + m.mName + " = " + me.valueOf(m) + "\n";
			});
			ret += "\n";
		}

		ret += 	"\t\t" + this.comment("...") +
				"\tend\n";
		return ret;
	}

	//build the methods with the given access level, under a public/protected/private heading
	buildCode_Methods(info, access){

		var methods = info.methods.filter(function(m){ return parseInt(m.access)==access; });
		if(methods.length==0)
			return '';

		var ret = '';
		var privateStatics = [];

		if(access==PUBLIC)
			ret += "\n\t" + this.comment("Public Methods");
		else
			ret += "\n\t" + ((access==PRIVATE)?'private':'protected') + "\n";

		for(var i=0; i<methods.length; i++){

			var method = methods[i];

			ret += "\n\tdef " + ((method.isStatic)?'self.':'') + method.mName + "\n";

			//abstract methods are left for the subclasses to fill in
			if(method.isAbstract)
				ret += "\t\traise NotImplementedError, \"#{self.class} must implement " + method.mName + "\"\n";
			else
				ret += "\t\t" + this.comment("...");

			ret += "\tend\n";

			//private/protected don't apply to class methods (def self.x), they need private_class_method
			if(method.isStatic && access!=PUBLIC)
				privateStatics.push(':' + method.mName);
		}

		if(privateStatics.length>0)
			ret += "\n\tprivate_class_method " + privateStatics.join(', ') + "\n";

		return ret;
	}

	// some useful common code structures, from sample_code/Ruby.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
