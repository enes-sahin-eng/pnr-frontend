import type { Post } from "./blog";

/**
 * El örgüsü çanta yapanların en çok sorduğu sorular. Konular 28.12.2026'da Google ve YouTube
 * Türkçe arama önerilerinden çıkarıldı (hangi ip, kaç numara tığ, astar, dik durma, burs, kulp,
 * yıkama). Ölçüler ip satıcılarının ve el işi rehberlerinin verdiği aralıklardır; kaynaklar
 * ayrıştığında metinde aralık verilir ve etikete yönlendirilir.
 */
const yarn = (id: string) => `canta=tote&yuzey=${id}&renk=b5653a&parca=pelikan`;

export const KNIT_DESIGNS: Record<string, string> = {
  "t-kagit-ip": yarn("kagit_ip"),
  "t-rafya": yarn("rafya"),
  "t-makrome": yarn("makrome"),
  "t-kadife": yarn("kadife"),
  "t-penye": yarn("penye"),
  "t-kuzu": yarn("kuzu"),
  "h-yazlik": "canta=sepet&yuzey=rafya&renk=c8a676&parca=ahsap-boncuk",
  "h-gunluk": "canta=tote&yuzey=makrome&renk=efe8da&parca=pelikan",
  "h-kislik": "canta=hobo&yuzey=kuzu&renk=efe8da&parca=orgu-kancali",
  "h-davet": "canta=clutch&yuzey=metalik&renk=c9962b&parca=kapak-dugum",
  "h-buyuk": "canta=tote&yuzey=penye&renk=6b6b3f&parca=deri-dikmeli",
  "h-kadife": "canta=burslu&yuzey=kadife&renk=1f2a44&parca=burs-inci-topuzlu",
  "n-omuz": "canta=omuz&yuzey=makrome&renk=e0b4aa&parca=ayarli-deri-aski",
  "n-tote": "canta=tote&yuzey=kagit_ip&renk=9c5a2e&parca=orgu-kancali",
  "b-oval": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=pelikan,taban-oval-taba",
  "b-yuvarlak": "canta=kova&yuzey=kagit_ip&renk=6b6b3f&parca=ahsap-boncuk,taban-yuvarlak-taba",
  "b-kare": "canta=kare&yuzey=kagit_ip&renk=e0b4aa&parca=orgu-deri,taban-kare-kahve",
  "u-delikli": "canta=burslu&yuzey=kagit_ip&renk=8e0606&parca=u-metal-canta-bursu-dikmeli-20-cm-1",
  "u-ahsap": "canta=burslu&yuzey=kagit_ip&renk=6b6b3f&parca=burs-ahsap-krem",
  "u-vidali": "canta=burslu&yuzey=makrome&renk=1f2a44&parca=u-metal-kare-vidali-canta-bursu-20-cm",
  "u-gizli": "canta=burslu&yuzey=kadife&renk=e0b4aa&parca=u-derili-gizli-burs",
  "u-akrilik": "canta=burslu&yuzey=metalik&renk=c8a676&parca=burs-akrilik-yesil",
  "u-lale": "canta=burslu&yuzey=rafya&renk=efe8da&parca=burs-lale",
  "p-dikmeli": "canta=sepet&yuzey=kagit_ip&renk=c9962b&parca=deri-dikmeli",
  "p-kancali": "canta=hobo&yuzey=kagit_ip&renk=6b6b3f&parca=orgu-kancali",
  "p-ahsap": "canta=tote&yuzey=rafya&renk=efe8da&parca=ahsap-halka",
  "p-vidali": "canta=kova&yuzey=kagit_ip&renk=e0b4aa&parca=akrilik-vidali",
  "p-bambu": "canta=tote&yuzey=kagit_ip&renk=9c5a2e&parca=bambu",
  "p-d": "canta=kova&yuzey=rafya&renk=c8a676&parca=ahsap-d",
  "y-kagit": "canta=kova&yuzey=kagit_ip&renk=c9962b&parca=ahsap-boncuk",
  "y-pamuk": "canta=tote&yuzey=makrome&renk=e0b4aa&parca=orgu-kancali",
  "y-kadife": "canta=hobo&yuzey=kadife&renk=8e0606&parca=zincir",
};

const day = { published: "2026-12-28", updated: "2026-12-28", group: "yapim" as const };

