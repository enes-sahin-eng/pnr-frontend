import { KNIT_DESIGNS, KNIT_POSTS } from "./blogKnit";
import type { Lang } from "./types";

/**
 * Blog yazıları iki grup: bu dosyada çanta TASARIMI, blogKnit.ts'te el örgüsü çanta yapımı
 * soruları. "Malzeme nereden alınır, ip kaç gram gider" gibi satın alma soruları ana
 * mağazanın blogundadır, burada yazılmaz (iki site yarışmasın).
 * Metinde [yazı](/yol) iç bağlantıdır; dil öneki kendiliğinden eklenir.
 */
export interface Figure {
  /** public/home/blog/<id>.webp; DESIGNS içinde varsa resim o tasarımı atölyede açar. */
  id: string;
  name: string;
  note: string;
}
export type DrawingId = "taban" | "astar" | "burs" | "kulp";
export type Block =
  | { h: string }
  | { p: string }
  | { ul: string[] }
  | { ol: string[] }
  | { figures: Figure[] }
  /** Numaralı çizim (BlogDrawing); legend sırası numaraların sırasıdır. */
  | { drawing: DrawingId; alt: string; legend: string[] }
  | { table: { head: string[]; rows: string[][] } };

interface Text {
  title: string;
  description: string;
  lead: string;
  coverAlt: string;
  blocks: Block[];
}
export interface Post {
  slug: string;
  group: "yapim" | "tasarim";
  /** public/home/blog/<cover>.jpg, 1200×630 */
  cover: string;
  published: string;
  /** Metin gerçekten değişince güncellenir. */
  updated: string;
  tr: Text;
  en: Text;
}

const knit = (yarn: string) => `canta=hobo&yuzey=${yarn}&renk=c9962b&parca=orgu-kancali`;

/** Resimdeki çantayı atölyede aynen açan sorgular; resimler de bu sorgularla üretildi. */
export const DESIGNS: Record<string, string> = {
  ...KNIT_DESIGNS,
  "m-tote": "canta=tote&yuzey=kagit_ip&renk=c8a676&parca=pelikan",
  "m-omuz": "canta=omuz&yuzey=deri&renk=9c5a2e&parca=ayarli-deri-aski,kapak-dil",
  "m-baget": "canta=baget&yuzey=deri&renk=1f1f1f&parca=yayli-zincir-aski,kilit-cevirmeli",
  "m-kova": "canta=kova&yuzey=rafya&renk=efe8da&parca=ahsap-boncuk",
  "m-hobo": "canta=hobo&yuzey=kagit_ip&renk=8e0606&parca=orgu-kancali",
  "m-burslu": "canta=burslu&yuzey=kadife&renk=e0b4aa&parca=burs-altin",
  "m-clutch": "canta=clutch&yuzey=kagit_ip&renk=c9962b&parca=kapak-dugum",
  "m-sepet": "canta=sepet&yuzey=hasir&parca=deri-dikmeli",
  "m-kare": "canta=kare&yuzey=kanvas&renk=6b6b3f&parca=inci",
  "k-deri": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=pelikan",
  "k-orgu": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=orgu-kancali",
  "k-ahsap": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=ahsap-boncuk",
  "k-bambu": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=bambu",
  "k-inci": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=inci",
  "k-zincir": "canta=tote&yuzey=kagit_ip&renk=efe8da&parca=zincir",
  "i-kagit-ip": knit("kagit_ip"),
  "i-rafya": knit("rafya"),
  "i-kadife": knit("kadife"),
  "i-penye": knit("penye"),
  "i-kuzu": knit("kuzu"),
  "i-kurk": knit("kurk"),
  "i-makrome": knit("makrome"),
  "i-metalik": knit("metalik"),
  "i-ribbon": knit("ribbon"),
  "r-ekru": "canta=sepet&yuzey=kagit_ip&renk=efe8da&parca=deri-dikmeli",
  "r-bordo": "canta=hobo&yuzey=kagit_ip&renk=8e0606&parca=zincir",
  "r-haki": "canta=kova&yuzey=kagit_ip&renk=6b6b3f&parca=ahsap-d",
  "r-siyah": "canta=baget&yuzey=kagit_ip&renk=1f1f1f&parca=kancali-zincir-aski,kilit-yarimay",
  "r-pudra": "canta=kare&yuzey=kagit_ip&renk=e0b4aa&parca=inci,sus-kiraz",
  "r-lacivert": "canta=tote&yuzey=kagit_ip&renk=1f2a44&parca=pelikan",
  "a-kilit": "canta=omuz&yuzey=deri&renk=1f1f1f&parca=kilit-cevirmeli,yayli-zincir-aski",
  "a-dil": "canta=tote&yuzey=rafya&renk=c8a676&parca=kapak-dil,pelikan",
  "a-kapak": "canta=omuz&yuzey=deri&renk=9c5a2e&parca=kapak-dilli,ayarli-deri-aski",
  "a-burs": "canta=burslu&yuzey=kadife&renk=8e0606&parca=burs-altin",
  "a-ahsap": "canta=burslu&yuzey=kagit_ip&renk=efe8da&parca=burs-ahsap-kahve",
  "a-sus": "canta=kova&yuzey=kagit_ip&renk=e0b4aa&parca=sus-dugum,ahsap-boncuk",
  "s-deri": "canta=omuz&yuzey=suet&renk=6b6b3f&parca=ayarli-deri-aski",
  "s-zincir": "canta=baget&yuzey=deri&renk=8e0606&parca=kancali-zincir-aski",
  "s-kolon": "canta=kare&yuzey=kanvas&renk=efe8da&parca=kolon-aski-etnik",
  "s-spagetti": "canta=omuz&yuzey=deri&renk=c8a676&parca=spagetti-aski",
};

