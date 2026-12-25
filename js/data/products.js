// Physical forms and the compatibility matrix. V2 categories add their own entries here.
export const CATEGORIES=[{id:'lips',vi:'Son môi',en:'Lips',surface:'lips',forms:['solid','liquid','pot']}];
const all=['matte','velvet','creamy','mousse','water','gel','jelly','gloss','oil','milky','balm','butter','mud','satin','wax','blurp'];
const st=(no,cond)=>Object.fromEntries(all.map(i=>[i,no.includes(i)?'no':cond.includes(i)?'cond':'ok']));
export const FORMS=[
{id:'solid',vi:'Son thỏi',en:'Lipstick',dVi:'Cứng, tô trực tiếp',dEn:'Solid bullet',
 bases:st([],['water','mousse','gel','jelly','gloss','oil','milky']),condVi:'Dùng được nếu thỏi vẫn đủ cứng',condEn:'Fine while the bullet stays firm',noVi:'Nước không thể đổ thành thỏi',noEn:'Water cannot set into a bullet',
 rules:[{p:'firm',r:[32,101],vi:'Hỗn hợp chưa đủ cứng để thành thỏi. Thêm nền Lì hoặc Kem.',en:'Not firm enough for a bullet. Add Matte or Cream.'}],pack:['stick_round','stick_square','stick_fluted'],tool:'bullet'},
{id:'liquid',vi:'Son lỏng, kem',en:'Liquid / cream',dVi:'Tint, kem, gloss, dầu',dEn:'Tint, cream, gloss, oil',
 bases:st(['wax'],['mud','balm','butter','matte']),condVi:'Dùng được nếu hỗn hợp chưa quá đặc',condEn:'Fine while it is not too thick',noVi:'Sáp cứng làm nghẹt đầu cọ',noEn:'Hard wax clogs the wand',
 rules:[{p:'visc',r:[0,80],vi:'Hỗn hợp quá đặc để đi qua đầu cọ. Thêm nền lỏng hơn.',en:'Too thick for the wand. Add a thinner base.'}],pack:['bottle_slim','bottle_cube','bottle_drop','tube'],tool:'doe'},
{id:'pot',vi:'Son hũ',en:'Lip pot',dVi:'Chấm và tán bằng tay',dEn:'Dab and blend',
 bases:st([],['water','oil']),condVi:'Dùng được nếu hỗn hợp đủ đặc',condEn:'Fine while it is thick enough',
 rules:[{p:'visc',r:[24,101],vi:'Hỗn hợp quá lỏng cho dạng hũ. Thêm nền đặc hơn.',en:'Too runny for a pot. Add a thicker base.'}],pack:['pot_round','pot_heart','pot_square'],tool:'finger'}];
export const FORM=Object.fromEntries(FORMS.map(f=>[f.id,f]));
export const LIMITS={pig:.45,glitter:.3};
export const PACKS={
stick_round:['Tròn cổ điển','Classic round'],stick_square:['Vuông acrylic','Square acrylic'],stick_fluted:['Khía sọc','Fluted'],
bottle_slim:['Chai thon','Slim bottle'],bottle_cube:['Chai vuông','Cube bottle'],bottle_drop:['Chai giọt','Drop bottle'],tube:['Tuýp mềm','Squeeze tube'],
pot_round:['Hũ tròn','Round pot'],pot_heart:['Hũ trái tim','Heart pot'],pot_square:['Hũ vuông','Square pot']};
export const SKINS=[
{id:'silver',vi:'Bạc chrome',en:'Chrome silver',a:'#F7F8FB',b:'#B9BDCA',c:'#7F8494',acc:'#FFFFFF'},
{id:'milky',vi:'Hồng sữa',en:'Milky pink',a:'#FFF3F5',b:'#F3C9D5',c:'#D79DB0',acc:'#FFFFFF'},
{id:'crystal',vi:'Pha lê',en:'Crystal',a:'#FFFFFF',b:'#E9E6F0',c:'#BFB9CC',acc:'#FFFFFF'},
{id:'rosegold',vi:'Vàng hồng',en:'Rose gold',a:'#FDE9E0',b:'#DDA692',c:'#A56C5C',acc:'#FFF1EA'},
{id:'y2k',vi:'Y2K tim bạc',en:'Y2K heart',a:'#F6ECFA',b:'#CDB4E0',c:'#8D78AC',acc:'#FFFFFF',deco:'heart'},
{id:'ballet',vi:'Nơ ballet',en:'Ballet bow',a:'#FFF9F5',b:'#F1DDD6',c:'#C9A79E',acc:'#E9A9BA',deco:'bow'}];
export const SKIN=Object.fromEntries(SKINS.map(s=>[s.id,s]));
/** The three bars shown to the player: [key, low vi, high vi, low en, high en] */
export const BARS=[['gloss','Lì','Bóng','Matte','Glossy'],['coverage','Trong','Che phủ','Sheer','Opaque'],['visc','Lỏng','Đặc','Thin','Thick']];
/** Still computed, only listed under Details. */
export const MORE_BARS=[['blur','Sắc nét','Mờ nhung','Crisp','Blurred'],['stain','Ít lưu màu','Lưu màu','Low stain','Long stain']];
