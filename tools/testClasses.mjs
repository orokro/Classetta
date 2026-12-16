// Classes for checking the generators. Unlike the demos, these are meant to be valid in every
// language, so the output should compile (Dog needs an Animal base and Pet/Named interfaces stubbed in).
import { PRIVATE, PUBLIC, PROTECTED, VOID, INT, SHORT, LONG, BYTE, FLOAT, DOUBLE, CHAR, STRING, BOOLEAN, ClassItem } from '../js_raw/ClassItem.js';

const member = (mName, mType, val, opts = {}) => ({ mName, mType, val, access: PRIVATE, isStatic: false, isConst: false, ...opts });
const method = (mName, mType, opts = {}) => ({ mName, mType, access: PUBLIC, isStatic: false, isConst: false, isAbstract: false, params: [], ...opts });

export const testClasses = {

	Plain() {
		const c = new ClassItem(200);
		c.setName('Plain');
		return c;
	},

	Widget() {
		const c = new ClassItem(201);
		c.setName('Widget');
		c.addMember(member('count', INT, 42, { access: PUBLIC }));
		c.addMember(member('small', SHORT, 7));
		c.addMember(member('big', LONG, 123456789, { access: PROTECTED }));
		c.addMember(member('octet', BYTE, 12));
		c.addMember(member('ratio', FLOAT, 0.5));
		c.addMember(member('precise', DOUBLE, 2.25));
		c.addMember(member('letter', CHAR, 'x'));
		c.addMember(member('label', STRING, 'hello'));
		c.addMember(member('enabled', BOOLEAN, false));
		c.addMember(member('noValue', INT, null));
		c.addMember(member('instances', INT, 0, { access: PUBLIC, isStatic: true }));
		c.addMember(member('MAX_SIZE', INT, 100, { access: PUBLIC, isStatic: true, isConst: true }));
		c.addMember(member('id', LONG, 1, { isConst: true }));
		c.addMethod(method('reset', VOID));
		c.addMethod(method('getCount', INT));
		c.addMethod(method('getSmall', SHORT, { access: PROTECTED }));
		c.addMethod(method('getBig', LONG));
		c.addMethod(method('getOctet', BYTE));
		c.addMethod(method('getRatio', FLOAT, { access: PRIVATE }));
		c.addMethod(method('getPrecise', DOUBLE));
		c.addMethod(method('getLetter', CHAR));
		c.addMethod(method('getLabel', STRING, { isConst: true }));
		c.addMethod(method('isEnabled', BOOLEAN));
		c.addMethod(method('create', INT, { isStatic: true }));
		return c;
	},

	Shape() {
		const c = new ClassItem(202);
		c.setName('Shape');
		c.setAbstract(true);
		c.addMember(member('name', STRING, 'shape', { access: PROTECTED }));
		c.addMethod(method('area', DOUBLE, { isAbstract: true }));
		c.addMethod(method('describe', STRING));
		return c;
	},

	Dog() {
		const c = new ClassItem(203);
		c.setName('Dog');
		c.setFinal(true);
		c.setAncestor('Animal');
		c.addInterface(['Pet', 'Named']);
		c.addMember(member('tricks', INT, 3));
		c.addMethod(method('bark', VOID));
		return c;
	},

	Hidden() {
		const c = new ClassItem(204);
		c.setName('Hidden');
		c.setPublic(false);
		c.addMember(member('secret', STRING, 'shh'));
		c.addMethod(method('peek', STRING, { access: PRIVATE }));
		return c;
	},
};
