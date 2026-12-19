
const supabaseUrl = "https://egogknykwajkxprynfvy.supabase.co";
const supabaseKey = "sb_publishable_SaFhF-FoXCK7NyDTeVDMNA_LLe9q3Wg";

const db = window.supabase.createClient(
    supabaseUrl,
    supabaseKey
);

const adminUID = "c092c2a9-6d36-45d7-b1bd-11538cf720f4";

let yonetici = false;
let maclar = [];

const takimlar = [
    { id: "Ilker", isim: "İlker", logo: "logos/ilker.webp" },
    { id: "Besekrem", isim: "Besekrem", logo: "logos/besekrem.webp" },
    { id: "Batus", isim: "Batuş", logo: "logos/batus.webp" }
];

const puanTablosu = document.getElementById("puanTablosu");
const macListesi = document.getElementById("macListesi");

// Yönetici giriş alanı

const girisAlani = document.createElement("div");

girisAlani.className = "yonetici-alani";

girisAlani.innerHTML = `
    <button id="yoneticiGiris">Yönetici Girişi</button>

    <div id="girisFormu" hidden>
        <input id="adminEmail" type="email" placeholder="E-posta">
        <input id="adminSifre" type="password" placeholder="Şifre">
        <button id="girisYap">Giriş Yap</button>
    </div>

    <button id="cikisYap" hidden>Çıkış Yap</button>
`;

document.querySelector("header").appendChild(girisAlani);

document.getElementById("yoneticiGiris").onclick = () => {
    const form = document.getElementById("girisFormu");
    form.hidden = !form.hidden;
};

document.getElementById("girisYap").onclick = async () => {

    const email = document.getElementById("adminEmail").value;
    const password = document.getElementById("adminSifre").value;

    const { data, error } = await db.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        alert("Giriş başarısız: " + error.message);
        return;
    }

    document.getElementById("adminSifre").value = "";

    if (data.user.id !== adminUID) {
        await db.auth.signOut();
        alert("Yönetici yetkiniz bulunmuyor.");
        return;
    }

    await yetkiKontrol();
    alert("Yönetici girişi başarılı!");
};

document.getElementById("cikisYap").onclick = async () => {

    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    await yetkiKontrol();
};

// Yönetici yetkilerini kontrol et

async function yetkiKontrol() {

    const { data } = await db.auth.getSession();

    yonetici = data.session?.user?.id === adminUID;

    document.getElementById("yoneticiGiris").hidden = yonetici;
    document.getElementById("cikisYap").hidden = !yonetici;
    document.getElementById("girisFormu").hidden = true;

    const elemanlar = [
        "evSahibi",
        "deplasman",
        "evGol",
        "depGol",
        "macEkle"
    ];

    elemanlar.forEach(id => {
        const eleman = document.getElementById(id);
        eleman.hidden = !yonetici;
        eleman.disabled = !yonetici;
        eleman.style.display = yonetici ? "" : "none";
    });

    guncelle();
}

// Supabase'den maçları getir

async function maclariGetir() {

    const { data, error } = await db
        .from("maclar")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error(error);
        macListesi.textContent = "Maçlar yüklenemedi: " + error.message;
        return;
    }

    maclar = data.map(mac => ({
        id: mac.id,
        ev: mac.ev_sahibi,
        dep: mac.deplasman,
        evGol: mac.ev_gol,
        depGol: mac.dep_gol
    }));

    guncelle();
}

// Puan hesaplama

function puanlariHesapla() {

    const istatistikler = takimlar.map(takim => {

        const oynananMaclar = maclar.filter(
            mac => mac.ev === takim.id || mac.dep === takim.id
        );

        let galibiyet = 0;
        let beraberlik = 0;
        let maglubiyet = 0;
        let atilanGol = 0;
        let yenilenGol = 0;
        let puan = 0;

        oynananMaclar.forEach(mac => {

            const evMi = mac.ev === takim.id;

            const kendiGol = evMi ? mac.evGol : mac.depGol;
            const rakipGol = evMi ? mac.depGol : mac.evGol;

            atilanGol += kendiGol;
            yenilenGol += rakipGol;

            if (kendiGol > rakipGol) {
                galibiyet++;
                puan += 3;
            }
            else if (kendiGol === rakipGol) {
                beraberlik++;
                puan += 1;
            }
            else {
                maglubiyet++;
            }
        });

        const sonMaclar = oynananMaclar
            .slice(-5)
            .reverse();

        return {
            id: takim.id,
            isim: takim.isim,
            oynanan: oynananMaclar.length,
            galibiyet,
            beraberlik,
            maglubiyet,
            atilanGol,
            yenilenGol,
            averaj: atilanGol - yenilenGol,
            puan,
            sonMaclar
        };
    });

    istatistikler.sort((a, b) =>
        b.puan - a.puan ||
        b.averaj - a.averaj ||
        b.atilanGol - a.atilanGol
    );

    return istatistikler;
}

// Puan tablosu

