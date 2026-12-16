#!/usr/bin/env bash
# Feeds what the generators produce (tools/out, from `node tools/dump-generated.mjs`) to the real
# compilers / interpreters. Runs on Linux (WSL is fine) with whichever of these are installed:
#   javac, dotnet (csc/vbc/fsc), python3, ruby, php, node, tsc, perl, g++, swiftc,
#   kotlinc, go, rustc, dart, clang (Objective-C), lua5.4, scalac
# Usage: tools/check-generated.sh [Language ...]     e.g. tools/check-generated.sh Java Python
# Ancestors and interfaces used by the test and demo classes are stubbed in as empty types.

cd "$(dirname "$0")/out" || exit 1
OUT=$(pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

BASES="Animal SomeClass Cat"
IFACES="Pet Named Demoable Listable Comparable Petable Chargeable"
pass=0; fail=0
LANGS=${*:-"Java CSharp VBNet Python Ruby PHP VanillaJS ES6 TypeScript Perl Cpp Swift Kotlin Go Rust Dart ObjC Lua Scala FSharp"}

ok()   { pass=$((pass+1)); echo "  ok    $1"; }
bad()  { fail=$((fail+1)); echo "  FAIL  $1"; sed 's/^/        /' "$TMP/log" | head -15; }
run()  { local name=$1; shift; if "$@" >"$TMP/log" 2>&1; then ok "$name"; else bad "$name"; fi; }
have() { command -v "$1" >/dev/null 2>&1; }
# swiftc can exit 0 even when it reports errors, so look at what it says too
swift_check() { swiftc -typecheck "$1" 2>&1 | tee /dev/stderr | grep -q "error:" && return 1; return 0; }
classes() { ls "$OUT/$1" | grep -v '^_' ; }

DOTNET_SDK=$(ls -d /usr/lib/dotnet/sdk/*/ 2>/dev/null | tail -1)
DOTNET_REF=$(ls -d /usr/lib/dotnet/packs/Microsoft.NETCore.App.Ref/*/ref/net*/ 2>/dev/null | tail -1)
# F#'s compiler ships inside the .NET SDK
fsc() { dotnet "$DOTNET_SDK/FSharp/fsc.dll" -r:"$DOTNET_SDK/FSharp/FSharp.Core.dll" $(dotnet_refs) "$@"; }
# Objective-C is checked with clang (modern syntax, ARC) against a small stand-in for the parts of
# Apple's Foundation it uses, since Linux's GNUstep is built for gcc, which doesn't know modern Objective-C
objc_foundation() {
	mkdir -p "$TMP/objc/Foundation"
	cat > "$TMP/objc/Foundation/Foundation.h" <<'OBJC'
#include <stdint.h>
typedef signed char BOOL;
#define YES ((BOOL)1)
#define NO ((BOOL)0)
typedef unsigned long NSUInteger;
typedef struct { unsigned long state; id __unsafe_unretained *itemsPtr; unsigned long *mutationsPtr; unsigned long extra[5]; } NSFastEnumerationState;
@protocol NSObject @end
@protocol NSFastEnumeration
- (NSUInteger)countByEnumeratingWithState:(NSFastEnumerationState *)state objects:(id __unsafe_unretained [])buffer count:(NSUInteger)len;
@end
__attribute__((objc_root_class)) @interface NSObject <NSObject> { Class isa; }
+ (instancetype)alloc;
- (instancetype)init;
- (void)doesNotRecognizeSelector:(SEL)aSelector;
@end
@interface NSString : NSObject
- (NSString *)uppercaseString;
@end
@interface NSArray : NSObject <NSFastEnumeration>
+ (instancetype)arrayWithObjects:(const id [])objects count:(NSUInteger)cnt;
- (NSString *)componentsJoinedByString:(NSString *)separator;
@end
void NSLog(NSString *format, ...);
OBJC
}
objc_check() { clang -fsyntax-only -fobjc-arc -fobjc-runtime=macosx-10.15 -Werror=objc-root-class -I"$TMP/objc" "$1"; }
# Scala 3's compiler if it's there, otherwise Scala 2's (the generated code is valid in both)
SCALAC=$(command -v scalac3 || command -v scalac)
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
	Kotlin) have kotlinc || { echo "  (kotlinc not installed)"; continue; }
		{ for b in $BASES; do echo "open class $b"; done; for i in $IFACES; do echo "interface $i"; done; } > "$TMP/Stubs.kt"
		for f in $(classes Kotlin); do
			run "$f" kotlinc -nowarn "$TMP/Stubs.kt" "$OUT/Kotlin/$f" -d "$TMP/kt"
		done ;;
	Go) have go || { echo "  (go not installed)"; continue; }
		for f in $(classes Go); do
			d="$TMP/go_$f"; mkdir -p "$d"; cp "$OUT/Go/$f" "$d/"; echo "module models" > "$d/go.mod"
			{ echo "package models"; for b in $BASES; do echo "type $b struct{}"; done; for i in $IFACES; do echo "type $i interface{}"; done; } > "$d/stubs.go"
			run "$f" sh -c "cd '$d' && GOCACHE='$TMP/gocache' GOFLAGS=-mod=mod go vet ."
		done ;;
	Rust) have rustc || { echo "  (rustc not installed)"; continue; }
		for f in $(classes Rust); do
			{ for b in $BASES; do echo "pub struct $b;"; done; for i in $IFACES; do echo "pub trait $i {}"; done; cat "$OUT/Rust/$f"; } > "$TMP/t.rs"
			run "$f" rustc --edition 2021 --crate-type lib -A warnings --emit=metadata -o "$TMP/t.rmeta" "$TMP/t.rs"
		done ;;
	Dart) have dart || { echo "  (dart not installed)"; continue; }
		for f in $(classes Dart); do
			d="$TMP/dart_$f"; mkdir -p "$d"
			{ for b in $BASES; do echo "class $b {}"; done; for i in $IFACES; do echo "abstract interface class $i {}"; done; cat "$OUT/Dart/$f"; } > "$d/t.dart"
			run "$f" dart analyze --no-fatal-warnings "$d"
		done ;;
	ObjC) have clang || { echo "  (clang not installed)"; continue; }
		objc_foundation
		for f in $(classes ObjC); do
			{ echo "#import <Foundation/Foundation.h>"; for b in $BASES; do echo "@interface $b : NSObject"; echo "@end"; echo "@implementation $b"; echo "@end"; done; for i in $IFACES; do echo "@protocol $i <NSObject>"; echo "@end"; done; cat "$OUT/ObjC/$f"; } > "$TMP/t.m"
			run "$f" objc_check "$TMP/t.m"
		done ;;
	Lua) have lua5.4 || { echo "  (lua5.4 not installed)"; continue; }
		for f in $(classes Lua); do
			cp "$OUT/Lua/$f" "$TMP/class.lua"
			{ for b in $BASES; do echo "$b = { new = function() return {} end }"; done; echo "local C = dofile('$TMP/class.lua')"; echo "local o = C.new()"; } > "$TMP/t.lua"
			run "$f" lua5.4 -W "$TMP/t.lua"
		done ;;
	Scala) have $SCALAC || { echo "  (scalac not installed)"; continue; }
		{ for b in $BASES; do echo "class $b"; done; for i in $IFACES; do echo "trait $i"; done; } > "$TMP/Stubs.scala"
		for f in $(classes Scala); do
			mkdir -p "$TMP/sc"; run "$f" $SCALAC -d "$TMP/sc" "$TMP/Stubs.scala" "$OUT/Scala/$f"
		done ;;
	FSharp) have dotnet || { echo "  (dotnet not installed)"; continue; }
		{ echo "[<AutoOpen>]"; echo "module Stubs"; for b in $BASES; do echo "type $b() = class end"; done; for i in $IFACES; do echo "type $i = interface end"; done; } > "$TMP/Stubs.fs"
		for f in $(classes FSharp); do
			run "$f" fsc --nologo -a --noframework -o:"$TMP/x.dll" "$TMP/Stubs.fs" "$OUT/FSharp/$f"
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
	Kotlin) have kotlinc && { { echo "fun samples(someVar: Boolean, otherVar: Int) {"; cat "$X"; echo "}"; } > "$TMP/X.kt"; run "_extras" kotlinc -nowarn "$TMP/X.kt" -d "$TMP/ktx"; } ;;
	Go) have go && { d="$TMP/gox"; mkdir -p "$d"; echo "module samples" > "$d/go.mod"
		{ echo "package samples"; echo 'import ("fmt"; "strconv")'; echo "func samples(someVar bool, otherVar int) {"; cat "$X"; echo "}"; } > "$d/x.go"
		run "_extras" sh -c "cd '$d' && GOCACHE='$TMP/gocache' go vet ."; } ;;
	Rust) have rustc && { { echo "fn samples(some_var: bool, mut other_var: i32) {"; cat "$X"; echo "}"; } > "$TMP/x.rs"
		run "_extras" rustc --edition 2021 --crate-type lib -A warnings --emit=metadata -o "$TMP/x.rmeta" "$TMP/x.rs"; } ;;
	Dart) have dart && { mkdir -p "$TMP/dartx"; { echo "void samples(bool someVar, int otherVar) {"; cat "$X"; echo "}"; } > "$TMP/dartx/x.dart"; run "_extras" dart analyze --no-fatal-warnings "$TMP/dartx"; } ;;
	ObjC) have clang && { objc_foundation; { echo "#import <Foundation/Foundation.h>"; echo "void samples(BOOL someVar, int otherVar) {"; cat "$X"; echo "}"; } > "$TMP/x.m"; run "_extras" objc_check "$TMP/x.m"; } ;;
	Lua) have lua5.4 && { { echo "local someVar, otherVar = true, 5"; cat "$X"; } > "$TMP/x.lua"; run "_extras" lua5.4 "$TMP/x.lua"; } ;;
	Scala) have $SCALAC && { { echo "object Samples { def run(someVar: Boolean, otherVar: Int): Unit = {"; cat "$X"; echo "}}"; } > "$TMP/X.scala"; mkdir -p "$TMP/scx"; run "_extras" $SCALAC -d "$TMP/scx" "$TMP/X.scala"; } ;;
	FSharp) have dotnet && { { echo "module Samples"; echo "let samples (someVar: bool) (otherVar: int) ="; sed 's/^/    /' "$X"; } > "$TMP/x.fs"; run "_extras" fsc --nologo -a --noframework -o:"$TMP/x.dll" "$TMP/x.fs"; } ;;
	esac
done
echo "passed $pass, failed $fail"
[ $fail -eq 0 ]
