import json,urllib.request,io
from pathlib import Path
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[1]
refs=json.loads((root/'data/demo-stays.mjs').read_text().split('export const stayReferences=',1)[1].split(';\nexport const stayTypes',1)[0])
for ref in refs:
 try:
  req=urllib.request.Request(ref['url'],headers={'User-Agent':'Macmarket reference photo importer (github.com/amnas-cubixmet/Macmarket)'})
  with urllib.request.urlopen(req,timeout=30) as r: raw=r.read(15000001)
  if len(raw)>15000000: raise ValueError('Too large')
  with Image.open(io.BytesIO(raw)) as im:
   img=ImageOps.exif_transpose(im).convert('RGB');img.thumbnail((960,960));path=root/'public'/ref['local'].lstrip('/');path.parent.mkdir(parents=True,exist_ok=True);img.save(path,'WEBP',quality=85)
  print('Imported',ref['label'])
 except Exception as e: print('Unavailable',ref['label'],e)
