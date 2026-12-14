"""Fetch specifically selected, reusable representative product photographs from Commons."""
import html
import io
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
folder = root / "public/images/products"
folder.mkdir(parents=True, exist_ok=True)
sources = json.loads((root / "scripts/demo-photo-sources.json").read_text())
catalogue = root / "data/demo-products.mjs"
text = catalogue.read_text()
pattern = r"images:\((\{[^\n]*\})\)\[slug\]\|\|\[\],"
match = re.search(pattern, text)
if not match:
    raise SystemExit("Catalogue image mapping not found; refusing to overwrite.")
mapping = json.loads(match.group(1))
credit_path = folder / "credits.txt"
credits = credit_path.read_text() if credit_path.exists() else "MACMARKET representative demonstration photographs\n"
agent = "MACMARKET-Demo-Asset-Importer/1.0 (https://github.com/amnas-cubixmet/Macmarket)"
def get(url):
    for retry in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": agent})
            with urllib.request.urlopen(req, timeout=45) as response:
                content = response.read(25_000_001)
                if len(content) > 25_000_000:
                    raise ValueError("Asset too large")
                return content
        except Exception:
            if retry == 2:
                raise
            time.sleep(3 * (retry + 1))
def clean(value):
    return html.unescape(re.sub(r"<[^>]*>", " ", value or "")).strip()
def fetch(name):
    params = {"action":"query","format":"json","formatversion":"2","titles":"File:"+name,
              "prop":"imageinfo","iiprop":"url|extmetadata|mime","iiurlwidth":"960","redirects":"1"}
    data = json.loads(get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(params)))
    page = data["query"]["pages"][0]
    info = page["imageinfo"][0]
    meta = info["extmetadata"]
    val = lambda key: clean(meta.get(key,{}).get("value",""))
    lic, author, license_url = val("LicenseShortName"), val("Artist"), val("LicenseUrl")
    if not re.fullmatch(r"(?:CC BY(?:-SA)? [1-4]\.[0-9]|CC0(?: 1\.0)?|Public domain|PDM(?: 1\.0)?)",lic,re.I):
        raise ValueError("License not approved: "+lic)
    if not author and not re.search(r"public domain|cc0|pdm",lic,re.I):
        raise ValueError("Missing author")
    url = info.get("thumburl") or info["url"]
    if urllib.parse.urlparse(url).hostname != "upload.wikimedia.org":
        raise ValueError("Unexpected asset host")
    with Image.open(io.BytesIO(get(url))) as raw:
        image=ImageOps.exif_transpose(raw).convert("RGBA")
        image.thumbnail((900,900),Image.Resampling.LANCZOS)
        canvas=Image.new("RGB",(960,960),"#ffffff")
        canvas.paste(image,((960-image.width)//2,(960-image.height)//2),image)
    page_url=info["descriptionurl"]
    attribution=f"{page['title']} | Author: {author or 'See source'} | {lic} | {license_url or page_url} | {page_url} | Resized, converted to WebP, padded on white; representative photo."
    return canvas,attribution

added=[]
failed=[]
for slug,names in sources.items():
    path=folder/(slug+".webp")
    if mapping.get(slug) and path.is_file():
        continue
    errors=[]
    for name in names:
        try:
            image,attribution=fetch(name)
            image.save(path,"WEBP",quality=85,method=6)
            with Image.open(path) as check:
                check.verify()
            mapping[slug]=["/images/products/"+slug+".webp"]
            credits+="\n"+slug+"\n"+attribution+"\n"
            added.append(slug)
            print("Added",slug,flush=True)
            break
        except Exception as error:
            errors.append(f"{name}: {error}")
            print("Rejected",slug,errors[-1],flush=True)
        finally:
            time.sleep(1)
    else:
        failed.append(slug)
if added:
    catalogue.write_text(text[:match.start(1)]+json.dumps(mapping,separators=(",",":"))+text[match.end(1):])
    credit_path.write_text(credits)
print(json.dumps({"added":added,"failed":failed,"mapped":len(mapping)},indent=2))
if failed:
    print("::warning::Not all photographs were fetched; successful files only are mapped.")
