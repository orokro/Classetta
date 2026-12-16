import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Swift.txt?raw';

export class SwiftCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);	

		//Make note of language name
		this.langName = "Swift";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							abstract: false,
							methods: {
										abstract: false,
										protected: false
									 },
							members: {
										protected: false
									 }
						};
						
		//build the area for the code:
		this.DOM.append("<pre><code class=\"swift\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) + "\n" +
					this.buildCode_Members(item, info) +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Destructor(item, info) +
					this.buildCode_Methods(item, info) +
					"}";

		return ret;
	}

	//Swift names for our types
	typeName(type){
		return ['Void', 'Int', 'Int16', 'Int64', 'Int8', 'Float', 'Double', 'Character', 'String', 'Bool'][parseInt(type)];
	}

	//format a value as a Swift literal of the given type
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

	//Swift has no protected, so it's treated as private
	accessOf(thing){
		return (parseInt(thing.access)==PUBLIC) ? 'public' : 'private';
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 	((info.isPublic)?'public ':'private ') +
					((info.isFinal)?'final ':'') +
					'class ' + info.name;

		//the ancestor and protocols (Swift's interfaces) all go after the colon, ancestor first
		var parents = [];
		if(info.hasAncestor)
			parents.push(info.ancestor);
		if(info.hasInterfaces)
			parents = parents.concat(info.interfaces.map(function(i){ return i.mName; }));
		if(parents.length>0)
			ret += ': ' + parents.join(', ');

		return ret + ' {\n';
	}

	//build out all the member variables
	buildCode_Members(item, info){

		var me = this;
		var ret = '';

		if(info.hasMembers){

			ret = "\t" + this.comment("Member Variables");

			info.members.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	"\t" + me.accessOf(m) + ' ' +
						((m.isStatic)?'static ':'') +
						((m.isConst)?'let ':'var ') +
						m.mName + ': ' + me.typeName(m.mType) +
						//a variable with no value has to be an optional
						((val==null) ? '? = nil' : ' = ' + me.literal(m.mType, val)) + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = 	"\t" + this.comment("Constructor") +
					"\t" + ((info.hasAncestor)?'override ':'') + "init() {\n";

		//in Swift the subclass sets up its own properties first, then calls super.init()
		if(info.hasAncestor)
			ret += 	"\t\t" + this.comment("...") + "\n" +
					"\t\t" + this.comment("Call Super Constructor") +
					"\t\tsuper.init()\n";
		else
			ret += "\t\t" + this.comment("...");

		return ret + "\t}\n";
	}

	//build a destructor method for the class:
	buildCode_Destructor(item, info){

		return 	"\n\t" + this.comment("Optional Destructor") +
				"\tdeinit {\n" +
				"\t\t" + this.comment("...") +
				"\t}\n";
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var methods = info.methods;
		var ret = '';

		if(info.hasMethods){

			ret = "\n\t" + this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				ret += 	"\t" + this.accessOf(method) + ' ' +
						((method.isConst && !method.isStatic)?'final ':'') +
						((method.isStatic)?'static ':'') +
						"func " + method.mName + "()" + ((type==VOID)?'':' -> ' + this.typeName(type)) + " {\n";

				//Swift has no abstract methods, so it crashes if a subclass didn't override it
				if(method.isAbstract)
					ret += "\t\tfatalError(\"Subclasses must override " + method.mName + "()\")\n";
				else{
					ret += "\t\t" + this.comment("...");

					//non-void methods have to return something
					if(type!=VOID)
						ret += "\t\treturn " + this.literal(type, this.zeroValue(type)) + "\n";
				}

				ret += "\t}\n\n";
			}

			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	// some useful common code structures, from sample_code/Swift.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
