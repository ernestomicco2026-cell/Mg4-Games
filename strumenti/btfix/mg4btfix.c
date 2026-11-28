#define _GNU_SOURCE 1
/*
 * MG4 Games - fix Bluetooth per i pad (firmware SWI68 R69).
 * Caricato dall'app di sistema com.android.bluetooth aggiornata al posto di System.loadLibrary("bluetooth_jni").
 *  1. carica /system/lib64/libbluetooth.so (originale) nello spazio librerie del sistema
 *     (__loader_dlopen con chiamante dentro libc: su Android 9 l'app aggiornata non vede le librerie di /system);
 *  2. in memoria, se trova ESATTAMENTE la tabella obex_l2c_etm_opt attesa (03 08 aa 1f aa 1f 10 10 10 10),
 *     cambia le modalita' ammesse da 0x08 (solo ERTM) a 0x09 (ERTM o base): cosi' i pad, che usano la modalita'
 *     base, si possono collegare. Se i byte non corrispondono non tocca niente;
 *  3. carica /system/lib64/libbluetooth_jni.so e chiama il suo JNI_OnLoad (registra le funzioni native).
 */
#include <jni.h>
#include <dlfcn.h>
#include <link.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>
#include <android/log.h>
#include <elf.h>
#include <sys/auxv.h>
#include <stdint.h>


#define TAG "MG4BtFix"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, TAG, __VA_ARGS__)

#define ETM_VADDR 0x435bf4
static const unsigned char EXPECT[10] = {0x03, 0x08, 0xaa, 0x1f, 0xaa, 0x1f, 0x10, 0x10, 0x10, 0x10};

static JavaVM *g_vm;
static uintptr_t g_base;

typedef void *(*loader_dlopen_t)(const char *, int, const void *);

/* Cerca un simbolo esportato dal linker leggendo la sua tabella in memoria (base = AT_BASE).
   Serve perche' dall'app aggiornata dlsym(RTLD_DEFAULT) non vede i simboli del linker. */
static void *linker_sym(const char *name) {
    uintptr_t base = (uintptr_t)getauxval(AT_BASE);
    if (!base) return NULL;
    const Elf64_Ehdr *eh = (const Elf64_Ehdr *)base;
    if (memcmp(eh->e_ident, ELFMAG, SELFMAG) != 0) return NULL;
    const Elf64_Phdr *ph = (const Elf64_Phdr *)(base + eh->e_phoff);
    const Elf64_Dyn *dyn = NULL;
    for (int i = 0; i < eh->e_phnum; i++) if (ph[i].p_type == PT_DYNAMIC) dyn = (const Elf64_Dyn *)(base + ph[i].p_vaddr);
    if (!dyn) return NULL;
    const Elf64_Sym *symtab = NULL; const char *strtab = NULL; size_t strsz = 0;
    for (const Elf64_Dyn *d = dyn; d->d_tag != DT_NULL; d++) {
        if (d->d_tag == DT_SYMTAB) symtab = (const Elf64_Sym *)(base + d->d_un.d_ptr);
        else if (d->d_tag == DT_STRTAB) strtab = (const char *)(base + d->d_un.d_ptr);
        else if (d->d_tag == DT_STRSZ) strsz = d->d_un.d_val;
    }
    if (!symtab || !strtab || (uintptr_t)strtab <= (uintptr_t)symtab) return NULL;
    size_t n = ((uintptr_t)strtab - (uintptr_t)symtab) / sizeof(Elf64_Sym);
    if (n > 4096) n = 4096;
    for (size_t i = 0; i < n; i++) {
        if (symtab[i].st_name >= strsz || symtab[i].st_value == 0) continue;
        if (strcmp(strtab + symtab[i].st_name, name) == 0) return (void *)(base + symtab[i].st_value);
    }
    return NULL;
}
typedef jint (*onload_t)(JavaVM *, void *);

JNIEXPORT jint JNI_OnLoad(JavaVM *vm, void *reserved) { (void)reserved; g_vm = vm; return JNI_VERSION_1_6; }

static int find_cb(struct dl_phdr_info *i, size_t s, void *d) {
    (void)s; (void)d;
    if (i->dlpi_name && strstr(i->dlpi_name, "/system/lib64/libbluetooth.so")) { g_base = i->dlpi_addr; return 1; }
    return 0;
}

/* 0 = corretto ora, 1 = era gia' corretto, <0 = non toccato */
static int patch(void) {
    g_base = 0;
    dl_iterate_phdr(find_cb, NULL);
    if (!g_base) { LOGE("libbluetooth.so non trovata in memoria"); return -1; }
    unsigned char *p = (unsigned char *)(g_base + ETM_VADDR);
    LOGI("libbluetooth.so a %p, tabella: %02x %02x %02x %02x %02x %02x %02x %02x %02x %02x", (void *)g_base,
         p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9]);
    if (p[0] == 0x03 && p[1] == 0x09 && memcmp(p + 2, EXPECT + 2, 8) == 0) return 1;
    if (memcmp(p, EXPECT, sizeof EXPECT) != 0) return -2;
    long pg = sysconf(_SC_PAGESIZE);
    uintptr_t a = (uintptr_t)p & ~((uintptr_t)pg - 1);
    size_t len = (size_t)((((uintptr_t)p + sizeof EXPECT) - a + (uintptr_t)pg - 1) & ~((uintptr_t)pg - 1));
    if (mprotect((void *)a, len, PROT_READ | PROT_WRITE) != 0) { LOGE("mprotect non riuscito"); return -3; }
    p[1] = 0x09;
    mprotect((void *)a, len, PROT_READ);
    LOGI("dopo la correzione: %02x %02x", p[0], p[1]);
    return 0;
}

