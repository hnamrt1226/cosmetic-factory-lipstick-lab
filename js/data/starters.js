// Ready-made lipsticks that can be cut, squeezed or dabbed onto the plate like any other ingredient.
const S=(id,vi,en,form,pack,skin,parts)=>({id,name:vi,vi,en,f:{form,parts},form,pack,skin,starter:true});
export const STARTERS=[
S('s1','Lì Đỏ Cổ Điển','Classic Red Matte','solid','stick_round','silver',{matte:8,creamy:2,red:.9,deepred:.2}),
S('s2','Nude Sữa','Milk Nude','solid','stick_square','milky',{matte:4,creamy:5,milky:1,nude:.5,beige:.3}),
S('s3','Tint Dâu','Berry Tint','liquid','bottle_slim','crystal',{water:7,jelly:3,carmine:.35,rose:.1}),
S('s4','Gloss Hồng Pha Lê','Crystal Pink Gloss','liquid','bottle_cube','ballet',{gloss:7,jelly:3,pink:.12,g_fine:.12}),
S('s5','Nhung Đất Nung','Terracotta Velvet','liquid','bottle_drop','rosegold',{matte:5,creamy:5,terracotta:.7,brown:.1}),
S('s6','Hũ Bơ Đào','Peach Butter','pot','pot_round','milky',{creamy:6,milky:4,peach:.5,coral:.15}),
S('s7','Thạch Nho','Grape Jelly','pot','pot_heart','y2k',{jelly:9,gloss:1,magenta:.18,violet:.08}),
S('s8','Kim Loại Hồng Vàng','Rose Metal','solid','stick_fluted','rosegold',{creamy:6,matte:3,gloss:1,dusty:.4,g_metal:.6}),
S('s9','Mousse Mocha','Mocha Mousse','pot','pot_square','silver',{matte:4,creamy:3,milky:3,chocolate:.4,brown:.4}),
S('s10','Sữa Hoa Anh Đào','Cherry Milk','liquid','tube','ballet',{milky:7,creamy:2,rose:.35})];
