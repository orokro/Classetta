import { VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/VB6.txt?raw';

export class VB6CodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "VB6";

		//set up comment styles
		this.singleLineComments = "'";
		this.multiLineComments = { 	  open: '',
									 close: '',
									prefix: "'"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							inheritance: false,
							final: false,
							abstract: false,
							private: false,
							methods: {
										abstract: false,
										final: false,
										static: false,
										protected: false
									 },
							members: {
										final: true,
										static: false,
										protected: false
									 }
						};


		//build the area for the code:
		this.DOM.append("<pre><code class=\"vbscript\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) +
					this.buildCode_Constants(item, info) +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(item, info);

		return ret.replace(/\n+$/, '');
	}

	//format a value as a VB6 literal of the given type (VB6 has no Char type, so chars are Strings)
	literal(type, val){
		switch(parseInt(type)){
			case FLOAT:
			case DOUBLE:	return String(val);
			case CHAR:		return '"' + String(val).charAt(0).replace(/"/g, '""') + '"';
			case STRING:	return '"' + String(val).replace(/"/g, '""') + '"';
			case BOOLEAN:	return (val==true || val=="true") ? 'True' : 'False';
			default:		return String(val);
		}
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 	this.comment("NOTE: "+this.langName+" doesn't have syntax for defining a class. This code belongs in a file called: \"" + info.name + ".cls\".");

		//if it has interfaces, lets spit em out
		if(info.hasInterfaces){
			ret += "\n";
			for(var i=0; i<info.interfaces.length; i++)
				ret += "Implements " + info.interfaces[i].mName + "\n";
		}
		ret += "\n";

		return ret;

	}

	//build out all the constants
	buildCode_Constants(item, info){

		var typeToStr = ['Variant', 'Integer', 'Integer', 'Long', 'Byte', 'Single', 'Double', 'String', 'String', 'Boolean'];
		var me = this;
		var items = info.constMembers;
		var ret = '';

		if(items.length>0){

			ret = 	this.comment("Constants") +
					this.comment("NOTE: In "+this.langName+" Class Constants can only be private.");

			items.forEach(function(itm){
				ret += 	'Private Const ' + itm.mName + ' As ' +  typeToStr[parseInt(itm.mType)] + " = " + me.literal(itm.mType, me.memberValue(itm)) + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build out all the member variables
	buildCode_Members(item, info){

		var typeToStr = ['Variant', 'Integer', 'Integer', 'Long', 'Byte', 'Single', 'Double', 'String', 'String', 'Boolean'];
		var accessToStr = ['Private', 'Public', 'Private'];
		var items = info.members.filter(function(n){ return (n.isConst!=true);});
		var ret = '';

		if(items.length>0){

			ret = 	this.comment("Members");

			items.forEach(function(itm){
				ret += 	accessToStr[itm.access] + ' ' + itm.mName + ' As ' +  typeToStr[parseInt(itm.mType)] + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var me = this;
		var ret=this.comment("Constructor") +
				this.comment("NOTE: "+this.langName+" Constructors cannot take parameters!") +
				"Private Sub Class_Initialize()\n";

		//members with a starting value get it here, VB6 can't set them where they're declared
		var items = info.members.filter(function(n){ return (n.isConst!=true && n.val!=null && n.val!=='');});

		if(items.length>0){
			ret += "\n\t" + this.comment("Initialize our Member Variables");
			items.forEach(function(itm){
				ret += "\t" + itm.mName + ' = ' + me.literal(itm.mType, itm.val) + "\n";
			});
		}

		ret += 	"\n\t" + this.comment("...") +
				"End Sub\n\n";
		return ret;
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var typeToStr = ['Variant', 'Integer', 'Integer', 'Long', 'Byte', 'Single', 'Double', 'String', 'String', 'Boolean'];
		var accessToStr = ['Private', 'Public', 'Private'];
		var methods = info.methods;
		var ret = '';

		if(info.hasMethods){

			ret = this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				if(type==VOID)
					ret += 	accessToStr[method.access] + ' Sub ' +
							method.mName + "()\n" +
							"\t" + this.comment("...") +
							"End Sub\n\n";
				else
					//a Function returns a value by assigning it to the function's own name
					ret += 	accessToStr[method.access] + ' Function ' +
							method.mName + "() As " + typeToStr[type] + "\n" +
							"\t" + this.comment("...") +
							"\t" + method.mName + " = " + this.literal(type, this.zeroValue(type)) + "\n" +
							"End Function\n\n";
			}//next i

		}//endif has methods

		return ret;
	}

	// some useful common code structures, from sample_code/VB6.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