export const KNIT_POSTS: Post[] = [
  {
    ...day,
    slug: "orgu-canta-hangi-iple-orulur",
    cover: "ipler",
    tr: {
      title: "Örgü Çanta Hangi İple Örülür? Modele Göre 6 İp",
      description:
        "Yazlık, günlük, kışlık ve gece çantası için hangi ip? Kâğıt ip, rafya, makrome, penye, kadife ve metalik ipi esneme, duruş ve kolaylık açısından karşılaştır.",
      lead: "Yazlık çanta için kâğıt ip ya da rafya, her gün taşınacak çanta için pamuklu makrome, büyük ve hızlı bitecek çanta için penye, gece için kadife ya da metalik ip seç. İlk çantanı örüyorsan düz, açık renk ve orta kalınlıkta bir makrome ip en kolayıdır.",
      coverAlt: "Üç örgü çanta: rafya plaj sepeti, ekru makrome tote ve lacivert kadife burslu çanta",
      blocks: [
        { h: "Hangi çantaya hangi ip?" },
        {
          table: {
            head: ["Çanta", "İp", "Neden"],
            rows: [
              ["Yazlık, plaj", "Rafya, kâğıt ip", "Hafif, hasır görünümlü, az esner"],
              ["Günlük, işe okula", "Pamuklu makrome", "Sağlam, tok durur, kolay örülür"],
              ["Büyük tote", "Penye", "Kalın olduğu için çabuk biter"],
              ["Kışlık", "Kuzu, kadife", "Yumuşak ve sıcak görünür"],
              ["Gece, davet", "Kadife, metalik", "Işığı yakalar, küçük çantada şık durur"],
              ["File çanta", "İnce pamuk ip", "Boşluklu örgü esner, ipin kendisi esnemesin"],
            ],
          },
        },
        { h: "Yazlık çanta: kâğıt ip ve rafya" },
        { p: "İkisi de hasır havası verir ve çantayı hafif tutar. Kâğıt ip başta sert gelir, örmeye başlamadan önce çileyi kısa süre buhara tutmak yumuşatır. Kâğıt ip suyu sevmez, bu yüzden plajda ıslak havluyla aynı çantaya koyma. [Örgü çanta nasıl temizlenir](/blog/orgu-canta-yikanir-mi), ayrı bir yazıda anlattık." },
        {
          figures: [
            { id: "h-yazlik", name: "Rafya sepet", note: "Kraft renk, ahşap boncuk kulp" },
            { id: "h-gunluk", name: "Makrome tote", note: "Ekru gövde, pelikan deri kulp" },
            { id: "h-buyuk", name: "Penye tote", note: "Haki gövde, dikmeli deri kulp" },
          ],
        },
        { h: "Günlük çanta: makrome ve penye" },
        { p: "Pamuklu makrome az esner, ilmekleri belli olur ve deri kulpu iyi taşır. Penye kalın olduğu için çanta daha az sırada biter ama kumaş şerididir, ağırlık binince uzar. Penye çantaya sert bir taban ve astar ekle. Yolları [örgü çanta nasıl dik durur](/blog/orgu-canta-nasil-dik-durur) yazısında bulursun." },
        { h: "Kışlık ve gece çantası: kuzu, kadife, metalik" },
        { p: "Tüylü iplerde ilmek görünmez, bu yüzden saymak zordur. Bu ipleri ikinci ya da üçüncü çantana bırak, başlarken de ilmek işaretleyici kullan. Metalik ip parlak olduğu için sade örgüyle ve küçük gövdede daha iyi durur." },
        {
          figures: [
            { id: "h-kislik", name: "Kuzu ip yarım ay", note: "Ekru gövde, örgü deri kulp" },
            { id: "h-kadife", name: "Kadife burslu çanta", note: "Lacivert gövde, inci topuzlu burs" },
            { id: "h-davet", name: "Metalik clutch", note: "Altın tonu gövde, siyah kapak" },
          ],
        },
        { h: "İp alırken üç kontrol" },
        {
          ul: [
            "**Lot numarası:** Etiketteki lot aynı olsun. Farklı lotlarda renk tonu değişebilir, ipin tamamını tek seferde al.",
            "**Esneme:** İpi iki elinle çek. Lastik gibi uzuyorsa çanta da uzar.",
            "**Tığ önerisi:** Etikette yazan numaraya bak. Çantada genelde bunun biraz altına inilir, ayrıntısı [kaç numara tığ](/blog/orgu-canta-kac-numara-tig) yazısında.",
          ],
        },
        { h: "Örmeden önce ekranda dene" },
        { p: "Aynı model, ip değişince bambaşka görünür. [Atölyede](/customizer) gövdeyi seç, ipleri ve renkleri sırayla dene, kulpu da üstünde gör. Beğendiğin hali ipi almadan önce belli olur." },
      ],
    },
    en: {
      title: "Best Yarn for a Crochet Bag: 6 Yarns by Bag Type",
      description:
        "Which yarn suits a summer, everyday, winter or evening crochet bag? Compare paper cord, raffia, macramé, T-shirt yarn, velvet and metallic yarn before you buy.",
      lead: "Pick paper cord or raffia for a summer bag, cotton macramé cord for a daily bag, T-shirt yarn for a big bag that works up fast, and velvet or metallic yarn for evenings. For a first bag, a smooth, light-coloured cotton cord of medium thickness is the easiest.",
      coverAlt: "Three crochet bags: a raffia beach basket, an ecru macramé tote and a navy velvet frame bag",
      blocks: [
        { h: "Which yarn for which bag?" },
        {
          table: {
            head: ["Bag", "Yarn", "Why"],
            rows: [
              ["Summer, beach", "Raffia, paper cord", "Light, straw look, stretches little"],
              ["Daily, work, school", "Cotton macramé cord", "Strong, firm, easy to work"],
              ["Large tote", "T-shirt yarn", "Thick, so it finishes fast"],
              ["Winter", "Bouclé, velvet", "Looks soft and warm"],
              ["Evening", "Velvet, metallic", "Catches the light, suits small bags"],
              ["Net bag", "Thin cotton", "Open stitches stretch, so the yarn should not"],
            ],
          },
        },
        { h: "Summer bags: paper cord and raffia" },
        { p: "Both give a straw look and keep the bag light. Paper cord feels stiff at first; a short time in steam softens the hank before you start. It does not like water, so keep wet towels out of it. See [how to clean a crochet bag](/blog/orgu-canta-yikanir-mi)." },
        {
          figures: [
            { id: "h-yazlik", name: "Raffia basket", note: "Kraft colour, wooden bead handle" },
            { id: "h-gunluk", name: "Macramé tote", note: "Ecru body, leather handles" },
            { id: "h-buyuk", name: "T-shirt yarn tote", note: "Khaki body, stitched leather handles" },
          ],
        },
        { h: "Daily bags: macramé cord and T-shirt yarn" },
        { p: "Cotton macramé cord stretches little, shows clean stitches and holds leather handles well. T-shirt yarn is thick, so the bag needs fewer rows, but it is a strip of jersey and grows under weight. Give it a firm base and a lining, as explained in [how to keep a crochet bag upright](/blog/orgu-canta-nasil-dik-durur)." },
        { h: "Winter and evening: bouclé, velvet, metallic" },
        { p: "Fluffy yarns hide the stitches, so counting is hard. Leave them for your second or third bag and use stitch markers. Metallic yarn shines by itself and looks best in plain stitches on a small body." },
        {
          figures: [
            { id: "h-kislik", name: "Bouclé half moon", note: "Ecru body, braided leather handle" },
            { id: "h-kadife", name: "Velvet frame bag", note: "Navy body, pearl clasp frame" },
            { id: "h-davet", name: "Metallic clutch", note: "Gold body, black flap" },
          ],
        },
        { h: "Three checks before you buy" },
        {
          ul: [
            "**Dye lot:** Match the lot number on the labels. Shades can differ between lots, so buy it all at once.",
            "**Stretch:** Pull the yarn with both hands. If it stretches like elastic, so will the bag.",
            "**Hook size:** Read the label. Bags usually go a little smaller; see [which hook size to use](/blog/orgu-canta-kac-numara-tig).",
          ],
        },
        { h: "Try it on screen first" },
        { p: "The same shape looks very different in another yarn. Choose a body in [the workshop](/customizer), go through yarns and colours, and see the handle on it before you buy anything." },
      ],
    },
  },
  {
    ...day,
    slug: "orgu-canta-kac-numara-tig",
    cover: "tig",
    tr: {
      title: "Örgü Çanta Kaç Numara Tığ ile Örülür? İp İp Tablo",
      description:
        "Kâğıt ip, rafya, makrome, kadife ve penye ip kaç numara tığ ile örülür? İp ip tablo, etikete göre küçük tığ kuralı ve doğru numarayı bulmak için küçük deneme.",
      lead: "Kâğıt ip tek katta 3-4, rafya 4-5, ince makrome 3-4, penye 7-10 numara tığla örülür. Çanta örerken etikette yazan numaranın yarım ya da bir numara altına in: örgü sıklaşır, çanta tok durur ve içindekiler ilmek arasından görünmez.",
      coverAlt: "Aynı kiremit renkte üç örgü dokusu yakından: kâğıt ip, makrome ve kalın penye",
      blocks: [
        { h: "İpe göre tığ numarası" },
        {
          table: {
            head: ["İp", "Tığ", "Not"],
            rows: [
              ["Kâğıt ip, tek kat", "3-4", "Elin sıkıysa 4 ile başla"],
              ["Kâğıt ip, çift kat", "5-7", "Büyük plaj çantası için"],
              ["Rafya", "4-5", "Kalın kordon rafyada 6'ya çıkar"],
              ["Makrome, ince (2-3 mm)", "3-4", "Polyester olanda 3-3,5"],
              ["Makrome, kalın (4-5 mm)", "4-6", "El yorulursa yarım numara büyüt"],
              ["Kadife, ince", "4-5", "İlmek görünmez, işaretleyici kullan"],
              ["Kadife, kalın", "7-8", "Etiketi mutlaka kontrol et"],
              ["Penye", "7-10", "Tok bir çanta için 6-8 dene"],
            ],
          },
        },
        { p: "Türkiye'de tığ numarası milimetredir: 3,5 numara tığ, 3,5 mm tığ demek. Aynı adla satılan iplerin kalınlığı markadan markaya değişir, bu yüzden tablo bir başlangıç noktasıdır; son sözü etiket ve küçük deneme söyler." },
        {
          figures: [
            { id: "t-kagit-ip", name: "Kâğıt ip", note: "Sık ve düzgün ilmek" },
            { id: "t-makrome", name: "Makrome", note: "Belirgin, tok ilmek" },
            { id: "t-penye", name: "Penye", note: "İri ilmek, kalın tığ" },
            { id: "t-rafya", name: "Rafya", note: "Sık, hafif parlak ilmek" },
            { id: "t-kadife", name: "Kadife", note: "Yumuşak, kenarı belirsiz ilmek" },
            { id: "t-kuzu", name: "Kuzu", note: "Kıvırcık, ilmek zor seçilir" },
          ],
        },
        { h: "Neden etikettekinden küçük tığ?" },
        { p: "Etiketteki numara çoğunlukla kazak, atkı gibi yumuşak işler içindir. Çanta ise yük taşır. Küçük tığ ilmeği sıkar, sıkı ilmek daha az uzar. Yine de tığ ilmeğe zorla giriyorsa çok küçüktür: elin ağrır, kâğıt ip de kopabilir." },
        { h: "Beş dakikalık deneme" },
        {
          ol: [
            "15 zincir çek, 10 sıra sık iğne ör.",
            "Parçayı ışığa tut. İlmek aralarından ışık bol geçiyorsa tığı yarım numara küçült.",
            "Parçayı büküp bırak. Hemen açılıp düzeliyorsa tok, sarkıp kalıyorsa gevşek örmüşsün.",
            "Tığ ilmeğe zor giriyorsa yarım numara büyüt.",
            "10 cm içindeki ilmeği say ve not al. Çantanın kaç ilmekle başlayacağını buradan bulursun.",
          ],
        },
        { h: "Çantaya kaç ilmekle başlanır?" },
        { p: "İstediğin eni, 10 cm'deki ilmek sayısıyla çarp ve 10'a böl. Örnek: 10 cm'de 14 ilmek çıktı, 30 cm en istiyorsun. 30 × 14 ÷ 10 = 42 ilmek. Hazır ölçü ezberlemek yerine bunu yaparsan ip değişse de ölçü tutar." },
        { h: "Kıvrılıyor, dalgalanıyor: tığ mı, ilmek mi?" },
        {
          ul: [
            "**Taban çanak gibi kıvrılıyorsa** ilmek az artırıyorsun ya da çok sıkı örüyorsun.",
            "**Taban dalgalanıyorsa** gereğinden fazla artırıyorsun.",
            "**Kenar yukarı doğru genişliyorsa** her turda ilmek ekleniyor. Tur başına işaretleyici tak ve say.",
          ],
        },
        { p: "İp konusunda kararsızsan önce [örgü çanta hangi iple örülür](/blog/orgu-canta-hangi-iple-orulur) yazısına bak, sonra dokuyu [atölyede](/customizer) çantanın üstünde gör." },
      ],
    },
    en: {
      title: "What Hook Size for a Crochet Bag? Yarn by Yarn Chart",
      description:
        "Hook sizes for crochet bags in paper cord, raffia, macramé, velvet and T-shirt yarn, why bags need a smaller hook, and a quick swatch test to find your size.",
      lead: "Use a 3-4 mm hook for single paper cord, 4-5 mm for raffia, 3-4 mm for thin macramé cord and 7-10 mm for T-shirt yarn. For bags, go half a millimetre to one millimetre below the label: the fabric gets denser, the bag stands firmer and nothing shows through.",
      coverAlt: "Three crochet textures in the same terracotta colour up close: paper cord, macramé and thick T-shirt yarn",
      blocks: [
        { h: "Hook size by yarn" },
        {
          table: {
            head: ["Yarn", "Hook (mm)", "Note"],
            rows: [
              ["Paper cord, single", "3-4", "Start with 4 if you crochet tightly"],
              ["Paper cord, double", "5-7", "For large beach bags"],
              ["Raffia", "4-5", "Up to 6 for thick raffia cord"],
              ["Macramé, thin (2-3 mm)", "3-4", "3-3.5 for polyester"],
              ["Macramé, thick (4-5 mm)", "4-6", "Go up half a size if your hand tires"],
              ["Velvet, thin", "4-5", "Stitches are hard to see, use markers"],
              ["Velvet, thick", "7-8", "Always check the label"],
              ["T-shirt yarn", "7-10", "Try 6-8 for a firm bag"],
            ],
          },
        },
        { p: "Yarns sold under the same name vary in thickness from brand to brand. Treat the chart as a starting point and let the label and a small swatch decide." },
        {
          figures: [
            { id: "t-kagit-ip", name: "Paper cord", note: "Tight, even stitches" },
            { id: "t-makrome", name: "Macramé", note: "Clear, firm stitches" },
            { id: "t-penye", name: "T-shirt yarn", note: "Large stitches, thick hook" },
            { id: "t-rafya", name: "Raffia", note: "Tight stitches with a slight shine" },
            { id: "t-kadife", name: "Velvet", note: "Soft stitches with blurred edges" },
            { id: "t-kuzu", name: "Bouclé", note: "Curly, stitches are hard to see" },
          ],
        },
        { h: "Why smaller than the label?" },
        { p: "Label sizes are mostly meant for soft things such as jumpers and scarves. A bag carries weight. A smaller hook makes tighter stitches, and tight stitches stretch less. If you have to force the hook in, it is too small: your hand will hurt and paper cord can snap." },
        { h: "A five-minute test" },
        {
          ol: [
            "Chain 15 and work 10 rows of single crochet.",
            "Hold it up to the light. If a lot of light comes through, go down half a size.",
            "Bend it and let go. Firm fabric springs back, loose fabric stays limp.",
            "If the hook barely fits the stitches, go up half a size.",
            "Count the stitches in 10 cm and write the number down. You will use it to work out your starting chain.",
          ],
        },
        { h: "How many stitches to start with?" },
        { p: "Multiply the width you want by the stitches in 10 cm, then divide by 10. Example: 14 stitches in 10 cm and a 30 cm wide bag gives 30 × 14 ÷ 10 = 42 stitches. This works with any yarn." },
        { h: "Curling or rippling: hook or stitch count?" },
        {
          ul: [
            "**The base cups upwards:** too few increases, or you are crocheting too tightly.",
            "**The base ripples:** too many increases.",
            "**The sides flare out:** a stitch is added every round. Mark the first stitch and count.",
          ],
        },
        { p: "Not sure about the yarn yet? Read [which yarn to use for a crochet bag](/blog/orgu-canta-hangi-iple-orulur), then see the texture on a bag in [the workshop](/customizer)." },
      ],
    },
  },
  {
    ...day,
    slug: "orgu-canta-nasil-dik-durur",
    cover: "tabanlar",
    tr: {
      title: "Örgü Çanta Nasıl Dik Durur? Sarkmaya 6 Çözüm",
      description:
        "Örgü çantanın dik ve sert durması için sık örgü, hazır deri taban, plastik kanvas, keçe, astar ve kola: hangisi ne işe yarar, tabana ne konur, hangi sırayla?",
      lead: "Örgü çanta en çok tabandan sarkar. Dik durması için üç şeyi birlikte yap: küçük tığla sık ör, tabana sert bir parça koy, içine astar dik. Çanta bittiyse de geç değil, tabana ölçüsünde kesilmiş plastik kanvas koyup üstünü astarla kapatabilirsin.",
      coverAlt: "Üç örgü çantanın alttan görünümü: oval, yuvarlak ve kare deri taban",
      blocks: [
        { h: "Altı yöntem, hangisi ne işe yarar?" },
        {
          table: {
            head: ["Yöntem", "Etkisi", "Ne zaman yapılır"],
            rows: [
              ["Sık örgü, küçük tığ", "Bütün çanta tok durur", "Baştan"],
              ["Hazır deri taban", "Taban düz kalır, alt kısım yıpranmaz", "Baştan"],
              ["Plastik kanvas", "Taban sarkmaz", "Çanta bitince de olur"],
              ["Keçe ya da tela", "Yanlar hafif sertleşir", "Astarla birlikte"],
              ["Kumaş astar", "Esnemeyi keser", "Çanta bitince"],
              ["Kola", "Geçici sertlik verir", "Süs çantasında"],
            ],
          },
        },
        { h: "Tabana ne konur?" },
        { p: "En kolay sert taban plastik kanvastır: hafiftir, makasla kesilir, suyla bozulmaz. Mukavva da iş görür ama ıslanınca dağılır. Parçayı tabandan her yanda yarım santim küçük kes, köşelerini yuvarla ki ipi aşındırmasın. Sonra örgü ile astarın arasına yerleştir." },
        {
          drawing: "taban",
          alt: "Çantanın yandan kesiti: dışta örgü, tabanda sert parça, içte astar",
          legend: ["Örgü gövde", "Sert taban: plastik kanvas ya da kalın keçe", "Astar: sert parçayı yerinde tutar"],
        },
        { h: "Hazır deri tabana nasıl başlanır?" },
        { p: "Hazır tabanın kenarında sıra sıra delik vardır. İlk sırayı doğrudan bu deliklere örersin, taban örmekle uğraşmazsın." },
        {
          ol: [
            "Tabanın düzgün yüzünü dışa çevir. Ayaklı tabanda perçinler alta gelir.",
            "Tığı delikten geçir, ipi çek, her deliğe sık iğne yap.",
            "Kalın ipte her deliğe bir, ince ipte iki sık iğne dene. İlk tur düz duruyorsa sayı doğrudur.",
            "Köşelerde ilmek sıkışırsa aynı deliğe bir ilmek daha ekle.",
            "İkinci turdan sonra artırma yapma, gövde dik yükselsin.",
          ],
        },
        {
          figures: [
            { id: "b-oval", name: "Oval deri taban", note: "Tote ve sepet için" },
            { id: "b-yuvarlak", name: "Yuvarlak deri taban", note: "Kova çanta için" },
            { id: "b-kare", name: "Kare deri taban", note: "Kare mini için" },
          ],
        },
        { h: "Çanta bitti ama yanları çöküyor" },
        { p: "Astarın arkasına yapışkanlı tela ütüle ya da örgü ile astar arasına ince keçe koy. Kalın tela kullanma, çanta kutu gibi olur ve ağzı zor açılır. Astarın nasıl dikileceğini [örgü çanta astarı](/blog/orgu-canta-astari-nasil-dikilir) yazısında adım adım bulursun." },
        { h: "Kola ya da tutkal işe yarar mı?" },
        { p: "Nişasta kolası ve sulandırılmış beyaz tutkal örgüyü sertleştirir ama ikisi de suyla çözülür. Yağmurda kalan ya da silinen çantada sertlik gider, iz kalabilir. Süs sepetinde kullan, her gün taşıdığın çantada taban ve astara güven." },
        { h: "Sapı da unutma" },
        { p: "Çanta bazen gövdeden değil saptan uzar. Örme sap ağırlıkla incelip sarkar, hazır deri kulp ise boyunu korur. Seçenekler için [örgü çantaya kulp nasıl takılır](/blog/orgu-cantaya-kulp-nasil-takilir) yazısına bak. Tabanı ve kulpu çantanın üstünde görmek için de [atölyeyi aç](/customizer)." },
      ],
    },
    en: {
      title: "How to Make a Crochet Bag Stand Up: 6 Fixes for Sagging",
      description:
        "Keep a crochet bag firm and upright with tight stitches, a leather base, plastic canvas, felt, lining or starch. What each one does and what to put in the base.",
      lead: "Crochet bags sag at the base first. Do three things together: work tight stitches with a smaller hook, put something firm in the base, and sew in a lining. If the bag is already finished, cut a piece of plastic canvas to size, lay it in the base and cover it with a lining.",
      coverAlt: "Three crochet bags seen from below: oval, round and square leather bases",
      blocks: [
        { h: "Six methods and what they do" },
        {
          table: {
            head: ["Method", "Effect", "When"],
            rows: [
              ["Tight stitches, small hook", "The whole bag is firmer", "From the start"],
              ["Ready-made leather base", "Flat base that wears less", "From the start"],
              ["Plastic canvas", "Stops the base sagging", "Even after finishing"],
              ["Felt or interfacing", "Firms the sides a little", "With the lining"],
              ["Fabric lining", "Limits stretching", "After finishing"],
              ["Starch", "Temporary stiffness", "Decorative bags only"],
            ],
          },
        },
        { h: "What goes in the base?" },
        { p: "Plastic canvas is the easiest: light, cut with scissors and not harmed by water. Cardboard works too but falls apart when wet. Cut the piece half a centimetre smaller all round and round the corners so it does not rub the yarn. Place it between the crochet and the lining." },
        {
          drawing: "taban",
          alt: "Side section of a bag: crochet outside, firm piece in the base, lining inside",
          legend: ["Crochet body", "Firm base: plastic canvas or thick felt", "Lining: keeps the firm piece in place"],
        },
        { h: "How to start on a leather base" },
        { p: "A ready-made base has a row of holes around the edge. You work the first round straight into them and skip crocheting a base." },
        {
          ol: [
            "Turn the smooth side out. If the base has feet, the rivets go underneath.",
            "Push the hook through a hole, pull the yarn up and work a single crochet in each hole.",
            "Try one stitch per hole with thick yarn, two with thin yarn. If the first round lies flat, the count is right.",
            "If stitches bunch up at the corners, add one more in the same hole.",
            "Stop increasing after the second round so the sides rise straight.",
          ],
        },
        {
          figures: [
            { id: "b-oval", name: "Oval leather base", note: "For totes and baskets" },
            { id: "b-yuvarlak", name: "Round leather base", note: "For bucket bags" },
            { id: "b-kare", name: "Square leather base", note: "For mini square bags" },
          ],
        },
        { h: "The bag is finished but the sides collapse" },
        { p: "Iron fusible interfacing to the back of the lining, or put thin felt between crochet and lining. Avoid thick interfacing, it turns the bag into a box that is hard to open. Steps are in [how to line a crochet bag](/blog/orgu-canta-astari-nasil-dikilir)." },
        { h: "Do starch or glue work?" },
        { p: "Starch and thinned white glue do stiffen crochet, but both dissolve in water. A bag caught in the rain loses its shape and may be left with marks. Use them on decorative baskets and trust a base and lining for a bag you carry." },
        { h: "Check the handle too" },
        { p: "Sometimes the handle stretches, not the body. Crocheted handles get thin and long under weight, while ready-made leather ones keep their length. See [how to attach handles to a crochet bag](/blog/orgu-cantaya-kulp-nasil-takilir), or [open the workshop](/customizer) to see bases and handles on a bag." },
      ],
    },
  },
  {
    ...day,
    slug: "orgu-canta-astari-nasil-dikilir",
    cover: "astar",
    tr: {
      title: "Örgü Çanta Astarı Nasıl Dikilir? Fermuarlı Anlatım",
      description:
        "Örgü çantaya astar ve fermuar nasıl dikilir? Kalıp çıkarma, dikiş payı, fermuar boyu ve gizli dikiş adım adım. Dikiş bilmeyenler için iki hazır çözüm de var.",
      lead: "Çantayı kumaşın üstüne koyup çiz, her yana 1 cm dikiş payı ekle, astarı torba gibi dik, fermuarı önce astara tak, sonra astarı çantanın içine elde gizli dikişle tuttur. Makine şart değil, küçük bir çantanın astarı elde de dikilir.",
      coverAlt: "Pudra makrome omuz çantası, ekru makrome tote ve taba kâğıt ip tote yan yana",
      blocks: [
        { h: "Astar şart mı?" },
        { p: "Her çantada değil. Sık iğneyle, sıkı örülmüş küçük bir çanta astarsız da kullanılır. Şu durumlarda astar dik:" },
        {
          ul: [
            "İlmek aralarından kalem, anahtar gibi şeyler çıkıyorsa",
            "Çanta büyükse ya da penye gibi esneyen bir iple örüldüyse",
            "Fermuar ya da iç cep istiyorsan",
            "Kilit ve mıknatısın iç taraftaki ayaklarını saklamak istiyorsan",
          ],
        },
        { h: "Hazırlık: önce ne biter?" },
        { p: "Kulp, kilit, mıknatıs ve sert taban astardan önce takılır. Böylece dikişler ve metal ayaklar astarın altında kalır. Astar için pamuklu, ince ve sık dokunmuş bir kumaş seç. Esneyen kumaş çantanın uzamasını engellemez." },
        { h: "Astar nasıl dikilir?" },
        {
          drawing: "astar",
          alt: "Solda kumaşa çizilen çanta ve dikiş payı, sağda çantanın içine giren astar",
          legend: ["Çantanın kenar çizgisi", "Dikiş payı: 1 cm, ağızda 2 cm", "Ağız payı dışa katlanır, katlı kenar çantaya dikilir"],
        },
        {
          ol: [
            "Çantayı düzelt, kumaşın üstüne yatır ve kenarından çiz.",
            "Yanlara ve alta 1 cm, ağıza 2 cm pay ekleyip iki kat kes. Çantanın tabanı genişse yanlara taban genişliğinin yarısını da ekle.",
            "İki parçayı düz yüzleri birbirine bakacak şekilde koy, yanları ve altı dik.",
            "Tabanlı çantada alt köşeleri üçgen gibi açıp taban genişliğinde bir dikiş at, fazlasını kes.",
            "Ağız payını dışa, yani kumaşın ters yüzüne katla ve ütüle.",
            "Astarı ters çevirmeden çantanın içine sok. Dikiş payları örgüye bakar, içeride düzgün yüz görünür.",
            "Yan dikişleri çantanın yanlarıyla eşleştir, dört yerden iğnele.",
            "Katlı kenarı çantanın ağzından yarım santim aşağıya gizli dikişle tuttur: bir küçük batış kumaştan, bir ilmek örgüden.",
          ],
        },
        { h: "Fermuar nasıl eklenir?" },
        {
          ol: [
            "Çantanın ağzını düz ölç. Fermuarı bundan 1-2 cm kısa seç.",
            "Fermuarı astarın katlı ağzına iğnele, dişler kenarı aşmasın.",
            "Fermuarı açıkken dik, iki yanı ayrı ayrı bitir. Elde dikiyorsan iğne ardı yap.",
            "Kapat ve bak. Dalga varsa bu aşamada sökmek kolaydır.",
            "Astarı fermuarıyla birlikte çantaya yerleştir, ağız çevresini gizli dikişle tuttur.",
          ],
        },
        { h: "Sık yapılan üç hata" },
        {
          ul: [
            "**İpi çok çekmek:** Ağız büzülür. Her 5-6 dikişte bir çantayı düz yatırıp bak.",
            "**Astarı büyük kesmek:** İçeride torbalanır, eşya katlara takılır.",
            "**Astarı küçük kesmek:** Yükü astar taşır, dikişten atar. Çantanın iç ölçüsüyle aynı olsun.",
          ],
        },
        {
          figures: [
            { id: "n-omuz", name: "Makrome omuz çantası", note: "Ağzı düz, fermuara uygun" },
            { id: "n-tote", name: "Kâğıt ip tote", note: "Geniş ağız, iç cepli astar ister" },
          ],
        },
        { h: "Dikiş bilmiyorsan" },
        { p: "İki kolay yol var. Biri kenarı delikli hazır deri fermuar: deliklerinden geçen iple çantanın ağzına tutturulur. Öteki, içine konan büzgülü hazır astar kese. Ağzı kapatmanın başka yollarını da [çanta ağzı nasıl kapatılır](/blog/canta-agzi-nasil-kapatilir) yazısında karşılaştırdık." },
      ],
    },
    en: {
      title: "How to Line a Crochet Bag and Add a Zip, Step by Step",
      description:
        "Line a crochet bag and add a zip: draw the pattern, add seam allowance, choose the zip length and hand-sew it in. Includes two ready-made options without sewing.",
      lead: "Lay the bag on fabric and trace it, add 1 cm for seams, sew the lining like a pouch, put the zip into the lining first, then hand-sew the lining into the bag with small hidden stitches. You do not need a machine; the lining of a small bag can be sewn by hand.",
      coverAlt: "A blush macramé shoulder bag, an ecru macramé tote and a tan paper cord tote side by side",
      blocks: [
        { h: "Do you need a lining?" },
        { p: "Not always. A small bag in tight single crochet works without one. Add a lining if:" },
        {
          ul: [
            "pens or keys slip through the stitches",
            "the bag is large, or made of stretchy yarn such as T-shirt yarn",
            "you want a zip or an inside pocket",
            "you want to hide the inner parts of a lock or magnet",
          ],
        },
        { h: "What to finish first" },
        { p: "Attach handles, lock, magnet and firm base before the lining, so stitches and metal prongs end up underneath it. Choose a thin, tightly woven cotton. Stretchy fabric will not stop the bag from growing." },
        { h: "How to sew the lining" },
        {
          drawing: "astar",
          alt: "Left: bag outline and seam allowance on fabric. Right: the lining going into the bag",
          legend: ["Outline of the bag", "Seam allowance: 1 cm, 2 cm at the top", "The top is folded outwards and the fold is sewn to the bag"],
        },
        {
          ol: [
            "Flatten the bag on the fabric and trace around it.",
            "Add 1 cm at the sides and bottom and 2 cm at the top, then cut two pieces. For a wide base add half the base width to each side.",
            "Put right sides together and sew the sides and bottom.",
            "For a wide base, open the bottom corners into triangles, sew across at the base width and trim.",
            "Fold the top allowance outwards, to the wrong side, and press.",
            "Put the lining into the bag without turning it. Seams face the crochet, the right side shows inside.",
            "Match the side seams to the sides of the bag and pin in four places.",
            "Sew the fold half a centimetre below the edge of the bag with hidden stitches: a tiny bite of fabric, then one crochet stitch.",
          ],
        },
        { h: "How to add a zip" },
        {
          ol: [
            "Measure the opening flat and choose a zip 1-2 cm shorter.",
            "Pin the zip to the folded top of the lining, with the teeth inside the edge.",
            "Sew with the zip open, one side at a time. By hand, use a backstitch.",
            "Close it and check. Ripples are easy to undo at this stage.",
            "Place the lining with its zip into the bag and sew around the opening with hidden stitches.",
          ],
        },
        { h: "Three common mistakes" },
        {
          ul: [
            "**Pulling the thread too tight:** the opening puckers. Lay the bag flat and check every 5-6 stitches.",
            "**Cutting the lining too big:** it bunches up and things get caught in the folds.",
            "**Cutting it too small:** the lining carries the weight and the seam gives way. Match the inside size of the bag.",
          ],
        },
        {
          figures: [
            { id: "n-omuz", name: "Macramé shoulder bag", note: "Straight opening, good for a zip" },
            { id: "n-tote", name: "Paper cord tote", note: "Wide opening, wants a lining with a pocket" },
          ],
        },
        { h: "If you do not sew" },
        { p: "There are two easy ways. One is a ready-made leather zip with holes along the edge, laced to the opening with yarn. The other is a drawstring pouch that simply sits inside the bag. For other closures see [how to close a bag](/blog/canta-agzi-nasil-kapatilir)." },
      ],
    },
  },
  {
    ...day,
    slug: "cantaya-burs-nasil-takilir",
    cover: "burslar",
    tr: {
      title: "Çantaya Burs Nasıl Takılır? Delikli, Vidalı, Gizli",
      description:
        "Örgü çantaya burs nasıl takılır? Delikli metal bursu dikme, vidalı bursu sıkma, gizli bursu geçirme, burs ölçüsü ve kaç ilmekle başlanacağı adım adım burada.",
      lead: "Önce bursun türüne bak. Kenarında delik varsa dikilir, vidası varsa ağız oluğa sokulup sıkılır, gizli burs ise ağızdaki kanaldan geçer. Üçünde de kural aynı: önce ortaları eşleştir, sonra iki yana doğru ilerle, yoksa çanta bir tarafa çeker.",
      coverAlt: "Üç burslu örgü çanta: altın delikli burs, krem topuzlu ahşap burs ve derili gizli burs",
      blocks: [
        { h: "Elindeki burs hangisi?" },
        {
          table: {
            head: ["Burs", "Nasıl tanınır", "Nasıl takılır"],
            rows: [
              ["Delikli (dikmeli)", "Kenarı boyunca küçük delikler", "İğne iplikle dikilir"],
              ["Vidalı", "İç yüzünde küçük vidalar, altında oluk", "Ağız oluğa girer, vida sıkılır"],
              ["Gizli (yaylı)", "Yassı iki şerit, uçlarında pim", "Ağızdaki kanaldan geçirilir"],
              ["Ahşap", "Kalın ahşap çerçeve", "Deliği varsa dikilir, vidası varsa sıkılır"],
            ],
          },
        },
        { p: "Üstünde iki topuz olup şıklayarak kapanan metal bursa öpücük burs da denir. Çoğu deliklidir, dikerek takılır." },
        {
          figures: [
            { id: "u-delikli", name: "Delikli metal burs", note: "Bordo kâğıt ip, altın renk" },
            { id: "u-vidali", name: "Vidalı kare burs", note: "Lacivert makrome, bronz renk" },
            { id: "u-gizli", name: "Derili gizli burs", note: "Pudra kadife, taba deri" },
          ],
        },
        { h: "Burs kaç cm olmalı, kaç ilmekle başlanır?" },
        { p: "Bursu aç ve düz yatır: çantanın ağzı bu açıklığa rahatça oturmalı. Büzgülü görünüm istiyorsan ağzı daha geniş ör, takmadan önce bir iple bursa sığana kadar topla." },
        { p: "İlmek hesabı için küçük bir parça ör ve 10 cm'deki ilmeği say. Bursun bir yüzünün iç kenarını baştan sona mezurayla ölç. Örnek: 10 cm'de 14 ilmek, burs kenarı 30 cm. 30 × 14 ÷ 10 = 42 ilmek bir yüz için, iki yüz 84 ilmek eder. Büzgü istiyorsan bunun üstüne ekle." },
        { h: "Delikli burs nasıl dikilir?" },
        {
          drawing: "burs",
          alt: "Delikli bursun önden çizimi: orta nokta, menteşe hizası ve deliklerden geçen dikiş",
          legend: ["Orta nokta: önce burası tutturulur", "Menteşe altı: birkaç ilmek boş bırakılır", "Her delikten iğne ardı geçilir"],
        },
        {
          ol: [
            "Bursun ve çantanın ortasını işaretle. Çantanın iki yanına da işaretleyici tak.",
            "Örgüyü çerçevenin içine sok, ortadan ve iki köşeden iple geçici bağla.",
            "Sağlam dikiş ipi ve deliğe giren bir iğne al. Yün iğnesi çoğu deliğe kalın gelir.",
            "Ortadan başla, önce bir yana sonra öteki yana iğne ardı dik. Her delikte bir ilmek yakala.",
            "Her delikten iki kez geç. En çok yükü bu dikiş taşır.",
            "Menteşenin altına gelen birkaç ilmeği dikme, burs orada açılıp kapanır.",
            "Öteki yüzü de aynı şekilde bitir, geçici ipleri sök.",
          ],
        },
        { h: "Vidalı burs nasıl takılır?" },
        {
          ol: [
            "Vidaları gevşet ama tamamen çıkarma.",
            "Ağız kenarını oluğa ortadan başlayarak yerleştir. Tığ sapı ya da kör bir çubukla dibe kadar it.",
            "Örgü ince kaldıysa oluğa bir sıra ip ekle, kalın geldiyse son sırayı daha ince iple ör.",
            "Vidaları sırayla ve azar azar sık. Ahşapta fazla sıkma, çatlayabilir.",
            "Çantayı hafifçe çek. Kenar oluktan çıkıyorsa gevşet ve yeniden yerleştir.",
          ],
        },
        { h: "Gizli burs nasıl takılır?" },
        {
          ol: [
            "Ağzı düz ölç. Bursun boyu buna eşit ya da 1 cm kısa olsun.",
            "Ağız kenarını içe katlayıp dik ya da astarda bir kanal bırak. İki uç açık kalsın.",
            "Bursun bir ucundaki pimi çıkar, iki şeridi ön ve arka kanaldan geçir.",
            "Uçları birleştir, pimi tak, kanalın ağzını dik.",
          ],
        },
        { h: "Astar önce mi, sonra mı?" },
        { p: "Delikli ve vidalı bursta astarı önce çantaya tuttur, örgü ile astarı birlikte bursa tak. Kenar bursun içinde kaldığı için temiz görünür. Çok kalın iplerde ikisi birden oluğa sığmaz: o zaman önce bursu tak, sonra astarı içeriden bursun hemen altına dik. Astarın kendisi [astar yazımızda](/blog/orgu-canta-astari-nasil-dikilir)." },
        { p: "Bursu almadan önce çantanın üstünde görmek istersen [atölyede](/customizer) burslu çantayı seç, metal, ahşap, akrilik ve derili bursları sırayla dene." },
        {
          figures: [
            { id: "u-ahsap", name: "Ahşap burs", note: "Haki kâğıt ip, krem topuz" },
            { id: "u-akrilik", name: "Akrilik burs", note: "Kum rengi metalik ip, yeşil çerçeve" },
            { id: "u-lale", name: "Kulplu metal burs", note: "Ekru rafya, gümüş renk" },
          ],
        },
      ],
    },
    en: {
      title: "How to Attach a Purse Frame: Sew-On, Screw-In, Flex",
      description:
        "Attach a purse frame to a crochet bag: sew on a frame with holes, tighten a screw-in frame, insert a flex frame, and work out frame size and stitch count.",
      lead: "Look at the frame first. If it has holes along the edge you sew it on, if it has screws the edge goes into a channel and is clamped, and a flex frame slides through a casing. The rule is the same for all three: match the centres first, then work outwards, or the bag will pull to one side.",
      coverAlt: "Three crochet frame bags: a gold sew-on frame, a wooden frame with cream beads and a leather flex frame",
      blocks: [
        { h: "Which frame do you have?" },
        {
          table: {
            head: ["Frame", "How to tell", "How it goes on"],
            rows: [
              ["Sew-on", "Small holes along the edge", "Sewn with needle and thread"],
              ["Screw-in", "Small screws inside, a channel below", "Edge goes in the channel, screws tighten"],
              ["Flex (hidden)", "Two flat strips with a pin at the end", "Slides through a casing"],
              ["Wooden", "Thick wooden frame", "Sewn if it has holes, clamped if it has screws"],
            ],
          },
        },
        { p: "A metal frame with two balls that click shut is also called a kiss lock frame. Most have holes and are sewn on." },
        {
          figures: [
            { id: "u-delikli", name: "Sew-on metal frame", note: "Burgundy paper cord, gold" },
            { id: "u-vidali", name: "Square screw-in frame", note: "Navy macramé, bronze" },
            { id: "u-gizli", name: "Leather flex frame", note: "Blush velvet, tan leather" },
          ],
        },
        { h: "Frame size and stitch count" },
        { p: "Open the frame and lay it flat: the bag opening should fit that shape comfortably. For a gathered look, make the opening wider and draw it in with a thread until it fits." },
        { p: "For the stitch count, make a small swatch and count the stitches in 10 cm. Measure the inner edge of one side of the frame with a tape. Example: 14 stitches in 10 cm and a 30 cm edge gives 30 × 14 ÷ 10 = 42 stitches per side, 84 in total. Add more if you want gathers." },
        { h: "How to sew on a frame with holes" },
        {
          drawing: "burs",
          alt: "Front view of a sew-on frame: centre point, hinge area and stitches through the holes",
          legend: ["Centre: fix this point first", "Under the hinge: leave a few stitches free", "Backstitch through every hole"],
        },
        {
          ol: [
            "Mark the centre of the frame and of the bag. Put markers at both sides of the bag.",
            "Slide the crochet inside the frame and tie it temporarily at the centre and both corners.",
            "Use strong sewing thread and a needle that fits the holes. A yarn needle is usually too thick.",
            "Start at the centre and backstitch to one side, then the other. Catch one stitch at each hole.",
            "Go through every hole twice. This seam carries the most weight.",
            "Leave the few stitches under the hinge unsewn, the frame has to move there.",
            "Finish the other side the same way and remove the temporary ties.",
          ],
        },
        { h: "How to fit a screw-in frame" },
        {
          ol: [
            "Loosen the screws without taking them out.",
            "Push the edge into the channel from the centre outwards with a hook handle or a blunt stick.",
            "If the fabric is too thin, add a strand of yarn to the channel. If it is too thick, work the last row in thinner yarn.",
            "Tighten the screws in turn, a little at a time. Do not overtighten wood, it can crack.",
            "Pull gently. If the edge slips out, loosen and seat it again.",
          ],
        },
        { h: "How to insert a flex frame" },
        {
          ol: [
            "Measure the opening flat. The frame should be the same length or 1 cm shorter.",
            "Fold the edge inwards and sew it, or leave a casing in the lining. Keep both ends open.",
            "Take the pin out of one end and slide the strips through the front and back casings.",
            "Join the ends, put the pin back and sew the casing closed.",
          ],
        },
        { h: "Lining before or after?" },
        { p: "With sew-on and screw-in frames, attach the lining to the bag first and fix both layers to the frame, so the raw edge is hidden. With very thick yarn both layers may not fit: attach the frame first, then sew the lining just below it. The lining itself is in [our lining post](/blog/orgu-canta-astari-nasil-dikilir)." },
        { p: "To see frames on a bag before buying one, choose the frame bag in [the workshop](/customizer) and go through metal, wooden, acrylic and leather frames." },
        {
          figures: [
            { id: "u-ahsap", name: "Wooden frame", note: "Khaki paper cord, cream beads" },
            { id: "u-akrilik", name: "Acrylic frame", note: "Sand metallic yarn, green frame" },
            { id: "u-lale", name: "Metal frame with handle", note: "Ecru raffia, silver" },
          ],
        },
      ],
    },
  },
  {
    ...day,
    slug: "orgu-cantaya-kulp-nasil-takilir",
    cover: "saplar",
    tr: {
      title: "Örgü Çantaya Kulp Nasıl Takılır, Sap Kaç cm Olmalı?",
      description:
        "Örgü çantaya hazır kulp nasıl takılır? Dikmeli deri, kancalı, ahşap, bambu ve vidalı kulp için yöntemler, kulp yeri hesabı ve elde ya da omuzda sap boyu ölçüsü.",
      lead: "Kulpu tek ilmeğe değil, geniş bir alana tuttur: yükü ilmek değil kumaşın tamamı taşısın. Elde taşınan çantada 30-40 cm, omza takılan çantada 60-70 cm sap iyi bir başlangıçtır. Yerini de çantanın içine birkaç eşya koyup öyle belirle.",
      coverAlt: "Üç örgü çanta üç farklı kulpla: dikmeli deri, ahşap halka ve akrilik vidalı",
      blocks: [
        { h: "Sap kaç cm olmalı?" },
        {
          table: {
            head: ["Taşıma", "Sap boyu", "Örnek"],
            rows: [
              ["Elde", "30-40 cm", "Pelikan deri kulp 35 cm"],
              ["Kolda, omuzda", "60-70 cm", "Dikmeli deri kulp 60 ve 70 cm"],
              ["Çapraz", "Kişiye göre değişir", "[Askı boyunu ölç](/blog/canta-askisi-boyu)"],
            ],
          },
        },
        { p: "Bu boy, sapın bir ucundan öteki ucuna mezurayla ölçülür. Kalın mont giyiyorsan omuz sapını biraz uzun tut." },
        { h: "Kulpun yeri nasıl bulunur?" },
        {
          drawing: "kulp",
          alt: "Çantanın önden çizimi: yan boşluklar, kulp uçları arası ve geniş dikiş alanı",
          legend: ["Yan boşluk: iki tarafta aynı sayıda ilmek", "Uçlar arası: çantanın eninin yarısı ile üçte biri arası", "Dikiş alanı: birkaç sıraya yayılır"],
        },
        {
          ol: [
            "Çantanın ortasını işaretle.",
            "Kulpun iki ucunu ortadan eşit uzaklığa koy. İlmek say, göz kararı bırakma.",
            "Uçları geçici olarak bağla, içine telefon, cüzdan ve bir şişe su koy.",
            "Kulptan tutup kaldır. Ağız çok açılıyorsa uçları birbirinden uzaklaştır, yanlar düşüyorsa yaklaştır.",
            "Yerini bulunca arka yüzde aynı ilmekleri say ve ikinci kulpu tak.",
          ],
        },
        { h: "Dikmeli ve kancalı deri kulp" },
        { p: "Dikmeli kulpun ucunda delikli deri tablalar olur. Kalın mumlu iple, her delikten iki kez geçerek dik. Tablanın arkasına, içeriye küçük bir deri ya da keçe parça koyarsan ip ilmekleri kesmez." },
        { p: "Kancalı kulp için ağız kenarına iki halka gerekir. Halkayı örgünün ipiyle ya da kısa bir deri köprüyle bağla. Halkanın iç ölçüsü takacağın askının eniyle aynı olmalı: 2 cm askıya 2 cm halka." },
        {
          figures: [
            { id: "p-dikmeli", name: "Dikmeli deri kulp", note: "Deri tablalar gövdeye dikilir" },
            { id: "p-kancali", name: "Kancalı örgü kulp", note: "Kancalar halkalara takılır" },
          ],
        },
        { h: "Ahşap ve bambu kulp" },
        { p: "Bu kulplar örgünün kendisiyle tutulur. Kulpu ağız kenarına koy, sık iğneyi kulbun çubuğunun üstünden geçirerek ör, böylece çubuk ilmeklerin içinde kalır. Yuvarlak halkada ise birkaç kısa şerit ör, halkanın üstünden aşırıp arkada dik." },
        {
          figures: [
            { id: "p-ahsap", name: "Ahşap halka", note: "Örgü şeritlerle sarılır" },
            { id: "p-bambu", name: "Bambu kulp", note: "Ağız kenarı çubuğa sarılıp dikilir" },
            { id: "p-d", name: "Ahşap D kulp", note: "Alt çubuğu örgünün içinde kalır" },
          ],
        },
        { h: "Vidalı kulp" },
        { p: "Metal başlık gövdenin önünde, vida içeride kalır. Vidayı ilmeğin içinden değil iki ilmeğin arasından geçir, ipi kesmemiş olursun. İçeriden pul ya da küçük bir deri parça koy, sonra sık. Vidalar astarın altında kalsın diye kulpu astardan önce tak." },
        {
          figures: [
            { id: "p-vidali", name: "Akrilik vidalı kulp", note: "Pudra kova, altın başlık" },
          ],
        },
        { h: "Örme sap uzamasın diye" },
        {
          ul: [
            "Sapı gövdeden yarım numara küçük tığla, sık iğneyle ör.",
            "İçine esnemeyen bir kordon ya da kumaş şerit koyup üstünü kapat.",
            "Uçları tek sıraya değil, ağızdan aşağı birkaç sıra boyunca dik.",
          ],
        },
        { h: "Hangi kulp yakışır?" },
        { p: "Takmadan önce görmek en kolayı. [Atölyede](/customizer) çantanı kur, kulpları sırayla dene, önden, yandan ve içten takılışına bak. Aynı çantada altı kulpu [bu yazıda](/blog/cantaya-hangi-kulp-yakisir) yan yana koyduk." },
      ],
    },
    en: {
      title: "How to Attach Handles to a Crochet Bag, and How Long",
      description:
        "Attach leather, hook-on, wooden, bamboo and screw-in handles to a crochet bag. How to find the right spot and how long handles should be for hand or shoulder.",
      lead: "Fix the handle over a wide area, not to a single stitch, so the whole fabric carries the weight. For a hand-held bag 30-40 cm is a good start, for a shoulder bag 60-70 cm. Put a few things in the bag before you decide where the handle goes.",
      coverAlt: "Three crochet bags with three handles: stitched leather, wooden ring and screw-in acrylic",
      blocks: [
        { h: "How long should a handle be?" },
        {
          table: {
            head: ["Carried", "Length", "Example"],
            rows: [
              ["In the hand", "30-40 cm", "Leather handle, 35 cm"],
              ["On the arm or shoulder", "60-70 cm", "Stitched leather handle, 60 and 70 cm"],
              ["Crossbody", "Depends on you", "[Measure your strap](/blog/canta-askisi-boyu)"],
            ],
          },
        },
        { p: "Measure from one end of the handle to the other with a tape. If you wear thick coats, make shoulder handles a little longer." },
        { h: "Where does the handle go?" },
        {
          drawing: "kulp",
          alt: "Front view of a bag: side gaps, distance between handle ends and a wide sewing area",
          legend: ["Side gap: the same number of stitches on both sides", "Between the ends: a third to a half of the bag width", "Sewing area: spread over several rows"],
        },
        {
          ol: [
            "Mark the centre of the bag.",
            "Place both ends the same distance from the centre. Count stitches instead of guessing.",
            "Tie the ends on temporarily and put in a phone, a wallet and a bottle of water.",
            "Lift the bag by the handle. If the mouth gapes, move the ends apart; if the sides droop, move them closer.",
            "Count the same stitches on the back and attach the second handle.",
          ],
        },
        { h: "Stitched and hook-on leather handles" },
        { p: "Stitched handles have leather tabs with holes. Use thick waxed thread and go through every hole twice. A small piece of leather or felt behind the tab, on the inside, keeps the thread from cutting into the stitches." },
        { p: "Hook-on handles need two rings at the edge. Attach them with the bag's own yarn or a short leather tab. The inside of the ring should match the strap width: a 2 cm strap takes a 2 cm ring." },
        {
          figures: [
            { id: "p-dikmeli", name: "Stitched leather handles", note: "Leather tabs are sewn to the body" },
            { id: "p-kancali", name: "Hook-on braided handle", note: "Hooks clip to the rings" },
          ],
        },
        { h: "Wooden and bamboo handles" },
        { p: "These are held by the crochet itself. Lay the handle on the edge and work single crochet over its bar, so the bar sits inside the stitches. For a round ring, make a few short strips, pass them over the ring and sew them at the back." },
        {
          figures: [
            { id: "p-ahsap", name: "Wooden ring", note: "Wrapped with crochet strips" },
            { id: "p-bambu", name: "Bamboo handle", note: "The edge wraps the bar and is sewn" },
            { id: "p-d", name: "Wooden D handle", note: "The lower bar sits inside the crochet" },
          ],
        },
        { h: "Screw-in handles" },
        { p: "The metal cap stays on the front and the screw on the inside. Push the screw between two stitches, not through one, so you do not cut the yarn. Add a washer or a small piece of leather inside, then tighten. Fit these before the lining so the screws are covered." },
        {
          figures: [
            { id: "p-vidali", name: "Acrylic screw-in handle", note: "Blush bucket, gold caps" },
          ],
        },
        { h: "Keep crocheted handles from stretching" },
        {
          ul: [
            "Work the handle in single crochet with a hook half a size smaller than the body.",
            "Put a non-stretch cord or fabric strip inside and close the crochet over it.",
            "Sew the ends down over several rows, not to one row at the top.",
          ],
        },
        { h: "Which handle looks right?" },
        { p: "It is easiest to see it first. Build your bag in [the workshop](/customizer), go through the handles and compare front, side and inside mounting. We also put six handles on the same bag in [this post](/blog/cantaya-hangi-kulp-yakisir)." },
      ],
    },
  },
  {
    ...day,
    slug: "orgu-canta-yikanir-mi",
    cover: "bakim",
    tr: {
      title: "Örgü Çanta Yıkanır mı, Ütülenir mi? İp İp Bakım",
      description:
        "Kâğıt ip çanta yıkanır mı, rafya ütülenir mi, penye ve kadife çanta makineye girer mi? İp ip bakım tablosu, leke temizliği ve çantanın şeklini koruma yolları.",
      lead: "Kâğıt ip çanta yıkanmaz, nemli bezle silinir. Pamuklu makrome ve penye elde, soğuk ya da ılık suda yıkanabilir. Deri kulplu, metal burslu ya da sert tabanlı çantayı makineye atma. Son sözü her zaman ipin etiketi söyler.",
      coverAlt: "Üç örgü çanta: hardal kâğıt ip kova, pudra makrome tote ve bordo kadife yarım ay",
      blocks: [
        { h: "İpe göre bakım" },
        {
          table: {
            head: ["İp", "Yıkama", "Ütü"],
            rows: [
              ["Kâğıt ip", "Yıkanmaz, nemli bezle silinir", "Nemli bez üstünden, orta ısı"],
              ["Yıkanabilir (polyester) kâğıt ip", "Etiketine göre yıkanır", "Ütülenmez"],
              ["Rafya", "Nemli bezle silinir", "Plastik rafyaya ütü değmez"],
              ["Pamuklu makrome", "Elde, ılık suda", "Tersten, buharla"],
              ["Penye", "Elde, ılık suda", "Tersten, buharla"],
              ["Kadife, kuzu, kürk", "Elde, soğuk suda, ovmadan", "Ütü değmez, tüyü yatar"],
              ["Metalik, polyester", "Elde, soğuk suda", "Ütülenmez"],
            ],
          },
        },
        { p: "Kâğıt ip adıyla satılan iplerin bir kısmı aslında polyesterdir ve yıkanabilir. Etikette ne yazdığına bak, atmadıysan ipin etiketini çantanın iç cebinde sakla." },
        {
          figures: [
            { id: "y-kagit", name: "Kâğıt ip kova", note: "Yalnız silinir" },
            { id: "y-pamuk", name: "Makrome tote", note: "Kulpu çıkar, elde yıka" },
            { id: "y-kadife", name: "Kadife yarım ay", note: "Ovma, tüyü yatar" },
          ],
        },
        { h: "Kâğıt ip çanta nasıl temizlenir?" },
        {
          ol: [
            "Yumuşak bir fırçayla tozunu al.",
            "Bezi sabunlu suya batır ve iyice sık. Bez ıslak değil nemli olsun.",
            "Lekeyi bastırmadan, ilmek yönünde sil.",
            "Temiz nemli bir bezle sabunu al.",
            "İçini kâğıt ya da havluyla doldur, gölgede kurut.",
          ],
        },
        { p: "Suda bekletme: kâğıt ip yumuşar ve şeklini kaybeder. Yağmurda ıslandıysa sıkma, içini doldurup kendi halinde kurumaya bırak." },
        { h: "Pamuklu ve penye çanta nasıl yıkanır?" },
        {
          ol: [
            "Kancalı kulpu, askıyı ve süsü çıkar.",
            "Koyu renkse önce içeride bir köşeyi ıslak beyaz bezle sil. Bez boyanıyorsa yıkama.",
            "Ilık suya az miktarda sıvı deterjan koy, çantayı bastırarak yıka, ovma.",
            "Durula, havluya sarıp bastırarak suyunu al. Burup sıkma.",
            "Düz bir yere yatır, elinle şekil ver. Asarak kurutma, ıslak çanta kendi ağırlığıyla uzar.",
          ],
        },
        { h: "Deri kulp ve metal parçalar" },
        { p: "Deri suyu sevmez, kurur ve sertleşir. Dikili deri kulplu çantada yalnız gövdeyi sil, deriye su değdirme. Metal bursu ve kilidi sildikten sonra hemen kurula. Plastik kanvas tabanda sorun olmaz ama mukavva taban suyla dağılır." },
        { h: "Örgü çanta ütülenir mi?" },
        { p: "Doğal liflerde ütü çantayı toparlar. Çantayı tersine çevir, üstüne nemli bir bez ser ve ütüyü orta ısıda, bastırıp sürtmeden gezdir. Ütü doğrudan ipe değmesin. Polyester, metalik ve plastik rafya ısıyla erir ya da parlar; onlarda ütü yerine içini doldurup birkaç gün beklet." },
        { h: "Az yıkamak için" },
        {
          ul: [
            "Açık renk çantaya koyu, yeni kot pantolon boya verir. İlk giyişlerde dikkat et.",
            "Kalem ve makyaj malzemesini ayrı bir kesede taşı. [Astar](/blog/orgu-canta-astari-nasil-dikilir) da lekenin ipe geçmesini geciktirir.",
            "Dolapta asma, içini doldurup rafta sakla. Askıda duran çantanın sapı uzar.",
          ],
        },
        { p: "Yeni bir çanta planlıyorsan bakımı baştan düşün: çok kullanacağın çantada yıkanabilen ip ve çıkarılabilen kulp seç. İkisini de [atölyede](/customizer) birlikte görebilirsin." },
      ],
    },
    en: {
      title: "Can You Wash a Crochet Bag? Care Guide by Yarn",
      description:
        "Can paper cord, raffia, cotton, T-shirt yarn or velvet bags be washed or ironed? A care table by yarn, plus stain cleaning and drying without losing the shape.",
      lead: "Do not wash a paper cord bag, wipe it with a damp cloth. Cotton macramé and T-shirt yarn can be washed by hand in cold or lukewarm water. Keep bags with leather handles, metal frames or a stiff base out of the machine. The yarn label always has the last word.",
      coverAlt: "Three crochet bags: a mustard paper cord bucket, a blush macramé tote and a burgundy velvet half moon",
      blocks: [
        { h: "Care by yarn" },
        {
          table: {
            head: ["Yarn", "Washing", "Ironing"],
            rows: [
              ["Paper cord", "Do not wash, wipe damp", "Through a damp cloth, medium heat"],
              ["Washable (polyester) paper cord", "As the label says", "Do not iron"],
              ["Raffia", "Wipe with a damp cloth", "Keep the iron off plastic raffia"],
              ["Cotton macramé", "By hand, lukewarm", "Inside out, with steam"],
              ["T-shirt yarn", "By hand, lukewarm", "Inside out, with steam"],
              ["Velvet, bouclé, fur", "By hand, cold, no rubbing", "No iron, it flattens the pile"],
              ["Metallic, polyester", "By hand, cold", "Do not iron"],
            ],
          },
        },
        { p: "Some yarns sold as paper cord are really polyester and can be washed. Check the label, and keep it in the inside pocket of the bag." },
        {
          figures: [
            { id: "y-kagit", name: "Paper cord bucket", note: "Wipe only" },
            { id: "y-pamuk", name: "Macramé tote", note: "Take the handle off, wash by hand" },
            { id: "y-kadife", name: "Velvet half moon", note: "Do not rub the pile" },
          ],
        },
        { h: "How to clean a paper cord bag" },
        {
          ol: [
            "Brush off the dust with a soft brush.",
            "Dip a cloth in soapy water and wring it out well. It should be damp, not wet.",
            "Wipe the stain along the stitches without pressing.",
            "Remove the soap with a clean damp cloth.",
            "Fill the bag with paper or a towel and dry it in the shade.",
          ],
        },
        { p: "Never soak it: paper cord softens and loses its shape. If it gets caught in the rain, do not squeeze it. Fill it and let it dry by itself." },
        { h: "How to wash cotton and T-shirt yarn bags" },
        {
          ol: [
            "Take off hook-on handles, straps and charms.",
            "For dark colours, rub a hidden corner with a wet white cloth first. If colour comes off, do not wash.",
            "Add a little liquid detergent to lukewarm water and press the bag gently, without rubbing.",
            "Rinse, roll it in a towel and press the water out. Do not wring.",
            "Lay it flat and shape it by hand. Do not hang it, a wet bag stretches under its own weight.",
          ],
        },
        { h: "Leather handles and metal parts" },
        { p: "Water dries leather out and makes it stiff. If the leather handles are sewn on, wipe only the body. Dry metal frames and locks straight away. A plastic canvas base is fine, but cardboard falls apart in water." },
        { h: "Can you iron a crochet bag?" },
        { p: "With natural fibres it tidies the bag up. Turn it inside out, cover it with a damp cloth and press lightly at medium heat without sliding. Never touch the yarn with the iron. Polyester, metallic yarn and plastic raffia melt or turn shiny, so fill the bag and leave it for a few days instead." },
        { h: "Wash it less often" },
        {
          ul: [
            "New dark jeans can stain a light bag. Be careful the first few times.",
            "Carry pens and make-up in a separate pouch. [A lining](/blog/orgu-canta-astari-nasil-dikilir) also slows stains down.",
            "Do not hang it in the wardrobe. Fill it and keep it on a shelf, or the handle will stretch.",
          ],
        },
        { p: "If you are planning a new bag, think about care from the start: choose washable yarn and a removable handle for a bag you will use a lot. You can see both together in [the workshop](/customizer)." },
      ],
    },
  },
];
