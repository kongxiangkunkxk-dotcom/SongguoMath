"""Read-only consistency checks. This is deliberately separate from an Xcode build."""
import sys
import json
import plistlib
import struct
import re
from xml.etree import ElementTree
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent
if (ROOT/'QA/parsers').is_dir():
    sys.path.insert(0, str(ROOT/'QA/parsers'))
from openstep_parser import OpenStepDecoder
import tree_sitter as ts
import tree_sitter_swift as swift

proj = ROOT/'AcornMath.xcodeproj'
parsed = OpenStepDecoder.ParseFromString((proj/'project.pbxproj').read_text(encoding='utf-8'))
objects = parsed['objects']
project = objects[parsed['rootObject']]
assert project['isa']=='PBXProject'
assert all(re.fullmatch('[0-9A-F]{24}', key) for key in objects)
ids = set(re.findall(r'\b[0-9A-F]{24}\b',(proj/'project.pbxproj').read_text(encoding='utf-8')))
assert ids==set(objects)
assert not any(o['isa'] in ['PBXShellScriptBuildPhase','XCRemoteSwiftPackageReference'] for o in objects.values())
files={}
def walk(idx,base):
    obj=objects[idx]
    if obj.get('sourceTree')=='BUILT_PRODUCTS_DIR':
        return
    if obj.get('path'):
        base=base/obj['path']
    if obj['isa']=='PBXGroup':
        for child in obj['children']:
            walk(child,base)
    else:
        assert base.exists(),base
        assert str(base.resolve()).startswith(str(ROOT.resolve()))
        files[idx]=base
walk(project['mainGroup'],ROOT)
def check_settings(obj):
    config_list=objects[obj['buildConfigurationList']]
    assert config_list['isa']=='XCConfigurationList'
    conf=[objects[n] for n in config_list['buildConfigurations']]
    assert {o['name'] for o in conf}=={'Debug','Release'}
    return [o['buildSettings'] for o in conf]
for s in check_settings(project):
    assert s['IPHONEOS_DEPLOYMENT_TARGET']=='16.0'
    assert s['SDKROOT']=='iphoneos'
targets={objects[i]['name']:i for i in project['targets']}
assert set(targets)=={'AcornMath','AcornMathTests'}
for name,i in targets.items():
    target=objects[i]
    is_app=name=='AcornMath'
    assert objects[target['productReference']]['path']==name+('.app' if is_app else '.xctest')
    for settings in check_settings(target):
        if is_app:
            assert settings['INFOPLIST_KEY_CFBundleDisplayName']=='\u677e\u679c\u6570\u5b66'
            assert settings['ASSETCATALOG_COMPILER_APPICON_NAME']=='AppIcon'
        else:
            assert settings['TEST_HOST'].endswith('AcornMath.app/AcornMath')
            assert objects[target['dependencies'][0]]['target']==targets['AcornMath']
    for phase_id in target['buildPhases']:
        phase=objects[phase_id]
        paths=[files[objects[obj]['fileRef']] for obj in phase['files']]
        if phase['isa']=='PBXSourcesBuildPhase':
            expected=set((ROOT/('AcornMath' if is_app else 'Tests')).rglob('*.swift'))
            assert len(paths)==len(expected) and set(paths)==expected
        elif phase['isa']=='PBXResourcesBuildPhase' and is_app:
            assert sorted(x.name for x in paths)==['Assets.xcassets','Bank.json','Bank3.json','Bank4.json','Bank5.json','Bank6.json','PrivacyInfo.xcprivacy']
        else:
            assert not paths
scheme=ElementTree.parse(proj/'xcshareddata/xcschemes/AcornMath.xcscheme')
for ref in scheme.iter('BuildableReference'):
    assert ref.attrib['BlueprintIdentifier']==targets[ref.attrib['BlueprintName']]
assert scheme.find('.//Testables/TestableReference/BuildableReference').attrib['BlueprintName']=='AcornMathTests'
assert scheme.find('.//LaunchAction/BuildableProductRunnable/BuildableReference').attrib['BlueprintName']=='AcornMath'
info=plistlib.loads((ROOT/'AcornMath/PrivacyInfo.xcprivacy').read_bytes())
assert info['NSPrivacyTracking'] is False and info['NSPrivacyCollectedDataTypes']==[]
print('PASS OpenStep project: %s objects, two targets, shared scheme, files and privacy manifest'%len(objects))
bank=json.loads((ROOT/'AcornMath/Core/Bank.json').read_text(encoding='utf-8'))
assets=ROOT/'AcornMath/Assets.xcassets'
banks=[bank]+[json.loads((ROOT/f'AcornMath/Core/Bank{g}.json').read_text(encoding='utf-8')) for g in range(3,7)]
assert [source.get('grade',2) for source in banks]==[2,3,4,5,6]
for course in banks:
    assert {u['book'] for u in course['units']}=={0,1}
    assert len(course['questions']) == len(course['levels'])*10
    for q in course['questions']:
        assert q['choices'][q['answer']] in q['solution']
        if 'diagram' in q: assert 0<q['diagram']['width']<=600 and 0<q['diagram']['height']<=600
expected={l['art'] for source in banks for l in source['levels']}|{'AppIcon','nut','friend','forest'}
assert {asset.stem for asset in assets.iterdir() if asset.is_dir()}==expected
for item in assets.iterdir():
    if not item.is_dir():continue
    meta=json.loads((item/'Contents.json').read_text(encoding='utf-8'))
    for image in meta['images']:
        data=(item/image['filename']).read_bytes()
        assert data[:8]==b'\x89PNG\r\n\x1a\n'
        w,h,depth,color=struct.unpack('>IIBB',data[16:26])
        if item.stem=='AppIcon':
            assert w==h==1024 and color==2
    ElementTree.parse(ROOT/'Art'/(item.stem+'.svg'))
print('PASS ten PNG/SVG assets, opaque 1024px RGB app icon')
parser=ts.Parser(ts.Language(swift.language()))
sources=[ROOT/'Package.swift']+sorted(x for x in files.values() if x.suffix=='.swift')
for file in sources:
    source=file.read_bytes()
    tree=parser.parse(source)
    assert not tree.root_node.has_error, file
    assert b'WKWebView' not in source and b'WebKit' not in source and b'URLSession' not in source
print('PASS Swift syntax trees for %d files; Apple SDK type checking and iOS runtime unverified.'%len(sources))
