// What clients ask for. Nine out of ten want an everyday shade and say so in one short line; the tenth wants something odd and has a story that fits it.
const rows=t=>t.trim().split('\n').map(l=>l.split('|').map(x=>x.trim()));
/** Everyday lipstick shades: name, English name, colour, how often. The ordered colour is always a real mix close to one of these. */
export const SHADES=rows(`
đỏ tươi|bright red|C8202F|4
đỏ cherry|cherry red|B0182D|4
đỏ hồng|rosy red|CC3350|3
đỏ cam|orange red|DC4430|4
đỏ gạch|brick red|A8453A|4
đỏ đất|earthy red|9A4238|4
đỏ rượu|wine red|7A2436|3
đỏ nâu|brown red|7E322C|3
đỏ mận|plum red|7F2A44|3
đỏ ruby|ruby red|A5203F|3
hồng baby|baby pink|F0A9B8|3
hồng phấn|powder pink|E6AAB2|2
hồng đất|earthy rose|B87579|5
hồng khô|dried rose|B5838D|4
hồng san hô|coral pink|EB7470|4
hồng đào|peach pink|F09A92|4
hồng dâu|strawberry pink|E2566F|4
hồng cánh sen|fuchsia pink|D42E86|2
hồng lạnh|cool pink|D9729B|3
hồng nude|nude pink|D29C90|4
hồng trà|tea rose|C4777A|4
hồng mận|plum pink|A8506B|3
cam đào|peach|F7A07A|3
cam san hô|coral orange|F0785A|3
cam đất|terracotta|B85A3C|4
cam cháy|burnt orange|BF4F2A|3
cam tươi|bright orange|F07038|2
cam sữa|milky orange|F2A27C|2
nâu đất|earth brown|8C5040|3
nâu đỏ|red brown|7A352E|3
nâu cam|orange brown|A65A3A|3
nâu hồng|rosy brown|A56A62|4
nâu trà|tea brown|A87565|3
nâu sô-cô-la|chocolate brown|5E362F|2
nâu caramel|caramel brown|A8652E|2
nude đào|peach nude|DDA08A|3
nude hồng|pink nude|D8A79E|3
nude be|beige nude|CFA088|2
dâu tằm|mulberry|7E2B52|2
mận chín|ripe plum|5E2340|2
`).map(([vi,en,hex,w])=>({vi,en,hex:'#'+hex,w:+w}));
/** Short lines for them. {c} the shade, {t} the texture when they care about it. */
export const LINES=rows(`
Cho mình một cây {c}.|A {c} one, please.
Mình muốn son {c}.|I would like a {c} lipstick.
Pha giúp mình màu {c} nhé.|Could you mix {c} for me?
Mình tìm màu {c} để đi làm.|I need {c} for work.
Cuối tuần đi chơi, mình muốn tô màu {c}.|Going out this weekend, I want {c}.
Mình cần một cây {c} dùng hằng ngày.|I need an everyday {c}.
Mình đi ăn cưới, cho mình màu {c} nha.|It is for a wedding: {c}, please.
Cây {c} của mình vừa hết, làm giúp mình cây mới nhé.|My {c} lipstick ran out. Could you make a new one?
Mình hợp màu {c}, bạn pha giúp nhé.|{C} suits me. Could you mix it?
Mình mua tặng mẹ, mẹ thích màu {c}.|It is for my mum. She loves {c}.
Tối nay mình có hẹn, cho mình màu {c}.|I have a date tonight. {C}, please.
Mình muốn thử màu {c} xem sao.|I want to try {c}.
`);
export const LINES_T=rows(`
Cho mình một cây {c}, chất {t}.|A {c} one, {t}, please.
Mình muốn son {c}, chất {t}.|I would like {c}, {t}.
Pha giúp mình màu {c}, chất {t} nhé.|Could you mix {c} for me, {t}?
Mình cần cây {c} chất {t} để đi làm.|I need {c}, {t}, for work.
Mình thích màu {c}, chất {t} là đẹp nhất.|I like {c} best when it is {t}.
Cây {c} chất {t} của mình vừa hết, làm giúp cây mới nhé.|My {c} lipstick, {t}, ran out. Could you make a new one?
`);
/** Textures people ask for by name, as single taps of base: Vietnamese, English, taps, how often. */
export const TEX=[['lì','matte',['matte'],5],['kem mịn','creamy',['creamy'],5],['bóng','glossy',['gloss'],5],['sữa','milky',['milky'],3],['tint nước','like a water tint',['water'],3],['thạch','like jelly',['jelly'],2],['nhung','like velvet',['matte','creamy'],4],['satin','satin',['creamy','gloss'],4],['bóng kính','like glass',['gloss','jelly'],2]];
/** One in ten: an unusual colour, named after what it is, with a line of its own. glit asks for sparkle. */
export const ODD=rows(`
xanh ếch|frog green|5F9E3A|Tối nay mình phải hôn một con ếch. Mình muốn nó thấy đồng cảm.|I have to kiss a frog tonight. I want him to feel understood.
xanh matcha|matcha green|A3B56B|Mình nghiện matcha tới mức muốn môi cũng là matcha.|I am so into matcha that my lips should be matcha too.
xanh rêu|moss green|64693A|Mình ngồi thiền ba ngày, rêu mọc lên người. Giờ mình muốn môi hợp tông.|I meditated for three days and grew moss. My lips should match.
xanh bạc hà|mint green|9AD6B8|Vừa đánh răng xong, mình muốn nhìn cũng thơm miệng.|I just brushed my teeth. I want to look minty too.
xanh Hulk|monster green|3E8C46|Mỗi lần giận là mình to ra. Môi phải theo kịp.|I get bigger when I am angry. My lips must keep up.
xanh lá non|sprout green|A9CC5A|Mình là một cái cây mới tập làm người, ngày đầu tiên.|I am a tree on my first day as a person.
xanh lông công|peacock teal|14767C|Con công nhà bên cứ liếc mình. Hôm nay mình phải thắng nó.|The peacock next door keeps staring. Today I win.
xanh vảy cá|mermaid teal|3DA7A8|Mình là tiên cá, lên bờ mua ly trà sữa thôi, đừng làm ầm lên.|I am a mermaid. I only came ashore for bubble tea, keep calm.
xanh da trời|sky blue|8AB8E0|Mình vừa rơi từ trên mây xuống, cho mình xin lại màu trời.|I just fell off a cloud. I would like my sky back.
xanh Xì Trum|smurf blue|4A8FD6|Nhà mình ở trong cây nấm. Ai cũng xanh, có mỗi mình lạc loài.|I live in a mushroom. Everyone is blue but me.
xanh mực bút bi|ballpoint blue|2F4CA8|Mình cắn bút lúc thi, màu này lên môi đẹp không ngờ.|I chewed my pen in an exam and the colour was stunning.
xanh màn hình lỗi|error-screen blue|2A5BD0|Laptop mình hiện nguyên màn hình xanh. Thôi thì mặc cho hợp.|My laptop shows only a blue screen. I may as well match it.
xanh nửa đêm|midnight blue|2B3566|Ma cà rồng đây. Ca trực của mình bắt đầu lúc mười hai giờ.|Vampire here. My shift starts at midnight.
tím khoai môn|taro purple|AF94C2|Mình là khoai môn đội lốt người. Đừng nói với tiệm chè.|I am a taro in disguise. Do not tell the dessert shop.
tím cà tím|aubergine purple|4C2A55|Cà tím bị chê suốt, hôm nay mình đòi lại công bằng cho nó.|Everyone insults aubergines. Today I bring them justice.
tím oải hương|lavender|B9A3D6|Mèo mình chỉ ngủ khi ngửi oải hương. Mình thử lừa nó bằng môi.|My cat only sleeps near lavender. I will trick it with my lips.
tím phù thủy|witch purple|5D3179|Chổi mình đang sạc. Tô môi xong là bay.|My broom is charging. I fly once my lips are done.
tím thanh long|dragon fruit|B5307E|Mình nuôi rồng, nó chỉ chịu ăn thanh long.|I keep a dragon. It only eats dragon fruit.
vàng chuối|banana yellow|F0D25C|Khỉ sở thú không nhận ra mình nữa. Mình cần gây ấn tượng lại.|The zoo monkeys forgot me. I need to impress them again.
vàng vịt cao su|rubber duck yellow|F6CC2E|Bồn tắm nhà mình thiếu một con vịt. Mình tình nguyện.|My bathtub is missing a duck. I volunteer.
vàng mù tạt|mustard yellow|C99A2C|Ai cũng bảo mình cay. Mình quyết định cay cho đúng màu.|People call me spicy. I decided to look the part.
vàng nghệ|turmeric yellow|D9961E|Bà mình bảo cái gì bôi nghệ cũng khỏi.|Grandma says turmeric heals everything.
cam cà rốt|carrot orange|EE7A22|Con thỏ của mình giận mình rồi. Mình phải dùng tới cách này.|My rabbit is angry with me. It has come to this.
cam cọc giao thông|traffic cone orange|F0651E|Mình muốn đi tới đâu, xe né tới đó.|Wherever I walk, cars should steer around me.
đen than|charcoal black|29262B|Bút chì kẻ mắt của mình ghen tị với môi. Mình muốn hòa giải.|My eyeliner is jealous of my lips. I want peace.
đen lỗ đen|black hole|1E1B22|Mình muốn đôi môi mà ánh sáng cũng không thoát được.|I want lips that not even light can escape.
xám mưa|rain grey|8B888E|Mình là một đám mây đang nghỉ phép, đừng để lộ.|I am a cloud on holiday. Keep it quiet.
xám xi măng|cement grey|A6A3A0|Tim mình thành xi măng rồi, cho môi đi theo luôn.|My heart turned to cement. Let my lips follow.
xám cá mập|shark grey|6F7780|Cá mập mời mình đi ăn tối. Mình muốn được coi là người nhà.|A shark invited me to dinner. I would like to pass as family.
trắng ma|ghost white|EFE8E6|Mình là ma mới, chưa ai sợ. Giúp mình nhợt nhạt hơn chút.|I am a new ghost and nobody is scared. Make me paler.
xanh kem đánh răng|toothpaste blue|BFE3E6|Nha sĩ khen mình. Mình muốn nhớ mãi khoảnh khắc đó.|My dentist praised me. I want to remember it forever.
hồng hồng hạc|flamingo pink|F7709A|Mình tập đứng một chân cả tuần rồi. Còn thiếu mỗi màu môi.|I have practised standing on one leg all week. Only the lips are missing.
hồng bút dạ quang|highlighter pink|F8479B|Sếp hay quên mình có mặt trong phòng họp. Tô nổi mình lên.|My boss forgets I am in the room. Highlight me.
tím thiên hà|galaxy purple|46327C|Mình mới đi sao Hỏa về, chưa quen trọng lực. Cho mình ít sao nhé.|Just back from Mars, still dizzy. Add some stars, please.|1
xanh tiên cá lấp lánh|glittering mermaid blue|3C8FB8|Vảy của mình rụng đúng chỗ môi. Cần vá gấp, nhớ lấp lánh.|I lost some scales right on my lips. Patch me up, with sparkle.|1
hồng kỳ lân|unicorn pink|EFA6D0|Con kỳ lân của mình đi đăng kiểm, hôm nay mình đi thay nó. Phải lấp lánh.|My unicorn is being serviced, so I am standing in. It must sparkle.|1
`).map(([vi,en,hex,say,sayE,g])=>({vi,en,hex:'#'+hex,say:[say,sayE],glit:!!g}));
