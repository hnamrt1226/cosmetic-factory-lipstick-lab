// All ingredients. Optical data: hex = masstone, s = scattering strength per mass fraction.
const P=(id,vi,en,hex,s,tvi,ten)=>({id,kind:'pigment',vi,en,hex,s,tipVi:tvi,tipEn:ten});
export const PIGMENTS=[
P('white','Trắng','White','#F7F5F2',42,'Sáng và đục hơn','Lighter, more opaque'),
P('black','Đen','Black','#26242A',5,'Rất mạnh, làm tối','Very strong, darkens'),
P('red','Đỏ','Red','#CB1F2B',15,'Đỏ tươi, che phủ tốt','Bright, good cover'),
P('deepred','Đỏ Đậm','Deep Red','#8F1622',12,'Đỏ trầm, ấm','Deep warm red'),
P('crimson','Đỏ Thẫm','Crimson','#A3152F',9,'Đỏ lạnh, hơi trong','Cool sheer red'),
P('carmine','Carmine','Carmine','#B01642',7,'Đỏ hồng trong','Sheer pink-red'),
P('burgundy','Đỏ Rượu','Burgundy','#6B1830',11,'Đỏ rượu sâu','Deep wine red'),
P('pink','Hồng','Pink','#F09DB4',24,'Hồng nhạt ngọt','Sweet light pink'),
P('rose','Hồng Hoa Hồng','Rose Pink','#DE6C8C',20,'Hồng dịu, dễ dùng','Soft everyday pink'),
P('neon','Hồng Rực','Hot Pink','#F23C93',16,'Hồng rực rỡ','Electric pink'),
P('magenta','Magenta','Magenta','#BE1B77',8,'Kéo về hồng tím','Toward fuchsia'),
P('dusty','Hồng Khô','Dusty Rose','#B9747E',22,'Hồng trầm, xám nhẹ','Muted rose'),
P('mauve','Mauve','Mauve','#A9708F',21,'Hồng tím khói','Smoky purple-pink'),
P('coral','San Hô','Coral','#EE6A56',19,'Hồng cam tươi','Fresh pink-orange'),
P('peach','Đào','Peach','#F4A588',24,'Cam hồng nhạt','Pale pink-orange'),
P('orange','Cam','Orange','#E8701C',17,'Làm ấm màu','Warms the shade'),
P('yellow','Vàng','Yellow','#EFC421',17,'Kéo về cam, vàng','Shifts to orange'),
P('ochre','Vàng Đất','Ochre','#BE8637',22,'Ấm và trầm','Warm and earthy'),
P('beige','Be','Beige','#E2C3A3',28,'Làm dịu màu','Softens the shade'),
P('nude','Nude','Nude','#CF9A83',26,'Nền nude ấm','Warm nude'),
P('brown','Nâu','Brown','#7C4A33',18,'Sắc đất, bớt rực','Earthy, less vivid'),
P('chocolate','Sô-cô-la','Chocolate','#4A2A22',14,'Nâu đậm','Deep brown'),
P('terracotta','Đất Nung','Terracotta','#B0523A',21,'Cam đất','Burnt orange'),
P('violet','Tím','Purple','#6A3A9C',10,'Khử vàng, thêm tím','Cancels yellow'),
P('blue','Xanh Dương','Blue','#2B3F9E',9,'Làm màu lạnh đi','Cools the shade'),
P('cyan','Xanh Cyan','Cyan','#1497BC',9,'Lạnh, khử cam','Cancels orange'),
P('green','Xanh Lá','Green','#2F8F4E',10,'Khử đỏ','Cancels red')];
// The list above is kept only so that lipsticks saved by earlier versions still look the same. It is never offered.
const Q=(id,vi,en,hex,s,tvi,ten)=>({...P(id,vi,en,hex,s,tvi,ten),paste:true,load:.07,p:{gloss:36,visc:56}});
/** The nine colours of the tray: soft pastes, half a gram per tap. Every other shade has to be mixed.
 *  s = tinting strength of a gram. White and yellow cover, the dark ones are held back so that a gram steers a normal mix without ruining it; magenta, blue and cyan are strong enough to stay clean when they meet. */
