/**
 * Yasal metinlerde ve alt bilgide kullanılan işletme bilgileri. Tek yerden güncellenir.
 * Yetkili adı, vergi no, KEP ve kimlik bilgisi buraya yazılmaz (sahibinin isteği, 24.12.2026).
 */
export const BUSINESS = {
  tradeName: "PNR Çanta & Aksesuar",
  address: "Kavaklı Mah. Bilgi Sok. No: 1/A, 34520 Beylikdüzü/İstanbul",
  /** Sitede açık yazılmaz; "Bizi ara" ve "WhatsApp'tan yaz" düğmelerinin arkasındadır. */
  phoneHref: "tel:+905533440009",
  storeUrl: "https://www.pnrcantaksesuar.com",
  lastUpdated: "24 Aralık 2026",
} as const;

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

/*
 * Mağazanın "Kişisel Veriler Politikası" sayfası esas alındı. Bu sitede olmayan şeyler
 * (kimlik numarası, konum, banka/ödeme bilgisi, pazarlama) metne alınmadı.
 */
export const KVKK_SECTIONS: LegalSection[] = [
  {
    title: "1. Genel bilgilendirme",
    paragraphs: [
      "6698 sayılı Kişisel Verilerin Korunması Kanunu (bundan sonra KVKK olarak anılacaktır) 24 Mart 2016 tarihinde kabul edilmiş, 7 Nisan 2016 tarihli 29677 sayılı Resmi Gazete'de yayınlanmıştır.",
      `KVKK uyarınca ve veri sorumlusu sıfatıyla ${BUSINESS.tradeName} ("Firmamız"), kişisel verilerinizi bu sayfada açıklandığı çerçevede kaydeder, saklar, günceller ve mevzuatın izin verdiği durumlarda üçüncü kişilere aktarabilir.`,
      `Mağaza adresi: ${BUSINESS.address}`,
    ],
  },
  {
    title: "2. İşlenen kişisel veriler",
    items: [
      "Üye olursanız adınız soyadınız, e-posta adresiniz ve şifreniz. Şifre yalnızca geri çevrilemez biçimde saklanır, Firmamız dahil kimse göremez.",
      "Sipariş talebini WhatsApp'tan gönderdiğinizde telefon numaranız, WhatsApp profil adınız ve yazışmada paylaştığınız bilgiler (ör. teslimat adresi).",
      "Sipariş talebinizin içeriği: ürünler, adetler, tutar, notunuz ve atölyede hazırladığınız tasarım.",
      "Site güvenliği için IP adresi ve işlem kayıtları.",
    ],
    paragraphs: ["Bu sitede TC kimlik numarası, konum bilgisi, banka veya kart bilgisi istenmez."],
  },
  {
    title: "3. İşlenme amaçları ve hukuki sebepleri",
    items: [
      "Hizmetlerimizin gereklerini sözleşmeye uygun şekilde yapabilmek; üyeliğinizi oluşturmak, sipariş talebinizi almak, fiyat ve stok bilgisini netleştirmek, teslimatı yapmak (KVKK m.5/2-c).",
      "6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun, 6502 sayılı Tüketicinin Korunması Hakkında Kanun, Mesafeli Sözleşmeler Yönetmeliği ve ilgili diğer mevzuattan doğan yükümlülükleri yerine getirmek (KVKK m.5/2-ç).",
      "Hukuki uyuşmazlıklarda haklarımızı korumak (KVKK m.5/2-e) ve talep halinde, mevzuat gereği savcılıklara, mahkemelere ve ilgili kamu görevlilerine bilgi verebilmek (KVKK m.5/2-ç).",
      "Bilgi güvenliğini sağlamak ve yetkisiz erişimi önlemek (KVKK m.5/2-f).",
    ],
    paragraphs: ["Kişisel verileriniz bu site üzerinden reklam veya pazarlama amacıyla işlenmez."],
  },
  {
    title: "4. Kişisel verilerinizin toplanma şekli",
    paragraphs: [
      "Kişisel verileriniz, internet sitemizdeki formlar, oturum çerezleri ve sunucu kayıtları aracılığıyla elektronik ortamda; WhatsApp yazışması veya telefon görüşmesi sırasında ise yazılı ya da sözlü olarak toplanır. Sepetinizdeki sipariş talebi, siz gönderdiğinizde kendi WhatsApp hesabınızdan bize iletilir.",
    ],
  },
  {
    title: "5. Kişisel verilerinizin aktarılması",
    items: [
      "Sitenin barındırma, sunucu ve veri saklama hizmetlerini aldığımız kuruluşlara, yalnızca bu hizmetin gerektirdiği ölçüde.",
      "Siparişin teslimi için kargo şirketlerine (ad soyad, telefon, teslimat adresi).",
      "Mevzuat gereği yetkili kamu kurum ve kuruluşlarına.",
    ],
    paragraphs: [
      "Hizmet aldığımız kuruluşun yurt dışında bulunması halinde aktarım KVKK m.9'a uygun olarak yapılır. WhatsApp üzerinden yapılan yazışmalar ayrıca WhatsApp'ın kendi kullanım koşullarına ve gizlilik politikasına tabidir. WhatsApp kullanmak istemezseniz bizi telefonla arayabilirsiniz.",
    ],
  },
  {
    title: "6. Kişisel verilerin saklanması ve korunması",
    paragraphs: [
      "Kişisel verileriniz KVKK'nun 12. maddesi gereğince gizli olarak saklanır; yasal zorunluluklar ve bu belgede belirtilen durumlar haricinde üçüncü kişilerle paylaşılmaz. Firmamız, hukuka aykırı işlemeyi ve yetkisiz erişimi önlemek için gerekli yazılımsal ve fiziksel tedbirleri almakla yükümlüdür.",
      "Üyelik verileri üyeliğiniz süresince, satışa dönüşen siparişlerin kayıtları ilgili mevzuatta öngörülen süre boyunca saklanır; süre sonunda silinir, yok edilir veya anonim hale getirilir.",
      "Kişisel verilerin yasal olmayan yollarla başkaları tarafından elde edildiğinin öğrenilmesi halinde durum, ilgililere ve Kişisel Verileri Koruma Kurulu'na bildirilir.",
    ],
  },
  {
    title: "7. Kişisel verilerin güncel ve doğru tutulması",
    paragraphs: [
      "KVKK'nun 4. maddesi uyarınca kişisel verilerinizi doğru ve güncel tutma yükümlülüğümüz vardır. Bunun için bilgilerinizi doğru paylaşmanız ve değiştiğinde bize bildirmeniz gerekir.",
    ],
  },
  {
    title: "8. Çerezler ve tarayıcı depolaması",
    paragraphs: [
      "Bu sitede yalnızca sitenin çalışması için zorunlu olan çerezler ve tarayıcı depolaması kullanılır. Analitik, reklam veya takip çerezi kullanılmaz; bu nedenle ayrıca onayınız istenmez.",
    ],
    items: [
      "accessToken (çerez): oturumunuzun doğrulanması, 15 dakika.",
      "refreshToken (çerez): oturumunuzun açık kalması, 7 gün veya çıkış yapana kadar.",
      "pnr-storage (tarayıcı yerel depolaması): sepetiniz, tasarımınız ve oturum açtığınızda adınız ile e-postanız; yalnızca kendi cihazınızda tutulur. Çıkış yaptığınızda temizlenir.",
    ],
  },
  {
    title: "9. Kişisel veri sahibinin hakları",
    paragraphs: ["KVKK'nun 11. maddesi gereğince Firmamıza başvurarak kendinizle ilgili:"],
    items: [
      "Kişisel veri işlenip işlenmediğini öğrenme,",
      "Kişisel verileriniz işlenmişse buna ilişkin bilgi talep etme,",
      "İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,",
      "Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,",
      "Eksik veya yanlış işlenmiş olması halinde düzeltilmesini isteme,",
      "KVKK'nun 7. maddesinde öngörülen şartlar çerçevesinde silinmesini veya yok edilmesini isteme,",
      "Düzeltme, silme ve yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,",
      "Münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme,",
      "Kanuna aykırı işlenmesi sebebiyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.",
    ],
  },
  {
    title: "10. Başvuru",
    paragraphs: [
      `Sorularınızı ve taleplerinizi ${BUSINESS.address} adresine yazılı olarak iletebilir, sayfanın altındaki "Bizi ara" ve "WhatsApp'tan yaz" düğmeleriyle de bize ulaşabilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`,
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: "1. Taraflar ve konu",
    paragraphs: [
      `Bu sözleşme, ${BUSINESS.tradeName} ("PNR") ile bu siteye üye olan kişi ("Üye") arasında, sitenin ve tasarım atölyesinin kullanım koşullarını düzenler. Üyelik formundaki onay kutusunu işaretleyip kaydı tamamladığınızda sözleşme yürürlüğe girer.`,
      `Adres: ${BUSINESS.address}`,
    ],
  },
  {
    title: "2. Üyelik",
    items: [
      "Üye, kayıt sırasında verdiği bilgilerin doğru ve kendisine ait olduğunu kabul eder.",
      "Hesap şifresinin gizliliğinden Üye sorumludur. Hesabın yetkisiz kullanıldığını fark eden Üye, durumu PNR'a bildirir.",
      "Üyelik ücretsizdir. Üye dilediği zaman hesabının silinmesini talep edebilir.",
    ],
  },
  {
    title: "3. Sipariş talebi",
    items: [
      "Bu sitede şu an online ödeme alınmamaktadır. Sepetten gönderilen \"sipariş talebi\" bir satın alma teklifi niteliğindedir; tek başına satış sözleşmesi kurmaz.",
      "PNR, talebi aldıktan sonra WhatsApp'tan veya telefonla Üye'ye döner; fiyat, stok, teslimat ve ödeme bu görüşmede teyit edilir. Satış, bu teyit ve tüketici mevzuatına uygun mesafeli satış sözleşmesiyle kurulur.",
      "Sitedeki fiyat ve stok bilgileri bilgilendirme amaçlıdır. Açık bir hata bulunması halinde PNR talebi reddedebilir; bu durumda Üye'den herhangi bir bedel alınmaz.",
      "Satışın kurulmasından sonra Üye, mevzuattan doğan cayma hakkı dahil tüm tüketici haklarına sahiptir.",
    ],
  },
  {
    title: "4. Tasarım atölyesi",
    items: [
      "Atölyedeki görünüm temsilidir. Gerçek ürünün rengi, boyutu ve dokusu ekrandaki görüntüden farklı olabilir; kesin detaylar sipariş görüşmesinde netleştirilir.",
      "Üye'nin atölyede oluşturduğu tasarım, sipariş talebinin karşılanabilmesi amacıyla siparişle birlikte saklanır.",
    ],
  },
  {
    title: "5. Kullanım kuralları",
    items: [
      "Üye, siteyi hukuka aykırı amaçlarla, başkalarının hesaplarına erişmek, sisteme zarar vermek veya otomatik araçlarla aşırı yük oluşturmak için kullanamaz.",
      "Bu kurallara aykırılık halinde PNR, Üye'nin hesabını askıya alabilir veya kapatabilir.",
    ],
  },
  {
    title: "6. Fikri mülkiyet",
    paragraphs: [
      "Sitedeki tasarım, logo, metin ve ürün görselleri PNR'a veya izin verdiği kişilere aittir; izinsiz kopyalanamaz ve ticari amaçla kullanılamaz.",
    ],
  },
  {
    title: "7. Kişisel veriler",
    paragraphs: [
      "Üye'nin kişisel verileri KVKK Aydınlatma Metni'nde açıklandığı şekilde işlenir.",
    ],
  },
  {
    title: "8. Değişiklikler ve uyuşmazlıklar",
    items: [
      "PNR bu sözleşmeyi güncelleyebilir; güncel metin sitede yayımlandığı tarihten itibaren geçerlidir. Önemli değişiklikler üyelere duyurulur.",
      "Uyuşmazlıklarda Türk hukuku uygulanır. Tüketici sıfatına sahip Üye, parasal sınırlar dahilinde Tüketici Hakem Heyetlerine, bunları aşan durumlarda Tüketici Mahkemelerine başvurabilir.",
    ],
  },
];
