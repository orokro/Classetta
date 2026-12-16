import { VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/VBNet.txt?raw';

export class VBNetCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "VB.NET";

		//set up comment styles
		this.singleLineComments = "'";
		this.multiLineComments = { 	  open: '',
									 close: '',
									prefix: "'"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							methods: {
										//methods already can't be overridden unless marked Overridable; there's no keyword for final
										final: false
									 },
							members: {
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"vbnet\"></code></pre>");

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
					"End Class";

		return ret;
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		//build the left part that usually looks like "Public NotInheritable Class Foo"
		//(a top level class can't be Private in VB.NET, Friend is the closest thing)
		var ret = 	((info.isPublic)?'Public ':'Friend ') +
					((info.isFinal)?'NotInheritable ':'') +
					((info.isAbstract)?'MustInherit ':'')+
					'Class ' + info.name;

		//if it extends anything, add that here:
		if(info.hasAncestor)
			ret += '\n\tInherits ' + info.ancestor;

		//if it implements any interfaces, add those here:
		if(info.hasInterfaces)
			ret += "\n\tImplements " + info.interfaces.map(function(i){ return i.mName; }).join(', ');

		return ret;

	}

	//format a value as a VB.NET literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case SHORT:		return val + 'S';
			case LONG:		return val + 'L';
			case FLOAT:		return this.decimal(val) + 'F';
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return '"' + String(val).charAt(0).replace(/"/g, '""') + '"c';
			case STRING:	return '"' + String(val).replace(/"/g, '""') + '"';
			case BOOLEAN:	return (val==true || val=="true") ? 'True' : 'False';
			default:		return String(val);
		}
	}

	//build out all the member variables
	buildCode_Members(item, info){

		var typeToStr = ['', 'Integer', 'Short', 'Long', 'Byte', 'Single', 'Double', 'Char', 'String', 'Boolean'];
		var accessToStr = ['Private', 'Public', 'Protected'];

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

				//NOTE: a Const is always Shared in VB.NET, so the two keywords never go together
				ret += 	"\t" +
						accessToStr[member.access] + ' ' +
						((member.isConst)?'Const ':((member.isStatic)?'Shared ':'')) +
						member.mName + ' As ' + typeToStr[parseInt(member.mType)] +
						((val!=null) ? ' = ' + this.literal(member.mType, val) : '') +
						"\n";

			}//next i

			ret += "\n";

		}//endif has members

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = 	"\t" + this.comment("Constructor") +
					"\tPublic Sub New()\n";

		//if the class has an ancestor lets call super in the constructor!
		if(info.hasAncestor)
			ret += 	"\n\t\t" + this.comment("Call Super Constructor") +
					"\t\tMyBase.New()\n";

		ret +=	"\n\t\t" + this.comment("...") +
				"\tEnd Sub\n";
		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var typeToStr = ['', 'Integer', 'Short', 'Long', 'Byte', 'Single', 'Double', 'Char', 'String', 'Boolean'];
		var accessToStr = ['Private', 'Public', 'Protected'];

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
				var isSub = (type==VOID);

				//NOTE: VB.NET methods can't be overridden unless they're Overridable, so "final" needs no keyword
				ret += 	"\t" +
						accessToStr[method.access] + ' ' +
						((method.isAbstract)?'MustOverride ':'') +
						((method.isStatic)?'Shared ':'') +
						((isSub)?'Sub ':'Function ') +
						method.mName + "()" +
						((isSub)?'':' As ' + typeToStr[type]) + "\n";

				//abstract methods have no body
				if(method.isAbstract){
					ret += "\n";
					continue;
				}

				ret += 	"\t\t" + this.comment("...");

				//functions return something
				if(!isSub)
					ret += "\t\tReturn " + this.literal(type, this.zeroValue(type)) + "\n";

				ret +=	"\t" + ((isSub)?'End Sub':'End Function') + "\n\n";

			}//next i

			//no blank line after the last method
			ret = ret.replace(/\n\n$/, '\n');

		}//endif has methods

		return ret;
	}

	// some useful common code structures, from sample_code/VBNet.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
