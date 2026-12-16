import { VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/CSharp.txt?raw';

export class CSharpCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "C#";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							methods: {
										//non-virtual methods already can't be overridden; C# has no keyword for it
										final: false
									 },
							members: {
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"cs\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) + "\n\n" +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info) +
					"}";

		return ret;
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		//build the left part that usually looks like "public sealed class foo"
		//(a top level class can't be private in C#, internal is the closest thing)
		var ret = 	((info.isPublic)?'public ':'internal ') +
					((info.isAbstract)?'abstract ':'') +
					((info.isFinal)?'sealed ':'') +
					'class ' + info.name;

		//the ancestor and interfaces all go after the colon, ancestor first
		var parents = [];
		if(info.hasAncestor)
			parents.push(info.ancestor);
		if(info.hasInterfaces)
			parents = parents.concat(info.interfaces.map(function(i){ return i.mName; }));
		if(parents.length>0)
			ret += ' : ' + parents.join(', ');

		//finally add the '{'
		ret += ' {';
		return ret;

	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret="\t" + this.comment("Constructor") +
				"\tpublic " + info.name + "()" + ((info.hasAncestor)?' : base()':'') + "{\n" +
				"\n\t\t" + this.comment("...") +
				"\t}\n";
		return ret;
	}

	//format a value as a C# literal of the given type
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

	//build out all the methods
	buildCode_Methods(item, info){

		var typeToStr = ['void', 'int', 'short', 'long', 'byte', 'float', 'double', 'char', 'string', 'bool'];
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

				//get the method
				var method = methods[i];
				var type = parseInt(method.mType);

				//NOTE: C# methods can't be overridden unless they're marked virtual, so "final" needs no keyword
				ret += 	"\t" +
						accessToStr[method.access] + ' ' +
						((method.isAbstract)?'abstract ':'') +
						((method.isStatic)?'static ':'') +
						typeToStr[type] + ' ' +
						method.mName + "()";

				//abstract methods have no body
				if(method.isAbstract){
					ret += ";\n\n";
					continue;
				}

				ret += 	"{\n" +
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

	//build out all the member variables
	buildCode_Members(item, info){

		var typeToStr = ['void', 'int', 'short', 'long', 'byte', 'float', 'double', 'char', 'string', 'bool'];
		var accessToStr = ['private', 'public', 'protected'];

		//get list of members
		var members = info.members;

		//code to return
		var ret = '';

		if(info.hasMembers){

			//code to return:
			ret = "\t" + this.comment("Member Variables");

			//loop over members
			for(var i=0; i<members.length; i++){

				//get the member
				var member = members[i];
				var val = this.memberValue(member);

				//NOTE: in C# a const is always static, so the two keywords never go together
				ret += 	"\t" +
						accessToStr[member.access] + ' ' +
						((member.isConst)?'const ':((member.isStatic)?'static ':'')) +
						typeToStr[parseInt(member.mType)] + ' ' +
						member.mName +
						((val!=null) ? ' = ' + this.literal(member.mType, val) : '') +
						";\n";

			}//next i

			ret += "\n";

		}//endif has members

		return ret;
	}

	// some useful common code structures, from sample_code/CSharp.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
