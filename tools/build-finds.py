"""Builds finds.js: every collectible with how to find it and photos.
Sources (both CC BY 4.0): gta6.gg open data, built on GTAVIMap by Jean Ropke; Open GTA 6 Map by fbritoferreira.
Usage: py -I build-finds.py <gta6gg markers.json> <open map locations.json> <out finds.js>"""
import json,collections as C,sys,math,re,unicodedata
sys.stdout.reconfigure(encoding='utf-8')
gg=json.load(open(sys.argv[1],encoding='utf-8'))['markers'];fb=json.load(open(sys.argv[2],encoding='utf-8'))
for x in fb:x['X']=31.95812*x['x']-16370.035;x['Y']=-31.98409*x['y']+16375.38;x['used']=False
norm=lambda s:re.sub('[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip()
STOP=set('the of a card de vice city los santos liberty waink magazine standard gold silver bronze and'.split())
CARDS=[('nine1nine','NINE1NINE','nine1nine'),('jack_of_hearts','Jack of Hearts','jack of hearts'),('delights','Delights','delights'),('flamingos','Vice City Flamingos','vice city flamingos'),('narcos','Vice City Narcos','vice city narcos'),('manatees','Vice City Manatees','vice city manatees'),('clubfutbol','Vice City Club de Fútbol','vice city club de futbol'),('swingers','Liberty City Swingers','liberty city swingers'),('penetrators','Liberty City Penetrators','liberty city penetrators'),('wrath','Liberty City Wrath','liberty city wrath'),('corkers','Los Santos Corkers','los santos corkers'),('panic','Los Santos Panic','los santos panic'),('pounders','Los Santos Pounders','los santos pounders'),('bywrestling','Backyard Wrestling','backyard wrestling'),('hooker',"America's Next Top Hooker",'americas next top hooker'),('ratface','The Legends of Ratface','legends of ratface'),('amhero',"Right Wing: America's Hero",'right wing'),('eduni','ED Comics Universe','ed comics')]
# id, label, icon, group, gta6.gg categories, open-map (kind, type or None), add the ones only the second source has, matching distance, names must agree
c=[
('flamingo','Cocaine Flamingos','bird',0,'cocaine_flamingos','flamingo',0,40,0),('doubloon','Gold doubloons','coin',0,'doubloons','doubloon',0,40,0),('meteor','Meteorites','rock',0,'meteorites','meteorite',0,40,0),('treasure',"Kenton's treasures",'chest',0,'kenton_relics kentons_treasures','treasure',0,40,0),('watch','Luxury watches','watch',0,'luxury_watches','watch',1,40,0),('under','Underwater discoveries','wave',0,'underwater_discoveries','underwater',0,80,0),('read','Magazines, books and comics','book',0,'reading_collectibles','magazine:Magazine|Comics',0,40,0),('stylemag','Style magazines','book',0,'style_magazines',"magazine:Lucia's Magazine Style|Jason's Magazine Style",0,40,0),('tatmag','Tattoo magazines','book',0,'tattoo_magazines','magazine:Magazine Tattoo',0,40,0),('wear','Clothing pickups','shirt',0,'','clothing',1,40,0),('ahol','Ahol street art','brush',0,'ahol_street_art','streetart',0,40,0),('mural','1010 murals','brush',0,'1010_murals','mural',0,40,0),('bottle','Messages in bottles','bottle',0,'messages_in_bottles','bottle',0,40,0),('swap','Book swaps','book',0,'book_swaps','bookswap',0,40,0),('playlist','Unique playlists','note',0,'unique_playlists','playlist',0,40,0),('calm','Meditation spots','lotus',0,'meditations','meditation',0,40,0),('phonebox','Yellow payphones','phone',0,'yellow_phone_boxes','',0,0,0)]
c+=[('card_'+a,n,'card',1,'cards_'+a,'card:'+t,0,60,1) for a,n,t in CARDS]
c+=[('uweapon','Unique weapons','gun',2,'unique_weapons','weapon:Unique Weapon',1,60,1),('uvehicle','Unique vehicles','car',2,'standout_vehicles','vehicle:#standout-vehicle',1,60,0),('randy',"Randy's Wish List",'car',2,'randy_vehicles','vehicle:Vehicle request',0,40,0),('moses','Vehicles for Moses','car',2,'moses_vehicles','vehicle:Vehicle request',0,40,0),('wyman',"Wyman's lost cars",'car',2,'wyman_cars','other:Wyman Car',0,60,0),('vspot','Good vehicle spots','car',2,'','vehicle:#vehicle-spawn',1,30,0),('wpick','Weapon pickups','gun',2,'','weapon:Weapon pickup',1,30,0),('deal','Dealerships and car meets','car',2,'','other:Car Dealership|Car Meet',1,30,0),
('egg','Easter eggs','eye',3,'easter_eggs_misc easter_eggs_bunkers easter_eggs_circles_of_hell easter_eggs_dexter easter_eggs_ghost_ship firewatch_logbooks grayson_ghost_cat crab_research_station moreau_mysteries','easteregg',1,40,0),('portal','Vice City portal','eye',3,'vice_city_portal','other:Vice City Portal',0,60,0),('bunker','Presidential bunkers','eye',3,'presidential_bunkers','easteregg',0,40,0),('ape','Skunk Ape and UFO mysteries','eye',3,'skunk_ape_mystery ufo_abduction random_encounter_skunk_ape_traces','easteregg',0,40,0),('keypad','Keypad doors','lock',3,'keypad_doors','',0,0,0),('wreck','Shipwrecks','wave',3,'','other:Shipwreck',1,30,0),
('loot','Yellow loot boxes','box',4,'yellow_loot_boxes','loot',0,40,0),('scoopc','SCOOP containers','box',4,'scoop_containers scoop_crates','scoop',0,40,0),('package','Hidden packages','box',4,'','package',1,20,0),('safe','Safes','lock',4,'keypad_safes','safe',1,40,0),('towatm','ATMs you can tow','cash',4,'atm_towables','towatm',0,40,0),('smash',"Smash 'n' Grabs",'cash',4,'high_end_jewelry_stores low_end_jewelry_stores jewelry_stores_unclassified','smash',1,40,0),('bigbank','Big banks','cash',4,'big_banks','bank',0,40,0),('payday','Payday loans','cash',4,'region_payday_loans','payday',0,40,0),('fence','Fences','cash',4,'','fence:Fence',1,30,0),
('side','Side missions','flag',5,'','other:Side Mission',1,30,0),('event','Random events','bang',5,'@random_encounters-random_encounter_skunk_ape_traces','event',1,45,0),('gang','Gang operations','bang',5,'@illegal_operations','gang',1,60,0),('lab','Kitty Litter labs','flask',5,'kitty_litter_labs','kittylab',0,80,0),('effigy',"Kirk's effigies",'flag',5,'kirk_effigy','',0,0,0),('home','Safehouses and garages','home',5,'','safehouse',1,30,0),('drop','Drop-offs and contacts','flag',5,'@goods_dropoffs @vehicle_dropoffs contacts','',0,0,0),
('stunt','Stunt jumps','ramp',6,'stunt_jumps','stunt',0,80,0),('bridge','Under the bridges','plane',6,'under_bridges','bridge',0,80,0),('knife','Knife flights','plane',6,'knife_flights','knife',0,80,0),('base','BASE jumps','plane',6,'base_jumps','basejump:BASE jump',0,40,0),('para','Parachuting spots','plane',6,'','basejump:Parachuting',1,30,0),('heli','Helipads','plane',6,'challenge_helipads','transport:Helipad',1,60,0),('sky','Skyscrapers','plane',6,'challenge_skyscrapers','',0,0,0),('hoop','Basketball hoops','ball',6,'world_basketball_hoops','hoop',0,40,0),('racing','Races','flag',6,'@racing-top_fun_drones','race',1,60,0),('drone','Drone races','flag',6,'top_fun_drones','drone',1,40,0),('fish','Fishing spots','fish',6,'fishing_hotspots','fishing',1,40,0),('hunt','Hunting and animals','paw',6,'','hunting',1,30,0),('bret',"Bret's target deck",'paw',6,'','bret',1,30,0),('pets','Pets and animals to meet','paw',6,'','other:Animal Spawn',1,30,0),('pool','Pool tables','ball',6,'world_pool_tables','arcade:Pool',0,40,0),('arcade','Arcade machines','ball',6,'world_arcade_machines','arcade:Arcade',0,40,0),('mini','Mini golf','flag',6,'minigolf_venues','arcade:Mini golf',0,60,0),
('wland','WAiNK landmarks','scan',7,'waink_landmarks','waink:WAiNK landmark',0,100,0),('wsculpt','WAiNK sculptures','scan',7,'waink_sculptures','waink:WAiNK sculpture',0,100,0),('wcurio','WAiNK curiosities','scan',7,'waink_curiosities','waink:WAiNK curiosity',0,60,0),('wflush','No Flusher tags','scan',7,'waink_no_flusher_tags','other:Waink Noflusher',0,60,0),('wpee','Peewees billboards','scan',7,'waink_peewees_billboards','waink:WAiNK curiosity',0,60,0)]
BAD=re.compile(r'from the game files|^May contain|alignment is estimated|extracted configuration|^Landmarks found|^Scan a vehicle|^Community|ADDED BY A COMMUNITY',re.I)
def pick(spec,x):
    if not spec:return False
    k,_,t=spec.partition(':')
    if x['kind']!=k:return False
    if not t:return True
    if t[0]=='#':return x['type']=='Standout vehicle' and x['id'].startswith(t[1:])
    if k=='card':return norm(x['type'].replace("'",'')).startswith(norm(t))
    return x['type'] in t.split('|')
def words(s):return {w for w in norm(s).split() if w not in STOP and len(w)>1}
def clean(s):return re.sub(r'\s+',' ',s or '').strip()
out=[];stats=[]
def rec(i,x,y,name,tips,pics,both,key):out.append([i,round(x,1),round(y,1),name,tips,pics,both,key])
for i,(cid,label,icon,grp,src,spec,extra,dist,agree) in enumerate(c):
    want=src.split();A=[]
    for x in gg:
        k=x['category'].replace('native_','',1) if x['category'].startswith('native_') else x['category']
        if k in want or any(w[0]=='@' and x['group']==w[1:].split('-')[0] and k not in w.split('-')[1:] for w in want):A.append(x)
    if grp==1:
        seen={};
        for x in sorted(A,key=lambda x:('hint' not in x,'screenshot' not in x)):seen.setdefault(norm(x['name']),x)
        A=list(seen.values())
    B=[x for x in fb if pick(spec,x)];pairs=[]
    for a in A:
        for b in B:
            d=math.hypot(a['x']-b['X'],a['y']-b['Y']);same=bool(words(a['name'])&words(b['name']))
            if d<dist and (not agree or same):pairs.append((d-(dist if same else 0),id(a),id(b),a,b))
    pairs.sort(key=lambda p:p[:3]);ma={}
    for _,ia,ib,a,b in pairs:
        if ia in ma or b['used']:continue
        ma[ia]=b;b['used']=True
    n=photo=tip=both=0
    for a in A:
        b=ma.get(id(a));t=[];p=[]
        if a.get('hint'):t.append(clean(a['hint']))
        if a.get('description') and not BAD.search(a['description']) and not cid.startswith('w') and cid!='ahol':t.append(clean(a['description']))
        if b and b['description']:
            s=clean(b['description'])
            if not any(norm(s) in norm(q) or norm(q) in norm(s) for q in t):t.append(s)
        if a.get('screenshot'):p.append(a['screenshot'].replace('https://tiles.gta6.gg/media/gtavi/','g:'))
        if b and b['screenshot']:p.append('f:'+b['screenshot'].replace('screenshots/',''))
        name=clean(a['name']);
        if b and norm(name) in ('random encounter','safe','activity') and b['name']:name=clean(b['name'])
        rec(i,a['x'],a['y'],name,t,p,1 if b else 0,a['key'].replace('native_','n_'));n+=1;photo+=bool(p);tip+=bool(t);both+=bool(b)
    if extra:
        have=C.defaultdict(list)
        for a in A:have[norm(a['name'])].append(a)
        for b in B:
            if b['used']:continue
            # unique weapons are one of a kind: never list the same one twice
            if agree and have.get(norm(b['name'])):continue
            if any(math.hypot(a['x']-b['X'],a['y']-b['Y'])<20 for a in A) and cid not in('egg','event','uvehicle'):continue
            b['used']=True;t=[clean(b['description'])] if b['description'] else [];p=['f:'+b['screenshot'].replace('screenshots/','')] if b['screenshot'] else []
            rec(i,b['X'],b['Y'],clean(b['name']).replace('Easter Egg: ',''),t,p,0,'o_'+b['id']);n+=1;photo+=bool(p);tip+=bool(t)
    stats.append((label,n,photo,tip,both))
keys=[r[7] for r in out];assert len(keys)==len(set(keys)),C.Counter(keys).most_common(3)
open(sys.argv[3],'w',encoding='utf-8',newline='\n').write('/* Built by tools/build-finds.py. Data: gta6.gg and GTAVIMap by Jean Ropke; Open GTA 6 Map by fbritoferreira. CC BY 4.0. */\nwindow.LEONIDA_FINDS='+json.dumps({'cats':[[x[0],x[1],x[2],x[3]] for x in c],'items':out},ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n')
print('total',len(out),'photo',sum(bool(r[5]) for r in out),'tips',sum(bool(r[4]) for r in out),'both',sum(r[6] for r in out),'cards',sum(1 for r in out if c[r[0]][3]==1))
for s in stats:print('%-30s %5d photo %5d tip %5d both %5d'%s)
