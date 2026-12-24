import importlib.metadata as meta, pathlib, platform, subprocess, sys, json, hashlib,os
def sha(f):return hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
def version(*cmd):return subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True).stdout.splitlines()[0]
data=dict(python=platform.python_version(),platform=platform.system()+' '+platform.machine(),node=version('node','-v'),tools={},libraries={},fonts={},archives={})
for name,flag in [('tesseract','--version'),('dot','-V'),('pdftotext','-v'),('pdftoppm','-v'),('pdfinfo','-v'),('pdffonts','-v')]:
 data['tools'][name]=version(name,flag)
for dist in meta.distributions():
 d=dist.metadata
 key=d.get('Name')
 if key=='lex-4i':continue
 data['libraries'][key]=dict(version=dist.version,license=(d.get('License-Expression') or d.get('License') or 'Review upstream metadata').splitlines()[0][:100],recordSha256=hashlib.sha256((dist.read_text('RECORD') or '').encode()).hexdigest())
for f in pathlib.Path(os.environ['LIBERATION']).glob("Liberation*.ttf"):
 if f.name in ('LiberationSans-Regular.ttf','LiberationSans-Bold.ttf','LiberationSerif-Regular.ttf','LiberationSerif-Bold.ttf'):data['fonts'][f.name]=sha(f)
for p in pathlib.Path('vendor').iterdir():
 if p.is_file():data['archives'][p.name]=sha(p)
print(json.dumps(data,indent=2,sort_keys=True))