function tabloyuGoster() {

    const tablo = puanlariHesapla();

    puanTablosu.innerHTML = "";

    tablo.forEach((takim, index) => {

        let sonBes = "";

        takim.sonMaclar.forEach(mac => {

            const evMi = mac.ev === takim.id;

            const kendiGol = evMi ? mac.evGol : mac.depGol;
            const rakipGol = evMi ? mac.depGol : mac.evGol;

            let sonuc;
            let simge;

            if (kendiGol > rakipGol) {
                sonuc = "galibiyet";
                simge = "✓";
            }
            else if (kendiGol === rakipGol) {
                sonuc = "beraberlik";
                simge = "−";
            }
            else {
                sonuc = "maglubiyet";
                simge = "✕";
            }

            sonBes += `
                <span class="sonuc ${sonuc}"
                title="${kendiGol}-${rakipGol}">
                    ${simge}
                </span>
            `;
        });

        puanTablosu.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td class="takim-ismi">
    <div class="takim-bilgi">
        <img class="takim-logo" src="${takimlar.find(t => t.id === takim.id).logo}" alt="">
        <span>${takim.isim}</span>
    </div>
</td>
                <td>${takim.oynanan}</td>
                <td>${takim.galibiyet}</td>
                <td>${takim.beraberlik}</td>
                <td>${takim.maglubiyet}</td>
                <td>${takim.atilanGol}</td>
                <td>${takim.yenilenGol}</td>
                <td>${takim.averaj > 0 ? "+" : ""}${takim.averaj}</td>
                <td class="puan">${takim.puan}</td>
                <td><div class="son-bes">${sonBes}</div></td>
            </tr>
        `;
    });
}

// Maç geçmişi

function macGecmisiniGoster() {

    macListesi.innerHTML = "";

    if (maclar.length === 0) {
        macListesi.innerHTML = "<p>Henüz maç oynanmadı.</p>";
        return;
    }

    maclar.forEach(mac => {

        const evTakim = takimlar.find(t => t.id === mac.ev);
        const depTakim = takimlar.find(t => t.id === mac.dep);

        macListesi.innerHTML += `
            <div class="mac-karti">

                <div class="mac-ev-takim">
    <img class="takim-logo" src="${evTakim.logo}" alt="">
    <span>${evTakim.isim}</span>
</div>

                <strong>
    <span class="${mac.evGol > mac.depGol ? 'kazanan-skor' : mac.evGol < mac.depGol ? 'kaybeden-skor' : 'esit-skor'}">
        ${mac.evGol}
    </span>
    -
    <span class="${mac.depGol > mac.evGol ? 'kazanan-skor' : mac.depGol < mac.evGol ? 'kaybeden-skor' : 'esit-skor'}">
        ${mac.depGol}
    </span>
</strong>

                <div class="mac-dep-takim">
    <span>${depTakim.isim}</span>
    <img class="takim-logo" src="${depTakim.logo}" alt="">
</div>

                ${yonetici
                    ? `<button onclick="macSil('${mac.id}')">Sil</button>`
                    : ""
                }

            </div>
        `;
    });
}

// Maç silme

async function macSil(id) {

    if (!yonetici) return;

    if (!confirm("Bu maçı silmek istediğine emin misin?")) {
        return;
    }

    const { error } = await db
        .from("maclar")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Maç silinemedi: " + error.message);
        return;
    }

    await maclariGetir();
}

// Maç ekleme

document.getElementById("macEkle").addEventListener("click", async function () {

    if (!yonetici) {
        alert("Önce yönetici girişi yapmalısın.");
        return;
    }

    const ev = document.getElementById("evSahibi").value;
    const dep = document.getElementById("deplasman").value;

    const evGol = document.getElementById("evGol").value;
    const depGol = document.getElementById("depGol").value;

    if (ev === dep) {
        alert("Bir takım kendisiyle maç yapamaz!");
        return;
    }

    if (
        evGol === "" ||
        depGol === "" ||
        !Number.isInteger(Number(evGol)) ||
        !Number.isInteger(Number(depGol)) ||
        Number(evGol) < 0 ||
        Number(depGol) < 0
    ) {
        alert("Lütfen geçerli bir maç skoru gir!");
        return;
    }

    this.disabled = true;

    try {

        const { error } = await db
            .from("maclar")
            .insert({
                ev_sahibi: ev,
                deplasman: dep,
                ev_gol: Number(evGol),
                dep_gol: Number(depGol)
            });

        if (error) {
            alert("Maç eklenemedi: " + error.message);
            return;
        }

        document.getElementById("evGol").value = "";
        document.getElementById("depGol").value = "";

        await maclariGetir();

        alert("Maç başarıyla kaydedildi!");

    } finally {
        this.disabled = !yonetici;
    }
});

// Tabloyu güncelle

function guncelle() {
    tabloyuGoster();
    macGecmisiniGoster();
}

// Siteyi başlat

async function baslat() {
    await yetkiKontrol();
    await maclariGetir();
}

baslat();

// Her 5 saniyede yeni sonuçları kontrol et

setInterval(maclariGetir, 5000);
