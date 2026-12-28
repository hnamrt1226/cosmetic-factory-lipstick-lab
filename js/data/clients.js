// 30 clients. Portrait, lip mask and lip outline come from assets/lipstudio/customers.json under the same id;
// here: name, skin and natural lip colour (measured from the portrait) and favourite case.
const C=(id,name,skin,lip,wish)=>({id,base:id,name,skin,lip:[lip,.2],wish});
export const CLIENTS=[
C('01','Min Seo','#E5BBAA','#BB766A','milky'),
C('02','Zuri','#B2795D','#7E4B40','rosegold'),
C('03','Freya','#DEAD9B','#B46C64','ballet'),
C('04','Lan Chi','#DBA893','#AB675D','silver'),
C('05','Priya','#D6A088','#9F5D53','crystal'),
C('06','Aiko','#E5BBAD','#BA726A','y2k'),
C('07','Camille','#DBA48D','#AE675C','milky'),
C('08','Thandi','#BF856A','#885247','rosegold'),
C('09','Isla','#DBA28C','#AF665D','ballet'),
C('10','Sora','#E5B8AC','#BA726D','silver'),
C('11','Amara','#9D6754','#77453F','crystal'),
C('12','Yu Na','#E1B9AC','#B06D68','y2k'),
C('13','Ngọc Mai','#D59F89','#A35B54','milky'),
C('14','Chloé','#DFB3A4','#B7716A','rosegold'),
C('15','Ayesha','#9E634F','#79443D','ballet'),
C('16','Leila','#D7A28F','#A56159','silver'),
C('17','Rina','#E1B7AA','#B5726B','crystal'),
C('18','Celine','#D69F8B','#A35B54','y2k'),
C('19','Hana','#DEAFA0','#B5726A','milky'),
C('20','Noor','#CE957A','#8D4F49','rosegold'),
C('21','Ha Eun','#DCB3A8','#A25F5E','ballet'),
C('22','Yuki','#E3BEB7','#B16D6E','silver'),
C('23','Nalani','#DDAD9C','#A05F57','crystal'),
C('24','Momo','#E3BBB2','#AF6C69','y2k'),
C('25','Mei Lin','#DEB8AE','#A96865','milky'),
C('26','Astrid','#D5A793','#BA7C72','rosegold'),
C('27','Luana','#D59F87','#9E6051','ballet'),
C('28','Adaeze','#875A48','#65403B','silver'),
C('29','Soraya','#D19B82','#9A5A52','crystal'),
C('30','Saoirse','#DCAE9A','#B06B65','y2k')];
export const CLIENT=Object.fromEntries(CLIENTS.map(c=>[c.id,c]));
/** Shape used to sculpt the bare-lip samples of the swatch studio. */
export const LIP_SAMPLE={skin:'#F6DCD0',lip:['#D98C8E',.1],lips:{hw:68,up:20,lo:27,bow:.3,p:.24,gap:0,curve:3,soft:.35},face:{w:176,jaw:.60,chin:758,cheek:1},nose:{w:27,len:0}};
export const LIP_TYPES=[['l_nat','Môi tự nhiên','Natural','#C98682',.15],['l_dark','Môi thâm viền','Dark rim','#8E5B5E',.65],['l_pale','Môi nhạt','Pale','#E3B0AC',.03],['l_purple','Môi sắc tím','Purplish','#A06A80',.3]];
export const SKIN_TYPES=[['s_fc','Trắng lạnh','Fair cool','#F8DFD8'],['s_fw','Trắng ấm','Fair warm','#F7DEC8'],['s_n','Trung tính','Neutral','#E6BC9E'],['s_o','Olive','Olive','#C99B6E'],['s_d','Da ngăm','Deep','#8A5638']];
