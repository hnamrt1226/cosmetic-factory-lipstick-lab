// Ready-made lipsticks that can be cut, squeezed or dabbed onto the plate like any other ingredient.
const S=(id,vi,en,form,pack,skin,parts)=>({id,name:vi,vi,en,f:{form,parts},form,pack,skin,starter:true});
export const STARTERS=[
S('s1','Lì Đỏ Cổ Điển','Classic Red Matte','solid','stick_round','silver',{matte:7,satin:2,wax:.3,red:.9,deepred:.2}),
S('s2','Nude Sữa','Milk Nude','solid','stick_square','milky',{balm:5,butter:2,matte:2,nude:.5,beige:.3}),
S('s3','Tint Dâu','Berry Tint','liquid','bottle_slim','crystal',{water:6,gel:3,carmine:.35,rose:.1}),
S('s4','Gloss Hồng Pha Lê','Crystal Pink Gloss','liquid','bottle_cube','ballet',{gloss:8,jelly:2,pink:.12,g_fine:.12}),
S('s5','Nhung Đất Nung','Terracotta Velvet','liquid','bottle_drop','rosegold',{velvet:7,mousse:2,terracotta:.7,brown:.1}),
S('s6','Hũ Bơ Đào','Peach Butter','pot','pot_round','milky',{butter:6,creamy:3,peach:.5,coral:.15}),
S('s7','Thạch Nho','Grape Jelly','pot','pot_heart','y2k',{jelly:8,gel:1,magenta:.18,violet:.08}),
S('s8','Kim Loại Hồng Vàng','Rose Metal','solid','stick_fluted','rosegold',{satin:5,balm:3,wax:.3,dusty:.4,g_metal:.6}),
S('s9','Mocha Bùn','Mocha Mud','pot','pot_square','silver',{mud:6,velvet:3,chocolate:.4,brown:.4}),
S('s10','Sữa Hoa Anh Đào','Cherry Milk','liquid','tube','ballet',{milky:7,creamy:2,rose:.35})];
