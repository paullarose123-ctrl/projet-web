import sys,json,urllib.parse,urllib.request,subprocess
def api(**p):
    p.update(format="json"); u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(p)
    return json.loads(subprocess.run(["curl","-s","-m","20","-A","podcast-student-project/1.0",u],capture_output=True,text=True).stdout)
def search(q,n=8):
    r=api(action="query",generator="search",gsrsearch=f"{q} filetype:video",gsrnamespace=6,gsrlimit=n,prop="imageinfo",iiprop="url|size|extmetadata|mediatype|dimensions",iiextmetadatafilter="LicenseShortName|Artist|ImageDescription")
    out=[]
    for pg in (r.get("query",{}).get("pages",{}) or {}).values():
        ii=pg["imageinfo"][0]; m=ii.get("extmetadata",{})
        out.append((pg["title"],ii["url"],ii.get("width"),ii.get("height"),round(ii["size"]/1e6,1),m.get("LicenseShortName",{}).get("value"),(m.get("Artist",{}).get("value","") or "")[:50]))
    return out
if __name__=="__main__":
    for q in sys.argv[1:]:
        print("##",q)
        for o in search(q): print("  ",o)
