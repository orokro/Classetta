import { PUBLIC, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Perl.txt?raw';

export class PerlCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "Perl";

		//set up comment styles
		this.singleLineComments = "# ";
		this.multiLineComments = { 	  open: "=begin comment\n",
									 close: "\n=cut",
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							final: false,
							abstract: false,
							private: false,
							types: false,
							interfaces: false,
							methods: {
										abstract: false,
										final: false,
										private: false,
										protected: false
									 },
							members: {
										private: false,
										protected: false
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"perl\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) +
					this.buildCode_StaticMembers(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"\n" + this.comment("All Packages must end in a true statement") +
					"1;";

		return ret;
	}

	//OVERRIDES generic parent class adds some comments with warnings
	buildCode_Warnings(item, info){

		var ret = this.getWarningText(info);

		ret +=	"\n" +
				"NOTE: "+this.langName+" doesn't have syntax for defining a class. This code belongs in a file called: \"" + info.name + ".pm\".\n" +
				"ALSO NOTE: Nobody should use Perl for anything, ever.";

		//finish up the comment
		ret = this.wrapMuliLineComment(ret) + "\n";

		return ret;
	}

	//format a value as a Perl literal of the given type
	literal(type, val){
		var single = function(s){ return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; };
		switch(parseInt(type)){
			case CHAR:		return single(String(val).charAt(0));
			case STRING:	return single(val);
			case BOOLEAN:	return (val==true || val=="true") ? '1' : '0';
			default:		return String(val);
		}
	}

	//the value a member starts with, as Perl code
	valueOf(member){
		var val = this.memberValue(member);
		return (val==null) ? 'undef' : this.literal(member.mType, val);
	}

	//name of a member or method, with a leading _ if it's not public (Perl's convention for "private")
	plName(thing){
		return ((thing.access==PUBLIC)?'':'_') + thing.mName;
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 	"package " + info.name + ";\n\n" +
					"use strict;\n" +
					"use warnings;\n";

		//inherit from the ancestor (this also loads its .pm file)
		if(info.hasAncestor)
			ret += "use parent '" + info.ancestor + "';\n";

		return ret;

	}

	//constants and static members are package level in Perl
	buildCode_StaticMembers(item, info){

		var me = this;
		var ret = '';

		var constants = info.members.filter(function(m){ return m.isConst==true; });
		if(constants.length>0){
			ret += "\n" + this.comment("Constants");
			constants.forEach(function(m){
				ret += "use constant " + m.mName + " => " + me.valueOf(m) + ";\n";
			});
		}

		var statics = info.members.filter(function(m){ return m.isStatic==true && m.isConst!=true; });
		if(statics.length>0){
			ret += "\n" + this.comment("Static Members (package variables)");
			statics.forEach(function(m){
				ret += ((m.access==PUBLIC)?'our':'my') + " $" + m.mName + " = " + me.valueOf(m) + ";\n";
			});
		}

		return ret;
	}

	//the constructor makes a hash with all the instance variables and blesses it into the class
	buildCode_Constructor(item, info){

		var me = this;
		var members = info.members.filter(function(m){ return m.isStatic!=true && m.isConst!=true; });

		var ret = 	"\n" + this.comment("Constructor") +
					"sub new {\n" +
					"\tmy ($class) = @_;\n\n";

		if(info.hasAncestor){

			//let the ancestor build the object, then add our own members to it
			ret += 	"\t" + this.comment("Call Super Constructor") +
					"\tmy $self = $class->SUPER::new();\n";
			if(members.length>0){
				ret += "\n\t" + this.comment("Instance Variables");
				members.forEach(function(m){
					ret += "\t$self->{" + me.plName(m) + "} = " + me.valueOf(m) + ";\n";
				});
			}

		}else{

			ret += 	"\tmy $self = bless {\n";
			members.forEach(function(m){
				ret += "\t\t" + me.plName(m) + " => " + me.valueOf(m) + ",\n";
			});
			ret += "\t}, $class;\n";
		}

		ret += 	"\n\t" + this.comment("...") +
				"\treturn $self;\n" +
				"}\n";
		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var me = this;
		if(!info.hasMethods)
			return '';

		var ret = "\n" + this.comment("Methods");
		info.methods.forEach(function(m){
			ret += 	"sub " + me.plName(m) + " {\n" +
					"\tmy (" + ((m.isStatic)?'$class':'$self') + ") = @_;\n";
			if(m.isAbstract)
				ret += "\tdie \"Abstract method " + m.mName + "() must be implemented by a subclass\\n\";\n";
			else
				ret += "\t" + me.comment("...");
			ret += "}\n\n";
		});

		return ret.replace(/\n\n$/, '\n');
	}

	// some useful common code structures, from sample_code/Perl.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
