# ServerKeys

Müşterilerinizin sunucu bilgilerini (IP, port, kullanıcı adı, şifre, SSH anahtarı vb.) güvenle yönetmek için Electron + SQLite tabanlı masaüstü uygulaması.

## Özellikler

- 👥 Müşteri yönetimi (ekle / düzenle / sil / ara)
- 🖥️ Her müşteriye sınırsız sunucu ekleme
- 🔒 Şifreleri panoya kopyalama, gizle/göster özelliği
- 🔍 Anlık müşteri arama
- 💾 Yerel SQLite veritabanı (better-sqlite3)
- 🎨 Modern karanlık tema, sade ve hızlı arayüz
- 📦 Windows / macOS / Linux için paketleme desteği (electron-builder)

## Kurulum

```bash
npm install
```

> Not: `better-sqlite3` native bir modüldür. Kurulum sırasında otomatik olarak Electron için yeniden derlenir. Sorun yaşarsanız Windows'ta [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) yüklü olmalı.

## Çalıştırma

```bash
npm start
```

Geliştirici araçları açık başlatmak için:

```bash
npm run dev
```

## Paketleme

Yüklenebilir kurulum dosyası oluşturmak için:

```bash
npm run build:win     # Windows .exe (NSIS installer)
npm run build:mac     # macOS .dmg
npm run build:linux   # Linux .AppImage
```

Çıktılar `dist/` klasöründe oluşur.

## Veritabanı Konumu

SQLite veritabanı dosyası işletim sistemine göre şu konuma kaydedilir:

- **Windows**: `%APPDATA%\server-keys\server-keys.db`
- **macOS**: `~/Library/Application Support/server-keys/server-keys.db`
- **Linux**: `~/.config/server-keys/server-keys.db`

## Veri Modeli

### customers
| Alan | Tip | Açıklama |
|------|-----|----------|
| id | INTEGER | Birincil anahtar |
| name | TEXT | Müşteri adı (zorunlu) |
| company | TEXT | Şirket adı |
| email | TEXT | E-posta |
| phone | TEXT | Telefon |
| notes | TEXT | Notlar |

### servers
| Alan | Tip | Açıklama |
|------|-----|----------|
| id | INTEGER | Birincil anahtar |
| customer_id | INTEGER | Bağlı olduğu müşteri |
| name | TEXT | Sunucu adı (zorunlu) |
| type | TEXT | VPS / Dedicated / Cloud vb. |
| ip_address | TEXT | IP adresi |
| port | INTEGER | Port numarası |
| username | TEXT | Kullanıcı adı |
| password | TEXT | Şifre |
| ssh_key | TEXT | SSH anahtarı |
| os | TEXT | İşletim sistemi |
| location | TEXT | Konum |
| provider | TEXT | Hizmet sağlayıcı |
| notes | TEXT | Notlar |

## Güvenlik Notu

Şu an şifreler veritabanında düz metin (plaintext) saklanmaktadır. Üretim ortamında kullanmadan önce **mutlaka** master parola tabanlı şifreleme (örn. AES-GCM + PBKDF2) eklenmesi önerilir. Ek geliştirme için `database.js` içindeki `password` ve `ssh_key` alanları için `crypto` modülü ile şifreleme katmanı ekleyebilirsiniz.

## Proje Yapısı

```
server-keys/
├── package.json
├── README.md
└── src/
    ├── main.js            # Electron main process
    ├── preload.js         # Güvenli IPC köprüsü
    ├── database.js        # SQLite şema ve CRUD
    └── renderer/
        ├── index.html
        ├── styles.css
        └── renderer.js    # UI mantığı
```

## Lisans

MIT
