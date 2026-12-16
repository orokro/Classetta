import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN } from '../ClassItem.js';
import { CodeGenerator } from '../CodeGenerator.js';
import extraSamples from '../../sample_code/ObjC.txt?raw';

export class ObjCCodeGenerator extends CodeGenerator {

	constructor(DOM){
		super(DOM);

		//Make note of language name
		this.langName = "Objective-C";

		//set up comment styles
		this.singleLineComments = "// ";
		this.multiLineComments = { 	  open: '/*\n',
									 close: '\n*/',
									prefix: "\t"	};

		//set up what this class supports:
		//Note: support is assumed by default, so this only has to disable features
		this.features = {
							private: false,
							abstract: false,
							final: false,
							methods: {
										abstract: false,
										final: false,
										protected: false
									 },
							members: {
									 }
						};

		//build the area for the code:
		this.DOM.append("<pre><code class=\"objectivec\"></code></pre>");

		//cache reference to the PRE tag
		this.codeDOM = $(this.DOM.find('code'));

	}

	//builds the code!
	buildCode(item, info){

		var ret = 	this.buildCode_Warnings(item, info) +
					"#import <Foundation/Foundation.h>\n\n" +
					this.buildCode_Interface(item, info) +
					this.buildCode_Implementation(item, info);

		return ret;
	}

	//Objective-C names for our types
	typeName(type){
		return ['void', 'int', 'short', 'long long', 'int8_t', 'float', 'double', 'char', 'NSString *', 'BOOL'][parseInt(type)];
	}

	//a type followed by a name (pointers hug the name: NSString *name)
	declare(type, name){
		var t = this.typeName(type);
		return t + ((t.slice(-1)=='*')?'':' ') + name;
	}

	//format a value as an Objective-C literal of the given type
	literal(type, val){
		switch(parseInt(type)){
			case LONG:		return val + 'LL';
			case FLOAT:		return this.decimal(val) + 'f';
			case DOUBLE:	return this.decimal(val);
			case CHAR:		return "'" + String(val).charAt(0).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
			case STRING:	return '@' + this.quote(val);
			case BOOLEAN:	return (val==true || val=="true") ? 'YES' : 'NO';
			default:		return String(val);
		}
	}

	//a method's signature: - for instance methods, + for class (static) methods
	signature(method){
		return ((method.isStatic)?'+ ':'- ') + '(' + this.typeName(method.mType) + ')' + method.mName;
	}

	//the @interface: what other classes can see
	buildCode_Interface(item, info){

		var me = this;
		var ret = "@interface " + info.name + " : " + ((info.hasAncestor)?info.ancestor:'NSObject');

		//protocols are Objective-C's interfaces
		if(info.hasInterfaces)
			ret += ' <' + info.interfaces.map(function(i){ return i.mName; }).join(', ') + '>';

		//protected members are instance variables in the @interface, so subclasses can see them
		var protectedMembers = info.members.filter(function(m){ return !m.isStatic && parseInt(m.access)==PROTECTED; });
		if(protectedMembers.length>0){
			ret += " {\n@protected\n";
			protectedMembers.forEach(function(m){
				ret += "\t" + me.declare(m.mType, '_' + m.mName) + ";\n";
			});
			ret += "}";
		}
		ret += "\n\n";

		//public members are properties (which make the getter and setter automatically)
		var publicMembers = info.members.filter(function(m){ return !m.isStatic && parseInt(m.access)==PUBLIC; });
		if(publicMembers.length>0){
			ret += this.comment("Public Member Variables, as properties");
			publicMembers.forEach(function(m){
				var type = parseInt(m.mType);
				var attrs = ['nonatomic'];
				if(type==STRING) attrs.push('copy');
				if(m.isConst) attrs.push('readonly');
				ret += "@property (" + attrs.join(', ') + ") " + me.declare(type, m.mName) + ";\n";
			});
			ret += "\n";
		}

		//only public methods are declared here; the rest are only in the @implementation
		var publicMethods = info.methods.filter(function(m){ return parseInt(m.access)==PUBLIC; });
		if(publicMethods.length>0){
			ret += this.comment("Public Methods");
			publicMethods.forEach(function(m){
				ret += me.signature(m) + ";\n";
			});
			ret += "\n";
		}

		return ret + "@end\n\n\n";
	}

	//the @implementation: the actual code
	buildCode_Implementation(item, info){

		var me = this;
		var ret = "@implementation " + info.name;

		//private members are instance variables in the @implementation, where nothing else can see them
		var privateMembers = info.members.filter(function(m){ return !m.isStatic && parseInt(m.access)==PRIVATE; });
		if(privateMembers.length>0){
			ret += " {\n\t" + this.comment("Private Member Variables");
			privateMembers.forEach(function(m){
				ret += "\t" + me.declare(m.mType, '_' + m.mName) + ";\n";
			});
			ret += "}";
		}
		ret += "\n\n";

		//statics are plain C variables in the file
		if(info.hasStaticMembers){
			ret += this.comment("Objective-C has no static members; static variables in the file do the same job");
			info.staticMembers.forEach(function(m){
				var val = me.memberValue(m);
				ret += 	"static " + ((m.isConst)?'const ':'') + me.declare(m.mType, m.mName) +
						((val!=null) ? ' = ' + me.literal(m.mType, val) : '') + ";\n";
			});
			ret += "\n";
		}

		ret += 	this.buildCode_Constructor(item, info) +
				this.buildCode_Destructor(item, info) +
				this.buildCode_Methods(item, info);

		return ret + "@end";
	}

	//build a constructor method for the class:
	buildCode_Constructor(item, info){

		var me = this;
		var ret = 	this.comment("Constructor") +
					"- (instancetype)init {\n" +
					"\t" + this.comment("Call Super Constructor") +
					"\tself = [super init];\n" +
					"\tif (self) {\n";

		//instance variables can't have starting values, so they're set here
		info.members.forEach(function(m){
			var val = me.memberValue(m);
			if(!m.isStatic && val!=null)
				ret += "\t\t_" + m.mName + " = " + me.literal(m.mType, val) + ";\n";
		});

		return 	ret + "\t\t" + this.comment("...") +
				"\t}\n" +
				"\treturn self;\n" +
				"}\n\n";
	}

	//build a destructor method for the class:
	buildCode_Destructor(item, info){

		return 	this.comment("Optional Destructor") +
				"- (void)dealloc {\n" +
				"\t" + this.comment("...") +
				"}\n\n";
	}

	//build out all the methods
	buildCode_Methods(item, info){

		var ret = '';

		if(info.hasMethods){

			ret = this.comment("Methods");

			for(var i=0; i<info.methods.length; i++){

				var method = info.methods[i];
				var type = parseInt(method.mType);

				ret += this.signature(method) + " {\n";

				//there are no abstract methods, so the usual trick is to complain if it wasn't overridden
				if(method.isAbstract)
					ret += 	"\t" + this.comment("\"Abstract\": subclasses have to override this") +
							"\t[self doesNotRecognizeSelector:_cmd];\n";
				else
					ret += "\t" + this.comment("...");

				//non-void methods have to return something
				if(type!=VOID)
					ret += "\treturn " + ((type==STRING) ? '@""' : this.literal(type, this.zeroValue(type))) + ";\n";

				ret += "}\n\n";
			}
		}

		return ret;
	}

	// some useful common code structures, from sample_code/ObjC.txt
	buildExtraSamplesCode(){
		return extraSamples;
	}

}
