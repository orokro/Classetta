import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Scala.txt?raw';

export class ScalaCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Scala";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							methods: {
									 },
							members: {
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"scala\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//Scala has no statics; they go in the class's "companion object" instead
		var instanceMembers = info.members.filter(function(m){ return !m.isStatic; });
		var instanceMethods = info.methods.filter(function(m){ return !m.isStatic; });

		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) + "\n" +
					this.buildCode_Members(instanceMembers, "\t") +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(instanceMethods, "\t") +
					"}\n" +
					this.buildCode_Companion(item, info);

		return ret.replace(/\n+$/, '');
	}

	//Scala names for our types
	typeName(type){
		return ['Unit', 'Int', 'Short', 'Long', 'Byte', 'Float', 'Double', 'Char', 'String', 'Boolean'][parseInt(type)];
	}

	//format a value as a Scala literal of the given type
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

	//everything is public unless it says otherwise
	accessOf(thing){
		return ['private ', '', 'protected '][parseInt(thing.access)];
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		var ret = 	((info.isPublic)?'':'private ') +
					((info.isAbstract)?'abstract ':'') +
					((info.isFinal)?'final ':'') +
					'class ' + info.name;

		//the ancestor comes first after "extends"; traits (Scala's interfaces) are mixed in "with" it
		var parents = [];
		if(info.hasAncestor)
			parents.push(info.ancestor + '()');
		if(info.hasInterfaces)
			parents = parents.concat(info.interfaces.map(function(i){ return i.mName; }));
		if(parents.length>0)
			ret += ' extends ' + parents.join(' with ');

		return ret + ' {\n';
	}

	//build out a list of member variables
	buildCode_Members(members, indent){

		var me = this;
		var ret = '';

		if(members.length>0){

			ret = indent + this.comment("Member Variables");

			members.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	indent + me.accessOf(m) +
						((m.isConst)?'val ':'var ') +
						m.mName + ': ' +
						//every variable needs a value, so a missing one is an Option that starts out as None
						((val==null) ? 'Option[' + me.typeName(m.mType) + '] = None' : me.typeName(m.mType) + ' = ' + me.literal(m.mType, val)) + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//the class body itself is the constructor
	buildCode_Constructor(item, info){

		var ret = "\t" + this.comment("Constructor: code in the class body runs when an object is made");

		//the super constructor is called up in the class definition, where the ancestor is named
		if(info.hasAncestor)
			ret += "\t" + this.comment("(the Super Constructor was already called by " + info.ancestor + "() above)");

		return ret + "\t" + this.comment("...");
	}

	//build out a list of methods
	buildCode_Methods(methods, indent){

		var ret = '';

		if(methods.length>0){

			ret = "\n" + indent + this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				ret += 	indent + this.accessOf(method) +
						((method.isConst && !method.isAbstract)?'final ':'') +
						"def " + method.mName + "(): " + this.typeName(type);

				//abstract methods just have no body
				if(method.isAbstract){
					ret += "\n\n";
					continue;
				}

				ret += " = {\n" + indent + "\t" + this.comment("...");

				//the last expression is the return value
				if(type!=VOID)
					ret += indent + "\t" + this.literal(type, this.zeroValue(type)) + "\n";

				ret += indent + "}\n\n";
			}

			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	//static members and methods go in the companion object, which has the same name as the class
	buildCode_Companion(item, info){

		var members = info.members.filter(function(m){ return m.isStatic; });
		var methods = info.methods.filter(function(m){ return m.isStatic; });

		if(members.length==0 && methods.length==0)
			return '';

		var ret = 	"\n" + this.comment("Static members and methods live in the companion object") +
					((info.isPublic)?'':'private ') + "object " + info.name + " {\n" +
					this.buildCode_Members(members, "\t") +
					this.buildCode_Methods(methods, "\t");

		//tidy up the spacing
		ret = ret.replace(/\n\n$/, '\n').replace(/\n\n\n/g, '\n\n');

		return ret + "}\n";
	}

	// some useful common code structures, from sample_code/Scala.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