/*
 * bta_jv_l2cap_connect e bta_jv_l2cap_start_server ricalcolano le modalita' ammesse:
 *   cmp w8,#3 ; orr w8,wzr,#0x8 ; csinc  ->  ERTM richiesto ? 0x08 (solo ERTM) : 0x01 (solo base)
 * e le passano a GAP_ConnOpen, che sovrascrive la tabella. Si cambia "orr w8,wzr,#0x8" in "mov w8,#9"
 * (ERTM o base). Le due istruzioni sono nella stessa pagina: la pagina si copia in memoria anonima,
 * si corregge, si rende eseguibile e si mette al posto dell'originale (mremap). Si controllano prima
 * i byte esatti: se non corrispondono non si tocca niente.
 */
#define CODE_A 0x107574
#define CODE_B 0x107ccc
#define INS_OLD 0x321d03e8u   /* orr w8, wzr, #0x8 */
#define INS_CMP 0x71000d1fu   /* cmp w8, #0x3 (istruzione prima) */
#define INS_NEW 0x52800128u   /* mov w8, #9 */

static int patch_code(void) {
    if (!g_base) return -1;
    uint32_t *a = (uint32_t *)(g_base + CODE_A), *b = (uint32_t *)(g_base + CODE_B);
    if (*a == INS_NEW && *b == INS_NEW) return 1;
    if (*a != INS_OLD || *b != INS_OLD || a[-1] != INS_CMP || b[-1] != INS_CMP) {
        LOGE("codice inatteso: %08x %08x %08x %08x", a[-1], *a, b[-1], *b);
        return -2;
    }
    long pg = sysconf(_SC_PAGESIZE);
    uintptr_t page = (uintptr_t)a & ~((uintptr_t)pg - 1);
    if (((uintptr_t)b & ~((uintptr_t)pg - 1)) != page) { LOGE("istruzioni in pagine diverse"); return -3; }
    void *anon = mmap(NULL, (size_t)pg, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (anon == MAP_FAILED) { LOGE("mmap non riuscito"); return -4; }
    memcpy(anon, (void *)page, (size_t)pg);
    *(uint32_t *)((char *)anon + ((uintptr_t)a - page)) = INS_NEW;
    *(uint32_t *)((char *)anon + ((uintptr_t)b - page)) = INS_NEW;
    __builtin___clear_cache((char *)anon, (char *)anon + pg);
    if (mprotect(anon, (size_t)pg, PROT_READ | PROT_EXEC) != 0) {
        LOGE("pagina eseguibile non permessa (SELinux?)"); munmap(anon, (size_t)pg); return -5;
    }
    if (mremap(anon, (size_t)pg, (size_t)pg, MREMAP_MAYMOVE | MREMAP_FIXED, (void *)page) == MAP_FAILED) {
        LOGE("mremap non riuscito"); munmap(anon, (size_t)pg); return -6;
    }
    LOGI("codice corretto: %08x %08x", *a, *b);
    return 0;
}

JNIEXPORT jint JNICALL Java_com_android_bluetooth_Mg4Fix_load(JNIEnv *env, jclass cls) {
    (void)env; (void)cls;
    loader_dlopen_t ld = (loader_dlopen_t)dlsym(RTLD_DEFAULT, "__loader_dlopen");
    if (!ld) ld = (loader_dlopen_t)linker_sym("__loader_dlopen");
    LOGI("__loader_dlopen: %s", ld ? "trovato" : "non trovato");
    const void *caller = dlsym(RTLD_DEFAULT, "strlen"); /* indirizzo dentro libc = spazio del sistema */
    if (!ld || !caller) { LOGE("__loader_dlopen non trovato"); return -10; }
    void *stack = ld("/system/lib64/libbluetooth.so", RTLD_NOW, caller);
    if (!stack) { LOGE("libbluetooth.so: %s", dlerror()); return -11; }
    int pr = patch();
    LOGI("tabella ERTM: %s (%d)", pr == 0 ? "corretta" : pr == 1 ? "gia' corretta" : "NON toccata", pr);
    int cr = patch_code();
    LOGI("modalita' dei canali: %s (%d)", cr == 0 ? "corrette" : cr == 1 ? "gia' corrette" : "NON toccate", cr);
    void *jni = ld("/system/lib64/libbluetooth_jni.so", RTLD_NOW, caller);
    if (!jni) { LOGE("libbluetooth_jni.so: %s", dlerror()); return -12; }
    onload_t on = (onload_t)dlsym(jni, "JNI_OnLoad");
    if (!on) { LOGE("JNI_OnLoad non trovato"); return -13; }
    jint v = on(g_vm, NULL);
    LOGI("libbluetooth_jni caricata (JNI %x)", v);
    return pr;
}
