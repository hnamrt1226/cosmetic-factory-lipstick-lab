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
hồng neon|neon pink|FF4FA0|3
hồng magenta|magenta pink|C2187F|3
tím hoa lan|orchid purple|B857A6|3
tím lavender|soft lavender|B79AD6|3
tím pastel|pastel lilac|D8B4E2|2
tím violet|violet|7A4BB0|3
tím nho|grape purple|5A2E7A|3
tím than|ink plum|43204A|2
cam vàng|golden orange|F2A03C|3
vàng mơ|apricot|F5C284|2
vàng kem|creamy yellow|F2D8A0|2
vàng đồng|bronze gold|BC8C3E|2
nâu cà phê|coffee brown|3E241E|3
đỏ lựu|pomegranate red|9E1030|3
đỏ nhung|velvet red|8E1B2A|3
đỏ ớt|chilli red|E03020|3
đỏ hoa hồng|rose red|C41E4A|3
đỏ cà chua|tomato red|E8503A|3
đỏ rượu hồng|rosé red|C96A6A|2
đỏ hạt điều|annatto red|B23A22|2
hồng anh đào|cherry blossom pink|F6BFD0|3
hồng sen|lotus pink|E0649A|3
hồng kẹo bông|cotton candy pink|FF9CC8|3
hồng dưa hấu|watermelon pink|F2566A|3
hồng bưởi|grapefruit pink|F58A80|2
hồng thạch anh|rose quartz|E8B4B8|2
hồng tường vi|wild rose pink|C2577E|3
hồng khói|smoky pink|A9808A|3
cam hoàng hôn|sunset orange|F26A3A|3
cam dưa lưới|cantaloupe orange|FFB27A|3
cam quýt|tangerine|F98A2B|3
cam mật ong|honey orange|D98A3A|3
cam bí đỏ|pumpkin orange|D9682A|2
nâu quế|cinnamon brown|9C5A34|3
nâu hạt dẻ|chestnut brown|6E3B28|3
nâu gỗ gụ|mahogany|5A2A22|3
nâu ca cao|cocoa brown|7B5546|3
nâu cappuccino|cappuccino brown|B58E76|3
nâu đường đen|brown sugar|8A4A22|2
nude sữa|milky nude|E8C4B0|3
nude cát|sand nude|D4B08C|3
nude hạnh nhân|almond nude|C89878|3
tím sim|rose myrtle purple|8A3A7A|3
tím việt quất|blueberry purple|4E3A78|3
tím khói|smoky mauve|8E6F8E|3
tím tử đinh hương|wisteria purple|9A7AC8|3
tím dâu rừng|wild berry purple|9A2A62|3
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
xanh dưa leo|cucumber green|7FB26A|Mình đắp mặt nạ dưa leo mà quên gỡ. Thôi tô môi cho đồng bộ.|I forgot to take off my cucumber mask. The lips may as well match.
xanh ngọc bích|jade green|1FA37C|Bà ngoại cho mình cái vòng ngọc, dặn phải mặc cho hợp.|Grandma gave me a jade bracelet and told me to dress for it.
xanh chai bia|bottle green|1F5A3C|Mình là cái chai thủy tinh, hôm nay được tái chế thành người.|I am a glass bottle, recycled into a person today.
xanh ô liu|olive green|8A8A3A|Pizza của mình thiếu ô liu. Mình bù bằng môi.|My pizza came without olives. My lips will make up for it.
xanh chanh neon|neon lime|C6E83A|Mình chạy bộ ban đêm, xe phải thấy mình từ xa.|I run at night. Cars must see me from far away.
xanh bạch tuộc|octopus teal|1E8F9A|Mình có tám tay mà chỉ có một cái miệng. Phải làm cho đáng.|I have eight arms and only one mouth. Make it count.
xanh băng|glacier blue|A9D8EE|Chim cánh cụt mời mình dự tiệc. Quy định trang phục: lạnh.|Penguins invited me to a party. The dress code is cold.
xanh quần jean|denim blue|4F6D94|Mình mặc nguyên cây jean, còn mỗi cái môi lạc quẻ.|I am in denim from head to toe. Only my lips are off theme.
xanh tia điện|electric blue|1F6BFF|Mình vừa sạc đầy pin một trăm phần trăm.|I have just been charged to one hundred percent.
xanh chàm|indigo|2E2A7A|Cầu vồng bị thiếu một màu, người ta gọi mình đi thế.|The rainbow is one colour short. They called me in.
tím nho khô|raisin purple|4A2438|Mình ngâm bồn hơi lâu. Cho mình màu của trái nho khô.|I stayed in the bath too long. Give me the colour of a raisin.
tím bạch tuộc nướng|grilled octopus purple|7E3F6B|Mình thề không ăn bạch tuộc nữa. Tô môi để nhớ lời thề.|I swore off grilled octopus. These lips will remind me.
tím sứa phát sáng|glowing jellyfish purple|9B5DE5|Mình là con sứa. Không não, không xương, chỉ cần môi đẹp.|I am a jellyfish. No brain, no bones, just nice lips.
vàng phô mai|cheese yellow|F3B93A|Chuột nhà mình kén ăn. Mình làm mồi nhử.|The mouse at home is a picky eater. I am the bait.
vàng ong mật|bumblebee yellow|E8B40E|Mình xin vào làm ở tổ ong, mai phỏng vấn.|I applied for a job at the beehive. The interview is tomorrow.
vàng bơ|butter yellow|F5E6A0|Mình muốn tan chảy trên lát bánh mì nóng.|I want to melt on a slice of hot toast.
cam cá hề|clownfish orange|F5561A|Con mình bị lạc ngoài biển. Mình cần nó nhận ra mẹ.|My kid is lost at sea and has to recognise me.
nâu đất sét|clay brown|9A6A4A|Mình là bức tượng đất sét, xin đừng cho mình vào lò nung.|I am a clay statue. Please do not put me in the kiln.
nâu trân châu|bubble tea brown|4A2C1E|Mình là viên trân châu cuối cùng dưới đáy ly.|I am the last pearl at the bottom of the cup.
nâu gấu ngủ đông|sleepy bear brown|6B4A34|Gấu đây. Ngủ đông xong rồi, giờ mình cần đi hẹn hò.|Bear here. Winter is over and I have a date.
đỏ cầu chì|warning light red|FF1E1E|Mình là cái đèn báo lỗi. Ai cũng sợ, chẳng ai hiểu.|I am a warning light. Everyone fears me, nobody understands me.
xám mèo Anh|British cat grey|7C828C|Mèo mình không coi mình là người nhà. Mình thử cách này xem.|My cat does not see me as family. Let me try this.
xám ánh trăng|moonlight grey|C3C6D2|Mặt trăng xin nghỉ một đêm, mình trực thay.|The moon took the night off. I am covering the shift.
hồng kẹo cao su|bubblegum pink|FF6FB5|Mình thổi bong bóng to quá, nó nổ dính đầy môi rồi.|I blew a huge bubble and it popped all over my lips.
hồng tôm luộc|boiled shrimp pink|F79A82|Đầu bếp nhìn mình lạ lắm. Mình phải trà trộn vào đĩa tôm.|The chef is eyeing me. I must blend in with the shrimp.
hồng bút dạ quang|highlighter pink|F8479B|Sếp hay quên mình có mặt trong phòng họp. Tô nổi mình lên.|My boss forgets I am in the room. Highlight me.
đỏ mũi tuần lộc|reindeer nose red|DC2434|Giáng sinh này mình kéo xe thay tuần lộc. Sương mù dày lắm.|I am pulling the sleigh this Christmas and the fog is thick.
đỏ sao Hỏa|Mars red|A8452C|Mình đặt chỗ lên sao Hỏa rồi. Giờ chỉ thiếu cái môi cho hợp đất.|My seat to Mars is booked. My lips should match the soil.
đỏ củ dền|beetroot red|7A1638|Mình uống nước ép củ dền thay cà phê. Môi mình đổi phe trước.|I swapped coffee for beetroot juice. My lips switched sides first.
đỏ mực đóng dấu|rubber stamp red|C8203C|Mình làm ở phòng công chứng. Hôn cái nào là có hiệu lực cái đó.|I work at the notary. Every kiss is legally binding.
cam lòng đỏ trứng|runny yolk orange|F59A1C|Mình là quả trứng lòng đào, chạm nhẹ thôi kẻo vỡ.|I am a soft-boiled egg. Handle me gently.
cam lông hổ|tiger orange|E07A22|Mình tuổi Dần. Hôm nay mình muốn gầm bằng môi.|I was born in the year of the tiger. Today my lips do the roaring.
cam robot rỉ sét|rusty robot orange|B5541E|Mình là robot đời cũ, mắc mưa một lần là thành ra vầy.|I am an old robot. I got caught in the rain once.
cam lửa trại|campfire orange|E9601F|Cả nhóm quên mang củi. Mình ngồi giữa cho mọi người đỡ lạnh.|We forgot the firewood, so I will sit in the middle and glow.
vàng khoai tây chiên|french fry yellow|F2CE73|Mình đang ăn kiêng. Tô màu này để đỡ nhớ.|I am on a diet. This colour helps me cope.
vàng sa mạc|desert sand|DCB878|Lạc đà của mình đi lạc. Mình phải hòa vào cát mà rình.|My camel ran off. I need to blend into the sand and wait.
vàng hươu cao cổ|giraffe yellow|D0A040|Nhìn từ trên cao xuống, ai cũng chỉ thấy môi mình thôi.|Seen from up there, all anyone notices is my lips.
vàng đèn giao thông|traffic light yellow|F5C518|Mình muốn ai gặp mình cũng phải chậm lại.|I want everyone to slow down when they see me.
nâu bìa các-tông|cardboard brown|B08A62|Mèo nhà mình chỉ mê thùng giấy. Mình quyết làm cái thùng.|My cat only loves boxes. So I will be the box.
nâu bánh mì cháy|burnt toast brown|4A2E1E|Sáng nào mình cũng nướng cháy bánh. Thôi coi như phong cách.|I burn my toast every morning. Let us call it a style.
nâu con lười|sloth brown|8C7258|Cho mình màu của con lười. Cứ từ từ, mình không vội.|The colour of a sloth, please. Take your time, I certainly will.
hồng heo con|piglet pink|F4B0B4|Heo đất của mình mới bị đập. Mình tô để tưởng nhớ.|I just broke my piggy bank. This is in its memory.
hồng bộ não|brain pink|DE9C9C|Mai mình thi rồi. Cho mình thêm một bộ não ở ngoài.|My exam is tomorrow. I need a spare brain on the outside.
hồng kỳ giông|axolotl pink|F7B7C6|Mình là kỳ giông, lúc nào cũng cười. Môi phải xứng với nụ cười.|I am an axolotl. I always smile, so the lips must deserve it.
hồng đèn karaoke|karaoke light pink|DE2A96|Mình hát dở lắm. Cho khán giả nhìn môi mà quên tai.|I sing badly. Give the crowd something to look at instead.
tím bắp nếp than|purple corn|3E2350|Bà bán bắp bảo mình có duyên với bắp. Mình tin.|The corn lady says corn and I are meant to be. I believe her.
tím hành tinh lạ|alien sunset purple|A04FB0|Hoàng hôn ở quê mình màu này. Mình nhớ nhà, cách đây ba thiên hà.|Sunsets back home look like this. Home is three galaxies away.
tím giấc mơ|daydream purple|C7B0EA|Mình đang ngủ mơ. Pha nhanh giúp mình trước khi báo thức reo.|I am dreaming right now. Please hurry before my alarm rings.
tím mực cổ thư|spell ink purple|6A3FA0|Mình chép bùa mà quẹt nhầm tay lên miệng, thấy cũng hợp.|I was copying a spell and smudged the ink on my mouth. It suits me.
đen lông quạ|raven black|23222E|Bầy quạ bầu mình làm trưởng nhóm. Mai mình phát biểu.|The ravens elected me leader. My speech is tomorrow.
đen mè xay|black sesame|3A3634|Mình vừa ăn chè mè đen, cười một cái là lộ hết.|I just had black sesame soup and my smile gives it away.
xám chuột máy tính|computer mouse grey|5F6368|Con mèo cứ rượt theo tay mình cả ngày. Giờ mình là chuột luôn.|My cat chases my hand all day. Fine, I am the mouse now.
xám cục bụi|dust bunny grey|B3ACA8|Mình sống dưới gầm giường, lâu lâu mới có dịp ra ngoài.|I live under the bed and rarely get to go out.
trắng gấu Bắc Cực|polar bear white|E9DFCB|Mình đang trốn trong tuyết, lộ mỗi cái môi.|I am hiding in the snow and only my lips stand out.
trắng bánh bao|steamed bun white|E6D5BF|Mình mới ra lò, còn nóng, đừng bóp má mình nha.|I am fresh from the steamer. Please do not squeeze my cheeks.
xanh người ngoài hành tinh|alien green|7CCB4E|Mình đến trong hòa bình. Cho mình son trước, nói chuyện sau.|I come in peace. Lipstick first, talks later.
xanh khủng long|dinosaur green|4F7A3A|Mình hụt mất vụ thiên thạch vì ngủ quên.|I slept through the whole asteroid thing.
xanh đáy biển|deep sea blue|174A6B|Mình lặn tìm chìa khóa nhà rơi xuống biển, còn lặn lâu lắm.|I dropped my house keys in the ocean. This will take a while.
tím thiên hà|galaxy purple|46327C|Mình mới đi sao Hỏa về, chưa quen trọng lực. Cho mình ít sao nhé.|Just back from Mars, still dizzy. Add some stars, please.|1
xanh tiên cá lấp lánh|glittering mermaid blue|3C8FB8|Vảy của mình rụng đúng chỗ môi. Cần vá gấp, nhớ lấp lánh.|I lost some scales right on my lips. Patch me up, with sparkle.|1
hồng kỳ lân|unicorn pink|EFA6D0|Con kỳ lân của mình đi đăng kiểm, hôm nay mình đi thay nó. Phải lấp lánh.|My unicorn is being serviced, so I am standing in. It must sparkle.|1
`).map(([vi,en,hex,say,sayE,g])=>({vi,en,hex:'#'+hex,say:[say,sayE],glit:!!g}));
