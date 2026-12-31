"""Abre o APK no emulador, entra, toca em Você > Foto e confere se o aplicativo de câmera abriu."""
import os, re, subprocess as sp, time, xml.etree.ElementTree as ET
os.makedirs("provas", exist_ok=True); LOG = open("provas/prova.txt", "w")
def adb(*a, **k): return sp.run(["adb", *a], capture_output=True, **k).stdout
def sh(c): return adb("shell", c).decode(errors="ignore")
def diz(*a): print(*a, flush=True); print(*a, file=LOG, flush=True)
def foto(n): open(f"provas/{n}.png", "wb").write(adb("exec-out", "screencap", "-p"))
def topo(): return re.findall(r"(?:topResumedActivity|mResumedActivity)[^\n]*", sh("dumpsys activity activities"))[:1]
def nos():
    sh("uiautomator dump /sdcard/u.xml"); x = adb("exec-out", "cat", "/sdcard/u.xml").decode(errors="ignore")
    try: return list(ET.fromstring(x[x.index("<?xml"):] if "<?xml" in x else x).iter("node"))
    except Exception: return []
def toca(*t, espera=25, exato=True):
    fim = time.time() + espera
    while time.time() < fim:
        for n in nos():
            s = [n.get("text", ""), n.get("content-desc", ""), n.get("resource-id", "")]
            if any((q == v if exato else q in v) for q in t for v in s if v):
                a, b, c, d = map(int, re.findall(r"\d+", n.get("bounds")))
                if c > a and d > b: sh(f"input tap {(a+c)//2} {(b+d)//2}"); return True
        time.sleep(1.2)
    diz("não achei", t, [n.get("text") or n.get("content-desc") for n in nos() if n.get("text") or n.get("content-desc")][:40]); return False
diz(adb("install", "-r", "-g", "Looply-Teste.apk").decode()); sh("pm revoke com.looply.teste android.permission.CAMERA")
sh("am start -n com.looply.teste/.MainActivity"); time.sleep(14); foto("1-abriu"); diz("entrou", toca("Entrar como Luna Prado", espera=60)); time.sleep(8); foto("2-inicio")
diz("você", toca("Você", "L Você", "Luna Prado Você", espera=30) or toca("Você", exato=False)); time.sleep(2); foto("3-escolha"); diz("foto", toca("Foto")); time.sleep(3); foto("4-permissao"); diz("permissão pedida:", topo())
toca("com.android.permissioncontroller:id/permission_allow_foreground_only_button", "While using the app", espera=8); time.sleep(7); foto("5-camera"); t = topo(); diz("na frente:", t)
ok = any("camera" in x.lower() for x in t); diz("CÂMERA NATIVA ABRIU" if ok else "CÂMERA NÃO ABRIU")
toca("NEXT", "Next", espera=3); toca("Shutter", "com.android.camera2:id/shutter_button", espera=12); time.sleep(4); foto("6-tirou"); toca("Done", "com.android.camera2:id/done_button", espera=12); time.sleep(6); foto("7-editor"); diz("voltou:", topo())
diz("publicou", toca("Todos", espera=12)); time.sleep(6); foto("8-publicado"); LOG.write(adb("logcat", "-d", "-t", "300", "*:E").decode(errors="ignore")[-6000:]); LOG.close()
raise SystemExit(0 if ok else 1)
