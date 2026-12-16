#!/usr/bin/env bash
# Feeds what the generators produce (tools/out, from `node tools/dump-generated.mjs`) to the real
# compilers / interpreters. Runs on Linux (WSL is fine) with whichever of these are installed:
#   javac, dotnet (csc/vbc), python3, ruby, php, node, tsc, perl, g++, swiftc
# Usage: tools/check-generated.sh [Language ...]     e.g. tools/check-generated.sh Java Python
# Ancestors and interfaces used by the test and demo classes are stubbed in as empty types.

cd "$(dirname "$0")/out" || exit 1
OUT=$(pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

BASES="Animal SomeClass Cat"
IFACES="Pet Named Demoable Listable Comparable Petable Chargeable"
pass=0; fail=0
LANGS=${*:-"Java CSharp VBNet Python Ruby PHP VanillaJS ES6 TypeScript Perl Cpp Swift"}

ok()   { pass=$((pass+1)); echo "  ok    $1"; }
bad()  { fail=$((fail+1)); echo "  FAIL  $1"; sed 's/^/        /' "$TMP/log" | head -15; }
run()  { local name=$1; shift; if "$@" >"$TMP/log" 2>&1; then ok "$name"; else bad "$name"; fi; }
have() { command -v "$1" >/dev/null 2>&1; }
# swiftc can exit 0 even when it reports errors, so look at what it says too
swift_check() { swiftc -typecheck "$1" 2>&1 | tee /dev/stderr | grep -q "error:" && return 1; return 0; }
classes() { ls "$OUT/$1" | grep -v '^_' ; }

DOTNET_SDK=$(ls -d /usr/lib/dotnet/sdk/*/ 2>/dev/null | tail -1)
DOTNET_REF=$(ls -d /usr/lib/dotnet/packs/Microsoft.NETCore.App.Ref/*/ref/net*/ 2>/dev/null | tail -1)
dotnet_refs() { for d in "$DOTNET_REF"*.dll; do echo "-r:$d"; done; }

for L in $LANGS; do
	echo "== $L"
	case $L in
	Java) have javac || { echo "  (javac not installed)"; continue; }
		for f in $(classes Java); do
			d="$TMP/java_$f"; mkdir -p "$d"; cp "$OUT/Java/$f" "$d/"
			for b in $BASES; do echo "public class $b {}" > "$d/$b.java"; done
			for i in $IFACES; do echo "public interface $i {}" > "$d/$i.java"; done
			run "$f" javac -d "$d/classes" "$d"/*.java
		done ;;
	CSharp) have dotnet || { echo "  (dotnet not installed)"; continue; }
		for f in $(classes CSharp); do
			{ for b in $BASES; do echo "public class $b {}"; done; for i in $IFACES; do echo "public interface $i {}"; done; } > "$TMP/stubs.cs"
			run "$f" dotnet "$DOTNET_SDK/Roslyn/bincore/csc.dll" -nologo -t:library -nostdlib -out:"$TMP/x.dll" $(dotnet_refs) "$TMP/stubs.cs" "$OUT/CSharp/$f"
		done ;;
	VBNet) have dotnet || { echo "  (dotnet not installed)"; continue; }
		for f in $(classes VBNet); do
			{ for b in $BASES; do echo "Public Class $b : End Class"; done; for i in $IFACES; do echo "Public Interface $i : End Interface"; done; } > "$TMP/stubs.vb"
			run "$f" dotnet "$DOTNET_SDK/Roslyn/bincore/vbc.dll" -nologo -t:library -nostdlib -sdkpath:"$DOTNET_REF" -vbruntime- '-define:_MYTYPE="Empty"' -out:"$TMP/x.dll" $(dotnet_refs) "$TMP/stubs.vb" "$OUT/VBNet/$f"
		done ;;
	Python) have python3 || continue
		for f in $(classes Python); do
			{ for b in $BASES; do echo "class $b: pass"; done; for i in $IFACES; do echo "class $i: pass"; done; cat "$OUT/Python/$f"
			  c=${f%.py}; echo "import inspect"; echo "c = globals().get('$c') or globals()['_$c']"; echo "if not inspect.isabstract(c): c()"; } > "$TMP/t.py"
			run "$f" python3 "$TMP/t.py"
		done ;;
	Ruby) have ruby || continue
		for f in $(classes Ruby); do
			{ for b in $BASES; do echo "class $b; end"; done; for i in $IFACES; do echo "module $i; end"; done; cat "$OUT/Ruby/$f"; echo "${f%.rb}.new"; } > "$TMP/t.rb"
			run "$f" ruby -w "$TMP/t.rb"
		done ;;
	PHP) have php || continue
		for f in $(classes PHP); do
			{ echo "<?php"; for b in $BASES; do echo "class $b { public function __construct() {} }"; done; for i in $IFACES; do echo "interface $i {}"; done; } > "$TMP/stubs.php"
			cp "$OUT/PHP/$f" "$TMP/class.php"
			c=${f%.php}; echo "<?php require 'stubs.php'; require 'class.php'; if (!(new ReflectionClass('$c'))->isAbstract()) new $c();" > "$TMP/t.php"
			run "$f" php -d error_reporting=E_ALL -d display_errors=stderr "$TMP/t.php"
		done ;;
	VanillaJS|ES6) have node || continue
		for f in $(classes $L); do
			{ for b in $BASES; do if [ $L = VanillaJS ]; then echo "function $b(){}"; else echo "class $b {}"; fi; done; cat "$OUT/$L/$f"; echo "try { new ${f%.js}(); } catch (e) { if (!/abstract/i.test(e.message)) throw e; }"; } > "$TMP/t.js"
			run "$f" node "$TMP/t.js"
		done ;;
	TypeScript) have tsc || continue
		for f in $(classes TypeScript); do
			{ for b in $BASES; do echo "class $b {}"; done; for i in $IFACES; do echo "interface $i {}"; done; cat "$OUT/TypeScript/$f"; } > "$TMP/t.ts"
			run "$f" tsc --noEmit --strict --target es2022 "$TMP/t.ts"
		done ;;
	Perl) have perl || continue
		mkdir -p "$TMP/perl"; for b in $BASES; do printf 'package %s;\nsub new { my $class = shift; return bless {}, $class; }\n1;\n' $b > "$TMP/perl/$b.pm"; done
		for f in $(classes Perl); do
			cp "$OUT/Perl/$f" "$TMP/perl/"
			run "$f" perl -w -I"$TMP/perl" -e "use ${f%.pm}; ${f%.pm}->new();"
		done ;;
	Cpp) have g++ || continue
		for f in $(classes Cpp); do
			{ for b in $BASES $IFACES; do echo "class $b {};"; done; cat "$OUT/Cpp/$f"; } > "$TMP/t.cpp"
			run "$f" g++ -std=c++17 -Wall -fsyntax-only "$TMP/t.cpp"
		done ;;
	Swift) have swiftc || { echo "  (swiftc not installed)"; continue; }
		for f in $(classes Swift); do
			{ for b in $BASES; do echo "open class $b { public init() {} }"; done; for i in $IFACES; do echo "public protocol $i {}"; done; cat "$OUT/Swift/$f"; } > "$TMP/t.swift"
			run "$f" swift_check "$TMP/t.swift"
		done ;;
	esac

	# The "extra code samples" are snippets, not whole programs, so these only check they parse
	# (with the variables they use declared up front where the language needs it).
	X=$(ls "$OUT/$L"/_extras.* 2>/dev/null)
	[ -n "$X" ] || continue
	case $L in
	Python) have python3 && run "_extras" python3 -c "import ast,sys; ast.parse(open(sys.argv[1]).read())" "$X" ;;
	Ruby) have ruby && run "_extras" ruby -wc "$X" ;;
	PHP) have php && { { echo "<?php"; cat "$X"; } > "$TMP/x.php"; run "_extras" php -l "$TMP/x.php"; } ;;
	Perl) have perl && run "_extras" perl -c "$X" ;;
	VanillaJS|ES6) have node && run "_extras" node --check "$X" ;;
	TypeScript) have tsc && { { echo "declare let someVar: any, otherVar: any;"; cat "$X"; } > "$TMP/x.ts"; run "_extras" tsc --noEmit --target es2022 "$TMP/x.ts"; } ;;
	Swift) have swiftc && { { echo "var someVar = true, otherVar = 0, approximateCount = 0, naturalCount = \"\", n = 3"; cat "$X"; } > "$TMP/x.swift"; run "_extras" swift_check "$TMP/x.swift"; } ;;
	Cpp) have g++ && { { echo "#include <vector>"; echo "void samples(bool someVar, int otherVar){"; cat "$X"; echo "}"; } > "$TMP/x.cpp"; run "_extras" g++ -std=c++17 -fsyntax-only "$TMP/x.cpp"; } ;;
	VBNet) have dotnet && { { echo "Module Samples"; echo "Sub Run(someVar As Boolean, otherVar As Integer, index As Integer, someCondition As Boolean)"; cat "$X"; echo "End Sub"; echo "End Module"; } > "$TMP/x.vb"
		run "_extras" dotnet "$DOTNET_SDK/Roslyn/bincore/vbc.dll" -nologo -t:library -nostdlib -sdkpath:"$DOTNET_REF" -vbruntime- '-define:_MYTYPE="Empty"' -imports:System.Diagnostics -out:"$TMP/x.dll" $(dotnet_refs) "$TMP/x.vb"; } ;;
	Java) have javac && { { echo "class Samples { void run(int someVar, int otherVar){"; sed 's/someVar==true/someVar==1/; s/while(true)/while(someVar>0)/' "$X"; echo "}}"; } > "$TMP/Samples.java"; run "_extras" javac -d "$TMP/jx" "$TMP/Samples.java"; } ;;
	CSharp) have dotnet && { { echo "class Samples { void Run(int someVar, int otherVar){"; sed 's/someVar==true/someVar==1/' "$X"; echo "}}"; } > "$TMP/x.cs"
		run "_extras" dotnet "$DOTNET_SDK/Roslyn/bincore/csc.dll" -nologo -t:library -nostdlib -out:"$TMP/x.dll" $(dotnet_refs) "$TMP/x.cs"; } ;;
	esac
done
echo "passed $pass, failed $fail"
[ $fail -eq 0 ]
