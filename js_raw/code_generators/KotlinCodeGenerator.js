import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/Kotlin.txt?raw';

export class KotlinCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Kotlin";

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
		this.DOM.append("<pre><code class=\"kotlin\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		//Kotlin has no static members; they live in the class's "companion object" instead
		var instanceMembers = info.members.filter(function(m){ return !m.isStatic; });
		var instanceMethods = info.methods.filter(function(m){ return !m.isStatic; });

		//variable to build the code
		var ret = 	this.buildCode_Warnings(item, info) +
					this.buildCode_Definition(item, info) + "\n" +
					this.buildCode_Members(instanceMembers, instanceMethods, "\t") +
					this.buildCode_Constructor(item, info) +
					this.buildCode_Methods(instanceMethods, info, "\t") +
					this.buildCode_Companion(item, info) +
					"}";

		return ret;
	}

	//Kotlin names for our types
	typeName(type){
		return ['Unit', 'Int', 'Short', 'Long', 'Byte', 'Float', 'Double', 'Char', 'String', 'Boolean'][parseInt(type)];
	}

	//format a value as a Kotlin literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case LONG:		return val + 'L';
			case FLOAT:		return this.decimal(val) + 'f';
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return "'" + String(val).charAt(0).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
			case STRING:	return this.quote(val).replace(/\$/g, '\\$');
			case BOOLEAN:	return (val==true || val=="true") ? 'true' : 'false';
			default:		return String(val);
		}
	}

	//everything in Kotlin is public unless it says otherwise, so only the other two are written out
	accessOf(thing){
		return ['private ', '', 'protected '][parseInt(thing.access)];
	}

	//build essentially the first line of the class: the defition
	buildCode_Definition(item, info){

		//Kotlin classes are final unless marked "open", so a regular class is made open
		//to behave like it would in most other languages
		var ret = 	((info.isPublic)?'':'private ') +
					((info.isAbstract)?'abstract ':((info.isFinal)?'':'open ')) +
					'class ' + info.name;

		//the ancestor (with its constructor call) and the interfaces all go after the colon
		var parents = [];
		if(info.hasAncestor)
			parents.push(info.ancestor + '()');
		if(info.hasInterfaces)
			parents = parents.concat(info.interfaces.map(function(i){ return i.mName; }));
		if(parents.length>0)
			ret += ' : ' + parents.join(', ');

		return ret + ' {\n';
	}

	//build out a list of member variables
	buildCode_Members(members, methods, indent){

		var me = this;
		var ret = '';

		//on the JVM, a property comes with its own getX()/setX() methods, so if the class also has
		//methods with those names, the property's ones get renamed with @JvmName to avoid a clash
		var methodNames = methods.map(function(m){ return String(m.mName); });
		var clash = function(m, prefix){
			return (parseInt(m.access)!=PRIVATE && !(m.isConst && m.isStatic) &&
					methodNames.indexOf(prefix + me.firstToUpper(m.mName))>=0);
		};

		if(members.length>0){

			ret = indent + this.comment("Member Variables");

			members.forEach(function(m){
				var val = me.memberValue(m);
				var cap = me.firstToUpper(m.mName);
				if(clash(m, 'get'))
					ret += indent + '@get:JvmName("get' + cap + 'Property") ' + me.comment('(the class has its own get' + cap + '())');
				if(!m.isConst && clash(m, 'set'))
					ret += indent + '@set:JvmName("set' + cap + 'Property") ' + me.comment('(the class has its own set' + cap + '())');
				ret += 	indent + me.accessOf(m) +
						//a static constant is a compile-time constant
						((m.isConst && m.isStatic)?'const ':'') +
						((m.isConst)?'val ':'var ') +
						m.mName + ': ' + me.typeName(m.mType) +
						//a variable with no value has to be nullable
						((val==null) ? '? = null' : ' = ' + me.literal(m.mType, val)) + "\n";
			});

			ret += "\n";
		}

		return ret;
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var ret = 	"\t" + this.comment("Constructor code goes in an init block") +
					"\tinit {\n";

		//the super constructor is called up in the class definition, where the ancestor is named
		if(info.hasAncestor)
			ret += "\t\t" + this.comment("(the Super Constructor was already called by " + info.ancestor + "() above)");

		return ret + "\t\t" + this.comment("...") + "\t}\n";
	}

	//build out a list of methods
	buildCode_Methods(methods, info, indent){

		var ret = '';

		if(methods.length>0){

			ret = "\n" + indent + this.comment("Methods");

			for(var i=0; i<methods.length; i++){

				var method = methods[i];
				var type = parseInt(method.mType);

				//methods are final unless marked "open"; in an open class a regular method is made open too
				var isOpen = (!method.isAbstract && !method.isConst && !method.isStatic &&
							  parseInt(method.access)!=PRIVATE && !info.isFinal);

				ret += 	indent + this.accessOf(method) +
						((method.isAbstract)?'abstract ':'') +
						((isOpen)?'open ':'') +
						"fun " + method.mName + "()" + ((type==VOID)?'':': ' + this.typeName(type));

				//abstract methods have no body
				if(method.isAbstract){
					ret += "\n\n";
					continue;
				}

				ret += " {\n" + indent + "\t" + this.comment("...");

				//non-void methods have to return something
				if(type!=VOID)
					ret += indent + "\treturn " + this.literal(type, this.zeroValue(type)) + "\n";

				ret += indent + "}\n\n";
			}

			ret = ret.replace(/\n\n$/, '\n');
		}

		return ret;
	}

	//static members and methods go in the companion object
	buildCode_Companion(item, info){

		var members = info.members.filter(function(m){ return m.isStatic; });
		var methods = info.methods.filter(function(m){ return m.isStatic; });

		if(members.length==0 && methods.length==0)
			return '';

		var ret = 	"\n\t" + this.comment("Static members and methods live in the companion object") +
					"\tcompanion object {\n" +
					this.buildCode_Members(members, methods, "\t\t") +
					this.buildCode_Methods(methods, info, "\t\t");

		//tidy up the spacing, depending on what the companion object had in it
		ret = ret.replace(/\n\n$/, '\n').replace(/\{\n\n/, '{\n').replace(/\n\n\n/g, '\n\n');

		return ret + "\t}\n";
	}

	// some useful common code structures, from sample_code/Kotlin.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
