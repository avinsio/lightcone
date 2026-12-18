import urllib.request,urllib.parse,concurrent.futures,json
def fetch(pair):
 n,i=pair
 p=dict(format='json',COMMAND=str(i),CENTER="'500@0'",EPHEM_TYPE='VECTORS',REF_PLANE='FRAME',START_TIME='2026-01-01',STOP_TIME='2028-01-01',STEP_SIZE="'2 d'",VEC_TABLE='2',CSV_FORMAT='YES',OBJ_DATA='NO')
 r=urllib.request.urlopen('https://ssd.jpl.nasa.gov/api/horizons.api'+"?"+urllib.parse.urlencode(p),timeout=25).read().decode()
 print(n,r[:100],flush=True)
 return n,[[float(x) for x in l.split(',')[2:8]] for l in json.loads(r)['result'].split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()]
json.dump(dict(concurrent.futures.ThreadPoolExecutor().map(fetch,[('Voyager 1',-31),('Voyager 2',-32),('New Horizons',-98),('JWST',-170)])),open('src/missions.json','w'))