export const POSTS: Post[] = [
  ...KNIT_POSTS,
  {
    slug: "canta-modelleri",
    group: "tasarim",
    cover: "modeller",
    published: "2026-12-28",
    updated: "2026-12-28",
    tr: {
      title: "Çanta Modelleri: Tote, Kova, Baget, Hangisi Sana Göre?",
      description:
        "Tote, omuz, baget, kova, yarım ay, burslu, clutch, plaj sepeti ve kare mini: dokuz çanta modelinin eni, duruşu ve kime uyduğu. Seç, atölyede kendin kur.",
      lead: "Çanta modelini içine koyacakların belirler. Her gün çok eşya taşıyorsan tote ya da plaj sepeti, elin boş kalsın istiyorsan omuz çantası ya da baget, akşam için clutch ya da burslu çanta seç. Aşağıda atölyedeki dokuz gövdeyi enleriyle birlikte karşılaştırdık.",
      coverAlt: "Yan yana üç örgü çanta: ekru kova, bordo yarım ay ve kraft renkli tote",
      blocks: [
        { h: "Dokuz model yan yana" },
        {
          table: {
            head: ["Model", "En", "Duruşu", "Ne zaman"],
            rows: [
              ["Örgü tote", "38 cm", "Geniş ağızlı, düz tabanlı", "Her gün, çok eşya"],
              ["Plaj sepeti", "40 cm", "Geniş, oval", "Plaj, pazar, piknik"],
              ["Yarım ay", "32 cm", "Altı yuvarlak, yumuşak hat", "Günlük, omuzda"],
              ["Baget", "28 cm", "Yatay ve alçak", "Az eşya, gezme"],
              ["Clutch", "26 cm", "Yassı, elde taşınır", "Davet, akşam"],
              ["Omuz çantası", "24 cm", "Orta boy, askılı", "Eller boş kalsın diye"],
              ["Burslu çanta", "24 cm", "Büzgülü, ağzı metal ya da ahşap", "Davet, hediye"],
              ["Kova", "22 cm", "Yuvarlak tabanlı, dik", "Günlük, kısa kulpla"],
              ["Kare mini", "20 cm", "Kutu gibi, küçük", "Telefon, cüzdan, anahtar"],
            ],
          },
        },
        { h: "Çok taşıyanlar için: tote ve plaj sepeti" },
        { p: "İkisinin de ağzı geniş, içi tek göz. Tote'un tabanı düz olduğu için masada kendi başına durur. Plaj sepeti daha geniş ve oval; havlu gibi hacimli eşyayı daha rahat alır." },
        {
          figures: [
            { id: "m-tote", name: "Örgü tote", note: "Kraft kâğıt ip, deri kulp" },
            { id: "m-sepet", name: "Plaj sepeti", note: "Hasır gövde, dikmeli deri kulp" },
            { id: "m-hobo", name: "Yarım ay", note: "Bordo gövde, örgü deri kulp" },
          ],
        },
        { h: "Elleri boş kalsın isteyenler için: omuz ve baget" },
        { p: "Bu iki gövde uzun askıyla kullanılınca anlam kazanır. Omuz çantası biraz daha yüksek, baget daha yatay durur. Askı seçerken boyu nasıl ölçeceğini [çanta askısı yazımızda](/blog/canta-askisi-boyu) anlattık." },
        {
          figures: [
            { id: "m-omuz", name: "Omuz çantası", note: "Taba deri, ayarlı askı, kapak dili" },
            { id: "m-baget", name: "Baget", note: "Siyah deri, zincir askı, çevirmeli kilit" },
            { id: "m-kova", name: "Kova", note: "Ekru rafya, ahşap boncuk kulp" },
          ],
        },
        { h: "Davet için: clutch, burslu ve kare mini" },
        { p: "Küçük gövdede tek bir parça bütün havayı değiştirir. Burslu çantada bunu ağızdaki çerçeve, clutch'ta kapak, kare minide kulp yapar. Küçük çantada iki gösterişli parçayı aynı anda kullanma, biri öne çıksın." },
        {
          figures: [
            { id: "m-burslu", name: "Burslu çanta", note: "Pudra kadife ip, altın burs" },
            { id: "m-clutch", name: "Clutch", note: "Hardal gövde, düğüm desenli kapak" },
            { id: "m-kare", name: "Kare mini", note: "Haki kanvas, inci kulp" },
          ],
        },
        { h: "Karar veremiyorsan" },
        {
          ol: [
            "Yanından ayırmadığın eşyayı masaya diz ve en genişini ölç.",
            "O ölçüden birkaç santim geniş gövdeleri işaretle.",
            "Elde mi, omuzda mı taşıyacağına karar ver; kulp ya da askı buna göre gelir.",
            "Kalan iki modeli [tasarım atölyesinde](/customizer) aynı renkle kur, yan yana bak.",
          ],
        },
      ],
    },
    en: {
      title: "Bag Shapes Compared: Tote, Bucket, Baguette and More",
      description:
        "Tote, shoulder, baguette, bucket, half moon, frame bag, clutch, beach basket and mini square: nine bag shapes with widths and who they suit. Try yours online.",
      lead: "What you carry decides the shape. For a lot of daily things pick a tote or a beach basket, for free hands a shoulder bag or a baguette, and for the evening a clutch or a frame bag. Here are the nine bodies in our workshop with their widths.",
      coverAlt: "Three crochet bags side by side: an ecru bucket, a burgundy half moon and a kraft tote",
      blocks: [
        { h: "Nine shapes side by side" },
        {
          table: {
            head: ["Shape", "Width", "Look", "When"],
            rows: [
              ["Crochet tote", "38 cm", "Wide mouth, flat base", "Every day, many things"],
              ["Beach basket", "40 cm", "Wide and oval", "Beach, market, picnic"],
              ["Half moon", "32 cm", "Rounded bottom, soft line", "Daily, on the shoulder"],
              ["Baguette", "28 cm", "Long and low", "Few things, going out"],
              ["Clutch", "26 cm", "Flat, held in the hand", "Events, evenings"],
              ["Shoulder bag", "24 cm", "Medium, with a strap", "When you want free hands"],
              ["Frame bag", "24 cm", "Gathered, metal or wooden mouth", "Events, gifts"],
              ["Bucket", "22 cm", "Round base, upright", "Daily, with a short handle"],
              ["Mini square", "20 cm", "Small and boxy", "Phone, wallet, keys"],
            ],
          },
        },
        { h: "For carrying a lot: tote and beach basket" },
        { p: "Both have a wide mouth and a single compartment. The tote has a flat base, so it stands on a table by itself. The beach basket is wider and oval, which suits bulky things such as a towel." },
        {
          figures: [
            { id: "m-tote", name: "Crochet tote", note: "Kraft paper cord, leather handles" },
            { id: "m-sepet", name: "Beach basket", note: "Straw body, stitched leather handles" },
            { id: "m-hobo", name: "Half moon", note: "Burgundy body, braided leather handle" },
          ],
        },
        { h: "For free hands: shoulder bag and baguette" },
        { p: "These two make sense with a long strap. The shoulder bag is a little taller, the baguette sits lower and wider. We explain how to measure in [our post on strap length](/blog/canta-askisi-boyu)." },
        {
          figures: [
            { id: "m-omuz", name: "Shoulder bag", note: "Tan leather, adjustable strap, flap tab" },
            { id: "m-baget", name: "Baguette", note: "Black leather, chain strap, turn lock" },
            { id: "m-kova", name: "Bucket", note: "Ecru raffia, wooden bead handle" },
          ],
        },
        { h: "For events: clutch, frame bag and mini square" },
        { p: "On a small body one part changes the whole mood: the frame on a frame bag, the flap on a clutch, the handle on a mini square. Avoid two showy parts on the same small bag and let one lead." },
        {
          figures: [
            { id: "m-burslu", name: "Frame bag", note: "Blush velvet yarn, gold frame" },
            { id: "m-clutch", name: "Clutch", note: "Mustard body, knot flap" },
            { id: "m-kare", name: "Mini square", note: "Khaki canvas, pearl handle" },
          ],
        },
        { h: "If you cannot decide" },
        {
          ol: [
            "Lay out the things you always carry and measure the widest one.",
            "Mark the bodies a few centimetres wider than that.",
            "Decide between hand and shoulder; that tells you handle or strap.",
            "Build the last two in the [design workshop](/customizer) in the same colour and compare.",
          ],
        },
      ],
    },
  },
  {
    slug: "cantaya-hangi-kulp-yakisir",
    group: "tasarim",
    cover: "kulplar",
    published: "2026-12-28",
    updated: "2026-12-28",
    tr: {
      title: "Örgü Çantaya Hangi Kulp Yakışır? 6 Kulp, Aynı Çanta",
      description:
        "Deri, örgü deri, ahşap boncuk, bambu, inci ve zincir kulpu aynı ekru çantada denedik. Hangi kulp hangi havayı verir, neye dikkat edilir? Gör ve kendin dene.",
      lead: "Günlük kullanım için deri, yazlık bir hava için ahşap ya da bambu, davet için inci ya da zincir kulp seç. Farkı görmenin en kolay yolu gövdeyi sabit tutup yalnız kulpu değiştirmek; biz de aynı ekru tote'a altı kulp taktık.",
      coverAlt: "Aynı ekru örgü çanta üç farklı kulpla: ahşap boncuk, deri ve inci",
      blocks: [
        { h: "Deri kulp: günlük ve sakin" },
        { p: "Deri tablalı kulp gövdeye iki yandan oturur ve çantayı toplar. Örgü deri kulp ise halkalardan kancayla tutunur, daha hareketli durur. Bir çantayı her kıyafetle kullanacaksan başlangıç için en güvenli iki seçenek bunlar." },
        {
          figures: [
            { id: "k-deri", name: "Pelikan deri kulp", note: "Deri tablaları gövdenin önünde görünür" },
            { id: "k-orgu", name: "Kancalı örgü kulp", note: "Kancalı, takıp çıkarması kolay" },
          ],
        },
        { h: "Ahşap ve bambu: yaz çantası" },
        { p: "Doğal malzeme kâğıt ip ve rafyanın dokusuyla aynı dili konuşur. Ahşap boncuk kulp yuvarlak bir çizgi verir, bambu daha ince ve düz durur. Açık renk gövdede ikisi de öne çıkar." },
        {
          figures: [
            { id: "k-ahsap", name: "Ahşap boncuk kulp", note: "Yuvarlak, açık renk boncuklar" },
            { id: "k-bambu", name: "Bambu kulp", note: "İnce, doğal boğumlu" },
          ],
        },
        { h: "İnci ve zincir: davet havası" },
        { p: "Aynı çanta inciyle yumuşar, zincirle sertleşir. Bu kulplar kendi başına süs sayılır; yanına bir de büyük bir sallantı eklersen çanta kalabalık görünür." },
        {
          figures: [
            { id: "k-inci", name: "İnci kulp", note: "Ekruyla ton sür ton" },
            { id: "k-zincir", name: "Zincir kulp", note: "Kalın halkalı, gümüş renk" },
          ],
        },
        { h: "Seçmeden önce üç soru" },
        {
          ul: [
            "**Kolundan geçecek mi?** Elde taşınacak çantada kısa kulp yeter. Omza takacaksan kulbun kavisi kalın montla da geçecek kadar yüksek olmalı.",
            "**Çanta ne kadar ağır olacak?** Çok eşya taşıyan tote'ta elde rahat duran, dolgun bir kulp seç; ince zincir ağır çantada eli yorar.",
            "**Metal rengi tutuyor mu?** Kulbun halkası altınsa kilit de altın olsun. Renkleri [çanta renk uyumu yazımızda](/blog/canta-renk-uyumu) topladık.",
          ],
        },
        { h: "Kulp nereye takılır?" },
        { p: "Çoğu kulp önden, yandan ya da içten takılabilir ve her birinde çantanın duruşu değişir. Atölyede kulpu seçtikten sonra içten, yandan ve önden düğmeleriyle üçüne de bakabilirsin. [Atölyeyi aç](/customizer), çantanı seç, kulpları sırayla dene." },
        { p: "Beğendiğin kulpun kendisini ayrıca almak istersen bütün çeşitler [ana mağazamızda](https://www.pnrcantaksesuar.com)." },
      ],
    },
    en: {
      title: "Which Handle Suits a Crochet Bag? 6 Handles, One Bag",
      description:
        "We put leather, braided leather, wooden bead, bamboo, pearl and chain handles on the same ecru bag. See the mood each one gives and what to check, then try it.",
      lead: "Pick leather for every day, wood or bamboo for a summer look, and pearl or chain for events. The easiest way to see the difference is to keep the bag the same and change only the handle, so we put six handles on one ecru tote.",
      coverAlt: "The same ecru crochet bag with three handles: wooden bead, leather and pearl",
      blocks: [
        { h: "Leather: calm and daily" },
        { p: "A leather handle with tabs sits on both sides of the body and gives the bag structure. A braided leather handle hooks onto rings and moves more freely. If one bag has to go with everything, these two are the safest start." },
        {
          figures: [
            { id: "k-deri", name: "Leather tab handles", note: "The leather tabs show on the front" },
            { id: "k-orgu", name: "Braided handle with hooks", note: "Easy to clip on and off" },
          ],
        },
        { h: "Wood and bamboo: the summer bag" },
        { p: "Natural material speaks the same language as paper cord and raffia. Wooden beads draw a round line, bamboo looks thinner and straighter. Both stand out on a light body." },
        {
          figures: [
            { id: "k-ahsap", name: "Wooden bead handle", note: "Round, light beads" },
            { id: "k-bambu", name: "Bamboo handle", note: "Thin, with natural joints" },
          ],
        },
        { h: "Pearl and chain: for events" },
        { p: "Pearl softens the bag, chain makes it sharper. These handles already count as decoration, so a large charm next to them can look crowded." },
        {
          figures: [
            { id: "k-inci", name: "Pearl handle", note: "Tone on tone with ecru" },
            { id: "k-zincir", name: "Chain handle", note: "Thick links, silver colour" },
          ],
        },
        { h: "Three questions before you choose" },
        {
          ul: [
            "**Will it go over your arm?** A short handle is enough in the hand. For the shoulder, the curve must be high enough to pass over a thick coat.",
            "**How heavy will the bag be?** On a full tote pick a rounded handle that sits well in the hand; a thin chain tires the hand on a heavy bag.",
            "**Do the metals match?** If the handle rings are gold, keep the lock gold. We collected ideas in [our post on bag colours](/blog/canta-renk-uyumu).",
          ],
        },
        { h: "Where does the handle go?" },
        { p: "Most handles can sit on the front, at the sides or inside, and the bag looks different each time. In the workshop, pick a handle and switch between inside, side and front. [Open the workshop](/customizer) and try them in turn." },
        { p: "If you want to buy the handle itself, the full range is at [our main store](https://www.pnrcantaksesuar.com)." },
      ],
    },
  },
  {
    slug: "orgu-canta-ip-dokulari",
    group: "tasarim",
    cover: "dokular",
    published: "2026-12-28",
    updated: "2026-12-28",
    tr: {
      title: "Örgü Çantada İp Dokuları: 9 İp Yakından Nasıl Görünür?",
      description:
        "Kâğıt ip, rafya, kadife, penye, kuzu, kürk, makrome, metalik ve ribbon: aynı çanta, aynı renk, dokuz farklı doku. Yakından karşılaştır, beğendiğini kendin dene.",
      lead: "Düz ve net bir yüzey için kâğıt ip ya da makrome, iri ilmek için penye, yumuşak görünüm için kuzu ya da kürk, parlaklık için ribbon ya da metalik ip seç. Aşağıdaki dokuz resimde çanta ve renk aynı, yalnız ip değişiyor.",
      coverAlt: "Üç örgü dokusu yakın çekim: iri ilmekli penye, sık kâğıt ip ve tüylü kürk ip",
      blocks: [
        { h: "Düz ve düzenli dokular" },
        { p: "İlmekleri tek tek sayılır, gövde derli toplu durur. Deri kulp ve metal kilit bu yüzeylerde net görünür. İlk çantan için en rahat başlangıç bu grup." },
        {
          figures: [
            { id: "i-kagit-ip", name: "Kâğıt ip", note: "Sık, mat, düzgün sıralar" },
            { id: "i-makrome", name: "Makrome", note: "Bükümlü, dolgun görünüm" },
            { id: "i-rafya", name: "Rafya", note: "Yassı lifli, hafif parlak" },
          ],
        },
        { h: "İri ve yumuşak dokular" },
        { p: "Penyede ilmek kalın olduğu için aynı ölçüdeki çantada daha az sıra görürsün. Kuzu ve kürkte ilmekler tüylerin arasında kaybolur, çantanın hattı yumuşar. Bu yüzeylerde küçük kilit ve ince süs kaybolabilir, daha büyük ve sade parçalar seç." },
        {
          figures: [
            { id: "i-penye", name: "Penye", note: "Kalın, mat, iri ilmek" },
            { id: "i-kuzu", name: "Kuzu (bukle)", note: "Kıvırcık, pütürlü yüzey" },
            { id: "i-kurk", name: "Kürk", note: "Uzun tüylü, yumuşak hat" },
          ],
        },
        { h: "Işığı yakalayan dokular" },
        { p: "Ribbon ışığı şerit şerit yansıtır, metalik ipte sim parlar, kadifede parlaklık daha derinden gelir. Akşam çantası için bu üçü güçlüdür. Gövde zaten parlıyorsa kulbu sade tut." },
        {
          figures: [
            { id: "i-ribbon", name: "Ribbon", note: "Yassı şerit, belirgin parlaklık" },
            { id: "i-metalik", name: "Metalik", note: "İnce sim parıltısı" },
            { id: "i-kadife", name: "Kadife", note: "Yumuşak, hafif parlak" },
          ],
        },
        { h: "Dokuya göre parça seçimi" },
        {
          table: {
            head: ["Doku", "Yakışan parçalar", "Dikkat"],
            rows: [
              ["Kâğıt ip, makrome", "Deri kulp, metal kilit", "Her parça net görünür"],
              ["Rafya", "Ahşap, bambu, deri", "Doğal tonlarla daha iyi durur"],
              ["Penye", "Kalın deri kulp", "İnce zincir zayıf kalır"],
              ["Kuzu, kürk", "Sade ve büyük parçalar", "Küçük süs tüyde kaybolur"],
              ["Ribbon, metalik, kadife", "Zincir ya da inci", "Tek parlak parça yeter"],
            ],
          },
        },
        { h: "Örmeden önce ekranda gör" },
        { p: "Aynı ip açık renkte ilmeği gösterir, koyu renkte saklar. Bu yüzden ipi ve rengi birlikte seçmek gerekir. [Atölyede ipi değiştirince](/customizer) çantanın tamamı yenilenir. Renk için [renk uyumu yazımıza](/blog/canta-renk-uyumu) bakabilirsin." },
      ],
    },
    en: {
      title: "Crochet Bag Textures: How 9 Yarns Look Up Close",
      description:
        "Paper cord, raffia, velvet, T-shirt yarn, bouclé, fur, macramé, metallic and ribbon: one bag, one colour, nine textures. Compare them up close and try yours.",
      lead: "Pick paper cord or macramé for a clean surface, T-shirt yarn for large stitches, bouclé or fur for softness, and ribbon or metallic yarn for shine. In the nine pictures below the bag and the colour stay the same and only the yarn changes.",
      coverAlt: "Three crochet textures up close: chunky T-shirt yarn, tight paper cord and fluffy fur yarn",
      blocks: [
        { h: "Clean, even textures" },
        { p: "You can count every stitch and the body looks tidy. Leather handles and metal locks read clearly here. This group is the easiest start for a first bag." },
        {
          figures: [
            { id: "i-kagit-ip", name: "Paper cord", note: "Tight, matte, even rows" },
            { id: "i-makrome", name: "Macramé", note: "Twisted and full" },
            { id: "i-rafya", name: "Raffia", note: "Flat fibres, slight shine" },
          ],
        },
        { h: "Chunky and soft textures" },
        { p: "T-shirt yarn makes thick stitches, so you see fewer rows on a bag of the same size. With bouclé and fur the stitches disappear in the pile and the outline softens. Small locks and thin charms can get lost here, so choose larger, simpler parts." },
        {
          figures: [
            { id: "i-penye", name: "T-shirt yarn", note: "Thick, matte, large stitches" },
            { id: "i-kuzu", name: "Bouclé", note: "Curly, bumpy surface" },
            { id: "i-kurk", name: "Fur yarn", note: "Long pile, soft outline" },
          ],
        },
        { h: "Textures that catch the light" },
        { p: "Ribbon reflects light in stripes, metallic yarn sparkles, and velvet has a deeper glow. All three are strong for an evening bag. If the body already shines, keep the handle simple." },
        {
          figures: [
            { id: "i-ribbon", name: "Ribbon", note: "Flat band, clear shine" },
            { id: "i-metalik", name: "Metallic", note: "Fine sparkle" },
            { id: "i-kadife", name: "Velvet", note: "Soft with a slight glow" },
          ],
        },
        { h: "Matching parts to the texture" },
        {
          table: {
            head: ["Texture", "Parts that suit", "Note"],
            rows: [
              ["Paper cord, macramé", "Leather handle, metal lock", "Every part reads clearly"],
              ["Raffia", "Wood, bamboo, leather", "Better with natural tones"],
              ["T-shirt yarn", "Thick leather handle", "A thin chain looks weak"],
              ["Bouclé, fur", "Large, simple parts", "Small charms get lost"],
              ["Ribbon, metallic, velvet", "Chain or pearl", "One shiny part is enough"],
            ],
          },
        },
        { h: "See it before you crochet" },
        { p: "The same yarn shows its stitches in a light colour and hides them in a dark one, so choose yarn and colour together. When you [change the yarn in the workshop](/customizer) the whole bag updates. For colours, see [our post on bag colours](/blog/canta-renk-uyumu)." },
      ],
    },
  },
  {
    slug: "canta-renk-uyumu",
    group: "tasarim",
    cover: "renkler",
    published: "2026-12-28",
    updated: "2026-12-28",
    tr: {
      title: "Çanta Renk Uyumu: Gövde, Kulp ve Metal Nasıl Eşleşir?",
      description:
        "Ekru, bordo, haki, siyah, pudra ve lacivert çantaya hangi kulp, hangi metal yakışır? Altı hazır renk eşleşmesini gör, beğendiğini atölyede tek dokunuşla aç.",
      lead: "Çantada üç renk yeter: gövde, kulp ve metal. Gövdeyi önce seç, kulpta bir ton açık ya da koyu git, bütün metal parçaları aynı renkte tut. Aşağıdaki altı eşleşmeyi olduğu gibi kullanabilir ya da atölyede değiştirebilirsin.",
      coverAlt: "Üç renk eşleşmesi: haki çantada koyu ahşap, lacivert çantada taba deri, pudra çantada inci",
      blocks: [
        { h: "Hep işe yarayan üç eşleşme" },
        { p: "Taba deri, nötr ve koyu renklerin çoğuyla geçinir. Ekruda sıcak, lacivertte klasik durur. Haki de koyu ahşapla aynı doğal aileye girer." },
        {
          figures: [
            { id: "r-ekru", name: "Ekru ve taba", note: "Her mevsim, her kıyafet" },
            { id: "r-lacivert", name: "Lacivert ve taba", note: "Klasik, iş için uygun" },
            { id: "r-haki", name: "Haki ve koyu ahşap", note: "Doğal, sonbahar havası" },
          ],
        },
        { h: "Daha iddialı üç eşleşme" },
        { p: "Bordo gövdede gümüş zincir rengi soğutur ve modernleştirir. Siyahta altın zincir belirgin bir akşam havası verir. Pudra inciyle yumuşak kalır, küçük bir kiraz süs ona canlılık katar." },
        {
          figures: [
            { id: "r-bordo", name: "Bordo ve gümüş", note: "Modern, dikkat çeken" },
            { id: "r-siyah", name: "Siyah ve altın", note: "Akşam için" },
            { id: "r-pudra", name: "Pudra ve inci", note: "Yumuşak, kiraz süslü" },
          ],
        },
        { h: "Dört basit kural" },
        {
          ul: [
            "**Metali karıştırma.** Halka, kilit ve zincir ya hep altın ya hep gümüş olsun.",
            "**Tek vurgu seç.** Gövde canlıysa kulp sade, gövde sadeyse kulp ya da süs öne çıksın.",
            "**Deriyi deriyle eşle.** Kulp taba ise kapak ve taban da taba ya da ona yakın olsun.",
            "**Dokuyu hesaba kat.** Parlak ip aynı rengi daha açık, tüylü ip daha koyu gösterebilir. [İp dokuları yazımızda](/blog/orgu-canta-ip-dokulari) dokuzunu yan yana koyduk.",
          ],
        },
        { h: "Ekran rengi ile gerçek renk" },
        { p: "Telefon ekranları renkleri farklı gösterir. Ekranda eşleşmeye karar ver, ipi ve deriyi seçerken gün ışığında yan yana tut. Beylikdüzü'ndeki mağazamıza uğrarsan parçaları elinde karşılaştırabilirsin." },
        { p: "Kendi eşleşmeni kurmak için [tasarım atölyesini aç](/customizer): her malzemenin renkleri altında sıralı, dokununca çanta değişir." },
      ],
    },
    en: {
      title: "Bag Colour Matching: Body, Handle and Metal",
      description:
        "Which handle and metal suit an ecru, burgundy, khaki, black, blush or navy bag? See six ready colour matches and open the one you like in our online workshop.",
      lead: "Three colours are enough for a bag: body, handle and metal. Choose the body first, go one tone lighter or darker on the handle, and keep every metal part the same colour. Use the six matches below as they are or change them in the workshop.",
      coverAlt: "Three colour matches: khaki with dark wood, navy with tan leather, blush with pearl",
      blocks: [
        { h: "Three matches that always work" },
        { p: "Tan leather gets along with most neutral and dark colours. It looks warm on ecru and classic on navy. Khaki belongs to the same natural family as dark wood." },
        {
          figures: [
            { id: "r-ekru", name: "Ecru and tan", note: "Every season, every outfit" },
            { id: "r-lacivert", name: "Navy and tan", note: "Classic, good for work" },
            { id: "r-haki", name: "Khaki and dark wood", note: "Natural, autumn mood" },
          ],
        },
        { h: "Three bolder matches" },
        { p: "A silver chain cools burgundy down and makes it modern. A gold chain on black is a clear evening look. Blush stays soft with pearl, and a small cherry charm adds life." },
        {
          figures: [
            { id: "r-bordo", name: "Burgundy and silver", note: "Modern, eye-catching" },
            { id: "r-siyah", name: "Black and gold", note: "For the evening" },
            { id: "r-pudra", name: "Blush and pearl", note: "Soft, with a cherry charm" },
          ],
        },
        { h: "Four simple rules" },
        {
          ul: [
            "**Do not mix metals.** Keep rings, lock and chain all gold or all silver.",
            "**Choose one accent.** If the body is bright keep the handle plain; if the body is plain let the handle or charm lead.",
            "**Match leather with leather.** If the handle is tan, keep the flap and base tan or close to it.",
            "**Count the texture in.** Shiny yarn can make a colour look lighter, fluffy yarn darker. We put nine side by side in [our post on textures](/blog/orgu-canta-ip-dokulari).",
          ],
        },
        { h: "Screen colour and real colour" },
        { p: "Phones show colours differently. Decide the match on screen, then hold the yarn and leather next to each other in daylight. At our shop in Beylikdüzü you can compare the parts in your hand." },
        { p: "To build your own match, [open the design workshop](/customizer): the colours of each material are listed below it and the bag changes when you tap." },
      ],
    },
  },
  {
    slug: "canta-agzi-nasil-kapatilir",
    group: "tasarim",
    cover: "kapama",
    published: "2026-12-28",
    updated: "2026-12-28",
    tr: {
      title: "Çanta Ağzı Nasıl Kapatılır? Kilit, Kapak, Dil ve Burs",
      description:
        "Örgü ya da deri çantanın ağzı için dört yol: kapak dili, tam kapak, kilit ve burs. Hangisi hangi çantaya uyar, neyi değiştirir? Resimleriyle gör, kendin dene.",
      lead: "Geniş ağızlı çantada mıknatıslı kapak dili, küçük deri çantada tam kapak ya da çevirmeli kilit, büzgülü çantada burs kullanılır. Seçimi çantanın ağız genişliği ve içini ne kadar saklamak istediğin belirler.",
      coverAlt: "Üç farklı çanta ağzı: ahşap burs, deri kapak dili ve altın burs",
      blocks: [
        { h: "Dört yöntemin farkı" },
        {
          table: {
            head: ["Yöntem", "Ne kadar örter", "En uygun gövde"],
            rows: [
              ["Kapak dili", "Yalnız ortadan tutar", "Tote, omuz çantası"],
              ["Tam kapak", "Ağzın tamamını örter", "Omuz, baget, clutch, kare mini"],
              ["Kilit", "Ortadan sıkı tutar", "Baget, omuz çantası, kova"],
              ["Burs", "Ağzı boydan boya kapatır", "Burslu (büzgülü) çanta"],
            ],
          },
        },
        { h: "Kapak dili: en sade çözüm" },
        { p: "Arka kenardan öne uzanan ince bir deri parçadır, ucu mıknatısla tutar. Tote gibi geniş ağızlı çantada görünümü bozmadan ağzı ortadan toplar. Yanlar açık kaldığı için içini tamamen saklamaz." },
        {
          figures: [
            { id: "a-dil", name: "Mıknatıslı kapak dili", note: "Kraft rafya tote üzerinde siyah dil" },
            { id: "a-sus", name: "Düğüm süs kapama", note: "Pudra kovada küçük bir süs gibi durur" },
          ],
        },
        { h: "Tam kapak ve kilit: küçük çantalar" },
        { p: "Kapak ağzı baştan başa örter ve çantaya klasik bir görünüm verir. Kilit ise aynı yüzeyde küçük bir metal vurgudur. Omuz askısıyla kullandığın çantada bu ikisi içindekileri daha iyi korur." },
        {
          figures: [
            { id: "a-kapak", name: "Dilli deri kapak", note: "Taba deri omuz çantası" },
            { id: "a-kilit", name: "Çevirmeli kare kilit", note: "Siyah deri, gümüş zincir" },
          ],
        },
        { h: "Burs: çantanın karakteri" },
        { p: "Burs, çantanın ağzına oturan metal ya da ahşap çerçevedir. Üstündeki iki topuz birbirine geçince kapanır. Kumaş ya da örgü çerçeveye büzülerek girer, o yumuşak kıvrımlar buradan gelir. Burslu çantada ayrıca kilit gerekmez." },
        {
          figures: [
            { id: "a-burs", name: "Altın burs", note: "Bordo kadife ip, davet havası" },
            { id: "a-ahsap", name: "Kahve ahşap burs", note: "Ekru kâğıt ip, daha günlük" },
          ],
        },
        { h: "Seçerken bunlara bak" },
        {
          ul: [
            "Kapanan parça kulbun önüne gelmesin; ikisi ortada buluşuyorsa birini değiştir.",
            "Metal rengi zincir ve halkalarla aynı olsun.",
            "Tüylü iplerde büyük parça seç, küçük kilit görünmez.",
            "Bursun eni çantanın ağzına göre alınır. Siparişten önce ölçüyü mağazayla konuş.",
          ],
        },
        { p: "Hangisinin yakıştığını görmek için [atölyede kilit, kapak ve burs listelerini](/customizer) aç. Hangi gövdeyle başlayacağından emin değilsen [çanta modelleri yazısı](/blog/canta-modelleri) yardımcı olur." },
      ],
    },
    en: {
      title: "How to Close a Bag: Lock, Flap, Tab or Frame",
      description:
        "Four ways to close a crochet or leather bag: a flap tab, a full flap, a lock and a frame. See which one suits which body and what it changes, then try it online.",
      lead: "Use a magnetic flap tab on a wide bag, a full flap or a turn lock on a small leather bag, and a frame on a gathered bag. The width of the mouth and how much you want to hide decide the choice.",
      coverAlt: "Three bag closures: wooden frame, leather flap tab and gold frame",
      blocks: [
        { h: "How the four differ" },
        {
          table: {
            head: ["Closure", "How much it covers", "Best body"],
            rows: [
              ["Flap tab", "Holds the middle only", "Tote, shoulder bag"],
              ["Full flap", "Covers the whole mouth", "Shoulder, baguette, clutch, mini square"],
              ["Lock", "Holds the middle firmly", "Baguette, shoulder bag, bucket"],
              ["Frame", "Closes from end to end", "Frame (gathered) bag"],
            ],
          },
        },
        { h: "Flap tab: the simplest" },
        { p: "A narrow piece of leather comes from the back edge to the front and holds with a magnet. On a wide tote it gathers the mouth without changing the look. The sides stay open, so it does not hide everything." },
        {
          figures: [
            { id: "a-dil", name: "Magnetic flap tab", note: "Black tab on a kraft raffia tote" },
            { id: "a-sus", name: "Knot closure", note: "Looks like a small ornament on a blush bucket" },
          ],
        },
        { h: "Full flap and lock: small bags" },
        { p: "A flap covers the mouth from side to side and gives a classic look. A lock is a small metal accent on the same surface. On a bag you wear on a strap, both keep your things safer." },
        {
          figures: [
            { id: "a-kapak", name: "Leather flap with tab", note: "Tan leather shoulder bag" },
            { id: "a-kilit", name: "Square turn lock", note: "Black leather, silver chain" },
          ],
        },
        { h: "Frame: the character of the bag" },
        { p: "A frame is a metal or wooden piece that sits on the mouth. It closes when the two knobs on top pass each other. The fabric or crochet is gathered into it, which makes the soft folds. A frame bag needs no separate lock." },
        {
          figures: [
            { id: "a-burs", name: "Gold frame", note: "Burgundy velvet yarn, for events" },
            { id: "a-ahsap", name: "Brown wooden frame", note: "Ecru paper cord, more casual" },
          ],
        },
        { h: "What to check" },
        {
          ul: [
            "Keep the closure clear of the handle; if both meet in the middle, change one.",
            "Match the metal with the chain and rings.",
            "On fluffy yarn choose a larger part, a small lock disappears.",
            "A frame is chosen by the width of the mouth. Talk to the shop about the size before you order.",
          ],
        },
        { p: "To see which one suits, open the [lock, flap and frame lists in the workshop](/customizer). If you are not sure about the body, [our post on bag shapes](/blog/canta-modelleri) helps." },
      ],
    },
  },
  {
    slug: "canta-askisi-boyu",
    group: "tasarim",
    cover: "askilar",
    published: "2026-12-28",
    updated: "2026-12-28",
    tr: {
      title: "Çanta Askısı Boyu Nasıl Seçilir? Omuz ve Çapraz Ölçü",
      description:
        "Çanta askısı kaç cm olmalı? Bir parça iple kendi omuz ve çapraz ölçünü bul, deri, zincir, kolon ve spagetti askıyı karşılaştır, beğendiğini atölyede dene.",
      lead: "Doğru askı boyu bedenine göre değişir, herkese uyan tek bir santim yoktur. Omzundan çantanın durmasını istediğin yere bir ip sarkıt, ölç ve ikiyle çarp. Çıkan sayı aşağı yukarı ihtiyacın olan askı boyudur.",
      coverAlt: "Üç askılı çanta: deri askılı haki, etnik kolon askılı ekru ve altın zincirli bordo",
      blocks: [
        { h: "Evde bir iple ölç" },
        {
          ol: [
            "Çantayı kullanacağın kıyafeti giy; kalın mont ölçüyü değiştirir.",
            "İpin ucunu omzunun üstünde tut, çantanın üst kenarının geleceği yere kadar sarkıt.",
            "İpi gerdirmeden bu uzunluğu ölç.",
            "İkiyle çarp: ip omzun önünden ve arkasından aynı yolu iner.",
            "Çapraz takacaksan ipi karşı omuzdan geçirip aynı ölçüyü yeniden al, daha uzun çıkar.",
          ],
        },
        { p: "Elinde boyunu sevdiğin bir çanta varsa daha da kolay: onun askısını baştan sona ölç, aynı boyu ara. İki boy arasında kalırsan ayarlanabilir askı seç." },
        { h: "Askı türleri ne hissettirir?" },
        { p: "Ayarlanabilir deri askı günlük kullanımda en rahat olanı, çünkü tokasıyla boyu değişir. Kolon askı enli olduğu için yükü omza yayar ve desenliyse çantanın süsü olur." },
        {
          figures: [
            { id: "s-deri", name: "Ayarlanabilir deri askı", note: "Haki süet omuz çantası" },
            { id: "s-kolon", name: "Etnik desenli kolon askı", note: "Ekru kanvas kare mini" },
          ],
        },
        { p: "Zincir askı şık durur ama ağır eşyada omuzda iz bırakabilir, küçük çantaya sakla. Spagetti askı ince ve sadedir, hafif çantada zarif görünür." },
        {
          figures: [
            { id: "s-zincir", name: "Kancalı zincir askı", note: "Bordo deri baget" },
            { id: "s-spagetti", name: "Spagetti askı", note: "Kraft renkli omuz çantası" },
          ],
        },
        { h: "Askı mı, kulp mu?" },
        {
          table: {
            head: ["Kullanım", "Seçim"],
            rows: [
              ["Ellerin boş kalsın, uzun yürüyüş", "Çapraz takılan uzun askı"],
              ["Omuzda, kolay çıkarılsın", "Orta boy askı"],
              ["Elde ya da kolda taşıma", "[Kulp](/blog/cantaya-hangi-kulp-yakisir)"],
              ["Ağır ve büyük çanta", "Enli kolon askı ya da dolgun kulp"],
            ],
          },
        },
        { h: "Çantada nasıl durduğunu gör" },
        { p: "Askının rengi ve kalınlığı küçük gövdede çok belli olur. [Atölyede bir omuz çantası ya da baget aç](/customizer), askıları sırayla dene. Atölye askının görünüşünü gösterir; kendi boyuna uyan uzunluğu siparişte mağazayla netleştir." },
      ],
    },
    en: {
      title: "How Long Should a Bag Strap Be? Shoulder and Crossbody",
      description:
        "How long should your bag strap be? Find your shoulder and crossbody length with a piece of string, compare leather, chain, webbing and thin straps, and try one.",
      lead: "The right strap length depends on your body, so no single number fits everyone. Hang a string from your shoulder to where the bag should sit, measure it and double it. That is roughly the strap length you need.",
      coverAlt: "Three bags with straps: khaki with leather, ecru with patterned webbing, burgundy with gold chain",
      blocks: [
        { h: "Measure at home with a string" },
        {
          ol: [
            "Wear what you will wear with the bag; a thick coat changes the length.",
            "Hold one end on top of your shoulder and let the string hang to where the top edge of the bag should be.",
            "Measure it without pulling.",
            "Double it: the strap goes down in front of the shoulder and behind it.",
            "For crossbody, pass the string over the opposite shoulder and measure again; it will be longer.",
          ],
        },
        { p: "If you already own a bag with a length you like, it is easier still: measure its strap from end to end and look for the same. If you fall between two sizes, choose an adjustable strap." },
        { h: "How each strap feels" },
        { p: "An adjustable leather strap is the easiest for daily use because the buckle changes its length. A webbing strap is wide, so it spreads the weight, and a pattern turns it into decoration." },
        {
          figures: [
            { id: "s-deri", name: "Adjustable leather strap", note: "Khaki suede shoulder bag" },
            { id: "s-kolon", name: "Patterned webbing strap", note: "Ecru canvas mini square" },
          ],
        },
        { p: "A chain looks smart but can press on the shoulder when the bag is heavy, so keep it for small bags. A spaghetti strap is thin and plain and looks elegant on a light bag." },
        {
          figures: [
            { id: "s-zincir", name: "Chain strap with hooks", note: "Burgundy leather baguette" },
            { id: "s-spagetti", name: "Spaghetti strap", note: "Kraft shoulder bag" },
          ],
        },
        { h: "Strap or handle?" },
        {
          table: {
            head: ["Use", "Choice"],
            rows: [
              ["Free hands, long walks", "Long crossbody strap"],
              ["On the shoulder, easy to take off", "Medium strap"],
              ["In the hand or on the arm", "[Handle](/blog/cantaya-hangi-kulp-yakisir)"],
              ["Large, heavy bag", "Wide webbing or a rounded handle"],
            ],
          },
        },
        { h: "See it on the bag" },
        { p: "Strap colour and thickness show a lot on a small body. [Open a shoulder bag or baguette in the workshop](/customizer) and try the straps in turn. The workshop shows how a strap looks; settle the length for your height with the shop when you order." },
      ],
    },
  },
];

export const postText = (post: Post, lang: Lang) => (lang === "en" ? post.en : post.tr);
export const findPost = (slug: string) => POSTS.find((p) => p.slug === slug);
