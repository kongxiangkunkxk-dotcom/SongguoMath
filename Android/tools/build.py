"""Build the offline tablet APK using a local JDK and the standard Android SDK.

No Gradle plugins, downloads or applications on the test device are needed.
A signing key is NOT embedded in this project. Supply an external key and
SG_STOREPASS in the local environment. See README.md.
"""
from pathlib import Path
import argparse,hashlib,os,subprocess,sys,tempfile,zipfile,json
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'app'/'src'/'main'
exe='.exe' if os.name=='nt' else ''
java=Path(os.environ['JAVA_HOME'])/'bin'
sdk=Path(os.environ.get('ANDROID_SDK_ROOT') or os.environ['ANDROID_HOME'])
build=sdk/'build-tools'/'36.0.0'
platform=sdk/'platforms'/'android-36'/'android.jar'
boot=os.pathsep.join([str(build/'core-lambda-stubs.jar'),str(platform)])
def run(*args):
    return subprocess.run([str(a) for a in args],check=True)
def j(tool):return java/(tool+exe)
def android(tool):return build/(tool+exe)
def build_apk(keystore,alias,destination):
    assert keystore.is_file() and os.environ.get('SG_STOREPASS'),'Private signing credentials required'
    assets=['assets/bank'+suffix+'.json' for suffix in ('','3','4','5','6')]
    total=0
    for grade,filename in enumerate(assets,start=2):
        bank=json.loads((SRC/filename).read_text(encoding='utf-8'))
        assert bank.get('grade',2)==grade and len(bank['questions'])==10*len(bank['levels'])
        assert [unit['book'] for unit in bank['units']]==sorted(unit['book'] for unit in bank['units'])
        total+=len(bank['questions'])
    assert total==4640
    assert not list(SRC.rglob('*.html')) and not list(SRC.rglob('*.jks'))
    assert not list(SRC.rglob('*.p12'))
    destination.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(prefix='songguo-build-',dir=destination.parent) as tmp:
        work=Path(tmp)
        gen=work/'gen';classes=work/'classes';dex=work/'dex'
        for d in (gen,classes,dex):d.mkdir()
        res=work/'res.zip';raw=work/'raw.apk'
        run(android('aapt2'),'compile','--dir',SRC/'res','-o',res)
        run(android('aapt2'),'link','-I',platform,'--manifest',SRC/'AndroidManifest.xml','-A',SRC/'assets','--java',gen,'-o',raw,res)
        sources=sorted((SRC/'java').rglob('*.java'))+sorted(gen.rglob('*.java'))
        run(j('javac'),'-J-Duser.language=en','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',boot,'-g:none','-d',classes,*sources)
        jar=work/'classes.jar'
        run(j('jar'),'cf',jar,'-C',classes,'.')
        run(j('java'),'-Xmx768m','-cp',build/'lib'/'d8.jar','com.android.tools.r8.D8','--release','--min-api','23','--lib',platform,'--output',dex,jar)
        with zipfile.ZipFile(raw,'a') as archive:
            for f in sorted(dex.glob('classes*.dex')):
                archive.write(f,f.name,compress_type=zipfile.ZIP_STORED)
        aligned=work/'aligned.apk';signed=work/'signed.apk'
        run(android('zipalign'),'-f','4',raw,aligned)
        sign=[j('java'),'-jar',build/'lib'/'apksigner.jar']
        run(*sign,'sign','--ks',keystore,'--ks-key-alias',alias,'--ks-pass','env:SG_STOREPASS',
            '--key-pass','env:SG_STOREPASS','--v1-signing-enabled','true','--v2-signing-enabled','true',
            '--v3-signing-enabled','true','--v4-signing-enabled','false','--out',signed,aligned)
        run(android('zipalign'),'-c','4',signed)
        run(*sign,'verify','--verbose','--print-certs',signed)
        with zipfile.ZipFile(signed) as archive:
            assert archive.testzip() is None
            names=archive.namelist()
            assert len(names)==len(set(names))
            assert archive.read('classes.dex').startswith(b'dex\n')
            for filename in assets:assert archive.read(filename)==(SRC/filename).read_bytes()
            assert sorted(n for n in names if n.startswith('assets/'))==sorted(assets)
            assert not any(n.endswith(('.jks','.p12','.pem','.key','.html','.js','.so','.java')) for n in names)
            assert all(n in ['AndroidManifest.xml','classes.dex','resources.arsc'] or n in assets or n.startswith(('res/','META-INF/')) for n in names)
        badging=subprocess.check_output([str(android('aapt2')),'dump','badging',str(signed)]).decode('utf-8','replace')
        for s in ("versionCode='2'", "versionName='2.0.0'", "package: name='cn.songguo.jijiaomath'", "minSdkVersion:'23'", "targetSdkVersion:'36'",
                  "launchable-activity: name='cn.songguo.jijiaomath.MainActivity'"):
            assert s in badging,(s,badging[:450])
        assert 'uses-permission:' not in badging,badging
        for line in badging.splitlines():
            if line.startswith(('package:','minSdkVersion:','targetSdkVersion:','launchable-activity:','supports-screens:')):print(line[:180])
        os.replace(signed,destination)
    print('Verified APK',destination.name,destination.stat().st_size,'bytes',hashlib.sha256(destination.read_bytes()).hexdigest())
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--keystore',required=True,type=Path)
    parser.add_argument('--alias',default='songguo')
    parser.add_argument('--out',type=Path,default=ROOT/'build'/'SongguoMath-2.0.0.apk')
    args=parser.parse_args()
    build_apk(args.keystore.resolve(),args.alias,args.out.resolve())
