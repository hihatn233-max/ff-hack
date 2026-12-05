const TARGET_MOD = "UnityFramework";
let mod = null;

function sym(name) {
    let p = Module.findExportByName(null, name);
    if (!p && mod) p = Module.findExportByName(mod.name, name);
    return p;
}
function fn(name, ret, args) {
    const p = sym(name);
    if (!p) { console.log("[!] thieu export " + name); return null; }
    return new NativeFunction(p, ret, args);
}

const A = {};
function bind() {
    A.domain_get = fn("il2cpp_domain_get", "pointer", []);
    A.domain_get_assemblies = fn("il2cpp_domain_get_assemblies", "pointer", ["pointer", "pointer"]);
    A.assembly_get_image = fn("il2cpp_assembly_get_image", "pointer", ["pointer"]);
    A.image_get_name = fn("il2cpp_image_get_name", "pointer", ["pointer"]);
    A.image_get_class_count = fn("il2cpp_image_get_class_count", "size_t", ["pointer"]);
    A.image_get_class = fn("il2cpp_image_get_class", "pointer", ["pointer", "size_t"]);
    A.class_from_name = fn("il2cpp_class_from_name", "pointer", ["pointer", "pointer", "pointer"]);
    A.class_get_name = fn("il2cpp_class_get_name", "pointer", ["pointer"]);
    A.class_get_namespace = fn("il2cpp_class_get_namespace", "pointer", ["pointer"]);
    A.class_get_parent = fn("il2cpp_class_get_parent", "pointer", ["pointer"]);
    A.class_get_fields = fn("il2cpp_class_get_fields", "pointer", ["pointer", "pointer"]);
    A.field_get_name = fn("il2cpp_field_get_name", "pointer", ["pointer"]);
    A.field_get_offset = fn("il2cpp_field_get_offset", "size_t", ["pointer"]);
    A.class_get_methods = fn("il2cpp_class_get_methods", "pointer", ["pointer", "pointer"]);
    A.method_get_name = fn("il2cpp_method_get_name", "pointer", ["pointer"]);
    A.method_get_param_count = fn("il2cpp_method_get_param_count", "uint32", ["pointer"]);
}

function cstr(p) {
    if (p.isNull()) return "";
    try { return p.readUtf8String(); } catch (e) { return ""; }
}

function findImage(sub) {
    const n = Memory.alloc(8);
    const asms = A.domain_get_assemblies(A.domain_get(), n);
    const count = n.readU64().toNumber();
    for (let i = 0; i < count; i++) {
        const asm = asms.add(i * 8).readPointer();
        const img = A.assembly_get_image(asm);
        if (img.isNull()) continue;
        const nm = cstr(A.image_get_name(img));
        if (nm.indexOf(sub) >= 0) return { img: img, name: nm };
    }
    return null;
}

function dumpClass(k, wantMethods) {
    const ns = cstr(A.class_get_namespace(k));
    const name = cstr(A.class_get_name(k));
    if (!name) return;
    const par = A.class_get_parent(k);
    console.log("\n=== " + ns + "." + name + (par.isNull() ? "" : " : " + cstr(A.class_get_name(par))) + " ===");

    const it = Memory.alloc(8);
    it.writePointer(ptr(0));
    let f;
    while (!(f = A.class_get_fields(k, it)).isNull()) {
        console.log("  field  " + cstr(A.field_get_name(f)).padEnd(34) + " +0x" + A.field_get_offset(f).toString(16));
    }
    if (wantMethods) {
        const it2 = Memory.alloc(8);
        it2.writePointer(ptr(0));
        let m;
        while (!(m = A.class_get_methods(k, it2)).isNull()) {
            const mn = cstr(A.method_get_name(m));
            const argc = A.method_get_param_count(m);
            const ptrFn = m.readPointer();
            const rva = ptrFn.sub(mod.base);
            console.log("  method " + mn.padEnd(34) + " argc=" + argc + "  RVA=0x" + rva.toString(16) + "  ptr=" + ptrFn);
        }
    }
}

function main() {
    mod = Process.findModuleByName(TARGET_MOD);
    if (!mod) { console.log("[!] chua thay " + TARGET_MOD + " (game chua load xong)"); return false; }
    bind();
    const found = findImage("Assembly-CSharp");
    if (!found) { console.log("[!] chua thay Assembly-CSharp image"); return false; }
    console.log("[+] image: " + found.name + "  base=" + mod.base);

    const want = [
        ["COW.GamePlay", "Player"],
        ["COW.GamePlay", "GameFacade"],
        ["COW.GamePlay", "Match"],
        ["COW.GamePlay", "AttackableEntity"],
        ["COW.GamePlay", "Entity"],
    ];
    const total = A.image_get_class_count(found.img).toNumber();
    for (let i = 0; i < total; i++) {
        const k = A.image_get_class(found.img, i);
        if (k.isNull()) continue;
        const nm = cstr(A.class_get_name(k));
        const ns = cstr(A.class_get_namespace(k));
        for (const [wns, wnm] of want) {
            if (nm === wnm && (ns === wns || ns.indexOf("COW") >= 0 || ns.length === 0)) {
                dumpClass(k, true);
                break;
            }
        }
    }
    console.log("\n[+] xong. RVA = offset trong UnityFramework, dia chi that = base + RVA");
    return true;
}

let tries = 0;
const timer = setInterval(() => {
    tries++;
    try {
        if (main()) clearInterval(timer);
    } catch (e) {
        console.log("[!] " + e);
    }
    if (tries > 120) { clearInterval(timer); console.log("[!] het thoi gian cho"); }
}, 1000);