export const PURE=[
Q('c_white','Trắng','White','#FFFFFF',15,'Làm sáng và đục màu','Lightens, more opaque'),
{...Q('c_black','Đen','Black','#121212',.15,'Làm tối và trầm màu','Darkens and mutes'),dark:2}, // absorbs twice as much as its look says, so one tap really deepens a mix
Q('c_red','Đỏ','Red','#CC0820',2.2,'Đỏ tươi thuần','Bright pure red'),
Q('c_yellow','Vàng','Yellow','#FFDB00',13,'Kéo về cam hoặc xanh lá','Leads to orange or green'),
Q('c_blue','Xanh dương','Blue','#2541D9',1.6,'Làm lạnh, kéo về tím','Cools, leads to purple'),
Q('c_magenta','Magenta','Magenta','#E50083',2.7,'Hồng tím lạnh','Cool pink-purple'),
Q('c_cyan','Cyan','Cyan','#00BBD4',8,'Lạnh và trong, bớt cam','Cool, cancels orange'),
Q('c_green','Xanh lá','Green','#259447',3,'Bớt đỏ, trầm màu','Cancels red'),
Q('c_brown','Nâu','Brown','#7A3F2C',1.8,'Ngả màu đất, bớt rực','Earthy, less vivid')];
// ---- 14 lip bases + 2 helpers. Only the six in CORE are offered; the rest keep old saved lipsticks working. p = internal properties 0-100, coat = natural film thickness,
// look = how it moves and looks in the cup. Colour stays near-clear: optics do the talking.
const B=(id,vi,en,adj,noun,hex,s,coat,p,look,tvi,ten,o={})=>({id,kind:'base',vi,en,adj,noun,hex,s,coat,p:{gloss:p[0],visc:p[1],soft:p[2],blur:p[3],stain:p[4],spread:p[5],milk:p[6],firm:p[7]},look:{elastic:look[0],foam:look[1],grain:look[2],creep:look[3]},tipVi:tvi,tipEn:ten,dark:.5,...o});
export const BASES=[
B('matte','Lì','Matte','Soft Matte','Matte','#F2E9E4',.6,1.1,[6,72,40,42,40,42,20,70],[0,0,.75,0],'Lì, đục, che phủ cao','Flat, opaque',{form:'jar'}),
B('velvet','Nhung','Velvet','Velvet','Velvet','#F4E6E5',.9,1,[18,60,72,82,42,72,15,32],[0,.1,.35,.05],'Mềm mịn, dễ tán','Soft and blendable',{form:'tube'}),
B('creamy','Kem','Creamy','Creamy','Cream','#F7EEE8',.4,.95,[44,54,78,34,28,80,25,40],[0,0,.05,.12],'Kem mượt, bóng nhẹ','Smooth, light sheen',{form:'tube'}),
B('mousse','Mousse','Mousse','Airy','Mousse','#F8ECEB',.6,.9,[14,42,88,74,40,78,20,10],[.12,1,.12,.1],'Xốp nhẹ, mờ','Airy and blurry',{form:'jar'}),
B('water','Nước','Water','Watery','Water Tint','#F1F4F8',.02,.4,[36,4,50,30,88,88,0,0],[0,0,0,1],'Lỏng, trong, ngậm màu','Thin, clear, stains',{form:'drop'}),
B('gel','Gel','Gel','Gel','Gel Tint','#F3F2F6',.03,.65,[64,44,66,18,52,70,0,6],[.35,0,0,.35],'Trong, sánh, có chiều sâu','Clear with depth',{form:'tube'}),
B('jelly','Thạch','Jelly','Jelly','Jelly','#F7EDF1',.025,.58,[74,58,60,14,60,62,2,18],[1,0,0,.25],'Trong như thạch, căng mọng','Bouncy, plump',{form:'jar'}),
B('gloss','Bóng','Gloss','Glow','Gloss','#F7F3F4',.015,.62,[96,50,60,5,8,62,0,4],[.1,0,0,.35],'Bóng ướt, phản sáng mạnh','Wet shine',{form:'tube'}),
B('oil','Dầu','Oil','Oil','Lip Oil','#F8EBCB',.012,.45,[86,16,80,8,10,96,0,0],[0,0,0,.75],'Trong, trơn, bóng dầu','Clear and slippery',{form:'drop'}),
B('milky','Sữa','Milky','Milky','Milk','#FCF5F2',2.2,.85,[52,34,74,40,24,76,96,6],[0,0,0,.3],'Trắng sữa, màu pastel','Milky, pastel',{form:'drop'}),
B('balm','Sáp dưỡng','Balm','Balmy','Balm','#F6EEDD',.12,.8,[62,70,76,22,12,82,5,56],[0,0,.08,0],'Sáp mềm, bóng tự nhiên','Soft wax, natural shine',{form:'jar'}),
B('butter','Bơ','Butter','Buttery','Butter','#F8EBCF',.4,.9,[50,62,92,40,18,92,12,43],[0,0,.04,.05],'Mềm tan, mượt','Melting and smooth',{form:'jar'}),
B('mud','Bùn','Mud','Muddy','Mud','#EBDDD5',1.3,1.15,[4,88,62,92,48,56,22,36],[0,.1,1,0],'Đặc, lì, bột mịn','Dense, powdery',{form:'jar'}),
B('satin','Satin','Satin','Satin','Satin','#F6EDEA',.55,.95,[42,58,66,38,30,70,10,46],[0,0,.1,.05],'Giữa lì và bóng','Between matte and gloss',{form:'tube'})];
/** The six bases in the tray, with the one-line effect shown on a long press. */
export const CORE=['matte','creamy','gloss','jelly','water','milky'];
export const CORE_TIP={matte:['Đặc, lì, che phủ cao','Thick, flat, full cover'],creamy:['Mềm mượt, bóng nhẹ','Soft and smooth, light sheen'],gloss:['Trong, bóng ướt','Clear, wet shine'],jelly:['Trong, sánh, dẻo như thạch','Clear, bouncy, deep'],water:['Lỏng, trong, tạo hiệu ứng tint','Thin and clear, for tints'],milky:['Đục nhẹ, làm màu dịu và sáng','Cloudy, softens and lightens']};
export const HELPERS=[
{id:'wax',kind:'helper',vi:'Sáp cứng',en:'Hard Wax',hex:'#F1E4C6',s:.4,dark:.6,form:'jar',fx:{firm:190,visc:120,gloss:-40,spread:-50,soft:-60},tipVi:'Giúp thỏi son đứng vững',tipEn:'Makes a bullet hold'},
{id:'blurp',kind:'helper',vi:'Bột làm mờ',en:'Blur Powder',hex:'#F3E7E4',s:1.8,dark:.6,form:'jar',fx:{gloss:-170,blur:210,visc:60,spread:-30,stain:20},tipVi:'Giảm bóng, mờ viền',tipEn:'Less shine, soft edge'}];
const G=(id,vi,en,hex,rgb,fx,size,o={})=>({id,kind:'glitter',vi,en,hex,rgb,fx,size,s:.8,dark:.5,tipVi:o.tv||'Hạt lấp lánh',tipEn:o.te||'Sparkling flakes',...o});
export const GLITTERS=[
G('g_silver','Nhũ bạc','Silver','#D9DCE4',[.95,.97,1],{shimmer:620,metal:120},.55),
G('g_gold','Nhũ vàng','Gold','#E3C070',[1,.78,.36],{shimmer:620,metal:140},.55),
G('g_pink','Nhũ hồng','Pink','#F0A9C2',[1,.55,.74],{shimmer:620,metal:100},.55),
G('g_blue','Nhũ xanh','Blue','#9DB9EC',[.42,.68,1],{shimmer:620,metal:100},.55),
G('g_purple','Nhũ tím','Purple','#BFA0E6',[.76,.5,1],{shimmer:620,metal:100},.55),
G('g_pearl','Ngọc trai','Pearl','#F2E9E6',[1,.94,.9],{shimmer:180,metal:420},.12,{tv:'Bột mica phủ titan, ánh ngọc mềm, không thấy hạt',te:'Coated mica, soft glow without visible grains'}),
G('g_multi','Cực quang','Aurora','#D9C6EC',[1,1,1],{shimmer:700,metal:90},.6,{multi:true,tv:'Đổi màu theo góc nhìn: hồng, tím, xanh',te:'Shifts with the angle: pink, violet, aqua'}),
G('g_metal','Metallic','Metallic','#C9B8B4',[1,.88,.82],{shimmer:60,metal:900},.08,{tv:'Sắc tố kim loại, phản chiếu như bề mặt kim loại',te:'Metallic pigment that reflects like polished metal'}),
G('g_fine','Nhũ mịn','Fine shimmer','#EFE3E6',[1,.97,.95],{shimmer:480,metal:220},.18,{tv:'Hạt shimmer siêu mịn, lấp lánh nhẹ',te:'Micro-fine shimmer, a delicate sparkle'}),
G('g_large','Xà cừ','Shell flakes','#E6E0F0',[1,.98,1],{shimmer:760,metal:40},1,{tv:'Mảnh xà cừ to, bắt sáng từng điểm',te:'Large shell flakes that catch the light one by one'})];
/** Effects tray: pick a kind, then its colour. Silver is the plain id, other colours are `kind_colour`. */
export const FX=[['g_fine',['Nhũ mịn','Fine shimmer']],['g_large',['Xà cừ','Shell flakes']],['g_pearl',['Ngọc trai','Pearl']],['g_metal',['Metallic','Metallic']],['g_multi',['Cực quang','Aurora']]];
export const FXCOL=[['',['Bạc','Silver'],'#E4E4EC'],['gold',['Vàng','Gold'],'#E3C070',[1,.78,.36]],['pink',['Hồng','Pink'],'#F0A9C2',[1,.55,.74]],['blue',['Xanh','Blue'],'#9DB9EC',[.42,.68,1]],['purple',['Tím','Purple'],'#BFA0E6',[.76,.5,1]],['copper',['Đồng','Copper'],'#D99B7C',[1,.6,.42]]];
const TINTED=FX.slice(0,4).flatMap(([id,n])=>{const b=GLITTERS.find(g=>g.id===id);return FXCOL.slice(1).map(([c,cn,hex,rgb])=>({...b,id:id+'_'+c,vi:n[0]+' '+cn[0].toLowerCase(),en:cn[1]+' '+n[1].toLowerCase(),hex,rgb}));});
/** Everything the effects tray can give. */
export const EFFECTS=[...FX.map(([id])=>GLITTERS.find(g=>g.id===id)),...TINTED];
export const INGREDIENTS=[...BASES,...HELPERS,...PIGMENTS,...PURE,...GLITTERS,...TINTED];
export const ING=Object.fromEntries(INGREDIENTS.map(i=>[i.id,i]));
/** Continuous pair interactions: effect × 4·a·b (peaks when two bases are equal). */
export const PAIRS=[
// the six everyday bases: what makes velvet, satin, mousse… appear on their own
['matte','creamy',{blur:34,soft:12,visc:-4,gloss:-5}],['creamy','gloss',{gloss:-7,blur:-6,spread:6}],['matte','gloss',{gloss:-6,blur:14}],['matte','milky',{blur:26,visc:6,foam:.45}],['creamy','milky',{soft:12,blur:14,foam:.3}],['matte','jelly',{visc:18,blur:16,gloss:-8}],['matte','water',{stain:16,blur:10}],['creamy','water',{stain:8,spread:8}],['creamy','jelly',{visc:8,soft:8}],['gloss','water',{gloss:12,visc:-4,spread:12}],['gloss','milky',{gloss:4}],['jelly','water',{stain:10,visc:8}],['milky','water',{stain:6,milk:6}],
['matte','oil',{gloss:-8,soft:-6}],['velvet','mousse',{blur:8,soft:6}],['gloss','jelly',{gloss:7,visc:4}],['gloss','oil',{gloss:5,spread:5}],
['milky','jelly',{milk:5,soft:4}],['water','gel',{stain:6}],['water','oil',{stain:-14,visc:6}],['butter','balm',{soft:6,spread:4}],['mud','water',{visc:-10,stain:8}],['creamy','mousse',{soft:6,blur:4}],['satin','velvet',{blur:5}]];
/** Grams added by one tap: 2 g of base, half a gram of colour, 1 g of an effect or of a finished lipstick. */
export const DOSE={base:2,pigment:.5,glitter:1,lip:1};
export const doseOf=id=>DOSE[ING[id].kind]||1;
/** What a gram of each kind weighs in the mixing model; bases and colours take up the same room on the plate. */
export const GRAM={base:.5,pigment:.5,glitter:.05};
export const gramOf=id=>{const i=ING[id];return i.kind==='pigment'&&!i.paste?.04:GRAM[i.kind]||GRAM.base;};
/** Weight in grams of a set of parts. */
export const gramsIn=parts=>{let s=0;for(const k in parts)s+=parts[k]/gramOf(k);return s;};
/** Everything that can be tapped in the tray. */
export const TRAY=new Set([...CORE,...PURE.map(p=>p.id),...EFFECTS.map(p=>p.id)]);
